"""Torre I, habitación 301. Composición demostrativa, en metros.
Los planos usan x hacia la derecha y v hacia el frente (-Y en Blender).
"""
import os
from math import pi, sin, cos, atan2, hypot
from pathlib import Path

import bpy
from mathutils import Vector


def review(b):
    bpy.data.batch_remove(ids=list(b.site.all_objects))
    bpy.data.collections.remove(b.site)
    scene = bpy.context.scene
    scene.name = 'Hospitalización · distribución demostrativa'
    shell = b.collection('01 · Envolvente y circulaciones')
    ward = b.collection('02 · Atención')
    cut = b.collection('03 · Muros ocultos en esta proyección')
    cut.hide_render = True
    fx = b.clinical
    floor = b.anchor('p1-3',(0,0,0),shell)
    root = b.anchor('habitacion-demo-1-3-1',(0,0,0),shell,floor)
    root['representative'] = True
    H = 2.85
    white = b.material('Yeso satinado',(.82,.87,.94))
    snow = b.material('Corian polar',(.92,.95,.98),0,.31)
    blue = b.material('Estratificado azul',(.12,.36,.51))
    mist = b.material('Linóleo celeste',(.28,.53,.67),0,.39)
    slate = b.material('Zócalo marino',(.075,.15,.24))
    inox = b.material('Aluminio anodizado',(.36,.47,.57),.52,.31)
    tile = b.material('Porcelánico perla',(.71,.78,.85),0,.34)
    green = b.material('Follaje',(.047,.21,.052))
    pane = b.material('Cristal laminado',(.38,.68,.84),0,.14)
    bsdf = pane.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Transmission Weight'].default_value = .78
    bsdf.inputs['IOR'].default_value = 1.46

    def group(name,x,v,angle=0,col=ward):
        return fx.group(name,root,col,x,-v,angle=angle)

    def part(p,name,xyz,size,mat=white,soft=False):
        return b.primitive(name,xyz,size,mat,p,p.users_collection[0],
                           shape=b.rounded if soft else b.cube)

    # Fine porcelain joints in world units, independent of the mesh UVs.
    nodes=tile.node_tree.nodes
    links=tile.node_tree.links
    pos=nodes.new('ShaderNodeNewGeometry')
    grid=nodes.new('ShaderNodeTexBrick')
    grid.offset=0
    grid.inputs['Scale'].default_value=1
    grid.inputs['Brick Width'].default_value=.82
    grid.inputs['Row Height'].default_value=.82
    grid.inputs['Mortar Size'].default_value=.003
    grid.inputs['Color1'].default_value=(.67,.75,.84,1)
    grid.inputs['Color2'].default_value=(.74,.81,.89,1)
    grid.inputs['Mortar'].default_value=(.4,.49,.57,1)
    links.new(pos.outputs['Position'],grid.inputs['Vector'])
    links.new(grid.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
    footprint = [(0,0),(13,0),(13,1.65),(16,1.65),(16,15.5),
                 (11,15.5),(11,16.3),(9,16.3),(9,15.5),(6,15.5),
                 (6,12.8),(0,12.8)]
    b.polygon('Losa escalonada',[(x,-v) for x,v in footprint],-.01,.32,white,root,shell)
    b.polygon('Pavimento continuo',[(x,-v) for x,v in footprint],0,.01,tile,root,shell)
    for x,v,w,d in [(0,0,5,4.2),(0,6,4.5,6.8),(8.6,0,4.4,5.4),
                    (13,1.65,3,4.7),(6,12.5,3,3),(11,11,5,4.5)]:
        part(root,'Pavimento de zona',(x+w/2,-v-d/2,.002),(w,d,.004),mist)

    def wall(a,c,opening=None,hidden=False):
        dx,dv=c[0]-a[0],c[1]-a[1]
        length=hypot(dx,dv)
        p=group('Muro · 2,85 m',*a,-atan2(dv,dx),cut if hidden else shell)
        def segment(start,end):
            if end-start < .001:
                return
            mid=(start+end)/2
            part(p,'Tabique',(mid,0,H/2),(end-start,.16,H))
            part(p,'Rodapié sanitario',(mid,0,.083),(end-start,.18,.16),slate)
        if not opening:
            segment(0,length)
            return
        offset,w,kind=opening
        assert 0 <= offset < offset+w <= length+.001
        segment(0,offset)
        segment(offset+w,length)
        center=offset+w/2
        sill=.74 if kind=='window' else 0
        top=2.37 if sill else 2.25
        part(p,'Dintel',(center,0,(H+top)/2),(w,.16,H-top))
        if sill:
            part(p,'Antepecho',(center,0,sill/2),(w,.16,sill))
        for h in ([sill,top] if sill else [top]):
            part(p,'Marco horizontal',(center,0,h),(w,.205,.078),inox)
        for x in [offset+.03,offset+w-.03]:
            part(p,'Jamba',(x,0,(top+sill)/2),(.06,.20,top-sill),slate)
        if kind=='pass':
            return
        if kind=='door':
            part(p,'Hoja corredera',(center,0,1.11),(w-.12,.055,2.19),snow)
            part(p,'Mirilla satinada',(center+.25,0,1.57),(.17,.064,.69),blue)
            part(p,'Tirador',(center-w/2+.19,0,1.04),(.035,.125,.36),inox,True)
            part(p,'Defensa',(center,0,.19),(w-.13,.06,.27),inox)
        else:
            n=max(2,round(w/.95))
            part(p,'Paño transparente',(center,0,(top+sill)/2),(w-.12,.026,top-sill-.08),pane)
            for i in range(1,n):
                part(p,'Montante',(offset+i*w/n,0,(top+sill)/2),(.045,.082,top-sill),slate)
            part(p,'Banda de seguridad',(center,0,1.19),(w-.12,.039,.055),blue)

    for i,a in enumerate(footprint):
        opening={0:(5.42,2.83,'glass'),1:(.19,1.27,'window'),3:(1,2.44,'window'),
                 6:(.15,1.7,'pass'),11:(8.52,1.92,'window')}.get(i)
        wall(a,footprint[(i+1)%len(footprint)],opening,3<=i<=8 or i==10)
    wall((0,4.2),(3.06,4.2),(.31,2.47,'glass'))
    wall((5,0),(5,3.65),(.21,3.28,'window'),True)
    wall((0,6),(4.5,6),(2.82,1.35,'door'))
    wall((4.5,6),(4.5,12.8),(4.52,1.4,'pass'))
    wall((2.12,6),(2.12,8.95),(.41,1.97,'window'))
    wall((2.12,8.95),(4.5,8.95),(.38,1.18,'door'))
    wall((8.6,0),(8.6,1.69),(.18,1.32,'window'))
    wall((8.6,1.69),(8.6,3.99))
    wall((8.6,3.99),(8.6,5.4),(.09,1.23,'glass'))
    wall((8.6,5.4),(10.7,5.4),(.34,1.5,'pass'),True)
    wall((10.7,5.4),(13,5.4))
    wall((13,1.65),(13,6.35),(3.14,1.42,'pass'))
    wall((13,6.35),(16,6.35),(.29,1.36,'door'))
    wall((10.7,5.4),(10.7,8.1),(1.23,1.18,'door'))
    wall((10.7,8.1),(12.2,8.1))
    wall((12.2,8.1),(13,7.3))
    wall((13,7.3),(13,6.35))
    wall((6,12.8),(8.9,12.8),(1.28,1.3,'pass'))
    wall((8.9,12.8),(8.9,14.38),(.12,1.28,'window'))
    wall((11,15.5),(11,13.3),(.35,1.5,'pass'))

    def counter(x,v,w,angle=0):
        p=group('Módulo de enfermería',x,v,angle)
        part(p,'Base retranqueada',(0,0,.08),(w-.1,.53,.16),slate)
        part(p,'Encimera',(0,0,.93),(w,.74,.082),snow)
        n=round(w/.59)
        for i in range(n):
            dx=(i+.5-n/2)*w/n
            part(p,'Armario',(dx,0,.51),(w/n-.014,.63,.76),blue)
            for z,h in [(.40,.53),(.78,.19)]:
                part(p,'Frente',(dx,-.32,z),(w/n-.025,.035,h),white,True)
                part(p,'Tirador',(dx,-.357,z+.30*h),(.19,.036,.022),inox,True)
        return p

    def plant(x,v):
        p=group('Maceta',x,v)
        b.furniture('potted_plant_01','Planta',p,ward,0,0,.94,.94,1.73,green)
        b.primitive('Jardinera',(0,0,.23),(.48,.48,.46),snow,p,ward,shape=b.cylinder)

    def bed(key,x,v,angle,shade):
        assert b.entities[key]['attributes']['parent']==root['spatialId']
        p=b.anchor(key,(x,-v,0),ward,root)
        p.rotation_euler.z=angle
        b.bed_frame(p,ward)
        for o in list(p.children):
            if o.name.startswith(('Rueda con freno','Almohada')):
                bpy.data.objects.remove(o,do_unlink=True)
                continue
            if o.name.startswith('Panel envolvente'):
                o.data.materials[0]=slate
            if o.name.startswith('Funda'):
                o.data=o.data.copy()
                o.data.materials[0]=shade
        # Draped quilt with bound edges and transverse seams.
        verts=[]
        faces=[]
        for j in range(61):
            y=-.938+1.178*j/60
            for i in range(41):
                u=i/20-1
                wave=.009*sin(22*y+2*u)+.005*cos(36*y-4*u)+.002*sin(21*u)
                z=.84-.086*abs(u)**10+wave-.013*cos(3*pi*j/60)**18
                verts.append((.466*u,y,z))
                if i and j:
                    k=len(verts)-1
                    faces.append((k-42,k-41,k,k-1))
        mesh=bpy.data.meshes.new('Acolchado')
        mesh.from_pydata(verts,[],faces)
        mesh.materials.append(shade)
        duvet=bpy.data.objects.new('Edredón',mesh)
        ward.objects.link(duvet)
        duvet.parent=p
        for face in mesh.polygons:
            face.use_smooth=True
        duvet.modifiers.new('Dobladillo','SOLIDIFY').thickness=.014
        for y in (-.79,-.75):
            b.pipe('Costura',[(x,y,.849-.086*abs(x/.466)**10+.009*sin(22*y+2*x/.466)+.005*cos(36*y-4*x/.466)) for x in [i*.023 for i in range(-20,21)]],.006,white,p,ward)
        part(p,'Dobladillo',(0,.20,.863),(.95,.15,.045),snow,True)
        part(p,'Almohadón',(0,.706,.91),(.79,.42,.167),snow,True).rotation_euler.x=.29
        for side in (-1,1):
            for y in (-.71,.68):
                fx.caster(p,ward,side*.36,y)
        return p

    plant(.71,.68)
    plant(.66,5.12)
    plant(9.25,.61)
    plant(15.32,14.92)
    bed('cama-demo-6',2.64,1.66,0,mist)
    bed('cama-demo-7',10.12,2.83,pi/2,blue)
    bed('cama-demo-8',14.68,3.2,0,mist)
    bed('cama-demo-9',13.71,12.92,0,slate)
    for x,v,a in [(2.64,.18,0),(8.78,2.83,pi/2),(14.68,1.83,0)]:
        p=group('Panel de paciente',x,v,a)
        part(p,'Cabecero',(0,.055,1.35),(2.15,.085,1.43),white)
        fx.service_rail(p,ward,0,-.05,1.96)
        part(p,'Luminaria',(0,-.05,1.95),(1.92,.12,.08),snow,True)
    fx.iv(root,ward,1.62,-1.19,True)
    counter(4.49,1.54,2.67,-pi/2)
    counter(11.25,.55,2.76)
    counter(13.56,2.24,.74)
    fx.monitor_cart(root,ward,11.7,-3.93)
    fx.iv(root,ward,15.55,-2.56)
    counter(.52,8.93,4.08,pi/2)
    fx.sink(group('Lavabo',.46,11.53,pi/2),ward,0,0)
    fx.sink(root,ward,2.76,-6.43)
    counter(3.81,6.48,1.16)
    fx.sink(root,ward,11.25,-5.92)
    counter(12.21,5.92,1.02)
    counter(8.77,7.31,3.12,pi/2)

    counter(13.58,10.83,4.31)
    fx.monitor_cart(root,ward,12.43,-11.84)
    fx.iv(root,ward,14.61,-11.71,True)
    fx.monitor_cart(root,ward,10.89,-10.56)
    b.furniture('sofa_02','Espera',root,ward,5.18,-8.44,2.79,.91,.98,blue,pi/2)
    b.furniture('sofa_02','Acompañantes',root,ward,6.66,-14.09,2.09,.92,.93,blue,pi/2)
    counter(8.16,15.01,1.42,pi)
    counter(8.11,10.98,2.08)
    fx.monitor_cart(root,ward,6.42,-9.81)
    def terminal(x,v,a=0):
        p=group('Terminal clínica',x,v,a)
        part(p,'Peana',(0,0,.993),(.29,.18,.044),inox,True)
        part(p,'Brazo de monitor',(0,.03,1.14),(.059,.06,.27),inox)
        fx.display(p,ward,0,0,1.31,.5,.32,False)
        part(p,'Teclado',(0,-.25,.99),(.36,.14,.035),slate,True)
        for i in range(4):
            part(p,'Teclas',(0,-.2-.03*i,1.01),(.33,.017,.006),white)
    terminal(8.75,7.41,pi/2)
    terminal(8.4,10.94)
    terminal(.51,8.06,pi/2)
    terminal(12.3,10.79)
    terminal(4.48,1.17,-pi/2)

    # Face the aisle with a continuous curved reception front.
    def round_end(x,v,w,a):
        p=group('Mostrador curvo',x,v,a)
        for z,h,r,mat in [(.11,.11,.36,slate),(1.04,.93,.403,blue),
                          (1.12,.08,.438,snow)]:
            points=[(w/2+r*cos(i*pi/24),r*sin(i*pi/24)) for i in range(-12,13)]
            points.extend([(-u,-y) for u,y in points])
            b.polygon('Retorno de radio continuo',points,z,h,mat,p,ward)
        for i in range(1,5):
            part(p,'Junta vertical',((i/5-.5)*w,-.406,.585),(.018,.009,.9),inox)
        part(p,'Defensa de acero',(0,-.42,.24),(w,.03,.036),inox)
    round_end(5.93,4.17,1.15,0)
    round_end(15.4,13.08,1.66,pi/2)

    def wall_storage(x,v,a,count):
        p=group('Almacenamiento elevado',x,v,a)
        for i in range(count):
            dx=(i-(count-1)/2)*.575
            part(p,'Cuerpo mural',(dx,0,1.94),(.57,.36,.81),white)
            part(p,'Puerta de armario',(dx,-.187,1.94),(.559,.034,.78),blue,True)
            part(p,'Asa de acero',(dx+.19,-.226,1.75),(.022,.035,.22),inox)
        part(p,'Luz de tarea',(0,-.14,1.51),(.55*count,.07,.042),snow)
    wall_storage(.28,9.27,pi/2,8)
    wall_storage(11.29,.28,0,4)
    wall_storage(3.78,6.29,0,2)
    wall_storage(12.17,5.69,0,2)
    for x,v in [(7.36,10.95),(13.16,10.85),(14.12,10.82)]:
        for i in range(3):
            dx=x+i*.142
            fx.disc('Frasco de material',root,ward,(dx,-v,1.065),.11,.185,'enamel')
            fx.disc('Tapón',root,ward,(dx,-v,1.17),.083,.037,'blue')
    fx.sink(group('Higiene de manos',15.55,7.52,-pi/2),ward,0,0)
    fx.iv(root,ward,6.46,-12.07)
    fx.monitor_cart(root,ward,3.36,-10.7)
    b.furniture('wheelchair_01','Silla de traslado',root,ward,1.74,-11.84,.75,1.1,1.07,slate,pi/2)
    b.furniture('dining_chair_02','Silla del puesto',root,ward,8.4,-11.76,.49,.53,.84,blue,pi)
    b.furniture('dining_chair_02','Silla del control',root,ward,9.59,-7.41,.49,.53,.84,blue,-pi/2)
    b.furniture('modern_arm_chair_01','Butaca de visita',root,ward,12.22,-2.07,.84,.83,.92,blue,-pi/3)
    for x,v in [(1.45,3.21),(15.37,5.68)]:
        b.furniture('modern_arm_chair_01','Acompañante',root,ward,x,-v,.81,.79,.93,blue,pi)
    # Supply trolley with guard rails and lockable drawers.
    p=group('Carro de curas',10.82,11.68,-pi/2)
    for x in (-.27,.27):
        for y in (-.21,.21):
            fx.caster(p,ward,x,y)
    part(p,'Cuerpo',(0,0,.58),(.65,.52,.74),white,True)
    for i in range(5):
        part(p,'Cajonera',(0,-.26,.31+i*.132),(.59,.04,.118),blue,True)
        part(p,'Tirador',(0,-.293,.33+i*.132),(.28,.031,.026),inox)
    part(p,'Bandeja',(0,0,.975),(.69,.58,.05),inox,True)
    b.pipe('Barandilla',[(-.32,-.22,1),(-.32,-.22,1.1),(-.32,.22,1.1),
                        (.32,.22,1.1),(.32,-.22,1.1),(.32,-.22,1)],.014,inox,p,ward)
    # Clear screens remain visible in the cut; keep the opaque facade in its own collection.
    def privacy(x,v,a,length):
        p=group('Mampara de privacidad',x,v,a)
        part(p,'Cristal de privacidad',(0,0,1.16),(length,.019,2.26),pane)
        for dx in (-length/2,0,length/2):
            part(p,'Perfil vertical',(dx,0,1.15),(.034,.05,2.3),inox)
        for z in (.05,1.07,2.29):
            part(p,'Perfil horizontal',(0,0,z),(length,.05,.043),inox)
    privacy(5.15,1.82,pi/2,3.22)
    privacy(13.51,9.99,0,2.74)
    privacy(1.89,12.59,0,3.42)
    def rail(x,v,a,length):
        p=group('Pasamanos sanitario',x,v,a)
        part(p,'Perfil vinílico',(0,0,.92),(length,.085,.132),blue,True)
        for i in (-.44,0,.44):
            part(p,'Anclaje',(i*length,.046,.86),(.059,.118,.081),inox)
    rail(4.68,8.11,pi/2,3.93)
    rail(11.44,8.28,0,1.39)
    rail(15.26,6.53,0,1.19)
    rail(1.54,5.82,pi,2.42)
    rail(6.65,12.99,0,.92)
    for x,v,a in [(4.59,6.88,pi/2),(10.61,6.31,-pi/2),(3.94,.09,0),(13.11,4.15,pi/2)]:
        p=group('Llamada de asistencia',x,v,a)
        part(p,'Placa',(0,0,1.59),(.31,.032,.23),blue,True)
        for z in (1.63,1.56):
            part(p,'Indicador',(0,-.018,z),(.18,.009,.019),snow)
    # Stainless supply run and treatment chair in the west alcove.
    p=group('Preparación',1.47,6.51)
    fx.sink(p,ward,0,0)
    fx.phlebotomy(root,ward,2.08,-9.77,-pi/2)
    # The short run beside the return leaves the approach to the sliding door free.
    counter(15.50,8.94,1.77,-pi/2)

    fx.iv(root,ward,9.2,-1.84,True)
    render(scene)


def render(scene):
    scene.render.engine='CYCLES'
    scene.cycles.samples=int(os.getenv('SAMPLES','24'))
    scene.cycles.use_denoising=False
    scene.cycles.max_bounces=6
    scene.world=bpy.data.worlds.new('Cielo')
    scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=(.73,.85,1,1)
    bg.inputs[1].default_value=.58
    center=Vector((8.09,-7.34,.80))
    for xyz,energy,size in [((4,-11,14),2550,7),((13,-2,11),1100,7)]:
        bpy.ops.object.light_add(type='AREA',location=xyz)
        light=bpy.context.object
        light.data.energy=energy
        light.data.shape='DISK'
        light.data.size=size
        light.rotation_euler=(center-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=center+Vector((30,-30,47)))
    cam=scene.camera=bpy.context.object
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'
    cam.data.ortho_scale=20.9
    scene.render.film_transparent=True
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.overlay.show_overlays=False
                space.shading.color_type='MATERIAL'
                space.region_3d.view_perspective='CAMERA'
    bpy.context.view_layer.layer_collection.children['03 · Muros ocultos en esta proyección'].hide_viewport=True
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.resolution_x=scene.render.resolution_y=int(os.getenv('SIZE','1600'))
    scene.render.resolution_percentage=100
    out=Path('.runtime/ward').resolve()
    out.mkdir(parents=True,exist_ok=True)
    scene.render.filepath=str(out/'vista.png')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Hospitalizacion.blend'),compress=True)
    bpy.ops.render.render(write_still=True)
