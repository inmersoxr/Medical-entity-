"""Generate the editable Santa Ana reference campus and export the web GLB."""
from pathlib import Path
import sys
import bpy
from math import radians

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from healthcare.catalog import ROOMS, topology

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"

def material(name, rgba, metallic=0, roughness=.55):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = rgba
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat

stone = material("Travertino", (.74,.70,.60,1))
white = material("Panel blanco", (.81,.84,.84,1))
glass = material("Vidrio azul", (.065,.19,.29,1), .35, .22)
dark = material("Metal grafito", (.048,.066,.078,1), .42)
asphalt = material("Calzada", (.12,.15,.16,1))
plant = material("Vegetación", (.15,.31,.20,1))
bark = material("Tronco", (.25,.19,.11,1))
inside = material("Vinilo clínico", (.34,.51,.55,1))
linen = material("Textil hospitalario", (.21,.57,.65,1))
light = material("Cubierta clara", (.90,.94,.92,1))
yellow = material("Señalética vial", (.58,.49,.23,1))
entities = {item["key"]: item for item in topology()}

def anchor(key, x, y, z, col, parent=None):
    obj = bpy.data.objects.new(key, None)
    col.objects.link(obj)
    obj.parent = parent
    obj.location = (x,y,z)
    obj["spatialId"] = key
    obj["label"] = entities[key]["attributes"]["name"]
    obj["kind"] = entities[key]["type"]
    return obj

def box(name, x,y,z, w,d,h, mat, parent, collection=None):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.name = name
    obj.parent = parent
    obj.location = (x,y,z)
    obj.dimensions = (w,d,h)
    obj.data.materials.append(mat)
    if collection:
        for source in list(obj.users_collection):
            source.objects.unlink(obj)
        collection.objects.link(obj)
    return obj

def collection(name):
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    return col

site = collection("Campus · contexto urbano")
campus = anchor("campus",0,0,0,site)
box("Terreno", 0,0,-.6, 86,66,1, stone,campus,site)
box("Avenida", 0,-25,-.06, 85,7,.2, asphalt,campus,site)
box("Calle lateral", -36,3,-.06, 6,56,.2, asphalt,campus,site)
for i in range(10):
    box("Cruce peatonal", -5+i*.85,-24,.06,.37,5,.03,light,campus,site)
    box("Señalización", -34+i*7,-28,.06,3,.1,.03,yellow,campus,site)
for x,y in [(-30,-15),(-25,-17),(-19,-18),(18,-19),(25,-18),(30,-12),(-28,21),(29,20),(3,24)]:
    box("Jardinera",x,y,.16,3.5,3,.4,plant,campus,site)
    box("Tronco",x,y,1,.24,.24,1.9,bark,campus,site)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2)
    crown=bpy.context.object
    crown.parent=campus
    crown.location=(x,y,2.7)
    crown.scale=(1.5,1.25,1.3)
    crown.data.materials.append(plant)

layouts = [(-15,-8,23,16,stone), (11,-7,20,17,white),
           (-14,11,19,15,white), (12,12,23,15,stone)]
for idx,(x,y,w,d,facade) in enumerate(layouts,1):
    tower_col = collection(f"Torre {idx} · estructura")
    tower = anchor(f"torre{idx}",x,y,0,tower_col,campus)
    levels = entities[f"torre{idx}"]["attributes"]["levels"]
    box("Basamento",0,0,.15,w+.7,d+.7,.45,stone,tower,tower_col)
    for floor in range(levels):
        col = collection(f"Torre {idx} · Piso {floor}")
        slab = anchor(f"p{idx}-{floor}",0,0,.45+floor*3.65,col,tower)
        box("Losa",0,0,.05,w,d,.23,inside,slab,col)
        box("Paño vidrio frente",0,-d/2,1.8,w,.24,3.12,glass,slab,col)
        box("Paño vidrio posterior",0,d/2,1.8,w,.25,3.12,glass,slab,col)
        for sign in (-1,1):
            side = sign*w/2
            box("Fachada lateral",side,0,1.67,.28,d,3.1,facade,slab,col)
            box("Cinturón",0,sign*(d/2+.15),3.31,w+.25,.48,.44,facade,slab,col)
            for i in range(9):
                box("Montante",w*(i/8-.5),sign*d/2,1.83,.18,.39,3.2,dark,slab,col)
        for _,_,key,_,unit in (r for r in ROOMS if r[:2]==(idx,floor)):
            room = anchor(key,0,0,.18,col,slab)
            box("Piso interior",0,0,.07,w-2,d-2,.09,light,room,col)
            box("Circulación",0,-1.6,.13,w-2,2,.03,inside,room,col)
            for i in (-1,1):
                box("Tabique interior",i*w/5,2,1.35,.16,d/2,2.7,white,room,col)
                box("Mostrador",i*w/3,-3.9,.55,2.9,.9,1.1,stone,room,col)
            children = [item for item in entities.values() if item["attributes"].get("parent")==key]
            for index,item in enumerate(children):
                obj = anchor(item["key"], -4+index*5,2.7,.2,col,room)
                if item["type"]=="Bed":
                    box("Base clínica",0,0,.44,1.38,2.30,.35,dark,obj,col)
                    box("Colchón",0,0,.69,1.26,2.16,.20,linen,obj,col)
                    box("Almohada",0,.64,.85,1.05,.53,.15,light,obj,col)
                elif item["type"]=="OperatingRoom":
                    box("Área quirúrgica",0,0,.05,4.3,5,.08,inside,obj,col)
                    box("Mesa quirúrgica",0,0,.86,.73,2.22,.18,linen,obj,col)
                    box("Base central",0,0,.42,.38,.87,.73,white,obj,col)
                    for shift in (-1,1):
                        box("Luz quirúrgica",shift*.57,.25,2.53,.72,.61,.18,light,obj,col)
                    if item["key"] == "qx2":
                        equipment = anchor("monitor",1.3,1.25,0,col,obj)
                        box("Carro de monitor",0,0,.7,.47,.45,1.4,white,equipment,col)
                        box("Pantalla biomédica",0,0,1.48,.7,.27,.45,glass,equipment,col)
                elif item["type"]=="Equipment":
                    box("Columna biomédica",0,0,.88,.39,.42,1.76,white,obj,col)
                    box("Pantalla",0,0,1.75,.83,.26,.52,glass,obj,col)
                else:
                    box("Dispositivo",0,0,.10,.54,.42,.38,glass,obj,col)
    box("Azotea",0,0,levels*3.65+.42,w+.4,d+.4,.33,facade,tower,tower_col)
    box("Volumen técnico",1,2,levels*3.65+1.2,w*.34,d*.36,1.65,dark,tower,tower_col)
    box("Marquesina",0,-d/2-1.4,3.21,w*.44,3.2,.33,white,tower,tower_col)

box("Conexión peatonal oriente", -15,1.4,3.6,6.5,6,.5,white,campus,site)
box("Conexión peatonal poniente", 11,2.5,3.6,6.5,5,.5,white,campus,site)
bpy.ops.object.light_add(type="SUN", rotation=(radians(33),radians(-24),radians(-25)))
bpy.context.object.data.energy = 2.4
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"spatial/Santa-Ana.blend"))
bpy.ops.export_scene.gltf(filepath=str(ROOT/"web/public/media/santa-ana.glb"),export_format="GLB",
                          export_extras=True,export_lights=False)
