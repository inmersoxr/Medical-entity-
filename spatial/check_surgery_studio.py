from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio_checks import StudioChecks

review = StudioChecks('cirugia', 'p3-1', ('qx2',))
review.vertical('Entrada controlada',21.38,23,13.73)
review.turn('Giro hacia quirófanos',21.38,13.73)
review.horizontal('Corredor aséptico',13.73,4.54,21.38)
for x in (4.54,13.54):
    review.turn('Transferencia a quirófano',x,13.73)
    review.vertical('Paso hasta mesa',x,13.73,9.18)
    review.turn('Transferencia a pre y postoperatorio',x,13.73)
    review.vertical('Paso hasta sala asistencial',x,13.73,18.48)
for x in (4.54,13.54):
    for side in (-1,1):
        review.clear('Superficie de trabajo junto a la mesa',x+side*1.13,7.11,.78,1.42)
for x in (2.02,11.02):
    review.vertical('Umbral de retorno de instrumental',x,1.53,4.13,margin=.30)
review.horizontal('Retorno hasta recepción de instrumental',1.53,2.02,19.65,margin=.30)
print('Accesos, rutas de traslado y retorno de instrumental comprobados. Seis anclajes de Entity.')
