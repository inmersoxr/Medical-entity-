"""Imaging study linked to the shared diagnostic service in Torre III."""
from math import cos, sin, pi

import bpy

from spatial.service_studio import Studio


def scanner(s,g,magnetic):
    f=s.fx
    c=s.fitout
    # Revolved section around the bore, with distinct short CT gantry and long MRI magnet.
    depth=2.04 if magnetic else .77
    bore=.405 if magnetic else .436
    radius=1.07 if magnetic else .99
    profile=[(bore,-depth/2+.065),(bore+.035,-depth/2),
             (radius-.102,-depth/2),(radius-.025,-depth/2+.05),
             (radius,-depth/2+.137),(radius,depth/2-.137),
             (radius-.025,depth/2-.05),(radius-.102,depth/2),
             (bore+.035,depth/2),(bore,depth/2-.065)]
    count=80
    vertices=[(r*cos(i*2*pi/count),y,1.22+r*sin(i*2*pi/count))
              for r,y in profile for i in range(count)]
    faces=[]
    for j in range(len(profile)):
        k=(j+1)%len(profile)
        for i in range(count):
            n=(i+1)%count
            faces.append((j*count+i,k*count+i,k*count+n,j*count+n))
    mesh=bpy.data.meshes.new('Cuerpo del imán' if magnetic else 'Gantry tomográfico')
    mesh.from_pydata(vertices,[],faces)
    mesh.materials.append(s.white)
    mesh.materials.append(s.accent)
    mesh.materials.append(s.metal)
    for polygon in mesh.polygons:
        ring=polygon.index//count
        polygon.material_index=1 if ring in (0,8) else (2 if ring==9 else 0)
        polygon.use_smooth=True
    shell=bpy.data.objects.new(mesh.name,mesh)
    c.objects.link(shell)
    shell.parent=g
    f.box('Base de equipo',g,c,(0,0,.22),(radius*1.72,depth+.065,.42),'enamel')
    f.box('Pedestal de mesa móvil',g,c,(0,-depth/2-1.12,.49),(.80,1.65,.86),'enamel')
    f.box('Guía longitudinal',g,c,(0,-depth/2-1.15,.97),(.62,1.92,.19),'steel')
    f.box('Tablero deslizante',g,c,(0,-depth/2-1.02,1.10),(.54,2.14,.084),'enamel')
    f.box('Colchoneta de posicionamiento',g,c,(0,-depth/2-1.002,1.169),(.49,1.88,.064),'blue')
    if magnetic:
        f.box('Base de bobina de cabeza',g,c,(0,-depth/2-.24,1.225),(.41,.30,.06),'enamel')
        for x in (-.18,.18):
            f.tube('Arco de bobina',g,c,[(x,-depth/2-.40,1.23),(x,-depth/2-.38,1.47),
                                       (x*.66,-depth/2-.33,1.59)],.032,'enamel')
    for x in (-.70,.70):
        f.box('Panel de posición',g,c,(x,-depth/2-.026,1.56),(.145,.03,.27),'polymer')
        for n in range(4):
            f.disc('Pulsador',g,c,(x,-depth/2-.049,1.47+n*.055),.031,.02,'cyan',pitch=pi/2)


def radiography(s,x,v):
    p=s.group('Radiografía digital',x,v)
    f,c=s.fx,s.fitout
    f.box('Columna de la mesa',p,c,(0,0,.48),(.64,1.28,.86),'enamel')
    f.box('Tablero radiotransparente',p,c,(0,0,.967),(.79,2.51,.115),'polymer')
    f.box('Detector mural',p,c,(-1.24,1.24,1.48),(.621,.154,.69),'steel')
    f.box('Carril vertical',p,c,(-1.24,1.36,1.41),(.21,.11,2.63),'enamel')
    for x1 in (-1.01,1.01):
        f.box('Riel suspendido',p,c,(x1,0,3.06),(.077,3.69,.082),'steel')
    f.box('Puente de traslación',p,c,(0,.09,2.98),(2.25,.14,.115),'steel')
    for z,size in [(2.79,.22),(2.58,.163),(2.40,.107)]:
        f.box('Columna telescópica',p,c,(0,.09,z),(size,size,.26),'steel')
    f.box('Tubo radiográfico',p,c,(0,.09,2.28),(.52,.35,.29),'enamel')
    f.box('Colimador',p,c,(0,.09,2.08),(.25,.25,.13),'polymer')
    f.display(p,c,0,-.095,2.28,.285,.14,False)


def ultrasound(s,x,v):
    f,c=s.fx,s.fitout
    g=s.group('Ecógrafo sobre carro',x,v)
    f.box('Base rodante',g,c,(0,0,.188),(.62,.62,.125),'steel')
    for dx in (-.214,.214):
        for dy in (-.214,.214):
            f.caster(g,c,dx,dy)
    f.box('Unidad de procesamiento',g,c,(0,.11,.68),(.41,.43,.87),'enamel')
    f.box('Panel de mando',g,c,(0,-.06,1.12),(.57,.47,.09),'polymer')
    f.disc('Bola de mando',g,c,(.059,-.11,1.18),.068,.035,'enamel')
    f.tube('Brazo de pantalla',g,c,[(0,.18,1.10),(.042,.19,1.45),(.0,.041,1.66)],.04,'steel')
    f.display(g,c,0,.026,1.66,.56,.329,False)
    for dx in (-.23,.23):
        f.box('Sonda',g,c,(dx,.10,1.215),(.079,.066,.147),'enamel')
        f.tube('Cable de sonda',g,c,[(dx,.08,1.17),(dx,.253,.89),(dx,.17,.60)],.012,'polymer')


def review(kit):
    s=Studio(kit,'diagnostico',29,20,(.23,.26,.58))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(29,0))
    s.wall((0,0),(0,20),(15.56,2.93,'window'))
    s.wall((29,0),(29,20),hide=True)
    s.wall((0,20),(29,20),(3.11,2.68,'sliding'),hide=True)
    for x in (8.2,16.4,23.2):
        s.wall((x,0),(x,10.68))
    for index,(x,w,name) in enumerate([(0,8.2,'RESONANCIA'),(8.2,8.2,'TOMOGRAFÍA'),(16.4,6.8,'RADIOGRAFÍA')]):
        half=w-3.12
        s.wall((x,6.60),(x+half,6.60),(.63,half-1.26,'window'),sign=name)
        s.wall((x+half,6.60),(x+w,6.60),(.49,2.13,'sliding'))
        s.wall((x+half,6.60),(x+half,10.68),(.8,1.51,'sliding'))
        s.wall((x,10.68),(x+half,10.68),(.69,1.47,'sliding'),sign='CONTROL')
        s.wall((x+half,10.68),(x+w,10.68),(.57,1.98,'sliding'))
        s.surface(name,x+.1,.1,x+w-.1,6.50)
        s.desk(x+half/2,7.43,half-.72,2)
    scanner(s,s.group('Resonador de túnel largo',3.64,2.17),True)
    scanner(s,s.anchor('imagen',12.02,2.23),False)
    radiography(s,19.47,3.07)
    s.wall((23.2,4.6),(29,4.6),(4.20,1.35,'sliding'))
    s.wall((23.2,10.68),(29,10.68),(1.78,2.04,'sliding'),sign='INTERPRETACIÓN')
    s.desk(25.61,5.91,3.62,2)
    s.bench(26.16,.62,4.45)
    s.shelf(28.48,2.67,3.16,-pi/2)
    s.wall((0,14.2),(8.6,14.2),(3.19,2.43,'pass'))
    s.wall((8.6,14.2),(8.6,20))
    s.wall((8.6,14.2),(13.8,14.2),(1.6,2.03,'sliding'),sign='ECOGRAFÍA 1')
    s.wall((13.8,14.2),(19,14.2),(1.6,2.03,'sliding'),sign='ECOGRAFÍA 2')
    s.wall((13.8,14.2),(13.8,20))
    s.wall((19,14.2),(19,20))
    s.wall((19,14.2),(24.12,14.2),(1.49,2.08,'sliding'),sign='PREPARACIÓN')
    s.wall((24.12,14.2),(24.12,20))
    s.wall((24.12,14.2),(29,14.2),(1.57,1.52,'sliding'),sign='VESTIDORES')
    s.wall((24.12,17.45),(29,17.45),(1.39,1.42,'sliding'))
    s.desk(2.22,15.62,2.78,2,pi)
    s.sofa(.68,17.65,2.18,pi/2)
    s.sofa(7.79,17.61,2.20,-pi/2)
    s.plant(.65,19.33)
    for x in (8.6,13.8):
        bed=s.group('Mesa de ecografía',x+2.59,17.39)
        f.stretcher(bed,c,'exam')
        ultrasound(s,x+1.37,16.63)
        s.bench(x+4.73,18.13,2.25,-pi/2)
        f.sink(s.group('Higiene de consultorio',x+.63,19.15,pi),c,0,0)
    p=s.group('Preparación de paciente',21.73,17.74)
    f.stretcher(p,c,'observation')
    s.bench(23.57,17.57,2.56,-pi/2)
    f.sink(s.group('Higiene de preparación',19.53,19.28,pi/2),c,0,0)
    s.shelf(28.54,18.92,1.6,-pi/2)
    s.bench(28.39,16.06,1.52,-pi/2)
    for title,x,v in [('RESONANCIA MAGNÉTICA',3.03,5.81),('TOMOGRAFÍA',11.42,5.84),
                      ('RADIOGRAFÍA',19.43,5.88),('ÁREA DE ESPERA',4.34,18.7),
                      ('ACCESO CONTROLADO RM',6.73,11.32)]:
        kit.text('Orientación en pavimento',title,(x,-v,.015),.24,s.accent,r,c)
    s.render('.runtime/imaging-studio')
