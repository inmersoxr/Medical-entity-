"""Institutional administration and teaching spaces in Torre IV."""
from math import pi

from spatial.service_studio import Studio
from spatial.support_studios import sign


def administration(kit):
    s=Studio(kit,'gestion',19.0,12.8,(.12,.35,.36))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(19,0),(3.2,10.95,'window'))
    s.wall((0,0),(0,12.8),(7.95,3.12,'window'))
    s.wall((19,0),(19,12.8),hide=True)
    s.wall((0,12.8),(19,12.8),(3.94,2.14,'sliding'),hide=True)
    s.wall((6.15,0),(6.15,5.03))
    s.wall((12.86,0),(12.86,5.03))
    for a,b,name in [(0,6.15,'DIRECCIÓN'),(6.15,12.86,'SALA DE REUNIONES'),(12.86,19,'ARCHIVO Y APOYO')]:
        s.wall((a,5.03),(b,5.03),(1.41,1.57,'sliding'),sign=name)
    s.wall((7.72,8.16),(7.72,12.8),(1.00,1.44,'sliding'))
    s.wall((7.72,8.16),(19,8.16),(4.47,2.16,'sliding'),sign='CENTRO DE OPERACIONES')
    oak=kit.material('Terrazo cálido de oficinas',(.70,.65,.55),0,.47)
    s.surface('Acabado del área institucional',.1,.1,18.9,12.7,oak)
    s.surface('Sala situacional',7.82,8.26,18.9,12.7,s.vinyl,level=.009)
    s.desk(3.23,2.01,2.76,1)
    s.sofa(.62,3.29,1.77,pi/2)
    s.plant(.65,.67)
    s.shelf(5.57,1.73,2.38,-pi/2)
    meeting=s.group('Mesa de decisiones',9.50,2.58)
    s.part(meeting,'Tablero de reunión',(0,0,.76),(3.45,1.22,.085),s.wood,True)
    for dx in (-1.18,1.18):
        s.part(meeting,'Pedestal de mesa',(dx,0,.38),(.38,.67,.70),s.metal,True)
    for x in (-1.22,0,1.22):
        for y,a in [(-.88,0),(.88,pi)]:
            kit.furniture('dining_chair_02','Silla de reunión',meeting,c,x,y,.50,.54,.91,s.ink,a)
    f.display(meeting,c,0,2.04,1.62,1.19,.64,False)
    s.shelf(14.07,.62,2.18)
    s.shelf(17.10,.62,2.50)
    s.bench(18.35,3.30,2.68,-pi/2)
    s.desk(2.80,9.59,3.68,2,pi)
    s.sofa(.68,10.38,2.44,pi/2)
    s.plant(6.72,12.0)
    s.desk(12.53,10.53,5.42,3,pi)
    for x,title in [(9.62,'CAMAS Y FLUJO'),(13.27,'ACTIVIDAD CLÍNICA'),(16.89,'RECURSOS Y ALERTAS')]:
        g=s.group('Pantalla de coordinación',x,12.62,pi)
        f.box('Monitor de coordinación',g,c,(0,0,2.07),(2.47,.105,1.2),'polymer')
        f.box('Fondo de información',g,c,(0,-.058,2.09),(2.32,.016,1.04),'blue')
        kit.text('Área del tablero',title,(0,-.077,1.97),.15,s.white,g,c,0)
    sign(s,'CONTROL OPERATIVO',13.49,9.21)
    sign(s,'RECEPCIÓN INSTITUCIONAL',3.47,11.48,.21)
    s.render('.runtime/gestion-studio')


def auditorium(kit):
    s=Studio(kit,'auditorio',18.8,15.8,(.16,.29,.43))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(18.8,0))
    s.wall((0,0),(0,15.8),(5.65,5.90,'window'))
    s.wall((18.8,0),(18.8,15.8),hide=True)
    s.wall((0,15.8),(18.8,15.8),(8.02,2.7,'sliding'),hide=True)
    s.wall((0,12.5),(18.8,12.5),(8.12,2.48,'sliding'),sign='SALA DE FORMACIÓN')
    s.wall((14.17,0),(14.17,4.11),(1.39,1.47,'sliding'))
    s.wall((14.17,4.11),(18.8,4.11),(1.26,1.47,'sliding'),sign='SOPORTE AV')
    s.surface('Sala de formación',.1,.1,18.7,12.4,kit.material('Acabado acústico',(.32,.38,.42)))
    s.surface('Vestíbulo',.1,12.61,18.7,15.7,kit.material('Terrazo del vestíbulo',(.66,.61,.53)))
    stage=s.group('Plataforma para formación',7.49,1.87)
    s.part(stage,'Tarima',(0,0,.153),(12.82,2.96,.30),s.wood)
    s.part(stage,'Pantalla de proyección',(0,1.31,1.99),(6.68,.099,1.60),s.white)
    s.part(stage,'Caja del atril',(-4.72,.32,.89),(.66,.47,1.18),s.ink,True)
    s.part(stage,'Cubierta del atril',(-4.72,.32,1.50),(.74,.53,.067),s.wood,True)
    for x in (.76,13.22):
        step=s.group('Acceso a plataforma',x,3.63)
        s.part(step,'Primer peldaño',(0,0,.075),(1.08,.55,.15),s.wood)
    for v in (4.91,6.33,7.75,9.17,10.59):
        for x in (2.42,3.18,3.94,4.70,5.46,6.22,7.0,11.62,12.38,13.14,13.90,14.66,15.42,16.18):
            if v==10.59 and x in (7.0,11.62):
                continue
            kit.furniture('dining_chair_02','Asiento de formación',r,c,x,-v,.54,.57,.92,s.accent,pi)
    for x in (6.92,11.62):
        s.surface('Reserva para silla de ruedas',x-.53,10.10,x+.53,11.55,s.accent,level=.009)
    s.desk(16.74,1.65,2.75,1)
    s.shelf(18.23,2.50,1.66,-pi/2)
    s.sofa(2.24,14.97,2.61,pi)
    s.sofa(15.57,14.93,2.63,pi)
    s.plant(.68,13.58)
    s.plant(18.04,13.67)
    sign(s,'ACCESO Y REGISTRO',9.35,14.55)
    s.render('.runtime/auditorio-studio')
