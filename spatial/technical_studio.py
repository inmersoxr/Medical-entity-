"""Torre II service level with repair, calibration and separated technical stores."""
from math import pi

from spatial.icu_studio import ventilator
from spatial.service_studio import Studio
from spatial.support_studios import sign


def review(kit):
    s=Studio(kit,'tecnica-t2',20.6,13.8,(.24,.37,.46))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(20.6,0))
    s.wall((0,0),(0,13.8),(6.3,3.0,'sliding'),sign='TRASLADO DE EQUIPOS')
    s.wall((20.6,0),(20.6,13.8),hide=True)
    s.wall((0,13.8),(20.6,13.8),hide=True)
    for x in (6.4,13.73):
        s.wall((x,0),(x,5.65))
    for left,right,label in ((0,6.4,'RECEPCIÓN Y DIAGNÓSTICO'),(6.4,13.73,'TALLER BIOMÉDICO'),
                             (13.73,20.6,'INSTALACIONES')):
        s.wall((left,5.65),(right,5.65),(1.79,2.0,'sliding'),sign=label)
        s.surface(label,left+.11,.1,right-.1,5.54)
    s.wall((8.0,8.91),(8.0,13.8))
    s.wall((13.85,8.91),(13.85,13.8))
    for left,right,label in ((0,8,'EQUIPOS VERIFICADOS'),(8,13.85,'REPUESTOS'),(13.85,20.6,'LIMPIEZA TÉCNICA')):
        s.wall((left,8.91),(right,8.91),(1.63,2.0,'sliding'),sign=label)
    s.desk(4.47,2.01,2.47,1)
    s.shelf(.57,2.08,2.6,pi/2)
    f.monitor_cart(s.group('Recepción de equipo para diagnóstico',4.92,4.18),c,0,0)
    s.bench(9.90,.61,5.36)
    f.service_rail(r,c,9.87,-.15,length=4.15)
    for x in (8.68,10.88):
        p=s.group('Analizador de seguridad eléctrica',x,.68,pi)
        f.box('Equipo de ensayo y calibración',p,c,(0,0,1.09),(.41,.37,.31),'enamel')
        f.display(p,c,-.054,.17,1.14,.24,.14,False)
        f.tube('Cable de ensayo',p,c,[(.15,.20,1.07),(.29,.23,1.0),(.39,.13,.98),(.37,-.14,.98)],.009,'cyan')
    ventilator(s,s.group('Ventilador en calibración',13.41,2.65))
    f.monitor_cart(s.group('Carro de prueba',8.39,3.50),c,0,0)
    s.shelf(13.12,2.85,2.83,-pi/2)

    for x in (15.23,17.03,18.83):
        p=s.group('Armario técnico',x,.62,pi)
        s.part(p,'Carcasa',(0,0,1.01),(1.12,.75,1.99),s.metal,True)
        s.part(p,'Panel de inspección',(0,-.39,1.09),(.93,.055,1.72),s.ink,True)
        s.part(p,'Tirador',(.30,-.43,1.12),(.053,.09,.28),s.white,True)
        f.display(p,c,-.19,-.425,1.57,.27,.16,False)
    for x in (17.85,19.47):
        pump=s.group('Equipo de recirculación',x,3.62)
        f.box('Bancada antivibratoria',pump,c,(0,0,.087),(1.36,1.01,.16),'steel')
        f.disc('Motor',pump,c,(-.18,0,.52),.59,.74,'blue',pitch=pi/2)
        f.disc('Tapa del cuerpo',pump,c,(-.18,-.38,.52),.47,.084,'steel',pitch=pi/2)
        f.tube('Tubería de servicio',pump,c,[(.2,0,.61),(.54,0,.61),(.54,.33,.77),(.54,.6,.97),(.54,.6,2.45)],.068,'steel')
        f.disc('Acoplamiento desmontable',pump,c,(.54,.6,1.47),.20,.068,'cyan')

    for x in (4.2,5.08):
        kit.furniture('wheelchair_01','Silla de ruedas disponible',r,c,x,-12.58,.69,.96,.99,s.ink,pi)
    f.monitor_cart(s.group('Monitor verificado',6.52,12.58),c,0,0)
    s.shelf(.59,11.32,3.29,pi/2)
    for x in (9.27,11.91,17.14,19.51):
        s.shelf(x,13.22,1.77,pi)
    s.shelf(13.21,10.87,2.18,-pi/2)
    f.sink(s.group('Lavado de útiles',19.72,10.35,-pi/2),c,0,0)
    sign(s,'GALERÍA DE TRASLADO',7.98,7.39)
    s.render('.runtime/tecnica-t2-studio')
