from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio_checks import StudioChecks

review = StudioChecks('emergencias-pb', 'p1-0', ())
review.vertical('Ingreso de ambulancias',22.68,18,8.9)
review.turn('Giro hacia reanimación',22.68,8.9)
review.horizontal('Galería clínica',8.9,6.68,22.68)
for x,stop,label in [(6.68,5.56,'Observación'),(11.24,5.34,'Box'),(16.72,5.46,'Reanimación')]:
    review.turn(label,x,8.9)
    review.vertical(label,x,8.9,stop)
# Public approach branches left of reception to the clinical circulation.
review.vertical('Umbral peatonal',3.81,18,16.7,margin=.18)
review.horizontal('Distribución de espera',16.63,3.81,6.79,margin=.18)
review.vertical('Paso público a la galería',6.79,16.63,12.13,margin=.18)
print('6 anclajes del catálogo. Pasos y giros de camilla y acceso público comprobados.')
