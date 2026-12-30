"""Public café, staffed servery and separately routed dish return."""
from math import pi

from spatial.lab_studio import cold_storage
from spatial.service_studio import Studio
from spatial.support_studios import sign


def table(s,x,v,wide=False):
    p=s.group('Mesa de comedor' if wide else 'Mesa de cafetería',x,v)
    w=1.48 if wide else .84
    s.part(p,'Encimera de roble',(0,0,.762),(w,.83,.062),s.wood,True)
    s.part(p,'Pedestal',(0,0,.39),(.11,.11,.71),s.metal,True)
    s.part(p,'Base de pedestal',(0,0,.035),(.58,.54,.06),s.metal,True)
    seats=[(-.37,-.70,0),(.37,-.70,0),(-.37,.70,pi),(.37,.70,pi)] if wide else [(0,-.69,0),(0,.69,pi)]
    for dx,dy,a in seats:
        s.b.furniture('dining_chair_02','Silla de comedor',p,s.fitout,dx,dy,.47,.50,.86,s.accent,a)


def counter(s,x,v,width,kind):
    p=s.group(kind,x,v)
    s.part(p,'Cuerpo de servicio',(0,0,.49),(width,.73,.95),s.accent,True)
    s.part(p,'Cubierta de superficie sólida',(0,0,.979),(width+.065,.83,.071),s.white,True)
    for dx in (-width/2+.07,width/2-.07):
        s.part(p,'Listón vertical',(dx,-.374,.48),(.047,.035,.86),s.wood)
    if kind=='Vitrina de servicio':
        for dx in (-width/2+.08,width/2-.08):
            s.part(p,'Extremo de vitrina',(dx,0,1.26),(.039,.52,.50),s.metal)
        s.part(p,'Pantalla de vidrio',(0,-.275,1.28),(width-.14,.035,.46),s.glass)
        s.part(p,'Estante higiénico',(0,0,1.25),(width-.14,.44,.048),s.white)
        s.part(p,'Tapa de vitrina',(0,0,1.51),(width-.13,.55,.053),s.glass)
        for n in range(5):
            dx=(n-2)*.38
            s.part(p,'Cubeta gastronómica',(dx,.015,1.038),(.31,.40,.065),s.metal,True)
            s.part(p,'Inserto de exhibición',(dx,.015,1.073),(.24,.34,.026),s.wood,True)
    else:
        s.fx.display(p,s.fitout,.28,.025,1.255,.36,.223,False)


def review(kit,key='cafeteria-panoramica'):
    panoramic=key=='cafeteria-panoramica'
    s=Studio(kit,key,22.4,14.4,(.16,.38,.31) if panoramic else (.16,.42,.46))
    f,c,r=s.fx,s.fitout,s.root
    terrace=kit.material('Loseta exterior',(.55,.58,.50))
    public=kit.material('Terrazo claro',(.73,.67,.55))
    work=kit.material('Resina antideslizante',(.46,.56,.55))
    s.surface('Comedor y circulación',.1,.1,22.3,10.39,public)
    s.surface('Terraza accesible',.1,10.61,22.3,14.29,terrace)
    s.surface('Pavimento de servicio',.12,.13,22.28,4.31,work,level=.009)
    s.wall((0,0),(22.4,0),(18.68,2.10,'sliding'),sign='INGRESO DE SUMINISTROS')
    s.wall((0,0),(0,10.5),(5.58,2.41,'sliding'))
    s.wall((22.4,0),(22.4,10.5),hide=True)
    for a,b,opening in [(0,8.1,(.69,6.62,'window')),(8.1,13.0,(1.26,2.43,'sliding')),
                        (13.0,22.4,(.60,7.94,'window'))]:
        s.wall((a,10.50),(b,10.50),opening,hide=True)
    for x in (0,22.4):
        p=s.group('Barandal de terraza',x,12.46,pi/2)
        s.part(p,'Antepecho',(0,0,.18),(3.92,.17,.36),s.white)
        for dx in (-1.80,0,1.80):
            s.part(p,'Montante',(dx,0,.70),(.056,.064,1.),s.metal)
        s.part(p,'Vidrio laminado de protección',(0,0,.739),(3.61,.052,.72),s.glass)
        s.part(p,'Pasamanos',(0,0,1.143),(3.87,.08,.075),s.metal)
    r_guard=s.group('Barandal frontal de terraza',11.2,14.30)
    for x in range(-10,11,2):
        s.part(r_guard,'Montante',(x,0,.59),(.052,.055,1.17),s.metal)
    s.part(r_guard,'Pasamanos',(0,0,1.15),(22.4,.075,.075),s.metal)
    s.part(r_guard,'Vidrio de terraza',(0,0,.65),(22.35,.04,.84),s.glass)

    # Public arrival, queue, service, seating and covered tray return.
    s.wall((0,4.42),(3.95,4.42),(1.24,1.31,'sliding'),sign='LAVADO')
    s.wall((3.95,0),(3.95,4.42),(.78,1.40,'sliding'))
    s.wall((3.95,4.42),(7.45,4.42),(.47,2.44,'hatch'),sign='DEVOLUCIÓN')
    s.wall((7.45,4.42),(16.25,4.42),(.70,7.54,'hatch'),sign='SERVICIO Y CAJA')
    s.wall((16.25,4.42),(22.4,4.42),(3.06,1.63,'sliding'))
    counter(s,9.42,3.78,2.94,'Vitrina de servicio')
    counter(s,12.63,3.78,2.94,'Vitrina de servicio')
    counter(s,15.15,3.78,1.41,'Caja y retiro')
    s.bench(5.61,3.95,2.38)
    s.bench(8.77,.61,3.56)
    s.bench(13.47,.61,4.14)
    f.sink(s.group('Lavado exclusivo de manos',16.48,.56),c,0,0)
    f.sink(s.group('Lavado de utensilios',1.0,.65),c,0,0)
    f.sink(s.group('Enjuague de utensilios',1.81,.65),c,0,0)
    s.shelf(3.38,2.59,2.49,-pi/2)
    cold_storage(s,18.0,.79)
    s.shelf(21.83,2.39,2.35,-pi/2)
    for x in (7.6,8.14,13.53,14.0):
        f.disc('Porcelana de servicio',r,c,(x,-.64,.979),.25,.05,'enamel')
    g=s.group('Horno de regeneración',11.42,.64)
    f.box('Módulo térmico',g,c,(0,0,.82),(.88,.83,1.52),'steel')
    f.box('Puerta de regeneración',g,c,(0,-.425,.90),(.76,.053,1.18),'polymer')
    f.display(g,c,.21,-.459,1.38,.23,.18,False)
    for x,v,w in ((2.46,8.42,True),(5.15,8.42,True),(8.11,8.42,False),
                  (12.97,8.42,True),(16.17,8.42,True),(19.52,7.43,True),
                  (3.48,12.45,True),(7.2,12.45,True),(14.88,12.45,True),(18.84,12.45,True)):
        table(s,x,v,w)
    for x,v in ((.64,9.64),(21.74,9.81),(1.31,12.71),(21.26,13.12)):
        s.plant(x,v)
    sign(s,'FILA DE SERVICIO',11.8,5.85)
    sign(s,'COMEDOR',8.07,6.8)
    sign(s,'TERRAZA PANORÁMICA' if panoramic else 'TERRAZA AJARDINADA',10.7,13.54)
    s.render('.runtime/'+key+'-studio')
