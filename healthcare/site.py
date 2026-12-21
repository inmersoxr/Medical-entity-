"""Campus registration from the supplied schematic. Coordinates are approximate."""

PLAN_ORIGIN = (730, 395)
PIXELS_PER_METER = 5.54
TOPOLOGY_REVISION = 2


def meters(point):
    """Convert the north-up schematic to local east/north metric axes."""
    return ((point[0] - PLAN_ORIGIN[0]) / PIXELS_PER_METER,
            (PLAN_ORIGIN[1] - point[1]) / PIXELS_PER_METER)


SITE_BOUNDARY = [(602, 62), (1011, 132), (917, 673), (883, 700), (773, 708),
                 (674, 676), (625, 620), (555, 588), (454, 536), (499, 404)]

# The campus drawing provides relative placement. Floor schedules are per tower.
TOWERS = {
    1: {
        "roman": "I",
        "access": "Av. Paucarbamba, redondel José Peralta",
        "outline": [(780, 350), (916, 355), (913, 384), (930, 385), (923, 451), (912, 456),
                    (890, 574), (876, 578), (865, 624), (699, 596), (711, 541), (728, 545), (745, 478), (752, 466)],
        "heights": [4.0, 3.65, 3.55, 3.55, 3.55],
        "basements": [],
        "summary": "Edificio esquinero de hormigón prefabricado, cuerpos escalonados y prisma central oscuro."
    },
    2: {
        "roman": "II",
        "access": "Av. Manuel J. Calle, conexión por el patio",
        "outline": [(612, 82), (687, 94), (696, 70), (776, 83), (765, 115), (829, 130),
                    (812, 198), (741, 186), (696, 317), (669, 314), (660, 338), (553, 320),
                    (562, 288), (592, 296), (603, 264), (560, 251)],
        "heights": [3.85, 3.35, 3.35, 3.25, 3.25, 3.2, 3.2],
        "basements": [3.25],
        "plotAreaM2": 829.50,
        "registeredBuiltAreaM2": 1864.75,
        "summary": "Fachada blanca y núcleo vertical curvo acristalado."
    },
    3: {
        "roman": "III",
        "access": "Paucarbamba y plaza interna",
        "outline": [(550, 326), (668, 350), (644, 499), (625, 502), (607, 579),
                    (545, 562), (549, 543), (502, 534), (510, 519), (491, 511)],
        "heights": [4.25, 3.6, 3.6, 3.6, 3.6, 3.6, 3.6],
        "basements": [3.45, 3.25, 3.2],
        "summary": "Torre de ampliación con machones de ladrillo, vanos verticales, jardineras y terraza."
    },
    4: {
        "roman": "IV",
        "access": "Av. Manuel J. Calle y plaza interna",
        "outline": [(839, 121), (982, 145), (949, 330), (826, 312), (832, 281),
                    (807, 275), (817, 235), (826, 230)],
        "heights": [4.1, 3.45, 3.45, 3.35, 3.35, 3.2, 3.05],
        "basements": [3.45, 3.25, 3.2],
        "summary": "Torre posterior de ladrillo, paños horizontales, brise-soleil y retranqueo superior."
    }
}

SITE_FEATURES = [
    ("acceso-paucarbamba", "Acceso público · Av. Paucarbamba", (641, 602), "Pacientes y público"),
    ("acceso-manuel", "Acceso secundario · Av. Manuel J. Calle", (971, 355), "Operaciones y servicios"),
    ("plaza-central", "Plaza central de conexión", (721, 371), "Circulación y áreas verdes"),
    ("pasarela-i-iii", "Conexión cubierta · I–III", (673, 507), "Vínculo de circulación"),
    ("pasarela-ii-iv", "Conexión cubierta · II–IV", (781, 171), "Vínculo de circulación"),
    ("pasarela-ii-i", "Circulación interna · II–I", (746, 331), "Ruta a través del patio"),
    ("redondel", "Redondel José Peralta", (579, 790), "Referencia urbana"),
]

EXPANSION = {
    "inaugurationDate": "2026-11-25",
    "builtAreaM2": 16000,
    "consultorios": 122,
    "habitaciones": 24,
    "cuidadosIntermedios": 4,
    "ascensores": 4,
    "parqueaderos": 156,
    "cargadoresVE": 4,
    "areasVerdesM2": 2905,
}
