from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio_checks import StudioChecks

review = StudioChecks('diagnostico', 'p3-0', ())
review.vertical('Llegada a diagnóstico',4.39,20,12.52)
review.turn('Patio de maniobra desde recepción',4.39,12.52)
review.horizontal('Distribuidor de modalidades',12.52,4.39,21.65)
for x in (6.67,14.87,21.65):
    review.turn('Giro desde el distribuidor',x,12.52)
    review.vertical('Acceso controlado a modalidad',x,12.52,5.56)
print('Área diagnóstica y equipo vinculados. Continuidad de los tres accesos técnicos comprobada.')
