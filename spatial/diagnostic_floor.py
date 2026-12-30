"""Torre III, planta baja. Shared diagnostic floor in the campus model frame."""
from math import atan2, hypot, pi
import bpy

from healthcare.site import TOWERS, meters
from spatial.imaging_studio import radiography, scanner, ultrasound
from spatial.lab_studio import cold_storage, microbiology
from spatial.service_studio import Studio
from spatial.support_studios import sign


def review(kit):
    s=Studio(kit,'diagnostico',25.8,42.7,(.21,.31,.56))
    f,c=s.fx,s.fitout
    imaging=s.root
    floor=imaging.parent
    points=[meters(point) for point in TOWERS[3]['outline']]
    origin,edge=points[:2]
    dx,dy=(edge[i]-origin[i] for i in range(2))
    length=hypot(dx,dy)
    east=(dx/length,dy/length)
    centre=tuple(sum(p[i] for p in points)/len(points) for i in range(2))
    # Shift the frame by four metres to fit the returned west elevation in +x.
    floor['studioOffset']=[origin[0]-centre[0]-4*east[0],.145,-(origin[1]-centre[1]-4*east[1])]
    floor['studioAngle']=atan2(dy,dx)
    floor['studioIntegrated']=True
    contour=[]
    for wx,wy in points:
        ox,oy=wx-origin[0],wy-origin[1]
        contour.append((4+ox*east[0]+oy*east[1],ox*east[1]-oy*east[0]))
    bpy.data.objects.remove(next(obj for obj in imaging.children if obj.name=='Losa'),do_unlink=True)
    kit.polygon('Losa del nivel existente',[(x,-v) for x,v in contour],0,.32,s.floor,floor,s.shell)
    s.root=floor
    for i,a in enumerate(contour):
        b=contour[(i+1)%len(contour)]
        opening=(.45,2.43,'sliding') if i==2 else None
        s.wall(a,b,opening,hide=3<=i<=7)

    s.root=imaging

    # North diagnostics. Glazed control stations are on the other side of the modality wall.
    for left,right,label in ((4.35,11.20,'RESONANCIA'),(11.20,18.15,'TOMOGRAFÍA'),(18.15,25.20,'RADIOGRAFÍA')):
        s.wall((left,.23),(left,9.67))
        s.wall((left,6.43),(right-2.72,6.43),(.46,2.97,'window'),sign=label)
        s.wall((right-2.72,6.43),(right,6.43),(.28,2.12,'sliding'))
        s.wall((right-2.72,6.43),(right-2.72,9.67),(.68,1.4,'sliding'))
        s.wall((left,9.67),(right-2.72,9.67),(.72,1.47,'sliding'))
        s.wall((right-2.72,9.67),(right,9.67),(.28,2.12,'sliding'))
        s.surface(label,left+.10,.23,right-.10,6.33)
        s.desk(left+1.87,7.08,2.62,2)
    s.wall((25.2,.23),(25.2,9.67),hide=True)
    scanner(s,s.group('Resonador de túnel largo',7.10,2.18),True)
    scanner(s,s.anchor('imagen',14.60,2.22),False)
    radiography(s,21.16,2.98)
    # Shared patient spine. The public waiting area is below the east-side lift landing.
    s.wall((4.45,13.04),(9.39,13.04),(1.26,1.87,'sliding'),sign='ECOGRAFÍA 1')
    s.wall((9.39,13.04),(14.33,13.04),(1.26,1.87,'sliding'),sign='ECOGRAFÍA 2')
    s.wall((14.33,13.04),(19.0,13.04),(1.26,1.76,'sliding'),sign='PREPARACIÓN')
    s.wall((19,13.04),(22.14,13.04),(.72,1.65,'sliding'),sign='VESTIDOR')
    for x in (4.45,9.39,14.33,19,22.14):
        s.wall((x,13.04),(x,17.86))
    s.wall((4.45,17.86),(22.14,17.86),hide=True)
    for x in (4.45,9.39):
        table=s.group('Mesa de ecografía',x+2.53,15.68)
        f.stretcher(table,c,'exam')
        ultrasound(s,x+1.32,15.27)
        s.bench(x+4.37,16.58,1.61,-pi/2)
    p=s.group('Camilla de preparación',16.50,15.83)
    f.stretcher(p,c,'observation')
    f.sink(s.group('Lavamanos de preparación',18.25,16.92),c,0,0)
    s.bench(20.42,16.80,1.80,pi)
    sign(s,'GALERÍA DE ESTUDIOS',14.2,11.40)

    # The laboratory is linked at its own location on the same slab.
    s.root=kit.anchor('laboratorio-t3',(0,0,0),s.shell,floor)
    r=s.root
    s.accent=kit.material('Verde de Laboratorio',(.095,.40,.34))
    s.wall((4.35,21.93),(11.55,21.93),(2.46,1.66,'sliding'),sign='EXTRACCIÓN')
    s.wall((11.55,21.93),(18.0,21.93),(2.78,1.75,'sliding'),sign='RECEPCIÓN DE MUESTRAS')
    s.wall((4.35,21.93),(4.35,28.05))
    s.wall((11.55,21.93),(11.55,28.05),(.67,1.55,'sliding'))
    s.wall((18,21.93),(18,28.05))
    s.wall((4.35,24.71),(11.55,24.71),(4.36,1.55,'sliding'))
    s.wall((4.35,28.05),(11.55,28.05))
    s.wall((11.55,28.05),(18,28.05),(2.84,1.74,'sliding'))
    s.wall((4.62,30.85),(9.96,30.85),(1.68,1.56,'sliding'),sign='HEMATOLOGÍA')
    s.wall((9.96,30.85),(15.57,30.85),(1.50,1.60,'sliding'),sign='QUÍMICA CLÍNICA')
    s.wall((15.57,30.85),(22.75,30.85),(2.28,1.7,'sliding'),sign='MICROBIOLOGÍA')
    for x in (4.62,9.96,15.57,22.75):
        s.wall((x,30.85),(x,38.03))
    s.wall((4.62,38.03),(12.21,38.03),hide=True)
    s.wall((12.21,38.03),(22.75,38.03),(4.02,1.51,'sliding'),sign='LAVADO Y REACTIVOS',hide=True)
    s.wall((22.75,38.03),(22.75,41.05),hide=True)
    s.wall((12.21,38.03),(12.21,41.05))
    s.wall((12.21,41.05),(22.75,41.05),hide=True)
    s.surface('Recepción de muestras',11.65,22.03,17.9,27.95)
    s.surface('Distribución analítica',4.72,28.15,22.65,30.75)
    s.surface('Áreas analíticas',4.72,30.96,22.65,37.94)
    for x,v in ((6.25,23.63),(8.45,26.42)):
        f.phlebotomy(r,c,x,-v,pi/2)
    f.sink(s.group('Higiene de extracción',5.07,25.49,pi/2),c,0,0)
    s.bench(13.19,25.15,2.53,pi/2)
    f.rack(r,c,13.13,-24.48,1.00,2,5)
    cold_storage(s,16.89,22.73)
    for x,w in ((7.25,4.46),(12.71,4.52),(19.0,5.2)):
        s.bench(x,36.62,w,pi)
    f.analyzer(s.group('Analizador de hematología',6.35,36.62,pi),c,'hematology')
    f.microscope(r,c,8.12,-36.62,pi)
    f.analyzer(s.anchor('analizador-lab',11.55,36.62),c,'chemistry')
    f.centrifuge(r,c,13.3,-36.62)
    f.pipettes(r,c,14.35,-36.62)
    microbiology(s,20.93,34.06)
    f.microscope(r,c,17.1,-36.62,pi)
    s.bench(7.35,33.33,2.7)
    s.bench(12.65,33.46,2.65)
    f.rack(r,c,7.32,-33.32,1.00,2,5)
    f.rack(r,c,12.59,-33.46,1.00,2,5)
    s.shelf(21.70,40.37,1.49)
    for x in (14.65,15.46):
        f.sink(s.group('Lavado de material',x,40.38,pi),c,0,0)
    sign(s,'CIRCULACIÓN INTERNA DE MUESTRAS',13.15,29.52)

    # Public shared context and existing circulation resources.
    s.root=floor
    s.accent=kit.material('Petróleo de orientación',(.095,.38,.36))
    s.desk(10.77,19.23,3.6,2,pi)
    s.sofa(5.73,20.82,2.12,pi)
    s.sofa(7.99,20.82,2.12,pi)
    s.plant(4.88,18.68)
    sign(s,'ADMISIÓN Y ESPERA COMPARTIDA',12.63,20.18)
    sign(s,'ACCESO DESDE PLAZA',23.46,26.63)
    for index,v in enumerate((15.79,17.39),1):
        door=kit.anchor(f'ascensor-t3-{index}',(25.30,-v,0),s.fitout,floor)
        door.rotation_euler.z=-pi/2
        s.part(door,'Cabina y marco',(0,0,1.27),(1.36,1.53,2.53),s.metal)
        s.part(door,'Hojas automáticas',(0,-.78,1.13),(1.09,.06,2.23),s.white)
        s.part(door,'Encuentro central',(0,-.818,1.15),(.022,.025,2.21),s.ink)
    shop=kit.anchor('locales',(0,0,0),s.shell,floor)
    s.root=shop
    s.wall((19.3,22.20),(23.44,22.20),(.70,2.22,'hatch'),sign='LOCALES DE PLAZA')
    s.wall((19.3,22.20),(19.3,25.31))
    s.wall((19.3,25.31),(23.44,25.31),(1.63,1.41,'sliding'),hide=True)
    s.bench(21.17,23.01,2.99)
    s.shelf(22.85,24.18,1.54,-pi/2)
    # Move the selectable origins without moving the architecture that belongs to them.
    bpy.context.view_layer.update()
    for anchor,x,v in ((imaging,13.8,8.0),(r,13.8,31.0),(shop,21.4,23.8)):
        matrices=[(child,child.matrix_world.copy()) for child in anchor.children]
        anchor.location=(x,-v,0)
        bpy.context.view_layer.update()
        for child,matrix in matrices:
            child.matrix_world=matrix
    s.root=imaging
    s.scene.name='Torre III · diagnóstico integrado'
    s.render('.runtime/diagnostic_floor-studio')
