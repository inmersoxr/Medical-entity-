"""Verify catalogue hierarchy and swept footprints in the emergency study."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from healthcare.catalog import topology

objects=bpy.context.scene.objects
root=objects['emergencias-pb']
catalogue={item['key']:item for item in topology()}
expected={'p1-0',root['spatialId']} | {
    item['key'] for item in catalogue.values() if item['attributes'].get('parent')==root['spatialId']
}
bound_entities={obj['spatialId']:obj for obj in objects if 'spatialId' in obj}
assert set(bound_entities)==expected
for key,obj in bound_entities.items():
    if obj.parent:
        assert obj.parent['spatialId']==catalogue[key]['attributes']['parent'],key

bounds=[]
# Furniture or walls below head clearance. Glazed doors are modeled open.
for obj in root.children_recursive:
    if obj.type not in ('MESH','CURVE') or obj.name.startswith('Corredera'):
        continue
    corners=[obj.matrix_world@Vector(vertex) for vertex in obj.bound_box]
    rect=[(min(p[i] for p in corners),max(p[i] for p in corners)) for i in range(3)]
    if rect[2][0]<1.95 and rect[2][1]>.016:
        bounds.append((obj,rect))


def clear(label,x,v,width,depth):
    for obj,((x1,x2),(y1,y2),_) in bounds:
        if x2>x-width/2 and x1<x+width/2 and y2>-v-depth/2 and y1<-v+depth/2:
            raise AssertionError((label,obj.name,x,v))


def vertical(label,x,start,end,margin=1.05):
    clear(label,x,(start+end)/2,.80,abs(end-start)+2*margin)


def horizontal(label,v,start,end,margin=1.05):
    clear(label,(start+end)/2,v,abs(end-start)+2*margin,.80)


def turn(label,x,v):
    clear(label,x,v,2.25,2.25)


vertical('Ingreso de ambulancias',22.68,18,8.9)
turn('Giro hacia reanimación',22.68,8.9)
horizontal('Galería clínica',8.9,6.68,22.68)
for x,stop,label in [(6.68,5.56,'Observación'),(11.24,5.34,'Box'),(16.72,5.46,'Reanimación')]:
    turn(label,x,8.9)
    vertical(label,x,8.9,stop)
# Public approach branches left of reception to the clinical circulation.
vertical('Umbral peatonal',3.81,18,16.7,margin=.18)
horizontal('Distribución de espera',16.63,3.81,6.79,margin=.18)
vertical('Paso público a la galería',6.79,16.63,12.13,margin=.18)
print('6 anclajes del catálogo. Pasos y giros de camilla y acceso público comprobados.')
