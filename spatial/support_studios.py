"""Function-specific fit-outs for dispensing, external consultation and sterile supply."""
from math import pi

from spatial.lab_studio import cold_storage
from spatial.service_studio import Studio


def sign(s,name,x,v,size=.25):
    s.b.text('Orientación en pavimento',name,(x,-v,.015),size,s.accent,s.root,s.fitout)


def pharmacy(kit):
    s=Studio(kit,'farmacia',15,11,(.12,.38,.30))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(15,0),(.8,2.03,'sliding'),sign='SERVICIO INTERNO')
    s.wall((0,0),(0,11),(7.84,2.47,'window'))
    s.wall((15,0),(15,11),hide=True)
    s.wall((0,11),(15,11),(3.11,2.55,'sliding'),hide=True)
    s.wall((0,6.70),(5.45,6.70),(.95,3.55,'hatch'),sign='DISPENSACIÓN')
    s.wall((5.45,6.70),(10.35,6.70),(.72,1.95,'hatch'),sign='ATENCIÓN')
    s.wall((10.35,6.70),(15,6.70),(.33,1.68,'sliding'))
    s.wall((11.85,0),(11.85,6.70),(1.8,1.55,'sliding'))
    s.surface('Zona de trabajo',.1,.11,11.74,6.58)
    s.surface('Espera pública',.11,6.81,14.89,10.89,kit.material('Terrazo cálido',(.67,.59,.52)))
    s.desk(2.78,5.99,3.4,2,pi)
    s.desk(7.16,5.99,1.89,1,pi)
    s.sofa(.67,9.27,2.14,pi/2)
    s.sofa(7.66,10.3,2.63,pi)
    s.sofa(9.17,8.82,2.01,pi/2)
    s.plant(.58,7.5)
    s.bench(2.0,2.74,2.38,pi)
    s.bench(9.50,2.77,2.36,pi)
    for x,v,width,a in [(4.77,.57,2.37,0),(8.02,.57,2.31,0),(6.18,3.12,2.87,0),(10.49,4.48,2.25,-pi/2)]:
        s.shelf(x,v,width,a)
    cold_storage(s,13.75,.72)
    s.shelf(14.24,3.23,2.02,-pi/2)
    f.sink(s.group('Higiene en preparación',12.55,5.53,pi/2),c,0,0)
    for dx,qty in [(1.42,5),(9.28,6)]:
        for step in range(qty):
            x=dx+step*.21
            g=s.group('Envase etiquetado',x,2.72,pi)
            f.box('Envase farmacéutico',g,c,(0,0,1.11),(.155,.19,.278),'enamel')
            f.box('Identificación de envase',g,c,(0,-.096,1.11),(.139,.011,.098),
                  ('cyan','blue','green')[step%3])
    sensor=s.anchor('sensorfarm',9.56,6.46)
    sensor.location.z=2.67
    f.box('Sensor de ocupación',sensor,c,(0,0,0),(.28,.18,.14),'enamel')
    f.disc('Lente de sensor',sensor,c,(0,-.095,0),.072,.015,'polymer',pitch=pi/2)
    sign(s,'PREPARACIÓN DE PEDIDOS',5.92,1.84)
    sign(s,'CADENA DE FRÍO',13.46,2.32)
    sign(s,'ESPERA Y RETIRO',4.34,9.44)
    s.render('.runtime/pharmacy-studio')


def consulting(kit):
    s=Studio(kit,'consulta-304',8.6,7.3,(.088,.38,.36))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(8.6,0),(4.0,3.3,'window'))
    s.wall((0,0),(0,7.3))
    s.wall((8.6,0),(8.6,7.3),hide=True)
    s.wall((0,7.3),(8.6,7.3),(3.28,1.77,'sliding'),hide=True)
    s.wall((4.24,0),(4.24,2.64))
    s.wall((4.24,2.64),(4.24,4.12),(.13,1.12,'window'))
    s.surface('Área de exploración',4.37,.11,8.49,7.18)
    s.surface('Área de entrevista',.11,.11,4.09,7.18,kit.material('Terrazo de consulta',(.69,.63,.54)))
    s.desk(2.04,2.5,2.06,1,pi)
    for dx in (1.45,2.65):
        kit.furniture('dining_chair_02','Asiento de entrevista',r,c,dx,-3.53,.53,.57,.91,s.ink)
    s.shelf(.52,1.27,1.87,pi/2)
    s.plant(.64,6.50)
    p=s.group('Mesa de exploración',6.36,2.60)
    f.stretcher(p,c,'exam')
    f.monitor_cart(p,c,1.23,.61)
    f.service_rail(r,c,6.32,-.20,length=1.6)
    s.bench(6.91,.61,2.38)
    f.sink(s.group('Higiene en exploración',7.95,5.37,-pi/2),c,0,0)
    f.curtain(r,c,4.79,-3.81,2.81)
    f.box('Peldaño para examen',p,c,(.84,-.36,.127),(.37,.45,.24),'steel')
    sign(s,'CONSULTA 304',2.02,5.94,.28)
    sign(s,'EXPLORACIÓN',6.45,4.79,.25)
    s.render('.runtime/consulting-studio')


def treatment_machine(s,x,v,sterilizer=False):
    f,c=s.fx,s.fitout
    p=s.group('Autoclave de paso' if sterilizer else 'Lavadora desinfectadora de paso',x,v,pi/2)
    f.box('Carcasa industrial',p,c,(0,0,1.10),(1.44,.86,2.18),'steel')
    for dy in (-.454,.454):
        f.box('Puerta hermética',p,c,(0,dy,1.16),(1.11,.07,1.58),'enamel')
        if sterilizer:
            f.disc('Aro de cámara de presión',p,c,(0,dy,1.24),.77,.138,'steel',pitch=pi/2)
            f.disc('Portal de cámara',p,c,(0,dy*1.17,1.24),.64,.061,'polymer',pitch=pi/2)
            for z in (1.06,1.42):
                f.box('Pestillo de cámara',p,c,(.30,dy*1.28,z),(.185,.095,.064),'steel')
        else:
            f.box('Visor templado',p,c,(0,dy*1.12,1.24),(.74,.038,.98),'glass')
    f.display(p,c,-.24,-.50,2.042,.36,.14,False)


def sterile(kit):
    s=Studio(kit,'esterilizacion-t3',19,11,(.14,.32,.46))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(19,0))
    s.wall((0,0),(0,11))
    s.wall((19,0),(19,11),hide=True)
    s.wall((0,11),(6.1,11),(1.39,1.91,'sliding'),hide=True)
    s.wall((6.1,11),(12.9,11),(3.76,1.61,'sliding'),hide=True)
    s.wall((12.9,11),(19,11),(2.25,1.92,'sliding'),hide=True)
    for x in (6.1,12.9):
        s.wall((x,0),(x,11),(4.28,1.44,'equipment'))
    s.surface('Zona de descontaminación',.1,.1,6.00,10.88,kit.material('Resina de zona sucia',(.57,.44,.36)))
    s.surface('Zona de inspección',6.23,.1,12.78,10.88)
    s.surface('Zona estéril',13.01,.1,18.89,10.88,kit.material('Resina de zona estéril',(.38,.59,.55)))
    treatment_machine(s,6.1,5.0)
    treatment_machine(s,12.9,5.0,sterilizer=True)
    s.bench(2.65,.61,3.68)
    for x in (1.0,2.08,3.17):
        f.sink(s.group('Lavado de instrumental',x,2.1),c,0,0)
    for x in (2.0,3.57,4.86):
        g=s.group('Bandeja de instrumental',x,.62)
        f.box('Bandeja cerrada',g,c,(0,0,1.067),(.398,.31,.17),'steel')
        f.box('Identificación de bandeja',g,c,(0,-.155,1.082),(.26,.018,.069),'yellow')
    s.bench(.71,8.39,2.84,pi/2)
    for x,v in [(2.22,6.41),(3.87,7.53)]:
        cart=s.group('Carro de recepción de instrumental',x,v)
        f.box('Cuerpo cerrado',cart,c,(0,0,.63),(.76,1.11,.89),'steel')
        f.box('Puerta de carga',cart,c,(0,-.57,.64),(.686,.035,.82),'enamel')
        f.box('Manilla',cart,c,(0,-.613,.923),(.35,.062,.038),'polymer')
        f.box('Etiqueta de transporte',cart,c,(0,-.59,.774),(.32,.019,.08),'yellow')
        for dx in (-.31,.31):
            for y in (-.45,.45):
                f.caster(cart,c,dx,y)
    for v in (3.2,7.0):
        s.bench(9.5,v,3.79,pi if v>5 else 0)
        for x in (8.5,10.4):
            g=s.group('Estación de inspección' if v<5 else 'Selladora de paquetes',x,v,pi if v>5 else 0)
            f.box('Cuerpo de equipo',g,c,(0,0,1.088),(.60,.37,.26),'enamel')
            f.box('Panel técnico',g,c,(0,-.19,1.107),(.48,.025,.12),'polymer')
            f.box('Bandeja de instrumental limpio',g,c,(0,-.222,.968),(.51,.30,.028),'steel')
    for x in (14.56,16.8):
        s.shelf(x,.58,1.83)
        s.shelf(x,7.8,1.83,pi)
    s.shelf(18.42,3.21,3.95,-pi/2)
    s.bench(16.29,9.05,3.56)
    s.desk(10.27,9.03,1.88,1,pi)
    f.sink(s.group('Higiene de acceso limpio',7.02,9.71,pi/2),c,0,0)
    for name,x,v in [('RECEPCIÓN SUCIA',2.48,9.38),('LAVADO',2.81,4.67),
                    ('INSPECCIÓN Y EMPAQUE',9.50,5.18),('MATERIAL ESTÉRIL',15.73,5.19),
                    ('ENTREGA',16.10,10.16)]:
        sign(s,name,x,v)
    s.render('.runtime/sterile-studio')


def patient_room(kit):
    s=Studio(kit,'habitacion2',8.7,7.2,(.11,.39,.52))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(8.7,0),(1.46,2.61,'window'))
    s.wall((0,0),(0,7.2))
    s.wall((8.7,0),(8.7,7.2),hide=True)
    s.wall((0,7.2),(8.7,7.2),(2.43,2.10,'sliding'),hide=True)
    s.wall((5.40,4.22),(5.40,7.2),(.36,1.38,'sliding'))
    s.wall((5.40,4.22),(8.7,4.22),hide=True)
    s.surface('Vinilo sanitario',.10,.10,8.6,7.10)
    s.surface('Pavimento de aseo',5.49,4.32,8.61,7.1,s.floor,level=.009)
    bed=s.anchor('cama04',3.0,2.92)
    kit.bed_frame(bed,c)
    pump=s.anchor('infusion',1.65,1.81)
    f.iv(pump,c,0,0,True)
    f.monitor_cart(bed,c,1.56,1.19)
    f.service_rail(r,c,3.0,-.2,length=2.42)
    s.bench(5.65,.62,2.71)
    s.sofa(.68,3.32,2.33,pi/2)
    s.plant(.64,1.33)
    s.shelf(7.88,1.63,2.03,-pi/2)
    f.sink(s.group('Higiene de entrada',.53,5.98,pi/2),c,0,0)
    s.toilet(7.87,6.43)
    f.sink(s.group('Lavabo de uso personal',7.92,4.94,-pi/2),c,0,0)
    f.curtain(r,c,4.81,-4.15,2.96)
    sign(s,'HABITACIÓN 204',3.14,6.16,.28)
    s.render('.runtime/patient_room-studio')


def entry(kit):
    s=Studio(kit,'entrada',17,11.8,(.09,.40,.35))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(11.8,0),(3.47,3.33,'sliding'),sign='CIRCULACIÓN PRINCIPAL')
    s.wall((11.8,0),(17,0))
    s.wall((0,0),(0,11.8),(4.86,5.65,'window'))
    s.wall((17,0),(17,11.8),hide=True)
    s.wall((0,11.8),(17,11.8),(5.55,4.58,'sliding'),hide=True)
    s.wall((11.8,0),(11.8,4.43),(.88,1.57,'sliding'))
    s.wall((11.8,4.43),(17,4.43),(.65,1.44,'sliding'),sign='ADMISIÓN PRIVADA')
    s.surface('Terrazo de circulación pública',.12,.12,16.88,11.67,
              kit.material('Terrazo institucional',(.67,.64,.56)))
    s.surface('Sala privada',11.92,.12,16.88,4.31,level=.009)
    s.desk(12.67,6.22,4.37,3,pi)
    s.desk(14.61,1.53,2.62,1,0)
    kit.furniture('dining_chair_02','Paciente en entrevista',r,c,14.59,-.61,.52,.56,.91,s.ink,pi)
    for y in (3.25,6.43,9.92):
        s.sofa(.75,y,2.48,pi/2)
    s.sofa(3.50,9.95,2.56,pi)
    s.sofa(3.50,6.32,2.56,pi)
    s.plant(.66,1.15)
    s.plant(16.13,9.95)
    f.box('Base de orientación plegada',r,c,(8.81,-8.95,.95),(.51,.41,1.85),'enamel')
    f.display(r,c,8.81,-9.176,1.56,.345,.412,False)
    for x in (5.11,8.28):
        s.surface('Banda de circulación',x-.06,.22,x+.06,11.45,s.accent,level=.009)
    camera=s.anchor('camara',.28,4.6)
    camera.location.z=2.82
    camera.rotation_euler.z=1.07
    f.box('Montaje',camera,c,(0,.02,.071),(.11,.15,.097),'steel')
    f.box('Cuerpo de cámara',camera,c,(0,-.126,-.045),(.17,.32,.156),'enamel')
    f.box('Óptica',camera,c,(0,-.28,-.044),(.128,.025,.107),'polymer')
    sensor=s.anchor('sensor',8.04,11.41)
    sensor.location.z=2.66
    f.box('Contador de paso',sensor,c,(0,0,0),(.29,.17,.14),'enamel')
    f.disc('Lente de contador',sensor,c,(0,-.095,0),.075,.016,'polymer',pitch=pi/2)
    sign(s,'ACCESO PRINCIPAL',6.69,10.71,.31)
    sign(s,'ESPERA',2.54,7.57,.30)
    sign(s,'INFORMACIÓN Y REGISTRO',12.72,8.23,.28)
    s.render('.runtime/entry-studio')


def security(kit):
    s=Studio(kit,'seguridad-t2',11.2,8.6,(.115,.27,.41))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(11.2,0))
    s.wall((0,0),(0,8.6))
    s.wall((11.2,0),(11.2,8.6),hide=True)
    s.wall((0,8.6),(11.2,8.6),(1.04,1.88,'sliding'),hide=True)
    s.wall((7.24,0),(7.24,8.6),(5.75,1.85,'sliding'))
    s.wall((7.24,4.66),(11.2,4.66),(.94,1.43,'sliding'),sign='COORDINACIÓN')
    s.wall((0,6.43),(7.24,6.43),(1.08,1.88,'sliding'),sign='ACCESO CONTROLADO')
    s.surface('Sala restringida',.11,.11,7.13,6.31)
    # The display wall labels feeds from Entity without embedding simulated people or readings.
    for n,title in enumerate(('ACCESO','QUIRÓFANOS','ASCENSORES','ESTACIONAMIENTO','ENFERMERÍA','AFORO')):
        row,column=divmod(n,3)
        x=1.30+column*2.25
        z=2.20-row*.84
        p=s.group('Pantalla de sala de control',x,.19)
        f.box('Carcasa de videowall',p,c,(0,0,z),(1.92,.124,.76),'polymer')
        f.box('Panel de videowall',p,c,(0,-.067,z),(1.81,.012,.66),'blue')
        s.b.text('Etiqueta de fuente',title,(0,-.077,z-.074),.14,s.white,p,c,0)
    s.desk(3.61,2.28,5.37,3)
    s.desk(9.05,1.55,2.43,1)
    s.shelf(10.64,3.00,1.58,-pi/2)
    s.shelf(10.66,6.88,2.61,-pi/2)
    s.bench(8.05,.51,1.11)
    s.sofa(4.65,7.75,2.14,pi)
    sign(s,'CONTROL Y MONITOREO',3.64,4.93)
    sign(s,'EQUIPO DE RESPUESTA',9.12,6.08,.20)
    s.render('.runtime/security-studio')


def logistics(kit):
    s=Studio(kit,'almacen-t4',16.2,10.7,(.34,.27,.17))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(16.2,0),(10.74,2.14,'sliding'),sign='DESPACHO INTERNO')
    s.wall((0,0),(0,10.7))
    s.wall((16.2,0),(16.2,10.7),hide=True)
    s.wall((0,10.7),(16.2,10.7),(3.13,2.78,'sliding'),hide=True)
    s.wall((0,7.41),(16.2,7.41),(3.10,2.62,'pass'),sign='RECEPCIÓN Y CONTROL')
    s.wall((10,0),(10,4.25),(.79,1.6,'sliding'))
    s.wall((10,4.25),(16.2,4.25),(1.21,2.14,'pass'),sign='CONSOLIDACIÓN')
    for x in (1.26,4.2,7.27):
        for y in (1.99,4.90):
            s.shelf(x,y,2.54,pi/2)
    s.bench(13.84,1.3,2.8,pi)
    s.shelf(15.55,2.46,2.47,-pi/2)
    s.bench(13.7,5.54,2.9,0)
    s.desk(10.6,8.84,3.48,2,pi)
    for x,y in [(2.13,8.32),(7.65,8.39),(14.16,6.45)]:
        cart=s.group('Carro de suministros',x,y,pi/2)
        for z in (.24,.66,1.11):
            f.box('Bandeja de transporte',cart,c,(0,0,z),(.76,1.09,.061),'steel')
        for dx in (-.32,.32):
            for dy in (-.45,.45):
                f.caster(cart,c,dx,dy)
                f.box('Montante de carro',cart,c,(dx,dy,.64),(.038,.038,1.06),'steel')
        f.tube('Manillar',cart,c,[(-.31,.45,1.02),(-.31,.51,1.25),
                                   (.31,.51,1.25),(.31,.45,1.02)],.026,'polymer')
        for dy in (-.24,.24):
            f.box('Caja de inventario',cart,c,(0,dy,1.23),(.49,.33,.19),'white')
    for name,x,v in [('RECEPCIÓN',4.57,9.68),('RESERVA',3.86,5.85),('DESPACHO',11.68,3.3)]:
        sign(s,name,x,v)
    s.render('.runtime/logistics-studio')
