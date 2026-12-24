"""Sample collection and analytical laboratory study in Torre III."""
from math import pi

from spatial.service_studio import Studio


def cold_storage(s,x,v):
    f,c=s.fx,s.fitout
    g=s.group('Refrigerador de laboratorio',x,v)
    f.box('Cámara aislada',g,c,(0,0,1.03),(1.24,.71,1.93),'enamel')
    f.box('Hoja térmica superior',g,c,(0,-.37,1.48),(1.17,.075,.94),'steel')
    f.box('Hoja térmica inferior',g,c,(0,-.37,.52),(1.17,.075,.91),'enamel')
    for z in (.75,1.64):
        f.tube('Asa sanitaria',g,c,[(.39,-.4,z-.13),(.39,-.46,z-.099),
                                    (.39,-.46,z+.10),(.39,-.4,z+.13)],.023,'polymer')
    f.display(g,c,-.29,-.42,1.78,.25,.13,False)
    for i in range(4):
        f.box('Ventilación de compresor',g,c,(0,-.4,.17+i*.038),(.81,.025,.018),'polymer')


def microbiology(s,x,v):
    f,c=s.fx,s.fitout
    g=s.group('Cabina de seguridad microbiológica',x,v)
    f.box('Módulo filtrante',g,c,(0,.036,2.33),(1.56,.74,.32),'enamel')
    f.box('Fondo de cabina',g,c,(0,.35,1.65),(1.56,.10,1.29),'steel')
    for dx in (-.73,.73):
        f.box('Costado de cabina',g,c,(dx,0,1.66),(.10,.73,1.26),'steel')
        f.box('Pata de cabina',g,c,(dx,0,.51),(.061,.65,.90),'steel')
    f.box('Superficie de trabajo',g,c,(0,0,.992),(1.55,.69,.106),'steel')
    s.part(g,'Visor frontal',(0,-.347,1.854),(1.39,.025,.67),s.glass)
    f.display(g,c,.51,-.378,2.32,.24,.13,False)
    for i in range(5):
        f.disc('Placa de análisis simulada',g,c,(-.29+i*.129,-.033,1.058),.09,.027,'glass')


def review(kit):
    s=Studio(kit,'laboratorio-t3',26,17,(.085,.40,.34))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(26,0))
    s.wall((0,0),(0,17),(11.69,3.45,'window'))
    s.wall((26,0),(26,17),hide=True)
    s.wall((0,17),(26,17),(2.80,2.4,'sliding'),hide=True)
    s.wall((7.4,0),(7.4,5.9))
    s.wall((15.6,0),(15.6,5.9))
    for a,b,door,name in [(0,7.4,3.17,'HEMATOLOGÍA'),(7.4,15.6,3.34,'QUÍMICA CLÍNICA'),
                          (15.6,22.4,2.45,'MICROBIOLOGÍA')]:
        s.wall((a,5.9),(b,5.9),(door,1.54,'sliding'),sign=name)
        s.surface(name,a+.10,.1,b-.10,5.8)
    s.wall((22.4,0),(22.4,5.9))
    s.wall((22.4,5.9),(26,5.9),(.97,1.42,'sliding'),sign='REACTIVOS')
    s.wall((0,9.8),(7.1,9.8),(3.13,2.05,'sliding'))
    s.wall((7.1,9.8),(7.1,13.36),(.95,1.42,'sliding'))
    s.wall((7.1,13.36),(7.1,17),(.41,1.48,'sliding'))
    s.wall((7.1,13.36),(12.4,13.36))
    s.wall((7.1,9.8),(12.4,9.8),(2.66,1.48,'sliding'),sign='EXTRACCIÓN')
    s.wall((12.4,9.8),(12.4,17),(.97,1.5,'sliding'))
    s.wall((12.4,9.8),(19.6,9.8),(2.40,1.78,'sliding'),sign='CLASIFICACIÓN')
    s.wall((19.6,9.8),(19.6,17))
    s.wall((19.6,9.8),(26,9.8),(1.87,1.72,'sliding'),sign='LAVADO')
    s.surface('Distribución de muestras',1.18,7.55,24.27,7.65,s.accent)
    s.surface('Área técnica de muestras',12.5,9.9,19.5,16.9)

    s.desk(2.25,11.23,2.85,2,pi)
    s.sofa(.71,12.95,2.26,pi/2)
    s.sofa(.71,15.28,1.91,pi/2)
    s.plant(.63,16.46)
    s.sofa(6.32,16.01,1.61,-pi/2)
    for v in (11.95,15.17):
        f.phlebotomy(r,c,9.27,-v,pi/2)
        s.bench(11.75,v,1.64,-pi/2)
        f.sink(s.group('Higiene de extracción',7.65,v+.49,pi/2),c,0,0)

    s.bench(16.37,15.84,4.64,pi)
    s.bench(16.11,12.59,4.68)
    for x in (14.36,15.31,16.53,17.81):
        f.rack(r,c,x,-12.55,.978,2,6)
    f.centrifuge(r,c,15.03,-15.82)
    f.pipettes(r,c,16.73,-15.80)
    f.sink(s.group('Higiene de recepción de muestras',18.93,14.44,-pi/2),c,0,0)
    cold_storage(s,13.35,16.20)
    s.bench(22.67,16.44,4.74,pi)
    for x in (21.45,22.38):
        f.sink(s.group('Lavado de materiales',x,15.35,pi),c,0,0)
    s.shelf(25.46,13.8,3.27,-pi/2)
    for x in (20.39,20.95):
        p=s.group('Contenedor sanitario',x,14.65)
        f.box('Cubeta con pedal',p,c,(0,0,.40),(.44,.47,.77),'enamel')
        f.box('Tapa',p,c,(0,0,.79),(.47,.49,.065),'yellow' if x<20.6 else 'blue')

    for x,width in [(3.68,5.77),(11.64,6.66),(19.05,4.39)]:
        s.bench(x,.69,width)
    f.analyzer(s.group('Analizador de hematología',2.02,.67),c,'hematology')
    f.analyzer(s.group('Analizador de hematología',3.36,.67),c,'hematology')
    f.rack(r,c,4.32,-.71,.978,3,7)
    f.microscope(r,c,5.47,-.68)
    f.centrifuge(r,c,6.56,-.69)
    g=s.anchor('analizador-lab',11.65,.69)
    f.analyzer(g,c,'chemistry')
    f.analyzer(s.group('Módulo auxiliar de química',13.47,.69),c,'chemistry')
    f.rack(r,c,10.11,-.67,.978,3,7)
    f.pipettes(r,c,9.21,-.66)
    f.centrifuge(r,c,14.6,-.7)
    for x,width in [(3.84,3.85),(11.61,4.13),(19.03,3.2)]:
        s.bench(x,3.05,width)
        f.rack(r,c,x-.72,-3.07,.978,3,6)
        f.pipettes(r,c,x+.55,-3.04)
    f.microscope(r,c,17.41,-.68)
    f.microscope(r,c,18.61,-.68)
    f.rack(r,c,19.49,-.70,.978,2,4)
    microbiology(s,20.9,1.67)
    s.shelf(24.63,.63,2.10)
    cold_storage(s,25.19,2.16)
    s.shelf(22.91,3.18,2.19,pi/2)
    for title,x,v in [('ESPERA',2.8,14.47),('RECEPCIÓN DE MUESTRAS',15.95,14.14),
                      ('HEMATOLOGÍA',3.69,4.7),('QUÍMICA CLÍNICA',11.55,4.7),
                      ('MICROBIOLOGÍA',19.09,4.7),('LAVADO',22.79,12.51)]:
        kit.text('Orientación en pavimento',title,(x,-v,.015),.25,s.accent,r,c)
    s.render('.runtime/lab-studio')
