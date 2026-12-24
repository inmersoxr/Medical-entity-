"""Critical care study in Torre II, with an isolation room and staff anteroom."""
from math import pi

from spatial.service_studio import Studio


def ventilator(s,bed):
    f=s.fx
    c=s.fitout
    g=s.group('Ventilador mecánico',-1.5,-.96,parent=bed)
    f.box('Base rodante',g,c,(0,0,.18),(.64,.54,.085),'steel')
    for x in (-.236,.236):
        for y in (-.207,.207):
            f.caster(g,c,x,y)
    f.box('Columna de soporte',g,c,(0,.064,.78),(.14,.15,1.12),'steel')
    f.box('Unidad neumática',g,c,(0,.01,1.22),(.54,.46,.49),'enamel')
    f.display(g,c,-.031,-.224,1.40,.40,.24)
    for x in (-.115,.115):
        f.disc('Conector inspiratorio o espiratorio',g,c,(x,-.234,1.12),.105,.079,'steel',pitch=pi/2)
    for offset in (-.057,.057):
        f.tube('Ramal de circuito respiratorio',g,c,
               [(offset,-.28,1.11),(.40+offset,-.49,1.02),(.71+offset,-.49,1.34),
                (1.04+offset,-.30,1.30),(1.18,-.08,1.21)],.022,'glass')
    f.box('Filtro del circuito',g,c,(1.19,-.031,1.21),(.09,.12,.079),'enamel')


def review(kit):
    s=Studio(kit,'uci',24,16,(.10,.32,.53))
    f=s.fx
    c=s.fitout
    r=s.root
    s.wall((0,0),(24,0))
    s.wall((0,0),(0,16),(13.17,2.37,'window'))
    s.wall((24,0),(24,16),hide=True)
    s.wall((0,16),(24,16),(2.23,2.48,'sliding'),hide=True)
    for x in (6.8,13.6):
        s.wall((x,0),(x,7))
    for i,x in enumerate((0,6.8,13.6)):
        s.wall((x,7),(x+3.42,7),(.26,2.83,'screen'),sign='AISLAMIENTO' if i==2 else 'CUIDADOS INTENSIVOS')
        s.wall((x+3.42,7),(x+6.8,7),(.13,2.52,'sliding'))
        s.surface('Vinilo termosoldado',x+.1,.1,x+6.70,6.90)
    s.wall((20.4,3.78),(24,3.78))
    s.wall((20.4,7),(24,7),(.82,1.7,'sliding'),sign='ANTESALA')
    s.wall((20.4,0),(20.4,3.78))
    s.wall((20.4,3.78),(20.4,7),(.62,1.53,'sliding'))
    s.wall((0,12),(8,12),(2.27,2.47,'sliding'),sign='INGRESO CONTROLADO')
    s.wall((8,12),(8,16))
    s.wall((8,12),(13.7,12),(1.47,1.79,'sliding'),sign='MEDICACIÓN')
    s.wall((13.7,12),(13.7,16))
    s.wall((13.7,12),(19.6,12),(1.48,1.89,'sliding'),sign='EQUIPAMIENTO')
    s.wall((19.6,12),(19.6,16))
    s.wall((19.6,12),(24,12),(1.29,1.42,'sliding'),sign='APOYO SANITARIO')
    s.surface('Vestíbulo de familiares',.1,12.1,7.9,15.9,kit.material('Resina cálida',(.65,.57,.49)))
    s.surface('Superficie de control',7.3,9.85,15.15,11.83,kit.material('Resina de control',(.49,.61,.69)))
    s.sofa(.64,13.65,1.83,pi/2)
    s.sofa(6.92,14.58,2.0,-pi/2)
    s.plant(.65,15.34)
    s.desk(10.86,10.55,5.68,3)
    s.desk(1.52,10.58,1.74,1)
    s.bench(10.91,15.36,3.71,pi)
    f.sink(s.group('Higiene de preparación',8.49,14.12,pi/2),c,0,0)
    for x in (9.81,10.65,11.54,12.34):
        f.disc('Frasco de medicación',r,c,(x,-15.35,1.065),.11,.203,'enamel')
        f.disc('Etiqueta de seguridad',r,c,(x,-15.35,1.11),.113,.055,'blue')
    s.shelf(16.37,15.43,4.35,pi)
    f.crash_cart(r,c,14.37,-13.58)
    f.monitor_cart(r,c,18.96,-14.74)
    s.toilet(23.09,15.06)
    f.sink(s.group('Lavabo',20.23,14.89,pi/2),c,0,0)
    s.shelf(22.26,4.19,2.42)
    f.sink(s.group('Higiene de antesala',23.41,5.78,-pi/2),c,0,0)
    s.shelf(22.16,.46,2.36)
    s.bench(23.42,2.33,2.41,-pi/2)
    for i,x in enumerate((3.17,9.97,16.77)):
        bed=s.anchor('cama03',x,2.8) if i==0 else s.group('Cama física demostrativa',x,2.8)
        kit.bed_frame(bed,c)
        ventilator(s,bed)
        f.monitor_cart(bed,c,1.28,1.15)
        f.iv(bed,c,1.94,1.54,True)
        f.iv(bed,c,-2.26,1.12,True)
        f.service_rail(r,c,x,-.22,length=2.53)
        s.bench(x,.55,2.39)
        f.sink(s.group('Higiene en box',x-2.56,5.21,pi/2),c,0,0)
        kit.text('Identificación de puesto','AISLAMIENTO' if i==2 else 'PUESTO '+str(i+1),
                 (x,-5.86,.015),.245,s.ink,r,c)
    for title,x,v in [('ESPERA FAMILIAR',4.24,14.44),('CONTROL UCI',10.86,9.78)]:
        kit.text('Orientación en pavimento',title,(x,-v,.015),.25,s.accent,r,c)
    s.render('.runtime/icu-studio')
