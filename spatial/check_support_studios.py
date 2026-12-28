"""Verify the spaces used in the outpatient and surgical workflows."""
from pathlib import Path
import sys

import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio_checks import StudioChecks

service=next(obj['spatialId'] for obj in bpy.context.scene.objects if obj.get('kind')=='Room')
if service=='farmacia':
    check=StudioChecks(service,'p4-0')
    check.vertical('Acceso y espera de dispensación',4.4,11,7.52,margin=.22)
    check.horizontal('Aproximación al mostrador',7.52,2.79,4.4,margin=.22)
    check.vertical('Entrada de personal',11.24,7.66,2.58,margin=.22)
    check.horizontal('Acceso al refrigerador',2.58,11.24,13.42,margin=.22)
elif service=='consulta-304':
    check=StudioChecks(service,'p1-3')
    check.vertical('Umbral del consultorio',4.17,7.30,5.50,margin=.21)
    check.horizontal('Paso a exploración',5.50,4.17,6.35,margin=.20)
    check.clear('Atención junto a la camilla',5.40,2.47,.75,1.3)
elif service=='esterilizacion-t3':
    check=StudioChecks(service,'p3-1')
    for name,x in [('Recepción contaminada',2.35),('Acceso de empaque',10.72),('Despacho estéril',16.13)]:
        check.vertical(name,x,11,9.79,margin=.19)
    check.horizontal('Giro frente al equipo de lavado',5.05,3.10,5.04,margin=.18)
    check.horizontal('Recepción tras lavado',5.05,6.90,8.68,margin=.18)
elif service=='habitacion2':
    check=StudioChecks(service,'p2-1')
    check.vertical('Traslado hasta el pie de cama',3.45,7.20,5.12)
    check.clear('Atención lateral izquierda',2.00,3.23,.78,1.14)
    check.clear('Atención lateral derecha',4.08,3.23,.78,1.14)
    check.horizontal('Acceso a baño',5.20,4.34,6.70,margin=.18)
elif service=='entrada':
    check=StudioChecks(service,'p1-0')
    check.vertical('Eje público de acceso',6.25,11.80,0,margin=.20)
    check.horizontal('Llegada a registro',8.08,6.25,12.70,margin=.22)
elif service=='seguridad-t2':
    check=StudioChecks(service,'p2--1')
    check.vertical('Paso controlado',2.01,8.6,4.58,margin=.19)
    check.horizontal('Paso a respuesta',7.04,6.27,9.23,margin=.19)
elif service=='almacen-t4':
    check=StudioChecks(service,'p4-1')
    check.vertical('Ingreso de suministros',4.95,10.7,6.61,margin=.18)
    check.horizontal('Distribución a consolidación',6.61,4.95,11.76,margin=.18)
    check.vertical('Despacho interno',11.8,6.61,0,margin=.18)
else:
    raise ValueError(service)
print('Anclajes y recorridos comprobados en '+service)
