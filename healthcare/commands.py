"""Role-scoped Healthcare capabilities; every transition commits in Core."""
from dataclasses import dataclass

from fastapi import HTTPException

from .catalog import CLINIC, DOCTORS, clinic_seed, entry
from .nucleo import confirm_payment
from .store import publish, read, require_status, rows, send, update

@dataclass(frozen=True)
class Step:
    role: str
    kind: str
    before: str
    after: str
    label: str

STEPS = {
    "llegada": Step("recepcion", "Appointment", "pagada", "en consulta", "Registrar llegada"),
    "recibir_orden": Step("diagnostico", "DiagnosticOrder", "solicitada", "en proceso", "Registrar examen"),
    "publicar_resultado": Step("diagnostico", "DiagnosticOrder", "en proceso", "resultado publicado", "Publicar resultado ficticio"),
    "dispensar": Step("farmacia", "Prescription", "prescrita", "dispensada", "Dispensar receta ficticia"),
    "ingreso": Step("recepcion", "Bed", "disponible", "ocupada", "Admitir paciente"),
    "ronda": Step("enfermeria", "Bed", "ocupada", "atendida", "Registrar ronda"),
    "alta": Step("enfermeria", "Bed", "atendida", "sucia", "Registrar alta"),
    "limpiar": Step("limpieza", "Bed", "sucia", "inspección", "Completar limpieza"),
    "inspeccionar": Step("calidad", "Bed", "inspección", "disponible", "Aprobar inspección"),
    "rechazar": Step("calidad", "Bed", "inspección", "sucia", "Solicitar nueva limpieza"),
    "esterilizar": Step("esterilizacion", "SterileKit", "pendiente", "estéril", "Validar esterilización"),
    "solicitar_cirugia": Step("medico", "Appointment", "en consulta", "en consulta", "Solicitar cirugía programada"),
    "programar": Step("quirofano", "SurgeryRequest", "solicitada", "programada", "Asignar quirófano"),
    "asignar_equipo": Step("quirofano", "SurgeryRequest", "programada", "equipo asignado", "Asignar equipo de turno"),
    "preparar": Step("quirofano", "SurgeryRequest", "equipo asignado", "preparada", "Confirmar preparación"),
    "iniciar_cirugia": Step("quirofano", "SurgeryRequest", "preparada", "en curso", "Iniciar uso de quirófano"),
    "terminar_cirugia": Step("quirofano", "SurgeryRequest", "en curso", "finalizada", "Terminar y enviar a limpieza"),
    "limpiar_quirofano": Step("limpieza", "OperatingRoom", "por limpiar", "por inspeccionar", "Confirmar limpieza del quirófano"),
    "liberar_quirofano": Step("calidad", "OperatingRoom", "por inspeccionar", "disponible", "Validar y abrir disponibilidad"),
    "falla": Step("mantenimiento", "Equipment", "operativo", "fuera de servicio", "Reportar falla"),
    "reparar": Step("mantenimiento", "WorkOrder", "abierta", "en validación", "Registrar reparación"),
    "validar": Step("calidad", "WorkOrder", "en validación", "cerrada", "Validar reparación"),
    "reponer": Step("abastecimiento", "Inventory", "abierto", "solicitado", "Solicitar reposición"),
    "aprobar_compra": Step("finanzas", "Purchase", "solicitada", "aprobada", "Aprobar compra"),
    "recibir_compra": Step("abastecimiento", "Purchase", "aprobada", "recibida", "Recibir en bodega"),
    "distribuir": Step("abastecimiento", "Purchase", "recibida", "distribuida", "Distribuir a farmacia"),
    "asignar": Step("seguridad", "Incident", "abierto", "asignado", "Asignar intervención"),
    "resolver": Step("seguridad", "Incident", "asignado", "resuelto", "Registrar intervención y cierre"),
    "pagar": Step("paciente", "Appointment", "reservada", "pagada", "Simular pago"),
    "reservar": Step("paciente", "Slot", "disponible", "reservada", "Reservar cita"),
    "marcar_turno": Step("personal", "Shift", "programado", "activo", "Iniciar turno"),
    "orden_lab": Step("medico", "Appointment", "en consulta", "en consulta", "Firmar orden de laboratorio"),
    "orden_imagen": Step("medico", "Appointment", "en consulta", "en consulta", "Firmar orden de imagenología"),
    "revisar_resultado": Step("medico", "DiagnosticResult", "publicado", "revisado", "Revisar resultado"),
    "recetar": Step("medico", "DiagnosticResult", "revisado", "revisado", "Firmar receta ficticia"),
    "cerrar_agenda": Step("medico", "PrivateAgenda", "disponible", "bloqueada", "Bloquear agenda privada"),
    "abrir_agenda": Step("medico", "PrivateAgenda", "bloqueada", "disponible", "Liberar agenda privada"),
    "congestion": Step("direccion", "Camera", "activa", "activa", "Simular congestión"),
    "reset": Step("direccion", "Scenario", None, None, "Restablecer ensayo"),
}

def allowed(role, step, obj):
    if step.role == "diagnostico":
        return role == obj["attributes"].get("department")
    return step.role == role

def actions(role, obj):
    return [{"command": key, "label": step.label} for key, step in STEPS.items()
            if step.kind == obj["type"] and step.before == obj["state"].get("status") and allowed(role, step, obj)]

def execute(db, principal, role, command, key, request_id, generation, option):
    actor = principal.actor
    step = STEPS.get(command)
    if step is None:
        raise HTTPException(404, "Operación desconocida")
    obj = require_status(db, key, step.before)
    attrs = obj["attributes"]
    if obj["type"] != step.kind or not allowed(role, step, obj):
        raise HTTPException(403, "Operación fuera de su ámbito")
    if attrs.get("generation", generation) != generation:
        raise HTTPException(409, "La presentación fue restablecida")
    if role == "paciente" and attrs.get("patient", actor) != actor:
        raise HTTPException(403, "Cita no autorizada")
    if role == "medico" and attrs.get("doctor", actor) != actor:
        raise HTTPException(403, "Caso no autorizado")

    def add(kind, name, status, suffix="", **fields):
        item = entry(f"{request_id.hex}{suffix}", kind, name, status, generation=generation, **fields)
        publish(db, [item], actor)
        return item

    if command == "reset":
        publish(db, clinic_seed(), actor)
        update(db, "demo", actor, generation=request_id.hex)
        add("Shift", "Turno enfermería demo", "programado", unit="enfermeria", parent="sala")
        return
    if command == "reservar":
        add("Appointment", "Consulta · " + DOCTORS[attrs["doctor"]][0], "reservada",
            patient=actor, doctor=attrs["doctor"], slot=key, parent="consulta")
    if command == "pagar":
        payment = confirm_payment(db, obj, request_id)
        add("LedgerEntry", "Ingreso · consulta simulada", "registrado", **payment,
            classification="ingreso", patient=actor, origin=key, cost_center="consultorios")
        add("Reminder", "Recordatorio · consulta a las 09:30", "programado", "-recordatorio",
            patient=actor, appointment=key, parent="consulta")
    if command == "llegada":
        for reminder in rows(db, "Reminder"):
            if reminder["attributes"].get("appointment") == key:
                update(db, reminder["key"], actor, status="completado")
    if command in {"pagar", "llegada"}:
        item = entry(key, obj["type"], attrs["name"], step.after,
                     **{field: attrs[field] for field in ("patient", "doctor", "generation")}, institution=CLINIC)
        send(db, actor, CLINIC, attrs["doctor"], "Appointment", item, generation)
    if command in {"orden_lab", "orden_imagen"}:
        department = "laboratorio" if command == "orden_lab" else "imagenologia"
        item = add("DiagnosticOrder", f"Orden de {department} · ficticia", "solicitada",
                   patient=attrs["patient"], doctor=actor, encounter=key, department=department)
        send(db, actor, actor, CLINIC, "DiagnosticOrder", item, generation)
    if command == "publicar_resultado":
        item = add("DiagnosticResult", "Resultado ficticio autorizado", "publicado", patient=attrs["patient"],
                   doctor=attrs["doctor"], order=key, encounter=attrs["encounter"], department=attrs["department"],
                   summary="Estudio de demostración completado. Sin valor clínico.")
        send(db, actor, CLINIC, attrs["doctor"], "DiagnosticResult", item, generation)
    if command == "recetar":
        if any(e["attributes"].get("result") == key for e in rows(db, "Prescription")):
            raise HTTPException(409, "Ya existe una receta para este resultado")
        item = add("Prescription", "Receta ficticia · suministro demo", "prescrita", patient=attrs["patient"],
                   doctor=actor, encounter=attrs["encounter"], result=key)
        send(db, actor, actor, CLINIC, "Prescription", item, generation)
    if command == "dispensar":
        stock = read(db, "stock")["state"]["quantity"]
        if stock < 1:
            raise HTTPException(409, "Farmacia sin existencias")
        update(db, "stock", actor, quantity=stock - 1)
        add("StockMovement", "Salida por dispensación", "registrado", amount=-1, origin=key)
    if command == "ingreso":
        add("Admission", "Estancia sintética", "activa", bed=key, patient="ana", parent=attrs["parent"])
        add("NursingTask", "Control de ingreso", "pendiente", "-ronda", bed=key)
    if command in {"ronda", "alta", "inspeccionar"}:
        kind = {"ronda": "NursingTask", "alta": "Admission", "inspeccionar": "CleaningTask"}[command]
        for record in rows(db, kind):
            if record["attributes"].get("bed") == key and record["attributes"].get("generation") == generation:
                update(db, record["key"], actor, status="cerrada")
    if command == "alta":
        add("CleaningTask", "Limpieza posterior al alta", "pendiente", bed=key, parent=attrs["parent"])
    if command == "solicitar_cirugia":
        if any(e["attributes"].get("encounter") == key for e in rows(db, "SurgeryRequest")):
            raise HTTPException(409, "La consulta ya tiene una solicitud quirúrgica")
        item = add("SurgeryRequest", "Cirugía programada · caso ficticio", "solicitada",
                   patient=attrs["patient"], doctor=actor, encounter=key, compatibility="general", window="09:30–10:30")
        send(db, actor, actor, CLINIC, "SurgeryRequest", item, generation)

    schedule_actions = {"programar", "asignar_equipo", "preparar", "iniciar_cirugia", "terminar_cirugia"}
    if command in schedule_actions:
        room_key = option if command == "programar" else obj["state"].get("room")
        room = read(db, room_key or "")
        if room["type"] != "OperatingRoom" or room["attributes"]["compatibility"] != attrs["compatibility"]:
            raise HTTPException(409, "Quirófano incompatible")
        if room["attributes"]["window"] != attrs["window"]:
            raise HTTPException(409, "La franja solicitada no está disponible")
        if command == "programar":
            require_status(db, room_key, "disponible")
            update(db, room_key, actor, status="reservado")
            updated = entry(key, obj["type"], attrs["name"], step.after, parent=room_key)
            publish(db, [updated], actor)
            update(db, key, actor, room=room_key, window=attrs["window"])
        if command == "asignar_equipo":
            require_status(db, "equipoqx", "disponible")
            update(db, "equipoqx", actor, status="asignado")
            update(db, key, actor, team="Equipo quirúrgico de turno", kit="kit")
        if command == "preparar":
            require_status(db, "monitor", "operativo")
            require_status(db, "kit", "estéril")
        if command == "iniciar_cirugia":
            require_status(db, room_key, "reservado")
            update(db, room_key, actor, status="ocupado")
        if command == "terminar_cirugia":
            update(db, room_key, actor, status="por limpiar")
            update(db, "equipoqx", actor, status="disponible")
            update(db, "kit", actor, status="pendiente")
            add("CleaningTask", "Limpieza de quirófano", "pendiente", parent=room_key)
        published = read(db, key)
        item = entry(key, obj["type"], attrs["name"], step.after,
                     **{field: attrs[field] for field in ("patient", "doctor", "encounter", "generation", "compatibility", "window")})
        item["state"].update(room=room["attributes"]["name"], **{field: published["state"][field]
                             for field in ("team", "kit") if field in published["state"]})
        send(db, actor, CLINIC, attrs["doctor"], "SurgeryRequest", item, generation)

    if command == "limpiar_quirofano":
        for task in rows(db, "CleaningTask"):
            if task["attributes"].get("parent") == key and task["attributes"].get("generation") == generation:
                update(db, task["key"], actor, status="cerrada")
    if command == "falla":
        add("WorkOrder", "Orden de reparación · monitor", "abierta", equipment=key, parent=attrs["parent"])
        for request in rows(db, "SurgeryRequest"):
            if request["attributes"].get("generation") == generation and request["state"]["status"] == "preparada":
                update(db, request["key"], actor, status="equipo asignado")
    if command == "validar":
        update(db, attrs["equipment"], actor, status="operativo")
    if command == "reponer":
        if obj["state"]["quantity"] >= attrs["minimum"]:
            raise HTTPException(409, "El inventario aún supera el umbral de reposición")
        add("Purchase", "Reposición · proveedor ficticio", "solicitada", quantity=8,
            vendor="Suministros Demo", cost_center="farmacia")
    if command == "recibir_compra":
        update(db, "stock", actor, warehouse=read(db, "stock")["state"]["warehouse"] + attrs["quantity"])
        add("LedgerEntry", "Egreso · compra de materiales", "registrado", amount=24, currency="USD",
            classification="egreso", origin=key, cost_center=attrs["cost_center"])
    if command == "distribuir":
        stock = read(db, "stock")["state"]
        update(db, "stock", actor, warehouse=stock["warehouse"] - attrs["quantity"],
               quantity=stock["quantity"] + attrs["quantity"], status="abierto")
        add("StockMovement", "Traslado de bodega a farmacia", "registrado", amount=attrs["quantity"], origin=key)
    if command == "congestion":
        if any(e["state"]["status"] != "resuelto" and e["attributes"].get("generation") == generation
               for e in rows(db, "Incident")):
            raise HTTPException(409, "La zona ya tiene una incidencia activa")
        add("Observation", "Aforo sintético confirmado", "confirmada", count=27, threshold=18, flow=11,
            source=key, parent="entrada", samples=[8, 17, 24, 27], simulator=True)
        add("Incident", "Congestión en sala de espera", "abierto", "-incident", parent="entrada",
            source=key, observation=request_id.hex)
    if command == "resolver":
        add("Intervention", "Flujo redirigido al acceso alterno", "registrada", incident=key, parent="entrada")
    if step.before != step.after:
        update(db, key, actor, status=step.after)
