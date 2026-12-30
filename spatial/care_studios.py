"""Ambulatory consultation and the Torre II inpatient station."""
from math import pi

from spatial.service_studio import Studio
from spatial.support_studios import sign


def ambulatory(kit):
    s=Studio(kit,'consultorios-ampliacion',23,14.5,(.13,.39,.39))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(23,0),(15.3,5.35,'window'))
    s.wall((0,0),(0,14.5),(6.35,2.22,'sliding'))
    s.wall((23,0),(23,14.5),hide=True)
    s.wall((0,14.5),(23,14.5),(3.02,2.38,'window'),hide=True)
    for i,label in enumerate(('MEDICINA GENERAL','CARDIOLOGÍA','GINECOLOGÍA','TRAUMATOLOGÍA')):
        x=i*5.75
        if i:
            s.wall((x,0),(x,5.72))
        s.wall((x,5.72),(x+5.75,5.72),(2.05,1.70,'sliding'),sign=label)
        s.surface(label,x+.12,.1,x+5.63,5.62)
        s.desk(x+1.47,1.60,1.90,1,0)
        kit.furniture('dining_chair_02','Silla de consulta',r,c,x+1.45,-.74,.48,.48,.84,s.ink)
        f.sink(s.group('Lavamanos de exploración',x+5.22,4.78,-pi/2),c,0,0)
        exam=s.group('Mesa de exploración',x+4.05,2.47)
        f.stretcher(exam,c,'exam')
        if i==1:
            f.monitor_cart(exam,c,1.09,.24)
        elif i==2:
            for side in (-1,1):
                f.tube('Soporte de examen ginecológico',exam,c,
                       [(side*.3,-.6,.63),(side*.54,-.71,.67),(side*.64,-.86,.86)],.025,'steel')
                f.box('Apoyo regulable',exam,c,(side*.64,-.86,.89),(.19,.20,.071),'polymer')
            f.curtain(r,c,x+3.03,-3.77,2.1)
        elif i==3:
            p=s.group('Visor radiográfico',x+5.53,2.38,-pi/2)
            f.display(p,c,0,0,1.52,.68,.50,False)
            kit.furniture('wheelchair_01','Traslado asistido',r,c,x+4.94,-1.07,.72,1.06,1.03,s.ink,pi)
        else:
            f.iv(exam,c,1.07,.91)
        sign(s,label,x+2.86,4.59,.19)
    s.wall((7.24,8.89),(7.24,14.5))
    s.wall((7.24,8.89),(18.49,8.89),(3.86,2.12,'sliding'),sign='TERAPIA Y EJERCICIO')
    s.wall((18.49,8.89),(18.49,14.5))
    s.wall((18.49,8.89),(23,8.89),(1.22,1.72,'sliding'),sign='VESTUARIO')
    s.surface('Área terapéutica',7.34,8.99,18.39,14.40)
    s.desk(3.40,10.25,3.60,2,pi)
    s.sofa(.66,11.74,3.02,pi/2)
    s.sofa(3.38,13.74,2.74,pi)
    s.plant(.67,13.72)
    bars=s.group('Barras paralelas regulables',12.62,12.53)
    for side in (-1,1):
        y=side*.39
        for x in (-1.31,1.31):
            f.box('Base de barra',bars,c,(x,y,.052),(.26,.28,.10),'steel')
            f.tube('Montante telescópico',bars,c,[(x,y,.13),(x,y,.92)],.046,'steel')
        f.tube('Pasamanos de rehabilitación',bars,c,[(-1.48,y,.95),(1.48,y,.95)],.039,'blue')
    s.surface('Pista de marcha asistida',10.82,11.49,14.42,13.57,s.accent,level=.009)
    for x in (9.11,16.81):
        f.stretcher(s.group('Camilla de terapia',x,12.49),c,'exam')
    s.shelf(16.83,9.42,2.40)
    s.bench(20.66,12.62,2.61)
    f.sink(s.group('Higiene y vestuario',22.23,13.10,-pi/2),c,0,0)
    sign(s,'CONSULTA AMBULATORIA',6.33,7.30)
    s.render('.runtime/consultorios-ampliacion-studio')


def inpatient(kit):
    s=Studio(kit,'sala',18.6,13.9,(.10,.36,.51))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(0,13.9))
    s.wall((18.6,0),(18.6,13.9),hide=True)
    s.wall((0,13.9),(18.6,13.9),(2.3,2.52,'sliding'),hide=True)
    for x in (6.2,12.4):
        s.wall((x,0),(x,6.97))
    for i,key in enumerate(('cama01','cama02','cama05')):
        x=i*6.2
        s.wall((x,0),(x+6.2,0),(.54,3.10,'window'))
        s.wall((x,6.97),(x+6.2,6.97),(1.91,2.32,'sliding'),sign=f'ESTANCIA {i+1}')
        s.surface('Vinilo de habitación',x+.1,.1,x+6.1,6.87)
        s.wall((x+3.94,0),(x+3.94,2.65))
        s.wall((x+3.94,2.65),(x+6.2,2.65),(.21,1.44,'sliding'),sign='BAÑO')
        s.surface('Pavimento sanitario',x+4.04,.1,x+6.1,2.56,s.floor,level=.01)
        s.toilet(x+5.44,.55,0)
        f.sink(s.group('Lavabo de baño',x+5.83,1.65,-pi/2),c,0,0)
        bed=s.anchor(key,x+3.08,3.17)
        kit.bed_frame(bed,c)
        f.service_rail(r,c,x+2.52,-.21,length=2.31)
        f.iv(bed,c,-1.13,1.18,True)
        f.monitor_cart(bed,c,1.19,-.50)
        s.sofa(x+.64,3.26,1.93,pi/2)
        s.bench(x+1.25,.64,1.76)
        s.desk(x+5.28,5.67,1.04,0,pi/2)
    s.wall((13.03,10.56),(18.6,10.56),(1.08,1.58,'sliding'),sign='SUMINISTROS')
    s.wall((13.03,10.56),(13.03,13.9))
    s.shelf(17.98,12.26,2.40,-pi/2)
    s.bench(16.07,13.38,3.18,pi)
    s.desk(8.03,11.35,4.36,3,0)
    s.sofa(.69,11.68,2.39,pi/2)
    s.plant(.69,8.91)
    sign(s,'CONTROL DE ENFERMERÍA',8.02,10.05)
    s.render('.runtime/sala-studio')
