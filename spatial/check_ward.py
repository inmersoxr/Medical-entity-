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

# A 60 cm square probe from the main entrance to each bedside. Sliding panels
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
    for i in range(ceil((x1-.30)*10),floor((x2+.30)*10)+1):
        for j in range(ceil((y1-.30)*10),floor((y2+.30)*10)+1):
            blocked.add((i,j))
queue = deque([(100,-159)])
seen = set()
while queue:
    i,j = queue.popleft()
    if (i,j) in seen or (i,j) in blocked or not inside(i/10,j/10):
        continue
    seen.add((i,j))
    queue.extend([(i-1,j),(i+1,j),(i,j-1),(i,j+1)])
for key in expected:
    bed = resources[key]
    assert any((round(p.x*10), round(p.y*10)) in seen for p in
               [bed.matrix_world @ Vector((x,0,0)) for x in (-.96,.96)]),key
print('Acceso peatonal a las cuatro camas comprobado')
