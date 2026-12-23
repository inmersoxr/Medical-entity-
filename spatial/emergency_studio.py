"""Representative emergency department, Torre I, planta baja."""
from math import pi

from spatial.service_studio import Studio


def review(kit):
    s=Studio(kit,'emergencias-pb',26,18,(.58,.065,.078))
    f=s.fx
    c=s.fitout
    r=s.root

    # Public and ambulance fronts have separate thresholds and converge at the clinical spine.
    s.wall((0,0),(8.8,0),(1,6.7,'window'))
    s.wall((8.8,0),(26,0))
    s.wall((0,0),(0,18),(13.3,3.7,'window'))
    s.wall((26,0),(26,18),hide=True)
    s.wall((0,18),(8,18),(2.45,2.6,'sliding'),hide=True)
    s.wall((8,18),(17.5,18),hide=True)
    s.wall((17.5,18),(26,18),(3.78,3.1,'sliding'),hide=True)
    s.wall((8.8,0),(8.8,7))
    s.wall((13.5,0),(13.5,7))
    s.wall((20,0),(20,7))
    s.wall((20,3.8),(24.24,3.8))
    s.wall((24.24,0),(24.24,3.8),(.68,1.49,'sliding'))
    s.wall((24.24,3.8),(24.24,7))
    s.wall((24.24,7),(26,7),(.18,1.39,'pass'),sign='RESERVA')
    s.wall((0,7),(5,7),(.65,3.8,'window'),sign='OBSERVACIÓN')
    s.wall((5,7),(8.8,7),(.57,2.15,'sliding'))
    s.wall((8.8,7),(13.5,7),(1.37,2.15,'sliding'),sign='BOX DE ATENCIÓN')
    s.wall((13.5,7),(20,7),(1.81,2.95,'sliding'),sign='REANIMACIÓN')
    s.wall((20,7),(24.24,7),(.95,2.25,'sliding'),sign='BOX DE APOYO')
    s.wall((0,12.8),(8,12.8),(5.84,1.9,'pass'))
    s.wall((8,12.8),(8,18),(.9,1.82,'sliding'),sign='TRIAJE')
    s.wall((8,12.8),(13,12.8),(1.55,1.83,'sliding'))
    s.wall((13,12.8),(13,18),hide=True)
    s.wall((13,12.8),(17.5,12.8),(.65,1.38,'sliding'),sign='BAÑO')
    s.wall((13,15.75),(17.5,15.75))
    s.wall((17.5,12.8),(17.5,15.75))
    s.wall((17.5,15.75),(17.5,18),(.3,1.25,'pass'),hide=True)
    s.wall((17.5,12.8),(26,12.8),(3.35,3.6,'pass'),sign='TRASLADO ASISTENCIAL')
    for a,b,label in [(8,13,'Triaje'),(13,17.5,'Apoyo')]:
        s.surface(label,a+.1,12.9,b-.1,17.9)
    public_floor=kit.material("Terrazo cálido de recepción",(.74,.68,.59),0,.49)
    s.surface("Sala de espera",.10,12.90,7.90,17.90,public_floor)
    s.surface('Transferencia de ambulancias',17.6,12.9,25.9,17.9)
    s.surface('Pavimento de observación',.1,.1,8.7,6.9)
    s.surface('Pavimento de atención',8.9,.1,13.4,6.9)
    s.surface('Pavimento de reanimación',13.6,.1,19.9,6.9)
    s.surface('Pavimento técnico',20.1,.1,25.9,6.9)
    s.surface('Guía a reanimación',21.31,7.06,21.43,17.63,s.accent)
    s.surface('Guía del distribuidor',1,7.63,21.30,7.75,s.accent)

    # Reception desk faces the public entrance, while nursing faces the treatment rooms.
    s.desk(3.86,14.33,3.42,2,pi)
    for v in (15,16.46):
        s.sofa(.64,v,1.26,pi/2)
    s.sofa(1.96,17.35,1.46,pi)
    s.plant(.67,17.43)
    s.plant(6.88,17.43)
    s.desk(12.76,10.62,4.8,3,0)
    s.bench(18.22,11.96,2.72,pi)
    f.sink(r,c,16.35,-11.93)
    s.toilet(16.56,15.11)
    f.sink(s.group('Lavabo de baño',13.75,14.87,pi/2),c,0,0)
    s.shelf(14.29,17.09,1.55,pi/2)
    s.shelf(16.8,17.15,1.44,-pi/2)
    s.bench(24.97,16.42,2.45,-pi/2)
    transfer=s.group('Camilla de transferencia en espera',23.74,15.87)
    f.stretcher(transfer,c,'transport')
    kit.furniture('wheelchair_01','Silla de traslado',r,c,19.32,-16.72,.66,.95,1,s.ink,pi)
    f.sink(s.group('Lavado de manos de transferencia',25.16,14.12,-pi/2),c,0,0)

    # Only existing schedulable resources receive IDs. The additional
    # furniture reinforces the purpose of each room without changing capacity.
    triage=s.anchor('box-urg-1',10.5,15.1)
    exam=s.anchor('camilla-triaje',9.48,16.65)
    f.stretcher(exam,c,'exam')
    s.desk(11.79,14.83,1.55,1,-pi/2)
    f.monitor_cart(triage,c,-1.5,.08)
    f.sink(s.group('Higiene de triaje',12.42,17.39,pi),c,0,0)
    s.bench(11.36,17.42,1.44,pi)

    care=s.anchor('box-urg-2',11.19,3.07)
    f.stretcher(care,c,'observation')
    f.service_rail(r,c,11.19,-.2)
    f.monitor_cart(care,c,.77,1.42)
    f.iv(care,c,-1.04,1.31,True)
    s.bench(12.85,1.8,2.32,-pi/2)
    f.sink(s.group('Higiene de box',12.78,4.57,-pi/2),c,0,0)

    observation=s.anchor('box-urg-3',4.4,3.36)
    for x in (1.65,4.4,7.16):
        g=s.group('Puesto físico de observación',x-4.4,0,parent=observation)
        f.stretcher(g,c,'observation')
        f.monitor_cart(g,c,.87,1.27)
        f.iv(g,c,-.89,1.19,True)
        f.service_rail(r,c,x,-.21,length=1.82)
        s.bench(x,.63,1.08)
    for x in (3.02,5.78):
        f.curtain(r,c,x,-4.93,3.75)
    f.sink(s.group('Higiene de observación',.49,5.78,pi/2),c,0,0)

    resus=s.group('Camilla de reanimación',16.72,3.15)
    f.stretcher(resus,c,'transport')
    f.service_rail(r,c,16.72,-.21,length=2.52)
    f.monitor_cart(r,c,18.1,-1.91)
    f.iv(r,c,15.59,-1.59,True)
    f.crash_cart(r,c,14.02,-2.37)
    f.sink(s.group('Higiene de reanimación',19.37,4.48,-pi/2),c,0,0)
    s.bench(16.7,.55,3.1)
    s.bench(19.4,1.56,2.1,-pi/2)
    p=s.group('Brazo de lámpara de reanimación',16.72,3.11)
    f.tube('Anclaje y brazo articulado',p,c,[(.9,.7,3.02),(.9,.7,2.78),(.1,.18,2.71),
                                           (0,0,2.5)],.047,'steel')
    for dx in (-.24,.24):
        f.disc('Óptica médica',p,c,(dx,0,2.43),.44,.095,'enamel')
        for off in (-.11,0,.11):
            f.disc('Óptica sellada',p,c,(dx+off,0,2.373),.073,.022,'glass')
    s.shelf(22.18,.46,3.49)
    s.shelf(20.44,1.91,1.48,pi/2)
    s.bench(23.48,2.18,2.2,-pi/2)
    f.sink(s.group('Lavamanos de preparación',21.01,3.26,pi),c,0,0)
    spare=s.group('Camilla de apoyo',22.18,5.25)
    f.stretcher(spare,c,'observation')
    f.monitor_cart(spare,c,1.12,.74)
    f.service_rail(r,c,22.18,-3.97,length=2.08)
    f.sink(s.group('Higiene de box de apoyo',20.53,4.46,pi/2),c,0,0)

    for title,x,v,mat in [
        ('ACCESO PEATONAL',3.55,17.47,s.accent),('AMBULANCIAS',22.69,17.49,s.accent),
        ('ESPERA',1.88,15.33,s.ink),('TRIAJE',10.34,17.51,s.ink),
        ('CONTROL CLÍNICO',12.73,9.88,s.accent),('OBSERVACIÓN',4.4,5.85,s.ink),
        ('REANIMACIÓN',16.75,5.97,s.ink),
    ]:
        kit.text('Orientación en pavimento',title,(x,-v,.015),.228,mat,r,c)

    s.render('.runtime/emergency-studio')
