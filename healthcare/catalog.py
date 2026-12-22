"""Santa Ana synthetic topology and seed. Space keys are stable across rehearsals."""

from .interiors import fit_out, room_specs
from .site import EXPANSION, SITE_FEATURES, TOWERS

CLINIC = "santaana"
DOCTORS = {"vega": ("Dra. Elena Vega", "Medicina interna"), "mora": ("Dr. Mateo Mora", "Traumatología")}
ROLES = ("direccion", "recepcion", "enfermeria", "quirofano", "laboratorio", "imagenologia",
         "farmacia", "esterilizacion", "limpieza", "mantenimiento", "seguridad",
         "abastecimiento", "finanzas", "personal", "calidad", "paciente", "medico")

LEGACY_ROOMS = [
    (1, 0, "entrada", "Recepción y acceso", "recepcion"),
    (1, 1, "consulta", "Consultorios", "medico"),
    (1, 1, "consulta2", "Consultorio 102", "medico"),
    (1, 3, "consulta-304", "Consultorio 304 · Torre I", "medico"),
    (2, 1, "sala", "Hospitalización y enfermería", "enfermeria"),
    (2, 1, "habitacion2", "Habitación 204", "enfermeria"),
    (2, 0, "urgencias", "Emergencias", "enfermeria"),
    (2, 2, "uci", "Cuidados intensivos", "enfermeria"),
    (2, 3, "consultorio-301", "Consultorio 301 · referencia documental", "medico"),
    (2, 3, "consultorio-302", "Consultorio 302 · referencia documental", "medico"),
    (2, 3, "espera-3-torre-ii", "Sala de espera · referencia documental", "recepcion"),
    (3, 1, "cirugia", "Quirófanos y esterilización", "quirofano"),
    (3, 0, "diagnostico", "Laboratorio e imagenología", "laboratorio"),
    (4, 0, "farmacia", "Farmacia y bodega", "farmacia"),
    (4, 1, "gestion", "Dirección y área técnica", "direccion"),
    (3, 2, "consultorios-ampliacion", "Consultorios de ampliación", "medico"),
    (3, 4, "habitaciones-ampliacion", "Habitaciones de ampliación", "enfermeria"),
    (3, 3, "intermedios", "Cuidados intermedios", "enfermeria"),
    (3, 0, "locales", "Locales comerciales de la plaza", "direccion"),
    (3, -1, "parqueo-b1", "Parqueadero automatizado · S1", "logistica"),
    (3, -2, "parqueo-b2", "Parqueadero automatizado · S2", "logistica"),
    (3, -3, "parqueo-b3", "Parqueadero automatizado · S3", "logistica"),
    (4, -1, "recarga-ve", "Estaciones de carga · S1", "logistica"),
    (4, -2, "servicios-b2", "Servicios de estacionamiento · S2", "logistica"),
    (4, -3, "servicios-b3", "Servicios de estacionamiento · S3", "logistica"),
    (2, -1, "tecnica-t2", "Área técnica · S1", "mantenimiento"),
    (3, "azotea", "cafeteria", "Cafetería y terraza ajardinada", "direccion"),
    (4, "azotea", "auditorio", "Auditorio y terraza ajardinada", "direccion"),
]

ROOM_SPECS = room_specs(LEGACY_ROOMS)
ROOMS = [record[:5] for record in ROOM_SPECS]

def entry(key, kind, name, status=None, **attrs):
    item = {"namespace": "healthcare", "key": key, "type": kind, "attributes": {"name": name, **attrs}}
    if status:
        item["state"] = {"status": status}
    return item

DOCUMENTED_ROOM_AREAS = {
    "consultorio-301": 35,
    "consultorio-302": 28,
    "espera-3-torre-ii": 57,
}


def topology():
    items = [entry("campus", "Campus", "Clínica Santa Ana", expansion=EXPANSION)]
    for tower, specification in TOWERS.items():
        heights, basements = specification["heights"], specification["basements"]
        metadata = {key: specification[key] for key in ("access", "summary", "plotAreaM2", "registeredBuiltAreaM2")
                    if key in specification}
        items.append(entry(f"torre{tower}", "Tower", f"Torre {specification['roman']}",
                           parent="campus", levels=len(heights), basements=len(basements), **metadata))
        elevation = 0
        for floor, height in enumerate(heights):
            label = "Planta baja" if floor == 0 else f"Piso {floor}"
            items.append(entry(f"p{tower}-{floor}", "Floor", label, parent=f"torre{tower}",
                               elevation=round(elevation, 2), levelIndex=floor))
            elevation += height
        if tower in (3, 4):
            items.append(entry(f"p{tower}-azotea", "Floor", "Azotea", parent=f"torre{tower}",
                               elevation=round(elevation, 2), levelIndex=len(heights), rooftop=True))
        elevation = 0
        for basement, height in enumerate(basements, 1):
            elevation -= height
            items.append(entry(f"p{tower}--{basement}", "Floor", f"Sótano {basement}", parent=f"torre{tower}",
                               elevation=round(elevation, 2), levelIndex=-basement, underground=True))
    items.extend(entry(key, "Room", name, parent=f"p{tower}-{floor}", unit=unit, layout=layout, representative=True,
                       **({"documentedAreaM2": DOCUMENTED_ROOM_AREAS[key]} if key in DOCUMENTED_ROOM_AREAS else {}))
                 for tower, floor, key, name, unit, layout in ROOM_SPECS)
    items.extend(entry(key, "SiteFeature", name, parent="campus", summary=summary, connects=list(connects))
                 for key, name, _, summary, connects in SITE_FEATURES)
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
        entry("camara", "Camera", "Cámara de sala de espera", "activa", parent="entrada", capture="recepcion", baseline=1,
              pose={"position": [2, 3, 1], "yaw": 40, "pitch": -17, "fov": 65, "range": 10}),
        entry("camaraqx", "Camera", "Cámara de pasillo quirúrgico", "activa", parent="cirugia", baseline=1, capture="pasillo",
              pose={"position": [2, 3, 1], "yaw": 65, "pitch": -18, "fov": 55, "range": 9}),
        entry("sensor", "Sensor", "Contador de paso", "activo", parent="entrada",
              pose={"position": [2, 2, 1], "yaw": 0, "pitch": 0, "fov": 90, "range": 6}),
        entry("sensorfarm", "Sensor", "Aforo de farmacia", "activo", parent="farmacia", baseline=9,
              pose={"position": [2, 2, 1], "yaw": -20, "pitch": 0, "fov": 95, "range": 6}),
    ])
    items.extend(fit_out(entry))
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
