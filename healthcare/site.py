"""Campus registration from the supplied schematic. Coordinates are approximate."""

PLAN_ORIGIN = (730, 395)
PIXELS_PER_METER = 5.54
TOPOLOGY_REVISION = 4


def meters(point):
    """Convert the north-up schematic to local east/north metric axes."""
    return ((point[0] - PLAN_ORIGIN[0]) / PIXELS_PER_METER,
            (PLAN_ORIGIN[1] - point[1]) / PIXELS_PER_METER)


SITE_BOUNDARY = [(594, -156), (808, -133), (853, 66), (1011, 132), (917, 673),
                 (883, 700), (773, 708), (674, 676), (625, 620), (555, 588), (454, 536),
                 (499, 404), (520, 225), (534, 122), (555, -68)]
TOWER_II_OFFSET = (-26, -210)


def rear_tower(points):
    dx,dy = TOWER_II_OFFSET
    return [(x+dx,y+dy) for x,y in points]


# The campus drawing provides relative placement. Floor schedules are per tower.
TOWERS = {
    1: {
        "roman": "I",
        "access": "José Peralta 1-104 y Av. Paucarbamba",
        "outline": [(780, 350), (916, 355), (913, 384), (930, 385), (923, 451), (912, 456),
                    (890, 574), (876, 578), (865, 624), (699, 596), (711, 541), (728, 545), (745, 478), (752, 466)],
        "heights": [4.0, 3.65, 3.55, 3.55, 3.55],
        "basements": [],
        "summary": "Edificio esquinero de hormigón prefabricado, cuerpos escalonados y prisma central oscuro."
    },
    2: {
        "roman": "II",
        "access": "Manuel J. Calle 1-104 y Av. Paucarbamba · acceso propio por la calle posterior",
        "outline": rear_tower([(612, 82), (687, 94), (696, 70), (776, 83), (765, 115), (829, 130),
                               (812, 198), (741, 186), (696, 317), (669, 314), (660, 338), (553, 320),
                               (562, 288), (592, 296), (603, 264), (560, 251)]),
        "heights": [3.85, 3.35, 3.35, 3.25, 3.25, 3.2, 3.2],
        "basements": [3.25],
        "plotAreaM2": 829.50,
        "registeredBuiltAreaM2": 1864.75,
        "summary": "Edificio al fondo de la manzana, con fachada blanca, núcleo curvo y conexión por el patio longitudinal."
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
    ("acceso-paucarbamba", "Acceso público · Av. Paucarbamba", (641, 602), "José Peralta 1-104 y av. Paucarbamba. Acceso público del conjunto.", ("torre1","torre3")),
    ("acceso-manuel", "Acceso lateral · operaciones", (971, 355), "Punto de servicios según el croquis, sin asignar una dirección pública.", ("torre4","plaza-central")),
    ("acceso-torre-ii", "Acceso Torre II · Manuel J. Calle", (666, -147), "Manuel J. Calle 1-104 y av. Paucarbamba. Entrada independiente al otro extremo de la manzana.", ("torre2",)),
    ("plaza-central", "Plaza central de conexión", (721, 371), "Circulación y áreas verdes", ("torre1","torre3","torre4","patio-longitudinal")),
    ("patio-longitudinal", "Patio longitudinal · enlace con Torre II", (674, 221), "Conexión interior común. La demarcación de estacionamiento en superficie es indicativa.", ("plaza-central","torre2","torre3","torre4")),
    ("pasarela-i-iii", "Conexión cubierta · I–III", (673, 507), "Vínculo de circulación", ("torre1","torre3")),
    ("pasarela-ii-iv", "Recorrido interno · II–IV", (755, 154), "Conexión por el patio longitudinal", ("torre2","patio-longitudinal","torre4")),
    ("pasarela-ii-i", "Recorrido interno · II–I", (738, 332), "Ruta desde la plaza por el patio longitudinal", ("torre2","patio-longitudinal","plaza-central","torre1")),
    ("redondel", "Redondel José Peralta", (579, 790), "Referencia urbana", ()),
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
