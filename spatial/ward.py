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

    footprint=[(0,0),(14,0),(14,5.5),(17.4,5.5),(17.4,12.5),(14,12.5),(14,18),(0,18)]
    b.polygon('Losa escalonada',[(x,-v) for x,v in footprint],-.01,.32,white,root,shell)
    b.polygon('Pavimento continuo',[(x,-v) for x,v in footprint],0,.01,tile,root,shell)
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

    def terminal(x,v,a=0):
        p=group('Terminal clínica',x,v,a)
        part(p,'Peana',(0,0,.993),(.29,.18,.044),inox,True)
        part(p,'Brazo de monitor',(0,.03,1.14),(.059,.06,.27),inox)
        fx.display(p,ward,0,0,1.31,.5,.32,False)
        part(p,'Teclado',(0,-.25,.99),(.36,.14,.035),slate,True)
        for i in range(4):
            part(p,'Teclas',(0,-.2-.03*i,1.01),(.33,.017,.006),white)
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
    def wall_storage(x,v,a,count):
        p=group('Almacenamiento elevado',x,v,a)
        for i in range(count):
            dx=(i-(count-1)/2)*.575
            part(p,'Cuerpo mural',(dx,0,1.94),(.57,.36,.81),white)
            part(p,'Puerta de armario',(dx,-.187,1.94),(.559,.034,.78),blue,True)
            part(p,'Asa de acero',(dx+.19,-.226,1.75),(.022,.035,.22),inox)
        part(p,'Luz de tarea',(0,-.14,1.51),(.55*count,.07,.042),snow)

    wall((0,0),(7,0),(.18,1.32,'window'))
    wall((7,0),(14,0),(.18,1.32,'window'))
    wall((0,0),(0,5.5),(1,2.6,'window'))
    wall((0,5.5),(0,12.5),(2.3,2.4,'pass'))
    wall((0,12.5),(0,18),(1.7,2.7,'window'))
    wall((14,5.5),(17.4,5.5))
    wall((17.4,5.5),(17.4,12.5),hidden=True)
    wall((14,12.5),(17.4,12.5),hidden=True)
    wall((14,5.5),(14,9),(.8,1.65,'door'))
    wall((14,9),(14,12.5),(.8,1.65,'door'))
    wall((14,9),(17.4,9))
    for start in (0,12.5):
        wall((7,start),(7,start+5.5))
        wall((14,start),(14,start+5.5),(3.12 if start==0 else .28,2.1,'window'),True)
    for x in (0,7):
        wall((x,18),(x+7,18),(.18,1.32,'window'),True)

    def suite(key,x,rear,shade):
        sign=1 if rear else -1
        edge=0 if rear else 18
        angle=0 if rear else pi
        def v(d):
            return edge+sign*d
        part(root,'Suelo de habitación',(x+3.5,-v(2.75),.002),(6.98,5.48,.004),mist)
        wall((x,v(5.5)),(x+7,v(5.5)),(2.22,1.96,'door'),rear)
        wall((x+4.55,v(5.5)),(x+4.55,v(2.8)),(.32,1.25,'door'))
        wall((x+4.55,v(2.8)),(x+7,v(2.8)),hidden=not rear)
        part(root,'Baño privado',(x+5.78,-v(4.15),.005),(2.38,2.62,.002),tile)
        wc=group('Inodoro suspendido',x+6.33,v(3.39),angle)
        part(wc,'Cisterna',(0,.36,.54),(.49,.21,1.08),snow,True)
        part(wc,'Sanitario',(0,0,.29),(.39,.61,.28),snow,True)
        fx.disc('Asiento',wc,ward,(0,0,.45),.411,.047,'enamel').scale.y=.55
        fx.disc('Cubeta',wc,ward,(0,0,.476),.26,.005,'steel').scale.y=.35
        for side in (-.32,.32):
            b.pipe('Apoyo abatible',[(side,.47,.78),(side,-.24,.78),(side,-.24,.66),(side,.47,.66)],.021,inox,wc,ward)
        fx.sink(group('Lavabo privado',x+6.59,v(4.94),-pi/2),ward,0,0)
        bed(key,x+2.65,v(1.67),angle,shade)
        p=group('Cabecero equipado',x+2.65,v(.19),angle)
        part(p,'Revestimiento',(0,.055,1.36),(2.1,.084,1.47),blue)
        fx.service_rail(p,ward,0,-.06,1.95)
        part(p,'Luz de lectura',(0,-.05,1.89),(1.82,.13,.085),snow,True)
        counter(x+1.57,v(.55),.69,angle)
        fx.monitor_cart(group('Vigilancia',x+4.29,v(.58),angle),ward,0,0)
        fx.iv(root,ward,x+5.04,-v(.55),True)
        counter(x+6.47,v(1.43),2.32,-pi/2)
        if x==0:
            wall_storage(x+6.72,v(1.43),-pi/2,4)
        b.furniture('modern_arm_chair_01','Sillón de acompañante',root,ward,x+.57,-v(2.13),.8,.75,1,blue,pi/2)
        plant(x+.74,v(.7))
        counter(x+.54,v(4.38),1.48,pi/2)
        fx.sink(group('Higiene de entrada',x+.42,v(3.24),pi/2),ward,0,0)

    suite('cama-demo-6',0,True,mist)
    suite('cama-demo-7',7,True,blue)
    suite('cama-demo-8',0,False,blue)
    suite('cama-demo-9',7,False,mist)

    # Central control with a direct view of the entrance and two clear aisles.
    round_end(5.73,9,1.44,-pi/2)
    counter(7.78,8,3.13,0)
    terminal(7.08,7.98)
    terminal(8.55,7.98)
    for x in (7.08,8.55):
        b.furniture('dining_chair_02','Puesto de control',root,ward,x,-8.83,.52,.55,.89,blue,pi)
    counter(7.42,10.03,2.36,pi)
    fx.monitor_cart(root,ward,15.66,-8.38)
    for v,a in [(6.22,0),(11.78,pi)]:
        b.furniture('sofa_02','Espera familiar',root,ward,1.22,-v,1.98,.89,.99,blue,a)
    b.furniture('wheelchair_01','Traslado',root,ward,13.2,-8.94,.75,1.03,1.07,slate,-pi/2)
    # Clean preparation and a separate sanitary utility room.
    counter(15.38,6.05,2.24)
    wall_storage(15.38,5.79,0,4)
    fx.sink(root,ward,16.96,-5.96)
    counter(16.88,7.64,2.17,-pi/2)
    for x in (14.65,15.34,16.06):
        for i in range(3):
            fx.disc('Frasco',root,ward,(x+.14*i,-6.1,1.066),.116,.186,'enamel')
            fx.disc('Tapón',root,ward,(x+.14*i,-6.1,1.17),.09,.022,'blue')
    fx.sink(root,ward,14.71,-9.45)
    counter(16.21,9.52,2.08)
    wall_storage(16.21,9.29,0,3)
    for y in (10.58,11.36):
        p=group('Recogida diferenciada',16.8,y)
        part(p,'Contenedor',(0,0,.4),(.54,.58,.78),white,True)
        part(p,'Tapa',(0,0,.81),(.56,.6,.065),blue if y<11 else slate,True)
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
    center=Vector((7.08,-8.97,1.25))
    for xyz,energy,size in [((4,-11,14),2550,7),((13,-2,11),1100,7)]:
        bpy.ops.object.light_add(type='AREA',location=xyz)
        light=bpy.context.object
        light.data.energy=energy
        light.data.shape='DISK'
        light.data.size=size
        light.rotation_euler=(center-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=center+Vector((30,-30,55)))
    cam=scene.camera=bpy.context.object
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'
    cam.data.ortho_scale=23.65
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
