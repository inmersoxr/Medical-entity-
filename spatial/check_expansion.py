"""Catalogue and circulation checks for the new diagnostic and service scenes."""
from pathlib import Path
import sys
from math import cos, sin

import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio_checks import StudioChecks
from healthcare.site import TOWERS, meters

floor=next(obj for obj in bpy.context.scene.objects if obj.get('kind')=='Floor')
room=next(obj for obj in floor.children if obj.get('kind')=='Room')
key=room['spatialId']
if floor.get('studioIntegrated'):
    check=StudioChecks('p3-0','p3-0',('diagnostico','laboratorio-t3'))
    marks=('diagnostico','laboratorio-t3','ascensor-t3-1','ascensor-t3-2','locales')
    assert all(bpy.context.scene.objects[name].parent==floor for name in marks)
    # Convert the studio slab back to the Tower III model frame and compare every vertex.
    a=floor['studioAngle']
    ox,_,oz=floor['studioOffset']
    reference=[meters(point) for point in TOWERS[3]['outline']]
    cx,cy=[sum(p[i] for p in reference)/len(reference) for i in (0,1)]
    fitted={(x-cx,y-cy) for x,y in reference}
    slab=bpy.context.scene.objects['Losa del nivel existente']
    actual={(ox+v.co.x*cos(a)-v.co.y*sin(a),-oz+v.co.x*sin(a)+v.co.y*cos(a))
            for v in slab.data.vertices}
    for x,y in fitted:
        assert any(abs(ax-x)<.0001 and abs(ay-y)<.0001 for ax,ay in actual),(x,y)
    check.vertical('Galería diagnóstica y ascensores',23.59,11.32,20.66,margin=.2)
    check.horizontal('Ingreso a espera común',20.42,14.96,23.59,margin=.19)
    check.vertical('Ingreso de muestras',14.95,20.42,29.52,margin=.19)
    check.horizontal('Distribución interna de muestras',29.52,7.04,18.72,margin=.19)
    for x in (7.11,12.29,18.70):
        check.vertical('Paso a recinto analítico',x,29.52,31.74,margin=.19)
    for x in (9.83,16.79,23.84):
        check.vertical('Acceso controlado a modalidad',x,11.55,5.53,margin=.21)
elif key=='bloque-quirurgico-t4':
    check=StudioChecks(key,'p4-5')
    check.horizontal('Eje asistencial de camillas',16.02,.85,22.81,margin=.32)
    for x in (3.59,10.77,17.95):
        check.turn('Maniobra en galería',x,16.02)
        check.vertical('Acceso a sala norte',x,16.02,12.00)
        check.vertical('Acceso a sala sur',x,16.02,19.85)
    check.vertical('Tramo hacia PACU',22.76,16.02,2.62,margin=.17)
    check.horizontal('Ingreso en PACU',2.39,21.07,22.76,margin=.20)
elif key in ('cafeteria','cafeteria-panoramica'):
    check=StudioChecks(key,floor['spatialId'])
    check.horizontal('Acceso público y fila',6.55,0,15.22,margin=.19)
    check.vertical('Circulación hacia terraza',10.63,6.5,13.72,margin=.19)
    check.vertical('Recepción de cocina',19.78,0,2.67,margin=.18)
    check.horizontal('Corredor de trabajo de servicio',2.70,6.93,19.78,margin=.19)
elif key=='gestion':
    check=StudioChecks(key,'p4-1')
    check.vertical('Ingreso a Dirección',5.12,12.8,6.35,margin=.18)
    check.horizontal('Distribuidor de reunión',6.36,2.2,14.9,margin=.17)
    check.vertical('Ingreso a sala situacional',13.25,6.36,8.79,margin=.17)
elif key=='auditorio':
    check=StudioChecks(key,'p4-azotea')
    check.vertical('Eje accesible de auditorio',9.35,15.8,4.22,margin=.18)
    check.horizontal('Aproximación a reserva de silla de ruedas',10.98,6.91,11.6,margin=.19)
elif key=='consultorios-ampliacion':
    check=StudioChecks(key,'p3-2')
    check.horizontal('Galería de consulta',7.39,0,20.40,margin=.18)
    for x in (2.90,8.65,14.40,20.15):
        check.vertical('Acceso a consulta',x,7.39,4.66,margin=.16)
    check.vertical('Ingreso a terapia',12.36,7.39,10.37,margin=.19)
elif key=='sala':
    check=StudioChecks(key,'p2-1')
    check.vertical('Ingreso de camillas',3.56,13.9,8.52)
    check.horizontal('Eje frente a las estancias',8.52,3.56,15.5)
    for x in (3.08,9.28,15.48):
        check.turn('Cambio de sentido de camilla',x,8.52)
        check.vertical('Acceso a estancia',x,8.52,5.54)
        check.vertical('Acceso a baño',x+1.94,3.30,1.96,margin=.12)
elif key=='tecnica-t2':
    check=StudioChecks(key,'p2--1')
    check.horizontal('Traslado de equipos',7.80,.25,18.50,margin=.16)
    for x in (2.79,9.19,16.52):
        check.vertical('Acceso a taller',x,7.8,4.72,margin=.18)
    for x in (2.63,10.63,16.48):
        check.vertical('Acceso a almacén',x,7.8,10.29,margin=.18)
else:
    raise ValueError(key)
print('Anclajes, relaciones y recorridos comprobados para '+key)
