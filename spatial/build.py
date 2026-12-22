"""Build the Santa Ana campus and bake draw-call batches for Three.js."""
from collections import defaultdict
from math import atan2, ceil, cos, hypot, pi, radians, sin, sqrt
from pathlib import Path
import os
from random import Random
import sys

import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from healthcare.catalog import ROOMS, topology
from healthcare.site import SITE_BOUNDARY, SITE_FEATURES, TOWERS, meters, rear_tower

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = "METRIC"
rng = Random(124)
entities = {item["key"]: item for item in topology()}


def material(name, rgb, metallic=0, roughness=.64):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    return mat


white = material("Panel blanco marfil", (.78,.81,.8))
concrete = material("Hormigón prefabricado", (.49,.48,.43))
light_concrete = material("Hormigón claro de ampliación", (.64,.62,.57))
dark = material("Perfil oscuro", (.028,.037,.041), .35)
black_glass = material("Vidrio negro del prisma", (.023,.057,.084), .38, .16)
glass = material("Vidrio de fachada", (.105,.22,.268), .26, .21)
glass_light = material("Paño de vidrio reflejante", (.195,.323,.367), .22, .25)
blue = material("Rotulación azul", (.023,.108,.23))
frame_blue = material("Estructura exterior azul gris", (.138,.249,.321), .09)
brick = [material(f"Ladrillo mineral {i}", color) for i, color in enumerate([
    (.56,.302,.194), (.614,.36,.235), (.53,.282,.18), (.635,.386,.26), (.585,.337,.223)
])]
mortar = material("Sombra entre piezas de ladrillo", (.33,.195,.131))
stone = material("Pavimento claro", (.62,.60,.52))
asphalt = material("Asfalto", (.105,.126,.132))
road_mark = material("Pintura vial", (.87,.84,.74))
parking_yellow = material("Línea de parqueo", (.78,.58,.228))
wood = material("Madera de pérgola", (.253,.172,.10))
soil = material("Sustrato vegetal", (.184,.157,.108))
plant = material("Seto perenne", (.113,.24,.087))
plant_light = material("Follaje claro", (.212,.341,.112))
plant_dark = material("Follaje oscuro", (.08,.161,.065))
trunk = material("Tronco", (.205,.137,.079))
inside = material("Piso clínico", (.53,.642,.635))
linen = material("Tela clínica", (.14,.43,.55))
light = material("Muros interiores", (.87,.885,.846))
orange = material("Ascensores y orientación", (.616,.339,.106))
clinical_teal = material("Vinilo verde institucional", (.046,.328,.277))
corridor_floor = material("Pavimento de circulación", (.77,.793,.735))
room_floor = material("Pavimento de consultorio", (.60,.73,.76))
sterile_floor = material("Pavimento de área estéril", (.43,.61,.65))
clinical_metal = material("Acero de equipamiento", (.35,.415,.43), .23)
screen = material("Pantalla y panel de control", (.018,.072,.091), .21, .23)


def collection(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def anchor(key, xyz, col, parent=None):
    obj = bpy.data.objects.new(key, None)
    col.objects.link(obj)
    obj.parent = parent
    obj.location = xyz
    obj["spatialId"] = key
    obj["kind"] = entities[key]["type"]
    obj["label"] = entities[key]["attributes"]["name"]
    for field in ("elevation", "levelIndex", "underground", "rooftop"):
        if field in entities[key]["attributes"]:
            obj[field] = entities[key]["attributes"][field]
    return obj


def unit_mesh(operation, **options):
    operation(**options)
    obj = bpy.context.object
    mesh = obj.data
    bpy.data.objects.remove(obj, do_unlink=True)
    return mesh


cube = unit_mesh(bpy.ops.mesh.primitive_cube_add, size=1)
icosphere = unit_mesh(bpy.ops.mesh.primitive_ico_sphere_add, subdivisions=2, radius=1)
cylinder = unit_mesh(bpy.ops.mesh.primitive_cylinder_add, vertices=12, radius=.5, depth=1)
bpy.ops.mesh.primitive_cube_add(size=1)
round_template = bpy.context.object
bevel = round_template.modifiers.new("Aristas redondeadas reutilizables", "BEVEL")
bevel.width = .14
bevel.segments = 3
bpy.ops.object.modifier_apply(modifier=bevel.name)
rounded = round_template.data
rounded.name = "Carcasa redondeada"
bpy.data.objects.remove(round_template, do_unlink=True)

components_path = ROOT / "spatial/Components.blend"
with bpy.data.libraries.load(str(components_path), link=False) as (source, destination):
    destination.meshes = [name for name in source.meshes if name in {"wheelchair_01", "metal_office_desk"}]
components = {mesh.name: mesh for mesh in destination.meshes}

library = {}


def primitive(name, xyz, dimensions, mat, parent, col, rotation=0, exterior=False, shape=cube):
    key = (shape.name, mat.name)
    if key not in library:
        library[key] = shape.copy()
        library[key].materials.append(mat)
    obj = bpy.data.objects.new(name, library[key])
    col.objects.link(obj)
    obj.parent = parent
    obj.location = xyz
    obj.scale = dimensions
    obj.rotation_euler.z = rotation
    if exterior:
        obj["exterior"] = True
    return obj


def polygon(name, points, z, thickness, mat, parent, col, exterior=False):
    area = sum(ax * by - bx * ay for (ax,ay),(bx,by) in zip(points, points[1:] + points[:1]))
    if area < 0:
        points = points[::-1]
    count = len(points)
    vertices = [(x,y,level) for level in (z-thickness, z) for x,y in points]
    faces = [list(reversed(range(count))),list(range(count,count*2))]
    for i in range(count):
        j = (i+1) % count
        faces.append((i,j,j+count,i+count))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name,mesh)
    col.objects.link(obj)
    obj.parent = parent
    if exterior:
        obj["exterior"] = True
    return obj


def bar(name, start, end, z, width, height, mat, parent, col, exterior=False):
    ax,ay = start
    bx,by = end
    return primitive(name,((ax+bx)/2,(ay+by)/2,z),(hypot(bx-ax,by-ay),width,height),
                     mat,parent,col,atan2(by-ay,bx-ax),exterior)


def text(name, body, xyz, size, mat, parent, col, angle=None, exterior=False):
    font = bpy.data.curves.new(name, type="FONT")
    font.body = body
    font.align_x = "CENTER"
    font.size = size
    font.extrude = .005
    font.materials.append(mat)
    obj = bpy.data.objects.new(name,font)
    col.objects.link(obj)
    obj.parent = parent
    obj.location = xyz
    if angle is not None:
        obj.rotation_euler = (pi/2,0,angle)
    if exterior:
        obj["exterior"] = True
    return obj


def tree(x, y, z, parent, col, size=1):
    primitive("Tronco",(x,y,z+1.08*size),(.19*size,.19*size,2.16*size),trunk,parent,col,shape=cylinder)
    for dx,dy,dz,mat in [(0,0,2.5,plant),(.48,.12,2.78,plant_light),(-.30,.43,2.41,plant_dark)]:
        primitive("Copa",(x+dx*size,y+dy*size,z+dz*size),(1.03*size,.88*size,1.18*size),
                  mat,parent,col,rng.random()*pi,shape=icosphere)


def planter(x, y, z, width, depth, parent, col, mat=light_concrete):
    primitive("Jardinera",(x,y,z+.19),(width,depth,.38),mat,parent,col)
    primitive("Sustrato",(x,y,z+.39),(width*.91,depth*.85,.14),soil,parent,col)
    primitive("Seto",(x,y,z+.54),(width*.89,depth*.78,.29),plant,parent,col)


# Public realm fixes the corner alignment and access hierarchy before tower detailing.
site = collection("00 · Implantación y trazado urbano")
campus = anchor("campus",(0,0,0),site)
# The aerial trace faces the roundabout. Georeference it to the northward
# bearing of the roundabout from the OSM hospital footprint.
campus.rotation_euler.z = pi
ground = bpy.data.objects.new("Terreno y vías",None)
site.objects.link(ground)
ground.parent = campus
ground["terrain"] = True
polygon("Base urbana",[(-79,-92),(76,-92),(76,121),(-79,121)],-.31,.8,stone,ground,site)
polygon("Límite del predio",list(map(meters,SITE_BOUNDARY)),0,.3,light_concrete,ground,site)

roads = [
    ("Av. Paucarbamba",[(331,320),(412,455),(506,611),(560,740)],12),
    ("José Peralta",[(574,811),(689,785),(821,752),(948,702),(1080,656)],13),
    ("Av. 12 de Abril",[(567,810),(478,779),(385,749),(271,720)],12),
    ("Vía lateral",[(937,719),(963,589),(994,400),(1034,185),(1068,0),(1090,-150)],11.5),
    ("Manuel J. Calle",[(428,-212),(626,-180),(848,-155),(1090,-150)],10.5),
]
def road_strip(path, width):
    left, right = [], []
    for index,(x,y) in enumerate(path):
        previous = path[max(index-1,0)]
        following = path[min(index+1,len(path)-1)]
        dx,dy = following[0]-previous[0], following[1]-previous[1]
        scale = width/(2*hypot(dx,dy))
        left.append((x-dy*scale,y+dx*scale))
        right.append((x+dy*scale,y-dx*scale))
    return left + right[::-1]


for road_index,(name, points, width) in enumerate(roads):
    path = list(map(meters,points))
    polygon(name,road_strip(path,width),-.042+road_index*.002,.16,asphalt,ground,site)
    for i,(start,end) in enumerate(zip(path,path[1:])):
        distance = hypot(end[0]-start[0],end[1]-start[1])
        angle = atan2(end[1]-start[1],end[0]-start[0])
        for offset in range(3,int(distance),7):
            x = start[0] + cos(angle)*offset
            y = start[1] + sin(angle)*offset
            primitive("Trazo vial",(x,y,-.026),(2.65,.095,.012),road_mark,ground,site,angle)
        if i == 1:
            text("Nombre de vía",name,((start[0]+end[0])/2,(start[1]+end[1])/2,-.018),.68,road_mark,ground,site).rotation_euler.z = angle

feature_nodes = {}
for key, _, point, _, _ in SITE_FEATURES:
    xy = meters(point)
    feature_nodes[key] = anchor(key,(*xy,0),site,ground if key == "redondel" else campus)

roundabout = feature_nodes["redondel"]
for radius,z,mat in [(18,-.06,asphalt),(11,.04,light_concrete),(10.65,.15,plant)]:
    points = [(radius*cos(i*pi/24),radius*sin(i*pi/24)) for i in range(48)]
    polygon("Anillo del redondel",points,z,.17,mat,roundabout,site)
primitive("Pedestal",(0,0,.62),(2.8,2.8,.94),concrete,roundabout,site)
primitive("Hito urbano",(0,0,1.65),(.64,.64,1.22),dark,roundabout,site)
for angle in [0,1.25,2.5,3.75,5]:
    x,y = 7.6*cos(angle),7.6*sin(angle)
    planter(x,y,.17,2.8,1.35,roundabout,site,mat=stone)

for key, road_point, yard_point in [
    ("acceso-paucarbamba",(548,635),(660,537)),
    ("acceso-manuel",(1003,358),(754,337)),
    ("acceso-torre-ii",(668,-177),(653,-100)),
]:
    access = feature_nodes[key]
    ox,oy,_ = access.location
    outside = meters(road_point)
    inside_point = meters(yard_point)
    bar("Sendero accesible",(outside[0]-ox,outside[1]-oy),(inside_point[0]-ox,inside_point[1]-oy),
        .045,2.6,.12,stone,access,site)
    for x in [-1.3,1.3]:
        primitive("Poste de acceso",(x,0,1.29),(.20,.20,2.58),dark,access,site)
    primitive("Portal",(0,0,2.63),(2.82,.33,.49),blue,access,site)
    text("Identificación del acceso",{"acceso-paucarbamba":"Público","acceso-manuel":"Servicios","acceso-torre-ii":"Torre II"}[key],(0,-.175,2.50),.24,white,access,site,0)

for n, center in enumerate([(578,620),(932,627),(978,371)]):
    x,y = meters(center)
    for i in range(6):
        angle = -.63 if n != 2 else .21
        offset = (i-2.5)*.62
        primitive("Franja peatonal",(x+offset*cos(angle),y+offset*sin(angle),.02),
                  (.31,4.55,.02),road_mark,ground,site,angle)

plaza = feature_nodes["plaza-central"]
px,py,_ = plaza.location
for u in range(-3,4):
    for v in range(-5,6):
        primitive("Adoquín de plaza",(u*1.73,v*1.65,.10),(1.68,1.59,.16),
                  stone if (u+v)%3 else light_concrete,plaza,site)
for u,v in [(-3,-3),(2,-4),(-3,2),(2,3),(-4,-.2)]:
    planter(u*1.75,v*1.62,.19,2.1,1.55,plaza,site)
    tree(u*1.75,v*1.62,.57,plaza,site,.68)
for point in [(507,367),(481,509),(623,574),(894,647),(928,551),(966,414),(986,159),(700,65),(564,163),(872,105)]:
    x,y = meters(point)
    planter(x,y,0,2.7,1.25,ground,site)
    tree(x,y,.34,ground,site,rng.uniform(.63,1.02))

patio = feature_nodes["patio-longitudinal"]
ox,oy,_ = patio.location
patio_plan = [(626, 99), (694, 85), (762, 132), (779, 219), (735, 304),
              (724, 365), (686, 350), (654, 306), (612, 224), (603, 145)]
patio_outline = [(x-ox,y-oy) for x,y in map(meters,patio_plan)]
polygon("Patio longitudinal de conexión",patio_outline,.063,.16,stone,patio,site)
main_path = [(717,370),(702,320),(683,264),(665,211),(648,152),(642,105)]
local_path = [(x-ox,y-oy) for x,y in map(meters,main_path)]
for start,end in zip(local_path,local_path[1:]):
    bar("Paseo interno hacia Torre II",start,end,.14,2.7,.15,light_concrete,patio,site)
for i in range(8):
    x,y = meters((630+i*2.4,145+i*22))
    x,y = x-ox,y-oy
    primitive("Bahía de superficie indicativa",(x,y,.168),(4.7,2.35,.022),concrete,patio,site,rotation=-.11)
    primitive("Demarcación indicativa",(x,y-1.17,.187),(4.72,.08,.022),road_mark,patio,site,rotation=-.11)
    if i in (1,4,6):
        primitive("Referencia de vehículo",(x,y,.55),(3.7,1.58,.59),white if i==1 else dark,patio,site,rotation=-.11)
        primitive("Cubierta de vehículo",(x+.28,y,.90),(1.77,1.35,.30),glass,patio,site,rotation=-.11)
for point in [(616,125),(614,195),(631,260),(708,120),(739,201),(731,267)]:
    x,y = meters(point)
    planter(x-ox,y-oy,.09,2.5,1.35,patio,site)
    tree(x-ox,y-oy,.46,patio,site,.63)

bridge = feature_nodes["pasarela-i-iii"]
cx,cy,_ = bridge.location
start,end = [(x-cx,y-cy) for x,y in map(meters,[(628,497),(746,517)])]
bar("Losa del puente",start,end,4.3,5.6,.38,concrete,bridge,site)
bar("Galería acristalada",start,end,5.65,5.42,2.59,glass_light,bridge,site)
bar("Cubierta de conexión",start,end,7.0,5.72,.23,light_concrete,bridge,site)
for key, points in [
    ("pasarela-ii-iv",[(722,209),(774,193),(833,204)]),
    ("pasarela-ii-i",[(699,318),(724,347),(774,399)]),
]:
    connection = feature_nodes[key]
    cx,cy,_ = connection.location
    local_path = [(x-cx,y-cy) for x,y in map(meters,points)]
    for start,end in zip(local_path,local_path[1:]):
        bar("Conexión a través del patio",start,end,.15,2.32,.15,light_concrete,connection,site)

# Footprints are registered independently to the supplied drawing coordinates.
def perimeter(points):
    if sum(ax*by-bx*ay for (ax,ay),(bx,by) in zip(points,points[1:]+points[:1])) < 0:
        points = points[::-1]
    return zip(points, points[1:]+points[:1])


def skin(tower, outline, height, level, parent, col):
    for (ax,ay),(bx,by) in perimeter(outline):
        length = hypot(bx-ax,by-ay)
        if length < .78:
            continue
        vx,vy = (bx-ax)/length,(by-ay)/length
        nx,ny = vy,-vx
        facing = atan2(vy,vx)
        bays = max(1,round(length/(2.65 if tower in (3,4) else 3.45)))
        pitch = length/bays
        band = concrete if tower == 1 else white if tower == 2 else light_concrete
        for i in range(bays):
            x,y = ax+vx*pitch*(i+.5),ay+vy*pitch*(i+.5)
            if tower >= 3:
                vertical = tower == 3 or i % 5 == 0
                panel_width = .51 if vertical else .27
                sill = .38 if level else .22
                primitive("Exterior · vidrio entre machones",(x,y,height*.49),(pitch,.22,height-.22),
                          glass_light if (i+level)%4==0 else glass,parent,col,facing,True)
                primitive("Exterior · machón continuo",(x-vx*pitch*.44+nx*.23,y-vy*pitch*.44+ny*.23,height/2),
                          (panel_width,.53,height),mortar,parent,col,facing,True)
                for course in range(round(height/.17)):
                    primitive("Exterior · ladrillo visto",(x-vx*pitch*.44+nx*.50,y-vy*pitch*.44+ny*.50,.11+course*.164),
                              (panel_width-.02,.025,.151),brick[(i+course+level)%len(brick)],parent,col,facing,True)
                primitive("Exterior · parteluz grafito",(x+nx*.14,y+ny*.14,height/2),
                          (.065,.12,height-.23),dark,parent,col,facing,True)
                if level > 0 and (tower == 3 and i%3==1 or tower == 4 and i%4==2):
                    primitive("Exterior · balcón verde",(x+nx*.38,y+ny*.38,sill),(pitch*.78,.55,.20),
                              band,parent,col,facing,True)
                    primitive("Exterior · jardinera",(x+nx*.39,y+ny*.39,sill+.27),(pitch*.75,.42,.33),
                              plant,parent,col,facing,True)
                if tower == 4 and ny > .35:
                    for offset in (-.32,-.14,.14,.32):
                        primitive("Exterior · brise-soleil",(x+vx*pitch*offset+nx*.32,y+vy*pitch*offset+ny*.32,height/2),
                                  (.075,.27,height-.48),dark,parent,col,facing,True)
            else:
                primitive("Exterior · panel prefabricado",(x-nx*.07,y-ny*.07,height/2),
                          (pitch,.36,height),band,parent,col,facing,True)
                primitive("Exterior · vano profundo",(x+nx*.15,y+ny*.15,height*.55),
                          (pitch*(.84 if tower==1 else .66),.21,height*(.46 if tower==1 else .51)),
                          black_glass if tower==1 else glass,parent,col,facing,True)
                if tower == 2:
                    primitive("Exterior · marco blanco",(x+nx*.22,y+ny*.22,height*.24),
                              (pitch*.74,.17,.12),white,parent,col,facing,True)
        if tower >= 3:
            bar("Exterior · canto de hormigón",(ax+nx*.21,ay+ny*.21),(bx+nx*.21,by+ny*.21),
                height-.14,.43,.28,band,parent,col,True)


def prism_for(tower, level, height, center, parent, col):
    if tower == 1:
        points = [(765,555),(802,557),(800,611),(781,631),(756,604)]
    elif tower == 2:
        points = rear_tower([(730,113),(728,96),(738,84),(748,81),(759,84),(767,94),(768,109),(760,120),(743,120)])
    else:
        return
    local = [(x-center[0],y-center[1]) for x,y in map(meters,points)]
    polygon("Exterior · núcleo de cristal",local,height-.02,height,black_glass,parent,col,True)
    for begin,end in perimeter(local):
        primitive("Exterior · nervio del núcleo",(*begin,height/2),(.085,.085,height),
                  dark,parent,col,exterior=True)
        bar("Exterior · junta de cristal",begin,end,height-.17,.095,.10,dark,parent,col,True)
    if tower == 2 and level == 0:
        x,y = local[3]
        primitive("Exterior · pórtico curvo",(x,y+1.36,2.83),(3.8,4.45,.19),glass_light,parent,col,exterior=True)


def frontage(tower, level, height, center, parent, col):
    cx,cy = center
    def local(point):
        x,y = meters(point)
        return x-cx,y-cy

    if tower == 1:
        # Broad left pier, paired ribbon openings and recessed block on the right.
        lx,ly = local((739,584))
        rx,ry = local((831,588-level*2.4))
        block_width = 7.2 if level < 3 else 5.9
        primitive("Exterior · machón macizo de acceso",(lx,ly,height*.5),(5.28,1.29,height),
                  concrete,parent,col,-.17,True)
        primitive("Exterior · ala escalonada",(rx,ry,height*.51),(block_width,2.08,height*.91),
                  concrete,parent,col,-.17,True)
        primitive("Exterior · ventana corrida del ala",(rx+.03,ry-1.08,height*.59),(block_width*.75,.18,height*.31),
                  black_glass,parent,col,-.17,True)
        if level == 0:
            px,py = local((785,603))
            primitive("Exterior · marquesina de ingreso",(px,py,2.83),(6.7,3.08,.34),concrete,parent,col,-.17,True)
            primitive("Exterior · vidrio de ingreso",(px,py+.3,1.35),(4.75,.25,2.5),glass_light,parent,col,-.17,True)
    elif tower == 2:
        # The photo shows square boxed windows, a concave white bay and blue ladder frames.
        points = [local(point) for point in rear_tower([(618,82),(639,96),(663,106),(688,108),(712,102),(732,88)])]
        for i,(a,b) in enumerate(zip(points,points[1:])):
            bar("Exterior · paño curvo blanco",a,b,height*.49,.49,height*.98,white,parent,col,True)
            ax,ay = a
            bx,by = b
            dx,dy = bx-ax,by-ay
            distance = hypot(dx,dy)
            tx,ty = dx/distance,dy/distance
            angle = atan2(dy,dx)
            wx,wy = (ax+bx)/2-ty*.28,(ay+by)/2+tx*.28
            size = min(distance*.75,1.53)
            primitive("Exterior · cajón azul de ventana",(wx,wy,height*.53),(size,.26,1.46),
                      frame_blue,parent,col,angle,True)
            primitive("Exterior · vidrio retranqueado",(wx-ty*.16,wy+tx*.16,height*.53),(size*.76,.075,1.13),
                      black_glass,parent,col,angle,True)
            if i in (0,1,2):
                fx,fy = wx-ty*1.75,wy+tx*1.75
                primitive("Exterior · montante azul independiente",(fx,fy,height*.51),(.38,.52,height+.08),
                          frame_blue,parent,col,angle,True)
                if level > 0:
                    bar("Exterior · travesaño azul", (fx,fy),(wx,wy), height*.94,
                        .28,.27,frame_blue,parent,col,True)
        if level == 0:
            px,py = local(rear_tower([(690,95)])[0])
            primitive("Exterior · basamento porticado",(px,py,2.88),(10.78,3.15,.36),
                      white,parent,col,exterior=True)
            primitive("Exterior · ingreso a consultorios",(px,py+1.32,1.29),(5.41,.29,2.5),
                      glass,parent,col,exterior=True)


def staff_chair(room, col, x, y):
    primitive("Asiento tapizado", (x,y,.46),(.49,.47,.12),clinical_teal,room,col,shape=rounded)
    primitive("Respaldo", (x,y+.20,.71),(.46,.10,.42),clinical_teal,room,col,shape=rounded)
    primitive("Pie central", (x,y,.23),(.17,.17,.4),clinical_metal,room,col,shape=cylinder)
    for dx,dy in ((.23,0),(-.23,0),(0,.23),(0,-.23)):
        bar("Base radial",(x,y),(x+dx,y+dy),.10,.053,.06,dark,room,col)


def desk(room, col, x, y):
    primitive("Escritorio · Poly Haven CC0", (x,y,0),(1,1,1),white,room,col,shape=components["metal_office_desk"])
    primitive("Monitor de trabajo", (x,y+.10,.94),(.48,.10,.28),screen,room,col,shape=rounded)
    primitive("Base de monitor", (x,y+.13,.79),(.20,.22,.05),clinical_metal,room,col)
    staff_chair(room,col,x,y-.62)


def bed_frame(obj, col):
    for x in (-.43,.43):
        bar("Riel de la camilla",(x,-.83),(x,.83),.23,.07,.10,clinical_metal,obj,col)
        for y in (-.72,.72):
            primitive("Rueda",(x,y,.11),(.17,.17,.20),dark,obj,col,shape=rounded)
            primitive("Columna de cama",(x,y,.33),(.075,.075,.39),clinical_metal,obj,col)
    primitive("Bastidor clínico",(0,0,.47),(1.07,2.12,.18),white,obj,col,shape=rounded)
    primitive("Colchón",(0,0,.62),(.99,1.98,.18),white,obj,col,shape=rounded)
    primitive("Sábana",(0,-.28,.72),(.98,1.37,.06),linen,obj,col,shape=rounded)
    primitive("Almohada",(0,.61,.75),(.63,.38,.12),light,obj,col,shape=rounded)
    for y in (-1.03,1.03):
        primitive("Cabecero y piecera",(0,y,.57),(1.07,.12,.58),clinical_teal,obj,col,shape=rounded)
    for x in (-.51,.51):
        for y in (-.37,.37):
            primitive("Soporte de baranda",(x,y,.73),(.055,.055,.28),clinical_metal,obj,col)
        bar("Baranda abatible",(x,-.47),(x,.48),.91,.064,.07,clinical_teal,obj,col)


def equipment(obj, kind, col):
    if kind=="camilla-triaje":
        bed_frame(obj,col)
        return
    if kind=="analizador-lab":
        primitive("Analizador de laboratorio",(0,0,.96),(.68,.51,.49),white,obj,col,shape=rounded)
        primitive("Panel de lectura",(0,-.273,1.09),(.34,.046,.20),screen,obj,col,shape=rounded)
        primitive("Carro de muestras",(0,0,.45),(.74,.58,.82),clinical_metal,obj,col,shape=rounded)
        return
    if kind == "imagen":
        ring = unit_mesh(bpy.ops.mesh.primitive_torus_add, major_segments=24, minor_segments=8,
                         major_radius=.63, minor_radius=.17)
        gantry = primitive("Pórtico de tomógrafo",(0,.52,1.05),(1.05,1.05,1.05),white,obj,col,shape=ring)
        gantry.rotation_euler.x = pi/2
        primitive("Mesa de exploración",(0,-.61,.66),(.57,2.38,.13),inside,obj,col,shape=rounded)
        primitive("Base del tomógrafo",(0,-.24,.28),(.81,1.61,.46),white,obj,col,shape=rounded)
        return
    primitive("Pie biomédico",(0,0,.10),(.53,.47,.15),clinical_metal,obj,col,shape=rounded)
    primitive("Columna biomédica",(0,0,.71),(.115,.115,1.28),clinical_metal,obj,col,shape=cylinder)
    primitive("Carcasa de equipo",(0,0,1.37),(.63,.30,.46),white,obj,col,shape=rounded)
    primitive("Pantalla biomédica",(0,-.17,1.41),(.48,.04,.30),screen,obj,col,shape=rounded)
    primitive("Trazo del monitor",(0,-.197,1.41),(.30,.011,.021),clinical_teal,obj,col)


def fixtures(parent, children, width, depth, col):
    beds = [item for item in children if item["type"] == "Bed"]
    theatres = [item for item in children if item["type"] == "OperatingRoom"]
    theatre_cols = min(3,len(theatres))
    for index,item in enumerate(children):
        key,kind = item["key"],item["type"]
        obj = anchor(key,(0,0,.04),col,parent)
        if kind == "Bed":
            slot = beds.index(item)
            obj.location.x = (slot % 2 - .5) * min(2.15,width*.46) if len(beds)>1 else 0
            obj.location.y = (slot // 2 - (ceil(len(beds)/2)-1)/2)*min(2.8,depth*.52)
            bed_frame(obj,col)
        elif kind == "OperatingRoom":
            slot = theatres.index(item)
            obj.location.x = (slot % theatre_cols - (theatre_cols-1)/2)*(width/theatre_cols)
            obj.location.y = (slot // theatre_cols - (ceil(len(theatres)/theatre_cols)-1)/2)*(depth*.48)
            cell_width = width/theatre_cols
            primitive("Área sellada del quirófano",(0,0,.048),(cell_width*.95,min(3.8,depth*.45),.035),sterile_floor,obj,col)
            primitive("Mesa quirúrgica",(0,0,.81),(.69,1.94,.15),linen,obj,col,shape=rounded)
            primitive("Columna de mesa",(0,0,.39),(.47,.62,.68),clinical_metal,obj,col,shape=rounded)
            primitive("Luminaria quirúrgica",(-.44,.34,2.31),(.56,.56,.13),white,obj,col,shape=cylinder)
            primitive("Brazo de luminaria",(-.61,.38,2.49),(.46,.09,.08),clinical_metal,obj,col)
            primitive("Carro de instrumental",(cell_width*.29,-.48,.52),(.54,.66,1.02),white,obj,col,shape=rounded)
            fixtures(obj,[e for e in entities.values() if e["attributes"].get("parent")==key],cell_width,depth,col)
        elif kind == "Equipment":
            if key == "imagen":
                obj.location.x = width*.17
            elif parent.name == "qx2":
                obj.location = (min(width*.32,.9),.66,.04)
            else:
                obj.location = (width*.31,depth*.29,.04)
            equipment(obj,key,col)
        elif kind in {"Camera","Sensor"}:
            x,height,y = item["attributes"]["pose"]["position"]
            obj.location = (min(width*.43,x),min(depth*.43,y),min(2.55,height))
            obj.rotation_euler.z = radians(item["attributes"]["pose"]["yaw"])
            primitive("Soporte",(0,0,.12),(.11,.11,.25),white,obj,col)
            primitive("Dispositivo",(0,-.16,-.10),(.27,.42,.20),white,obj,col,shape=rounded)
            primitive("Óptica",(0,-.383,-.10),(.15,.045,.13),dark,obj,col,shape=rounded)


def room_interior(tower, item, origin, width, depth, parent, col, rotation=0):
    key = item["key"]
    layout = item["attributes"].get("layout","consulting")
    room = anchor(key,(*origin,.17),col,parent)
    room.rotation_euler.z=rotation
    is_sterile = layout in {"theatre","sterile","imaging","lab"}
    primitive("Piso interior",(0,0,.030),(width,depth,.06),sterile_floor if is_sterile else room_floor,room,col)
    parking = key.startswith(("parqueo","recarga","servicios-b"))
    if parking:
        primitive("Carril de transferencia",(0,0,.082),(width*.95,depth*.22,.028),asphalt,room,col)
        for y in (-depth*.29,depth*.29):
            for i in range(5):
                x = (i-2)*width/5.4
                primitive("Bandeja de estacionamiento",(x,y,.105),(width/5.8,depth*.34,.06),asphalt,room,col)
                for side in (-1,1):
                    primitive("Guía de bandeja",(x+side*width/15,y,.155),(.058,depth*.33,.035),parking_yellow,room,col)
            for x in (-width*.46,width*.46):
                primitive("Columna del sótano",(x,y,1.16),(.31,.31,2.21),light_concrete,room,col)
        if key.startswith("parqueo"):
            x = width*.42
            primitive("Transferencia automatizada",(x,-.15,.29),(.88,1.44,.32),dark,room,col)
            for y in (-.62,.62):
                primitive("Guía del elevador",(x,y,1.09),(.09,.11,2.17),orange,room,col)
        if key == "recarga-ve":
            for i in range(4):
                primitive("Cargador eléctrico",((i-1.5)*1.5,depth*.33,.62),(.36,.48,1.2),blue,room,col)
    elif layout == "auditorium":
        primitive("Pabellón de auditorio",(0,.4,1.49),(width,depth*.83,2.85),glass,room,col,exterior=True)
        for j in range(3):
            for i in range(5):
                primitive("Asiento",((i-2)*.64,(j-1)*.75,.39),(.49,.50,.73),wood,room,col)
        primitive("Foro",(0,depth*.29,.20),(width*.72,1.43,.34),dark,room,col)
    elif key == "cafeteria":
        for dx in (-width*.27,width*.23):
            for dy in (-depth*.26,depth*.22):
                primitive("Mesa",(dx,dy,.80),(1.05,.92,.14),wood,room,col)
                primitive("Pata",(dx,dy,.42),(.12,.12,.75),dark,room,col)
        for j in (-1,1):
            for x in (-width*.46,width*.46):
                primitive("Columna de pérgola",(x,j*depth*.41,1.52),(.13,.13,3),wood,room,col)
        for i in range(11):
            primitive("Listón",((i/10-.5)*width,0,3.04),(.12,depth*.94,.27),wood,room,col)
    else:
        # Sections use low walls on the open sides so that fixtures are readable from above.
        primitive("Tabique lateral",(width/2-.06,0,.55),(.12,depth,1.10),light,room,col)
        primitive("Tabique posterior",(0,depth/2-.06,.67),(width,.12,1.34),light,room,col)
        if layout in {"ward","icu","consulting","lab","imaging","theatre","emergency","nursing"}:
            primitive("Zócalo mural clínico",(0,depth/2-.13,.41),(width,.11,.65),inside,room,col)
            if width>3.7 and depth>4:
                primitive("Paño acristalado de observación",(width*.32,depth/2-.16,1.21),(width*.28,.10,.62),glass_light,room,col)
        if layout not in {"nursing","lift","reception","theatre"}:
            primitive("Marco lateral de acceso",(-width*.38,-depth*.49,.60),(.12,.15,1.20),clinical_teal,room,col)
            primitive("Zócalo de acceso",(width*.23,-depth*.49,.073),(width*.49,.11,.11),white,room,col)
        if layout in {"consulting","office"}:
            desk(room,col,-width*.19,-depth*.11)
            if layout=="consulting":
                primitive("Camilla de examen",(width*.25,depth*.19,.58),(.65,1.73,.22),linen,room,col,shape=rounded)
                primitive("Soporte de camilla",(width*.25,depth*.19,.29),(.46,1.24,.52),white,room,col)
                primitive("Lavamanos",(width*.24,-depth*.22,.74),(.54,.49,.18),white,room,col,shape=rounded)
        elif layout in {"reception","nursing","emergency"}:
            primitive("Mostrador clínico",(-width*.22,depth*.18,.54),(min(2.4,width*.48),.78,1.08),clinical_teal,room,col,shape=rounded)
            primitive("Encimera de mostrador",(-width*.22,depth*.18,1.10),(min(2.5,width*.50),.84,.10),white,room,col,shape=rounded)
            for j in range(min(3,int(width/.84))):
                staff_chair(room,col,(j-1)*.62,-depth*.25)
            if layout in {"reception","emergency"} and width>4:
                primitive("Silla de ruedas · Poly Haven CC0",(width*.34,depth*.07,0),(.88,.88,.88),clinical_metal,room,col,shape=components["wheelchair_01"])
        elif layout in {"ward","icu"}:
            for side in (-1,1):
                primitive("Armario de hospitalización",(side*width*.4,depth*.38,.72),(.51,.48,1.36),white,room,col,shape=rounded)
                primitive("Panel de gases",(side*width*.28,depth*.44,1.17),(.60,.15,.16),clinical_teal,room,col)
            if width>4.7:
                staff_chair(room,col,-width*.40,-depth*.24)
                primitive("Mesa de noche",(width*.40,-depth*.28,.35),(.41,.41,.61),wood,room,col,shape=rounded)
            if layout=="icu":
                staff_chair(room,col,-width*.33,-depth*.28)
        elif layout in {"sterile","lab","pharmacy","logistics"}:
            for side in (-1,1):
                x=side*width*.34
                primitive("Mueble técnico",(x,depth*.28,.52),(.66,depth*.38,1.01),white,room,col,shape=rounded)
                for shelf in range(3):
                    z=.94+shelf*.31
                    primitive("Bandeja limpia",(x,depth*.28,z),(.73,depth*.42,.055),clinical_metal,room,col)
                    if layout in {"pharmacy","logistics","sterile"}:
                        for bin in range(3):
                            primitive("Caja clasificada",(x,depth*(.14+bin*.14),z+.105),(.34,.27,.16),clinical_teal if (bin+shelf)%2 else white,room,col,shape=rounded)
            if layout=="lab":
                primitive("Analizador clínico",(width*.29,.45,1.24),(.61,.51,.48),white,room,col,shape=rounded)
                primitive("Panel de analizador",(width*.29,.172,1.35),(.35,.045,.18),screen,room,col)
        elif layout == "lift":
            for x in (-width*.21,width*.21):
                primitive("Puerta de ascensor",(x,depth*.42,.93),(1.18,.16,1.86),clinical_metal,room,col,shape=rounded)
                primitive("Junta central",(x,depth*.325,.93),(.02,.04,1.71),dark,room,col)
        elif layout == "cafe":
            for x in (-width*.22,width*.22):
                primitive("Mesa",(x,0,.68),(.91,.81,.11),wood,room,col,shape=rounded)
                staff_chair(room,col,x,-.67)
    children = [item for item in entities.values() if item["attributes"].get("parent") == key]
    fixtures(room,children,width,depth,col)
    return room


def point_inside(x,y,points):
    inside = False
    for (ax,ay),(bx,by) in perimeter(points):
        if (ay>y)!=(by>y) and x<(bx-ax)*(y-ay)/(by-ay)+ax:
            inside = not inside
    return inside


def fit_core(boundary):
    # Fit an internal rectangle approximately parallel to the long outer wall.
    start,end=max(perimeter(boundary),key=lambda pair:hypot(pair[1][0]-pair[0][0],pair[1][1]-pair[0][1]))
    axis=atan2(end[1]-start[1],end[0]-start[0])
    best=None
    for angle in (0,axis):
        ca,sa=cos(angle),sin(angle)
        rotated=[(x*ca+y*sa,-x*sa+y*ca) for x,y in boundary]
        xmin,xmax=min(x for x,_ in rotated),max(x for x,_ in rotated)
        ymin,ymax=min(y for _,y in rotated),max(y for _,y in rotated)
        area_x,area_y=xmax-xmin,ymax-ymin
        for ix in range(4,9):
            for iy in range(4,9):
                center=(xmin+area_x*ix/12,ymin+area_y*iy/12)
                for iw in range(5,12):
                    for ih in range(5,12):
                        width,depth=area_x*iw/12,area_y*ih/12
                        area=width*depth
                        if best and area<=best[0]:
                            continue
                        if not all(point_inside(center[0]+x*width/2,center[1]+y*depth/2,rotated)
                                   for x in (-1,0,1) for y in (-1,0,1)):
                            continue
                        best=(area,center,width,depth,angle)
    if best:
        _,center,width,depth,angle=best
        return center,width,depth,angle
    return (0,0),8,10,0


def interior_layout(boundary, level_rooms, slab, col, tower):
    if not level_rooms:
        return
    center,width,depth,angle=fit_core(boundary)
    ca,sa=cos(angle),sin(angle)
    def position(x,y):
        rx,ry=(x+center[0],y+center[1])
        return rx*ca-ry*sa,rx*sa+ry*ca
    across = min(6,max(2,2*ceil(sqrt(len(level_rooms)*width/max(depth,1))/2)))
    if len(level_rooms)==1:
        room_interior(tower,level_rooms[0],position(0,0),min(width,15),min(depth,14),slab,col,angle)
        return
    down=ceil(len(level_rooms)/across)
    lane=2.20
    pitch_x,pitch_y=(width-lane)/across,depth/down
    route=primitive("Corredor de circulación",(*position(0,0),.167),(lane,depth,.067),corridor_floor,slab,col,angle)
    route["interiorDetail"]=True
    for row in range(down+1):
        walk=primitive("Cruce del corredor",(*position(0,(row-down/2)*pitch_y),.168),(width,.65,.066),corridor_floor,slab,col,angle)
        walk["interiorDetail"]=True
    for i,item in enumerate(level_rooms):
        column,row=i%across,i//across
        wing=-1 if column<across/2 else 1
        x=(column-(across-1)/2)*pitch_x+wing*lane/2
        y=(row-(down-1)/2)*pitch_y
        room_interior(tower,item,position(x,y),pitch_x-.12,pitch_y-.65,slab,col,angle)


for tower,spec in TOWERS.items():
    points = list(map(meters,spec["outline"]))
    cx = sum(x for x,_ in points) / len(points)
    cy = sum(y for _,y in points) / len(points)
    outline = [(x-cx,y-cy) for x,y in points]
    col = collection(f"{tower:02d} · Torre {spec['roman']} / estructura")
    root = anchor(f"torre{tower}",(cx,cy,0),col,campus)
    for item in entities.values():
        attrs = item["attributes"]
        if item["type"] != "Floor" or attrs["parent"] != root.name:
            continue
        key = item["key"]
        index = attrs["levelIndex"]
        underground = attrs.get("underground",False)
        rooftop = attrs.get("rooftop",False)
        level_col = collection(f"{tower:02d} · Torre {spec['roman']} / {attrs['name']}")
        slab = anchor(key,(0,0,attrs["elevation"]),level_col,root)
        factor = (.84 if index>=4 else .93 if index>=2 else 1) if tower==1 else (
            .82 if tower==4 and index>=6 else .91 if tower==4 and index>=5 else 1)
        boundary = [(x*factor,y*factor) for x,y in outline]
        polygon("Losa de nivel",boundary,.13,.29,concrete if underground else light_concrete,slab,level_col)
        if underground:
            depth = spec["basements"][-index-1]
            for a,b in perimeter(boundary):
                bar("Exterior · muro de contención",a,b,depth*.45,.30,depth*.90,concrete,slab,level_col,True)
        elif not rooftop:
            height=spec["heights"][index]
            skin(tower,boundary,height,index,slab,level_col)
            prism_for(tower,index,height,(cx,cy),slab,level_col)
            frontage(tower,index,height,(cx,cy),slab,level_col)
            if tower in (3,4):
                for cabin in range(2):
                    x = (-2.3 if tower==3 else 2.1)+cabin*1.60
                    primitive("Núcleo de ascensor",(x,3.3,1.14),(1.31,1.42,2.21),concrete,slab,level_col)
                    primitive("Puerta de ascensor",(x,2.56,1.08),(1.01,.12,1.97),orange,slab,level_col)
        level_rooms = [item for item in entities.values() if item["type"] in {"Room","ConsultingOffice"} and item["attributes"]["parent"]==key]
        interior_layout(boundary,level_rooms,slab,level_col,tower)
        lift_entities = [item for item in entities.values() if item["type"]=="Elevator" and item["attributes"]["parent"]==key]
        for cabin,item in enumerate(lift_entities):
            lift=anchor(item["key"],((-2.3 if tower==3 else 2.1)+cabin*1.60,3.3,0),level_col,slab)
            primitive("Cabina seleccionable",(0,0,1.08),(1.22,1.36,2.13),clinical_metal,lift,level_col)
        if rooftop:
            for x,y in boundary[::2]:
                planter(x*.78,y*.76,.16,2.3,.81,slab,level_col)
                tree(x*.78,y*.76,.66,slab,level_col,.44)
            for a,b in perimeter(boundary):
                bar("Parapeto de azotea",a,b,.57,.17,.90,white,slab,level_col)
    height = sum(spec["heights"])
    if tower in (1,2):
        factor = .84 if tower == 1 else 1
        polygon("Exterior · cubierta",[(x*factor,y*factor) for x,y in outline],height+.19,.28,
                concrete if tower==1 else white,root,col,True)
        primitive("Exterior · mobiliario técnico",(0,1,height+.82),(5.2,4.3,1.38),white,root,col,exterior=True)
    if tower == 1:
        # Triangular culmination of the glass core in frontal elevation.
        x,y = meters((781,619))
        x,y = x-cx,y-cy
        vertices = [(x-2.17,y,height-.35),(x+2.34,y+.59,height-.35),(x-.72,y+.19,height+3.28),
                    (x-2.17,y+2.67,height-.35),(x+2.34,y+3.24,height-.35),(x-.72,y+2.83,height+2.66)]
        mesh = bpy.data.meshes.new("Exterior · remate triangular")
        mesh.from_pydata(vertices,[],[(0,1,2),(5,4,3),(0,3,4,1),(1,4,5,2),(2,5,3,0)])
        mesh.materials.append(black_glass)
        front_gable = bpy.data.objects.new("Exterior · remate triangular",mesh)
        col.objects.link(front_gable)
        front_gable.parent = root
        front_gable["exterior"] = True
    if tower == 2:
        x,y = meters(rear_tower([(725,90)])[0])
        primitive("Exterior · pilastra blanca del acceso",(x-cx,y-cy,height*.47),(.9,1.2,height*.96),
                  white,root,col,exterior=True)
        text("Consultorios Santa Ana II","C\nO\nN\nS\nU\nL\nT\nO\nR\nI\nO\nS\n \nI I",
             (x-cx-.02,y-cy+.62,height-3.6),.46,blue,root,col,pi,True)
    for index,label in [(tower,"Torre "+spec["roman"])]:
        front = min(outline,key=lambda point:point[1])
        text("Identificador de torre",label,(front[0],front[1]-.20,3.0),.66,blue if index==2 else white,root,col,0,True)

# Keep individual meshes, editable curves and floor collections in the Blender file.
bpy.ops.object.light_add(type="SUN",rotation=(radians(37),radians(-21),radians(-36)))
bpy.context.object.data.energy = 2.4
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"spatial/Santa-Ana.blend"),compress=True)

# Bake geometry per spatial parent, material and visibility. Preserve all selectable anchors.
def detail_floor(obj):
    if obj.get("exterior") or not obj.parent:
        return ""
    parent=obj.parent
    if parent.get("kind")=="Floor" and not obj.get("interiorDetail"):
        return ""
    while parent:
        if parent.get("kind")=="Floor":
            return parent["spatialId"]
        parent=parent.parent
    return ""


groups = defaultdict(list)
for obj in bpy.context.scene.objects:
    if obj.type in {"MESH","FONT"}:
        groups[(obj.parent,obj.data.materials[0],bool(obj.get("exterior")),detail_floor(obj))].append(obj)
depsgraph = bpy.context.evaluated_depsgraph_get()
export_batches = []
for (parent,mat,exterior,floor_id),objects in groups.items():
    vertices,faces = [],[]
    for obj in objects:
        evaluated = obj.evaluated_get(depsgraph) if obj.type == "FONT" else None
        mesh = evaluated.to_mesh() if evaluated else obj.data
        matrix = obj.matrix_local
        offset = len(vertices)
        vertices.extend(tuple(matrix @ v.co) for v in mesh.vertices)
        faces.extend(tuple(offset+i for i in polygon.vertices) for polygon in mesh.polygons)
        if evaluated:
            evaluated.to_mesh_clear()
    export_batches.append((parent,mat,exterior,floor_id,objects[0].users_collection[0],vertices,faces))
bpy.data.batch_remove(ids=[obj for objects in groups.values() for obj in objects])
for parent,mat,exterior,floor_id,col,vertices,faces in export_batches:
    merged = bpy.data.meshes.new(mat.name)
    merged.from_pydata(vertices,[],faces)
    merged.materials.append(mat)
    node = bpy.data.objects.new(("Exterior · " if exterior else "")+mat.name,merged)
    node.parent = parent
    col.objects.link(node)
    if exterior:
        node["exterior"] = True
    if floor_id:
        node["interiorFloor"] = floor_id
bpy.ops.export_scene.gltf(filepath=os.environ.get("SANTA_ANA_GLB_OUTPUT",str(ROOT/"web/public/media/santa-ana.glb")),
                          export_format="GLB",
                          export_extras=True,export_lights=False)
