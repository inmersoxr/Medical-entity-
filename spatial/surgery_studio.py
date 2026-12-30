"""Representative perioperative unit around the two theatres in Torre III."""
from math import cos, sin, pi

from spatial.service_studio import Studio


def theatre(s,key,x,v=6.7,angle=0):
    k=s.b
    f=s.fx
    c=s.fitout
    room=s.anchor(key,x,v)
    room.rotation_euler.z=angle
    f.box('Base en acero de mesa quirúrgica',room,c,(0,0,.123),(.68,1.20,.19),'steel')
    f.box('Columna electrohidráulica',room,c,(0,.16,.46),(.49,.55,.61),'steel')
    for y,length,z in [(-.65,.62,.81),(.025,.69,.827),(.62,.47,.86),(.993,.225,.87)]:
        f.box('Segmento articulado de mesa',room,c,(0,y,z),(.62,length,.09),'polymer')
        for dx in (-.33,.33):
            f.box('Riel de accesorios',room,c,(dx,y,z-.044),(.034,length-.018,.036),'steel')
    for side in (-1,1):
        f.box('Apoyabrazos de anestesia',room,c,(side*.59,.52,.864),(.44,.145,.048),'polymer')
        f.tube('Soporte articulado',room,c,[(side*.29,.47,.73),(side*.41,.52,.70),
                                           (side*.59,.52,.82)],.027,'steel')
    for dx,y,z in [(-.56,-.29,2.50),(.69,.29,2.62)]:
        side=1 if dx>0 else -1
        f.tube('Suspensión articulada',room,c,
               [(side*1.45,.32,3.08),(side*1.45,.32,2.9),(dx,y,2.87),(dx,y,z+.05)],
               .042,'steel')
        f.disc('Cabezal LED',room,c,(dx,y,z),.64,.102,'enamel')
        for i in range(7):
            phase=i*2*pi/7
            f.disc('Lente',room,c,(dx+.202*cos(phase),y+.202*sin(phase),z-.055),.11,.022,'glass')
        f.disc('Empuñadura estéril',room,c,(dx,y,z-.123),.075,.179,'blue')
    g=s.group('Estación de anestesia',.17,-1.88,parent=room)
    f.box('Carcasa de anestesia',g,c,(0,0,.64),(.83,.58,1.04),'enamel')
    f.box('Panel de conexiones',g,c,(0,-.297,.95),(.67,.033,.23),'steel')
    f.box('Superficie de trabajo',g,c,(0,-.03,1.17),(.85,.68,.056),'counter')
    f.box('Ventilador integrado',g,c,(.08,.075,1.36),(.61,.36,.32),'enamel')
    f.display(g,c,.09,-.115,1.38,.47,.26)
    for i in range(3):
        dx=-.235+i*.235
        f.disc('Selector de gas',g,c,(dx,-.334,.97),.09,.05,'blue',pitch=pi/2)
        f.box('Vaporizador',g,c,(dx,.23,1.44),(.17,.19,.29),'polymer')
    for dx in (-.35,.35):
        for y in (-.21,.21):
            f.caster(g,c,dx,y)
    f.tube('Circuito respiratorio',g,c,[(-.38,-.21,1.18),(-.58,-.38,1.12),
                                       (-.52,-.63,.82),(-.19,-.81,.92)],.029,'glass')
    g=s.group('Instrumental preparado',-2.28,1.15,parent=room)
    for x1 in (-.60,.60):
        for y in (-.24,.24):
            f.caster(g,c,x1,y)
            f.box('Pata tubular',g,c,(x1,y,.51),(.047,.048,.64),'steel')
    f.box('Bandeja inoxidable',g,c,(0,0,.874),(1.36,.64,.056),'steel')
    for i in range(8):
        dx=-.51+i*.142
        f.tube('Instrumento preparado',g,c,[(dx,-.19,.918),(dx,-.01,.92),
                                             (dx+.031,.19,.918)],.011,'steel')
    if key=='qx2':
        monitor=k.anchor('monitor',(1.57,1.74,0),c,room)
        f.monitor_cart(monitor,c,0,0)
    else:
        f.monitor_cart(room,c,1.57,1.74)
    f.iv(room,c,-1.63,1.81,True)
    f.crash_cart(room,c,2.7,.25)
    if key in ("qx1","qx2"):
        s.bench(x+3.55,7.75,2.03,-pi/2)


def review(kit):
    s=Studio(kit,'cirugia',27,23,(.09,.35,.37))
    f=s.fx
    c=s.fitout
    r=s.root

    s.wall((0,0),(18,0),sign='CORREDOR DE RETORNO')
    s.wall((18,0),(27,0),(1.65,1.95,'sliding'),sign='RETIRO DE MATERIAL')
    s.wall((0,0),(0,23),(17.24,3.04,'window'))
    s.wall((27,0),(27,23),hide=True)
    s.wall((0,23),(27,23),(20.05,2.7,'sliding'),hide=True)
    s.wall((0,3.05),(9,3.05),(1.08,1.88,'sliding'))
    s.wall((9,3.05),(18,3.05),(1.08,1.88,'sliding'))
    s.wall((9,3.05),(9,11.12))
    s.wall((18,0),(18,11.12),(.64,1.8,'sliding'))
    s.wall((18,6.21),(27,6.21))
    s.wall((22.56,0),(22.56,6.21),(2.74,1.79,'sliding'))
    s.wall((22.56,6.21),(22.56,11.12))
    s.wall((0,11.12),(9,11.12),(3.28,2.52,'sliding'),sign='QUIRÓFANO 01')
    s.wall((9,11.12),(18,11.12),(3.28,2.52,'sliding'),sign='QUIRÓFANO 02')
    s.wall((18,11.12),(22.56,11.12),(.87,2.08,'sliding'),sign='RESERVA ESTÉRIL')
    s.wall((22.56,11.12),(27,11.12),(.83,2.08,'sliding'),sign='EQUIPOS')
    s.wall((0,16.1),(8.4,16.1),(3.2,2.55,'sliding'),sign='PREOPERATORIO')
    s.wall((8.4,16.1),(17.6,16.1),(3.9,2.82,'sliding'),sign='RECUPERACIÓN')
    s.wall((17.6,16.1),(27,16.1),(2.38,2.7,'sliding'),sign='ACCESO CONTROLADO')
    s.wall((8.4,16.1),(8.4,23),hide=True)
    s.wall((17.6,16.1),(17.6,23),hide=True)
    s.wall((23.4,16.1),(23.4,23),(3.22,1.5,'sliding'))
    s.wall((23.4,19.06),(27,19.06),(.62,1.36,'sliding'))
    s.surface('Retorno de material utilizado',.1,.1,17.9,2.95,kit.material('Vinilo de logística',(.65,.49,.35)))
    s.surface('Quirófano 01',.1,3.15,8.9,11.02)
    s.surface('Quirófano 02',9.1,3.15,17.9,11.02)
    s.surface('Preparación',.1,16.2,8.3,22.9)
    s.surface('Recuperación',8.5,16.2,17.5,22.9)
    s.surface('Eje de circulación clínica',.15,13.7,26.85,13.8,s.accent)

    theatre(s,'qx1',4.54)
    theatre(s,'qx2',13.54)
    for x in (7.41,16.46):
        p=s.group('Lavado quirúrgico',x,11.91,pi)
        f.sink(p,c,-.48,0)
        f.sink(p,c,.48,0)
        s.part(p,'Salpicadero continuo',(0,.263,1.28),(1.76,.076,.74),s.metal)
    for x in (19.04,21.98):
        s.shelf(x,8.69,3.36,pi/2 if x<20 else -pi/2)
    s.shelf(25.72,7.03,1.93)
    f.crash_cart(r,c,24.55,-8.45)
    f.monitor_cart(r,c,25.97,-9.61)
    s.bench(20.26,.63,3.40)
    f.sink(s.group('Recepción de instrumental utilizado',19.05,2.53,pi/2),c,0,0)
    s.shelf(21.97,4.67,1.94,-pi/2)
    s.shelf(25.68,.64,1.98)
    s.bench(26.36,3.47,2.66,-pi/2)
    for x in (2.08,6.32,9.92,13.1,16.24):
        p=s.group('Puesto perioperatorio',x,20.82,pi)
        f.stretcher(p,c,'observation')
        f.monitor_cart(p,c,.89,1.32)
        f.iv(p,c,-.87,1.27,True)
        f.service_rail(p,c,0,2,length=1.92)
    for x in (4.17,11.52,14.67):
        f.curtain(r,c,x,-22.6,3.6)
    s.desk(10.18,17.77,2.55,2,pi)
    s.bench(2.42,17.23,2.94)
    f.sink(r,c,.64,-17.23)
    s.desk(19.14,18.72,1.75,1,-pi/2)
    s.sofa(19.26,21.96,2.26,pi)
    s.plant(18.36,22.51)
    s.shelf(26.48,21.19,2.44,-pi/2)
    s.bench(25.06,19.68,2.13)
    s.toilet(26.1,18.22)
    f.sink(s.group('Lavabo de vestuarios',25.22,16.74,pi),c,0,0)
    camera=s.anchor('camaraqx',23.23,15.87)
    camera.location.z=2.75
    camera['relativePose']='Posición demostrativa con vista al acceso controlado'
    f.box('Montaje de cámara',camera,c,(0,0,.08),(.098,.22,.14),'steel')
    f.box('Carcasa de cámara',camera,c,(0,.15,-.07),(.16,.33,.15),'enamel')
    f.box('Óptica',camera,c,(0,.316,-.069),(.12,.023,.11),'polymer')
    for title,x,v,material in [
        ('PREPARACIÓN',4.39,18.04,s.ink),('RECUPERACIÓN',14.7,18.30,s.ink),
        ('CONTROL QUIRÚRGICO',21.37,21.0,s.accent),('RETORNO DE MATERIAL',8.95,1.5,s.ink),
        ('LAVADO',7.43,12.75,s.accent),('LAVADO',16.47,12.75,s.accent),
        ('QUIRÓFANO 01',4.53,9.59,s.ink),('QUIRÓFANO 02',13.53,9.59,s.ink),
    ]:
        kit.text('Orientación en pavimento',title,(x,-v,.015),.235,material,r,c)
    s.render('.runtime/surgery-studio')
