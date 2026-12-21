"""Santa Ana synthetic topology and seed. Space keys are stable across rehearsals."""

CLINIC = "santaana"
DOCTORS = {"vega": ("Dra. Elena Vega", "Medicina interna"), "mora": ("Dr. Mateo Mora", "Traumatología")}
ROLES = ("direccion", "recepcion", "enfermeria", "quirofano", "laboratorio", "imagenologia",
         "farmacia", "esterilizacion", "limpieza", "mantenimiento", "seguridad",
         "abastecimiento", "finanzas", "personal", "calidad", "paciente", "medico")

ROOMS = [
    (1, 0, "entrada", "Recepción y acceso", "recepcion"),
    (1, 1, "consulta", "Consultorios", "medico"),
    (1, 1, "consulta2", "Consultorio 102", "medico"),
    (2, 1, "sala", "Hospitalización y enfermería", "enfermeria"),
    (2, 1, "habitacion2", "Habitación 204", "enfermeria"),
    (2, 0, "urgencias", "Emergencias", "enfermeria"),
    (2, 2, "uci", "Cuidados intensivos", "enfermeria"),
    (3, 1, "cirugia", "Quirófanos y esterilización", "quirofano"),
    (3, 0, "diagnostico", "Laboratorio e imagenología", "laboratorio"),
    (4, 0, "farmacia", "Farmacia y bodega", "farmacia"),
    (4, 1, "gestion", "Dirección y área técnica", "direccion"),
]

def entry(key, kind, name, status=None, **attrs):
    item = {"namespace": "healthcare", "key": key, "type": kind, "attributes": {"name": name, **attrs}}
    if status:
        item["state"] = {"status": status}
    return item

def topology():
    items = [entry("campus", "Campus", "Clínica Santa Ana")]
    for tower, levels in enumerate((4, 5, 4, 5), 1):
        items.append(entry(f"torre{tower}", "Tower", f"Torre {tower}", parent="campus", levels=levels))
        for floor in range(levels):
            items.append(entry(f"p{tower}-{floor}", "Floor", f"Piso {floor}", parent=f"torre{tower}"))
    items.extend(entry(key, "Room", name, parent=f"p{tower}-{floor}", unit=unit)
                 for tower, floor, key, name, unit in ROOMS)
    items.extend([
        entry("cama01", "Bed", "Cama H-01", "disponible", parent="sala"),
        entry("cama02", "Bed", "Cama H-02", "ocupada", parent="sala"),
        entry("cama03", "Bed", "Cama UCI-01", "disponible", parent="uci"),
        entry("cama04", "Bed", "Cama H-03", "disponible", parent="habitacion2"),
        entry("cama05", "Bed", "Cama H-04", "disponible", parent="sala"),
        entry("qx1", "OperatingRoom", "Quirófano 01", "ocupado", parent="cirugia", compatibility="general", window="09:30–10:30"),
        entry("qx2", "OperatingRoom", "Quirófano 02", "disponible", parent="cirugia", compatibility="general", window="09:30–10:30"),
        entry("monitor", "Equipment", "Monitor biomédico", "operativo", parent="qx2"),
        entry("imagen", "Equipment", "Equipo de estudios de imagen", "operativo", parent="diagnostico", department="imagenologia"),
        entry("infusion", "Equipment", "Bomba de infusión B-04", "operativo", parent="habitacion2"),
        entry("camara", "Camera", "Cámara de sala de espera", "activa", parent="entrada",
              pose={"position": [2, 3, 1], "yaw": 40, "pitch": -17, "fov": 65, "range": 10}),
        entry("camaraqx", "Camera", "Cámara de pasillo quirúrgico", "activa", parent="cirugia", baseline=6,
              pose={"position": [2, 3, 1], "yaw": 65, "pitch": -18, "fov": 55, "range": 9}),
        entry("sensor", "Sensor", "Contador de paso", "activo", parent="entrada",
              pose={"position": [2, 2, 1], "yaw": 0, "pitch": 0, "fov": 90, "range": 6}),
        entry("sensorfarm", "Sensor", "Aforo de farmacia", "activo", parent="farmacia", baseline=9,
              pose={"position": [2, 2, 1], "yaw": -20, "pitch": 0, "fov": 95, "range": 6}),
    ])
    return items

def clinic_seed():
    items = topology() + [
        entry("institucion", "Institution", "Clínica Santa Ana", parent="campus"),
        entry("demo", "Scenario", "Escenario de presentación"),
        entry("ana", "Patient", "Ana Torres · paciente ficticia"),
        entry("paciente", "Patient", "Lucía Rivera · paciente ficticia"),
        entry("ocupacionqx", "SurgerySchedule", "Cirugía ya programada · 09:30–10:30", "en curso", parent="qx1"),
        entry("kit", "SterileKit", "Kit estéril QX-02", "pendiente", parent="cirugia"),
        entry("equipoqx", "SurgicalTeam", "Equipo quirúrgico de turno", "disponible", parent="unidad-quirofano", window="09:30–10:30"),
        entry("stock", "Inventory", "Suministro de farmacia", "abierto", parent="farmacia", minimum=3),
    ]
    items[-1]["state"].update(quantity=3, warehouse=0)
    for role in ROLES:
        items.append(entry(f"unidad-{role}", "OrganizationUnit", role.capitalize(), parent="institucion"))
    for key, (name, specialty) in DOCTORS.items():
        items += [entry(f"prof-{key}", "ProfessionalReference", name, specialty=specialty, world=key, parent="consulta"),
                  entry(f"grant-{key}", "WorldGrant", f"Intercambio asistencial con {name}", "activo", peer=key),
                  entry(f"franja-{key}", "Slot", "09:30 · Consultorios", "disponible", doctor=key, parent="consulta")]
    return items

def doctor_seed(key):
    name, specialty = DOCTORS[key]
    return [
        entry("profesional", "Professional", name, specialty=specialty),
        entry("grant-santaana", "WorldGrant", "Conexión Clínica Santa Ana", "activo", peer=CLINIC),
        entry("agenda", "PrivateAgenda", "Consulta independiente · 16:00", "disponible", parent="profesional"),
    ]
