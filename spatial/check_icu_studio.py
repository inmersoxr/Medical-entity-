from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio_checks import StudioChecks

review = StudioChecks('uci', 'p2-2', ())
review.vertical('Ingreso controlado',3.48,16,8.61)
review.turn('Giro en acceso',3.48,8.61)
review.horizontal('Galería de UCI',8.61,3.48,18.39)
for x in (4.57,11.37,18.17):
    review.turn('Giro a box',x,8.61)
    review.vertical('Entrada de camilla',x,8.61,5.09)
for x in (3.17,9.97,16.77):
    review.clear('Puesto lateral izquierdo',x-.98,3.04,.72,1.20)
    review.clear('Puesto lateral derecho',x+.98,3.04,.72,1.20)
review.vertical('Acceso a antesala',22.13,8.8,5.25,margin=.18)
review.horizontal('Paso al aislamiento',5.22,18.9,22.13,margin=.18)
print('Anclas de la UCI, acceso de camillas, puestos laterales y antesala comprobados.')
