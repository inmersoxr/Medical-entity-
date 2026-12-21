"""Generate the editable reference campus from the supplied architectural images."""
from pathlib import Path
import sys
from math import atan2, cos, hypot, pi, sin, radians
from random import Random

import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from healthcare.catalog import ROOMS, topology

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
rng = Random(204)

def material(name, rgba, metallic=0, roughness=.65):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = rgba
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat

white = material("Panel marfil", (.83,.86,.86,1))
concrete = material("Hormigón claro", (.59,.61,.60,1))
stone = material("Loseta de acceso", (.67,.63,.54,1))
glass = material("Cristal azul y gris", (.095,.20,.28,1), .33, .24)
glass_light = material("Reflejo de cristal", (.21,.38,.47,1), .23, .27)
blue = material("Carpintería azul", (.023,.19,.42,1), .27)
dark = material("Metal grafito", (.043,.064,.076,1), .42)
brick = [material(f"Ladrillo terracota {i}", (r,g,b,1)) for i,(r,g,b) in enumerate(
    [(.38,.173,.102),(.47,.208,.12),(.53,.243,.14),(.42,.195,.11),(.55,.26,.15)])]
red = material("Señal de emergencias", (.58,.032,.047,1))
asphalt = material("Calzada", (.12,.15,.16,1))
plant = material("Vegetación", (.13,.30,.16,1))
plant_light = material("Copa iluminada", (.24,.41,.19,1))
bark = material("Tronco", (.25,.19,.11,1))
inside = material("Vinilo clínico", (.35,.52,.54,1))
linen = material("Textil hospitalario", (.18,.57,.64,1))
light = material("Cubierta clara", (.91,.95,.91,1))
amber = material("Iluminación de pórticos", (.87,.66,.33,1))
yellow = material("Señalética vial", (.72,.54,.14,1))
entities = {item["key"]: item for item in topology()}

def collection(name):
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    return col

def anchor(key, x, y, z, col, parent=None):
    obj = bpy.data.objects.new(key,None)
    col.objects.link(obj)
    obj.parent = parent
    obj.location = (x,y,z)
    obj["spatialId"] = key
    obj["label"] = entities[key]["attributes"]["name"]
    obj["kind"] = entities[key]["type"]
    return obj

bpy.ops.mesh.primitive_cube_add(size=1)
template = bpy.context.object
cube = template.data
bpy.data.objects.remove(template,do_unlink=True)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2)
template = bpy.context.object
sphere = template.data
bpy.data.objects.remove(template,do_unlink=True)
meshes = {}

def mesh_object(name, xyz, dims, mat, parent, col, shape=cube, rotation=0, facade=False):
    identifier = (shape.name,mat.name)
    if identifier not in meshes:
        data = shape.copy()
        data.materials.append(mat)
        meshes[identifier] = data
    obj = bpy.data.objects.new(name,meshes[identifier])
    col.objects.link(obj)
    obj.parent = parent
    obj.location = xyz
    obj.scale = dims
    obj.rotation_euler.z = rotation
    if facade:
        obj["exterior"] = True
    return obj

def box(name,x,y,z,w,d,h,material,parent,col,rotation=0,facade=False):
    return mesh_object(name,(x,y,z),(w,d,h),material,parent,col,rotation=rotation,facade=facade)

def lettering(body, xyz, size, mat, parent, col):
    curve = bpy.data.curves.new(body,type="FONT")
    curve.body = body
    curve.size = size
    curve.extrude = .025
    curve.align_x = "CENTER"
    curve.materials.append(mat)
    obj = bpy.data.objects.new("Exterior · " + body,curve)
    col.objects.link(obj)
    obj.parent = parent
    obj.location = xyz
    obj.rotation_euler.x = pi / 2
    obj["exterior"] = True
    return obj

def street_tree(x,y,z,parent,col):
    box("Tronco",x,y,z+1.2,.16,.16,2.4,bark,parent,col)
    mesh_object("Copa", (x,y,z+2.8),(1.14,1.06,1.26),plant,parent,col,sphere)
    mesh_object("Copa superior",(x+.5,y-.17,z+3.15),(.77,.71,.90),plant_light,parent,col,sphere)

site = collection("Campus · espacio público")
campus = anchor("campus",0,0,0,site)
box("Plataforma urbana",0,0,-.54,87,67,1,stone,campus,site)
box("Avenida",0,-26,-.03,86,8,.14,asphalt,campus,site)
box("Vía hacia acceso principal",-35,0,-.03,7,52,.14,asphalt,campus,site)
box("Acceso de vehículos",25,-19,.035,20,5,.10,asphalt,campus,site)
box("Sendero público",0,-19,.07,54,3,.14,concrete,campus,site)
for i in range(11):
    box("Cruce peatonal",-5+i*.85,-24,.05,.36,5,.035,white,campus,site)
    box("Carril", -36+i*7,-28,.055,3.4,.12,.025,yellow,campus,site)
for x,y in [(-27,-18),(-20,-18),(-12,-18),(8,-20),(17,-20),(27,-15),(-27,19),(-17,22),(24,21)]:
    box("Jardinera",x,y,.22,3,2.4,.43,concrete,campus,site)
    box("Jardín",x,y,.48,2.73,2.13,.12,plant,campus,site)
    street_tree(x,y,.5,campus,site)

layouts = [(-15,11,24,15,white),(13,11,22,15,white),(-14,-8,21,15,concrete),(13,-8,23,15,concrete)]
romans = ("I","II","III","IV")

def curved_facade(slab,col,w,d,floor):
    points = [(x,-d/2-2.6*(1-(x/(w/2))**2)) for x in [i*w/12-w/2 for i in range(13)]]
    for index,((ax,ay),(bx,by)) in enumerate(zip(points,points[1:])):
        x,y = (ax+bx)/2,(ay+by)/2
        length = hypot(bx-ax,by-ay)
        angle = atan2(by-ay,bx-ax)
        box("Exterior · vidrio curvo",x,y,1.72,length+.07,.19,2.84,glass_light if index%3==0 else glass,slab,col,angle,True)
        band = 3.14 if floor else 3.29
        box("Exterior · banda marfil",x,y-.17,band,length+.09,.55,.58,white,slab,col,angle,True)
        box("Exterior · montante azul",ax,ay-.17,1.68,.16,.37,2.88,blue,slab,col,angle,True)

def brick_front(slab,col,w,d,index):
    x = -w/2+2.8 if index==3 else w/2-2.8
    box("Exterior · masa terracota",x,-d/2-.20,1.73,5.6,.71,3.64,brick[0],slab,col,facade=True)
    for row in range(22):
        for column in range(7):
            dx=(column-3)*.75+(row%2)*.22
            box("Exterior · aparejo",x+dx,-d/2-.566,row*.16+.115,.70,.06,.135,
                brick[rng.randrange(len(brick))],slab,col,facade=True)

for index,(x,y,w,d,facade) in enumerate(layouts,1):
    tower_col = collection("Torre " + romans[index-1] + " · estructura")
    tower = anchor(f"torre{index}",x,y,0,tower_col,campus)
    levels = entities[f"torre{index}"]["attributes"]["levels"]
    box("Exterior · basamento",0,0,.15,w+.65,d+.65,.42,stone,tower,tower_col,facade=True)
    for floor in range(levels):
        col = collection(f"Torre {romans[index-1]} · Nivel {floor}")
        slab = anchor(f"p{index}-{floor}",0,0,.45+floor*3.52,col,tower)
        box("Losa independiente",0,0,.04,w,d,.22,concrete,slab,col)
        if index == 1:
            curved_facade(slab,col,w,d,floor)
        else:
            for bay in range(10):
                bx = (bay-4.5)*w/10
                box("Exterior · paño frontal",bx,-d/2,1.63,w/10-.10,.20,2.74,
                    glass_light if bay%3==0 else glass,slab,col,facade=True)
                box("Exterior · parteluz",bx-w/20,-d/2-.14,1.63,.15,.20,2.84,
                    blue if index==2 else dark,slab,col,facade=True)
            box("Exterior · franja de concreto",0,-d/2-.19,3.21,w+.20,.68,.52,facade,slab,col,facade=True)
        if index >= 3:
            brick_front(slab,col,w,d,index)
        box("Exterior · paño posterior",0,d/2,1.7,w,.25,2.84,glass,slab,col,facade=True)
        for sign in (-1,1):
            side = sign*w/2
            box("Exterior · muro lateral",side,0,1.58,.26,d,3.08,facade,slab,col,facade=True)
            for i in range(6):
                box("Exterior · vano lateral",side+sign*.15,(i-2.5)*d/6,1.71,.15,d/6-.27,1.59,glass,slab,col,facade=True)
        room_list = [r for r in ROOMS if r[:2]==(index,floor)]
        for num,(_,_,key,_,unit) in enumerate(room_list):
            width=(w-2)/max(1,len(room_list))
            offset=(num-(len(room_list)-1)/2)*width
            room = anchor(key,offset,0,.18,col,slab)
            box("Pavimento interior",0,0,.07,width-.4,d-1.4,.09,light,room,col)
            box("Circulación",0,-1.6,.13,width-.4,1.7,.03,inside,room,col)
            box("Tabique interior",width/2-.26,2,1.09,.13,d*.52,2.18,white,room,col)
            box("Mostrador",0,-4.15,.55,min(2.9,width*.45),.84,1.06,stone,room,col)
            if key in {"consulta","consulta2"}:
                box("Camilla de consultorio",-width*.23,1.7,.69,1.37,2.50,.52,linen,room,col)
                box("Escritorio",width*.22,2.6,.71,2.1,.89,.30,stone,room,col)
            children = [item for item in entities.values() if item["attributes"].get("parent")==key]
            for n,item in enumerate(children):
                step=min(4.85,width/max(1,len(children)))
                obj = anchor(item["key"],(n-(len(children)-1)/2)*step,2.7,.21,col,room)
                kind=item["type"]
                if kind=="Bed":
                    box("Base clínica",0,0,.44,1.38,2.30,.35,dark,obj,col)
                    box("Colchón",0,0,.69,1.26,2.16,.20,linen,obj,col)
                    box("Almohada",0,.64,.85,1.05,.53,.15,light,obj,col)
                elif kind=="OperatingRoom":
                    box("Área quirúrgica",0,0,.05,4.3,5,.08,inside,obj,col)
                    box("Mesa quirúrgica",0,0,.86,.73,2.22,.18,linen,obj,col)
                    box("Base central",0,0,.42,.38,.87,.73,white,obj,col)
                    for shift in (-1,1):
                        box("Luz quirúrgica",shift*.57,.25,2.53,.72,.61,.18,light,obj,col)
                    if item["key"]=="qx2":
                        device=anchor("monitor",1.31,1.25,0,col,obj)
                        box("Carro de monitor",0,0,.7,.47,.45,1.4,white,device,col)
                        box("Pantalla biomédica",0,0,1.48,.7,.27,.45,glass,device,col)
                elif kind=="Equipment":
                    box("Columna biomédica",0,0,.88,.39,.42,1.76,white,obj,col)
                    box("Pantalla",0,0,1.75,.83,.26,.52,glass,obj,col)
                elif kind in {"Camera","Sensor"}:
                    px,height,depth = item["attributes"]["pose"]["position"]
                    obj.location = (px,depth,height)
                    box("Soporte",0,0,.12,.14,.18,.43,concrete,obj,col)
                    box("Dispositivo",0,-.15,-.11,.46,.68,.29,white,obj,col)
                    box("Frente del dispositivo",0,-.50,-.11,.24,.05,.20,dark,obj,col)

    roof=levels*3.52+.44
    box("Exterior · azotea",0,0,roof,w+.36,d+.36,.33,facade,tower,tower_col,facade=True)
    box("Exterior · volumen técnico",1,2,roof+.69,w*.34,d*.33,1.34,concrete,tower,tower_col,facade=True)
    if index==1:
        box("Exterior · marquesina de cristal",0,-d/2-3.1,3.24,w*.72,4,.24,glass_light,tower,tower_col,facade=True)
        for pillar in (-7,7):
            box("Exterior · soporte azul",pillar,-d/2-4.5,1.56,.29,.29,3.1,blue,tower,tower_col,facade=True)
        lettering("Clínica Santa Ana",(0,-d/2-2.55,roof-.58),.76,blue,tower,tower_col)
    if index>=3:
        sx=-w/2+2.8 if index==3 else w/2-2.8
        lettering("✚",(sx,-d/2-.68,roof-1.4),1.36,blue,tower,tower_col)
        lettering("Santa Ana",(sx,-d/2-.68,roof-2.45),.68,white,tower,tower_col)
        lettering("Torre "+romans[index-1],(sx,-d/2-.68,roof-3.77),.66,white,tower,tower_col)

for z in (3.9,7.42,10.94):
    box("Conexión acristalada III–IV",-.28,-7.4,z,8.5,5.5,2.74,glass_light,campus,site)
    box("Marco estructural del puente",-.28,-7.4,z-1.4,8.6,5.63,.31,concrete,campus,site)
for x in (-14,13):
    box("Conexión de servicios",x,1.35,3.75,6,5.5,2.62,glass,campus,site)
box("Núcleo vertical acristalado",-.3,-4.02,8,3.9,4.2,16,glass,campus,site)
box("Frente de emergencias",16,-17.6,3.21,17,5,.62,concrete,campus,site)
box("Señal roja",16,-20.18,3.25,6.9,.13,.88,red,campus,site)
lettering("Emergencias",(16,-20.27,3.07),.54,white,campus,site)
for x in (9.7,22.3):
    box("Pilar de emergencias",x,-18.75,1.58,.64,.60,3.1,concrete,campus,site)
for i in range(7):
    x=10+i*2
    box("Borde terraza ajardinada",x,-17.1,3.64,1.9,1.8,.32,stone,campus,site)
    box("Plantación de terraza",x,-17.1,3.83,1.7,1.65,.27,plant,campus,site)
for i in range(5):
    box("Iluminación marquesina",11+i*2.4,-19.2,2.86,.46,.75,.14,amber,campus,site)

bpy.ops.object.light_add(type="SUN",rotation=(radians(32),radians(-24),radians(-25)))
bpy.context.object.data.energy = 2.4
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"spatial/Santa-Ana.blend"))
bpy.ops.export_scene.gltf(filepath=str(ROOT/"web/public/media/santa-ana.glb"),export_format="GLB",
                          export_extras=True,export_lights=False)
