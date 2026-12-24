from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio_checks import StudioChecks

review = StudioChecks('laboratorio-t3', 'p3-0', ())
review.vertical('Ingreso desde recepción',4.28,17,8.08,margin=.20)
review.horizontal('Corredor interno para bandejas',8.08,4.28,23.90,margin=.20)
for x in (3.94,11.51,18.86,24.14):
    review.vertical('Acceso analítico',x,8.08,4.71,margin=.20)
for v in (11.46,14.51):
    review.horizontal('Ingreso desde espera a extracción',v,6.42,7.99,margin=.18)
review.vertical('Recepción de muestras',15.71,8.08,11.42,margin=.20)
review.vertical('Área de lavado',22.33,8.08,12.91,margin=.20)
print('Anclas de Laboratorio y flujo de clasificación, análisis y lavado comprobados.')
