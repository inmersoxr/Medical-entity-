"""Representative fit-out using the existing surveyed floor identifiers."""

# Spaces tied to the Ana circuit retain their existing IDs and floor assignments.
ADDITIONAL_ROOMS = [
    (1, 0, "admisiones-pb", "Admisiones y registro", "admisiones", "reception"),
    (1, 0, "emergencias-pb", "Triaje y emergencias", "enfermeria", "emergency"),
    (1, 2, "estacion-enfermeria-t1", "Estación de enfermería · Torre I", "enfermeria", "nursing"),
    (1, 4, "recuperacion-t1", "Recuperación posoperatoria", "enfermeria", "ward"),
    (2, 0, "vestibulo-t2", "Vestíbulo de Torre II", "recepcion", "reception"),
    (2, 0, "farmacia-t2", "Farmacia · Torre II", "farmacia", "pharmacy"),
    (3, 0, "laboratorio-t3", "Laboratorio clínico", "laboratorio", "lab"),
    (3, 1, "preanestesia-t3", "Preanestesia y transferencia", "anestesia", "icu"),
    (3, 1, "preparacion-t3", "Preparación de instrumental", "esterilizacion", "sterile"),
    (3, 1, "apoyo-qx-t3", "Almacén quirúrgico y trabajo limpio", "logistica", "logistics"),
    (3, 1, "esterilizacion-t3", "Central de esterilización", "esterilizacion", "sterile"),
    (3, 1, "vestibulo-ascensores-t3", "Vestíbulo de ascensores · Torre III", "recepcion", "lift"),
    (4, 0, "recepcion-t4", "Recepción y cafetería", "recepcion", "reception"),
    (4, 1, "almacen-t4", "Almacenamiento y logística", "logistica", "logistics"),
    (4, 3, "estacion-enfermeria-t4", "Estación de enfermería · Torre IV", "enfermeria", "nursing"),
    (4, 5, "bloque-quirurgico-t4", "Bloque quirúrgico · Torre IV", "quirofano", "theatre"),
    (4, 6, "intermedios-t4", "Vigilancia intermedia · Torre IV", "enfermeria", "icu"),
    (4, "azotea", "cafeteria-panoramica", "Cafetería panorámica", "direccion", "cafe"),
    (2, -1, "seguridad-t2", "Centro de monitoreo", "seguridad", "office"),
]

TYPES = {
    "entrada": "reception", "consulta": "consulting", "consulta2": "consulting",
    "consulta-304": "consulting", "consultorio-301": "consulting",
    "consultorio-302": "consulting", "espera-3-torre-ii": "reception",
    "sala": "nursing", "habitacion2": "ward", "urgencias": "emergency", "uci": "icu",
    "cirugia": "theatre", "diagnostico": "imaging", "farmacia": "pharmacy",
    "gestion": "office", "consultorios-ampliacion": "consulting",
    "habitaciones-ampliacion": "ward", "intermedios": "icu", "locales": "reception",
    "tecnica-t2": "logistics", "cafeteria": "cafe", "auditorio": "auditorium"
}

OFFICE_FLOORS = [
    (1, 1, 16), (1, 2, 17), (1, 3, 16), (1, 4, 13),
    (2, 1, 1), (2, 2, 5), (2, 3, 2), (2, 4, 5), (2, 5, 5), (2, 6, 6),
    (3, 2, 12), (3, 3, 9), (3, 4, 9), (3, 5, 9), (3, 6, 10),
    (4, 2, 15), (4, 3, 9), (4, 4, 1)
]
WARD_FLOORS = [(1, 3, 4), (1, 4, 3), (3, 4, 5), (4, 3, 7), (4, 4, 6), (4, 6, 6)]


def room_specs(legacy):
    base = [(tower, floor, key, name, unit, TYPES.get(key, "parking"))
            for tower, floor, key, name, unit in legacy]
    wards = [(tower, floor, f"habitacion-demo-{tower}-{floor}-{slot}",
              f"Habitación {floor}{slot:02d} · Torre {['I','II','III','IV'][tower-1]}",
              "enfermeria", "ward")
             for tower, floor, count in WARD_FLOORS for slot in range(1, count + 1)]
    return base + ADDITIONAL_ROOMS + wards


def fit_out(entry):
    items = []
    office_id = 0
    for tower, floor, count in OFFICE_FLOORS:
        for index in range(1, count + 1):
            office_id += 1
            items.append(entry(f"consultorio-demo-{office_id}", "ConsultingOffice",
                               f"Consultorio {floor}{index:02d} · Torre {['I','II','III','IV'][tower-1]}",
                               "disponible", parent=f"p{tower}-{floor}", unit="medico",
                               layout="consulting", representative=True, synthetic=True))
    ward_ids = [f"habitacion-demo-{tower}-{floor}-{slot}"
                for tower, floor, count in WARD_FLOORS for slot in range(1, count + 1)]
    for index in range(6, 129):
        items.append(entry(f"cama-demo-{index}", "Bed", f"Cama de simulación {index}",
                           "ocupada" if index % 7 == 0 else "disponible",
                           parent=ward_ids[(index - 6) // 4], representative=True))
    for index in range(3, 9):
        items.append(entry(f"qx-demo-{index}", "OperatingRoom", f"Quirófano {index:02d}", "disponible",
                           parent="bloque-quirurgico-t4", compatibility="procedimiento menor",
                           window="12:00–13:30", representative=True))
    for tower in (3, 4):
        for number in (1, 2):
            items.append(entry(f"ascensor-t{tower}-{number}", "Elevator",
                               f"Ascensor {number} · Torre {['I','II','III','IV'][tower-1]}",
                               "operativo", parent=f"p{tower}-0", unit="mantenimiento", representative=True))
    for number, purpose in enumerate(("Valoración","Atención","Observación"),1):
        items.append(entry(f"box-urg-{number}","EmergencyBox",f"Box {number:02d} · {purpose}",
                           "disponible",parent="emergencias-pb",representative=True))
    items.extend([
        entry("camara-ascensores", "Camera", "Cámara de vestíbulo de ascensores", "activa",
              parent="vestibulo-ascensores-t3", capture="ascensores", baseline=1,
              pose={"position": [1, 2.55, 1.4], "yaw": 52, "pitch": -26, "fov": 74, "range": 9}),
        entry("camara-estacionamiento", "Camera", "Cámara de estacionamiento S1", "activa",
              parent="parqueo-b1", capture="estacionamiento", baseline=0,
              pose={"position": [1.2, 2.4, 2], "yaw": -20, "pitch": -25, "fov": 86, "range": 13}),
        entry("camara-acceso", "Camera", "Cámara de acceso público", "activa",
              parent="admisiones-pb", capture="acceso", baseline=0,
              pose={"position": [1.3, 2.52, .9], "yaw": 25, "pitch": -24, "fov": 81, "range": 11}),
        entry("camara-enfermeria", "Camera", "Cámara de circulación de enfermería", "activa",
              parent="estacion-enfermeria-t4", capture="enfermeria", baseline=0,
              pose={"position": [1, 2.51, 1], "yaw": 33, "pitch": -26, "fov": 72, "range": 9}),
        entry("camilla-triaje", "Equipment", "Camilla de triaje", "operativo",
              parent="emergencias-pb", department="enfermeria", representative=True),
        entry("analizador-lab", "Equipment", "Analizador de muestras", "operativo",
              parent="laboratorio-t3", department="laboratorio", representative=True)
    ])
    assert office_id == 160
    return items
