"""Run with blender -b spatial/Hospitalizacion.blend --python-exit-code 1 -P spatial/check_ward.py."""
from pathlib import Path
import sys
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from healthcare.catalog import topology

scene = bpy.context.scene
entities = {item['key']:item for item in topology()}
root = scene.objects['habitacion-demo-1-3-1']
resources = {o['spatialId']:o for o in scene.objects if 'spatialId' in o}
expected = {item['key'] for item in entities.values()
            if item['attributes'].get('parent') == root['spatialId'] and item['type']=='Bed'}
assert expected == {key for key,o in resources.items() if o['kind']=='Bed'}
for obj in [root]+[resources[key] for key in expected]:
    assert obj.parent['spatialId'] == entities[obj['spatialId']]['attributes']['parent']

# Sweep over world bounds. Deliberate junctions of two architectural walls and
# parts of the same assembly are excluded. This is not a clearance certification.
boxes = []
for obj in root.children_recursive:
    if obj.type not in ('MESH','CURVE'):
        continue
    group = obj
    while group.parent != root:
        group = group.parent
    vertices = [obj.matrix_world @ Vector(v) for v in obj.bound_box]
    bounds = [(min(v[i] for v in vertices),max(v[i] for v in vertices)) for i in range(3)]
    boxes.append((group,obj,bounds))
    if obj.name.startswith('Tabique'):
        assert abs(bounds[2][1]-2.85)<.001, obj.name

active = []
for group,obj,bounds in sorted(boxes,key=lambda box:box[2][0][0]):
    active = [entry for entry in active if entry[2][0][1]>bounds[0][0]]
    for other,part,extents in active:
        if other==group or all(g.name.startswith('Muro') for g in (group,other)):
            continue
        if all(min(y,v)-max(x,u)>.012 for (x,y),(u,v) in zip(bounds,extents)):
            raise AssertionError((group.name,obj.name,other.name,part.name))
    active.append((group,obj,bounds))
print('Revisión geométrica',len(boxes),'objetos',sorted(resources))

# A 90 cm square probe from the main entrance to each bedside. Sliding panels
# are assumed open. Inflate obstacles instead of sampling just the centerline.
from collections import deque
from math import ceil, floor

slab = next(o for o in root.children if o.name.startswith('Losa'))
outline = [v.co.xy for v in list(slab.data.vertices)[:len(slab.data.vertices)//2]]
def inside(x,y):
    return sum((a.y>y)!=(b.y>y) and x<a.x for a,b in zip(outline,outline[1:]+outline[:1]))%2

blocked = set()
for group,obj,((x1,x2),(y1,y2),(z1,z2)) in boxes:
    if z1>=1.95 or z2<.02 or obj.name.startswith(('Hoja','Mirilla','Defensa','Tirador')):
        continue
    for i in range(ceil((x1-.45)*10),floor((x2+.45)*10)+1):
        for j in range(ceil((y1-.45)*10),floor((y2+.45)*10)+1):
            blocked.add((i,j))
queue = deque([(6,-90)])
seen = set()
while queue:
    i,j = queue.popleft()
    if (i,j) in seen or (i,j) in blocked or not inside(i/10,j/10):
        continue
    seen.add((i,j))
    queue.extend([(i-1,j),(i+1,j),(i,j-1),(i,j+1)])
for key in expected:
    bed = resources[key]
    assert all((round(p.x*10), round(p.y*10)) in seen for p in
               [bed.matrix_world @ Vector((x,0,0)) for x in (-1.12,1.12)]),key
print('Acceso peatonal a las cuatro camas comprobado')
for x in (0,7):
    for v in (4.44,13.56):
        assert (x*10+55,round(-10*v)) in seen,(x,v)
print('Acceso a cuatro baños con correderas abiertas')

# Swept rectangles for straight runs, circumscribed squares at quarter turns.
# Reference trolley 2.10 x 0.80 m with no attendant envelope.
def clear(x,v,w,d):
    for group,obj,((a,b),(c,e),(lo,hi)) in boxes:
        if lo>=1.95 or hi<.02 or obj.name.startswith(('Hoja','Mirilla','Defensa','Tirador')):
            continue
        assert b<=x-w/2 or a>=x+w/2 or e<=-v-d/2 or c>=-v+d/2,(obj.name,x,v)

clear(1.725,9,5.55,.8)
clear(3.45,9,2.26,2.26)
for aisle,stop in [(6.75,4.1),(11.25,13.9)]:
    clear(3.45,(9+stop)/2,.8,abs(9-stop)+2.1)
    clear(7.025,aisle,9.25,.8)
    for x in (3.45,10.6):
        clear(x,aisle,2.26,2.26)
    clear(10.6,(aisle+stop)/2,.8,abs(aisle-stop)+2.1)
print('Recorrido de camilla hasta los pies de las cuatro camas')
