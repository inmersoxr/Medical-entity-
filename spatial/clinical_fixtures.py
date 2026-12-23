"""Editable clinical furniture for the emergency and laboratory cutaways."""

from math import cos, pi, sin

import bpy


class ClinicalFixtures:
    def __init__(self, primitive, material, pipe, meshes):
        self.primitive = primitive
        self.pipe = pipe
        self.rounded, self.cylinder = meshes
        palette = {
            'enamel': (.88, .91, .91), 'steel': (.48, .56, .61),
            'polymer': (.038, .072, .091), 'blue': (.033, .315, .49),
            'warm': (.69, .32, .19), 'white': (.93, .93, .86),
            'glass': (.19, .52, .65), 'green': (.08, .77, .37),
            'cyan': (.13, .72, .85), 'red': (.75, .079, .071),
            'yellow': (.86, .62, .12), 'purple': (.43, .22, .57),
            'burgundy': (.29, .044, .052), 'curtain': (.33, .55, .63),
            'counter': (.18, .25, .29), 'cabinet': (.43, .64, .65),
        }
        self.mats = {key: material('Equipamiento clínico · '+key, color,
                                    .48 if key=='steel' else 0,
                                    .26 if key in ('steel','glass') else .55)
                     for key,color in palette.items()}

    def group(self, name, parent, col, x=0, y=0, z=0, angle=0):
        obj=bpy.data.objects.new(name,None)
        col.objects.link(obj)
        obj.parent=parent
        obj.location=(x,y,z)
        obj.rotation_euler.z=angle
        return obj

    def box(self, name, parent, col, loc, size, color, rounded=True):
        options={'shape':self.rounded} if rounded else {}
        return self.primitive(name,loc,size,self.mats[color],parent,col,**options)

    def disc(self, name, parent, col, loc, diameter, depth, color, pitch=0, roll=0):
        obj=self.primitive(name,loc,(diameter,diameter,depth),self.mats[color],
                           parent,col,shape=self.cylinder)
        obj.rotation_euler.x=pitch
        obj.rotation_euler.y=roll
        return obj

    def tube(self, name, parent, col, vertices, radius, color):
        self.pipe(name,vertices,radius,self.mats[color],parent,col)

    def caster(self, parent, col, x, y):
        self.disc('Soporte giratorio',parent,col,(x,y,.18),.077,.090,'steel')
        for side in (-1,1):
            self.box('Horquilla de rodadura',parent,col,
                     (x+side*.035,y+.017,.113),(.017,.11,.091),'steel')
        self.disc('Rueda de goma',parent,col,(x,y+.023,.078),.146,.051,'polymer',roll=pi/2)
        self.disc('Cubo de rodadura',parent,col,(x+.036,y+.023,.078),.087,.018,'enamel',roll=pi/2)
        self.box('Pedal de bloqueo',parent,col,(x,y+.082,.145),(.076,.080,.023),'red')

    def stretcher(self, parent, col, mode):
        """Three silhouettes share a common scale and support structure."""
        if mode=='exam':
            self.box('Pedestal de mesa de exploración',parent,col,(0,0,.26),(.53,1.45,.48),'enamel')
            for y in (-.47,-.12,.22):
                self.box('Cajón clínico de exploración',parent,col,(.27,y,.32),(.045,.32,.14),'cabinet')
                self.box('Asa de cajón',parent,col,(.299,y,.34),(.020,.090,.022),'steel')
            self.box('Plataforma fija de exploración',parent,col,(0,0,.57),(.71,1.92,.12),'steel')
            self.box('Tapizado de mesa de triaje',parent,col,(0,-.26,.68),(.68,1.37,.13),'warm')
            rest=self.box('Respaldo elevado de mesa de triaje',parent,col,(0,.66,.76),(.68,.62,.14),'warm')
            rest.rotation_euler.x=.32
            self.disc('Rodillo de papel',parent,col,(0,.94,.57),.11,.64,'white',roll=pi/2)
            return
        is_transport=mode=='transport'
        rail_color='blue' if is_transport else 'cabinet'
        cover='warm' if is_transport else 'blue'
        for x in (-.335,.335):
            for y in (-.765,.765):
                self.caster(parent,col,x,y)
            self.tube('Bastidor bajo de camilla',parent,col,
                      [(x,-.82,.19),(x,-.68,.24),(x,.64,.24),(x,.80,.18)],.029,'steel')
            for start,end in ((-.57,.45),(.51,-.41)):
                self.tube('Tijera de elevación de la camilla',parent,col,
                          [(x,start,.245),(x,(start+end)/2,.41),(x,end,.57)],.037,'steel')
            self.disc('Articulación del elevador',parent,col,(x,0,.405),.105,.06,'polymer',roll=pi/2)
        self.box('Bandeja inferior de transporte',parent,col,(0,.24,.27),(.54,.61,.059),'polymer')
        self.box('Plataforma clínica articulada',parent,col,(0,0,.59),(.80,1.98,.096),'enamel')
        self.box('Colchón clínico seccionado',parent,col,(0,-.29,.70),(.745,1.28,.15),cover)
        top=self.box('Respaldo de colchón',parent,col,(0,.59,.77),(.745,.64,.15),cover)
        top.rotation_euler.x=.29 if is_transport else .19
        pillow=self.box('Almohada clínica',parent,col,(0,.65,.856),(.56,.30,.085),'white')
        pillow.rotation_euler.x=top.rotation_euler.x
        if is_transport:
            for pos in (-.41,.04):
                self.box('Correa de traslado',parent,col,(0,pos,.788),(.77,.057,.020),'polymer')
                self.box('Hebilla de sujeción',parent,col,(.14,pos,.807),(.081,.079,.026),'steel')
        else:
            self.box('Frazada de observación',parent,col,(0,-.40,.785),(.73,.98,.043),'white')
        for x in (-.397,.397):
            self.tube('Baranda de seguridad abatible',parent,col,
                      [(x,-.68,.61),(x,-.65,.88),(x,-.52,1.0),(x,.40,1.0),
                       (x,.56,.91),(x,.59,.61)],.023,'steel')
            for y in (-.41,-.13,.16,.39):
                self.box('Montante de baranda',parent,col,(x,y,.836),(.029,.028,.29),rail_color)
        for end in (-1,1):
            y=end*.965
            self.tube('Manillar del lecho',parent,col,
                      [(-.36,y,.60),(-.38,y,.83),(-.25,y,.925),(.25,y,.925),(.38,y,.83),(.36,y,.60)],
                      .027,rail_color)
        self.box('Pedal de elevación de camilla',parent,col,(.43,.18,.28),(.13,.16,.033),'yellow')

    def display(self, parent, col, x, y, z, w=.46, h=.31, trace=True):
        self.box('Marco de pantalla clínica',parent,col,(x,y,z),(w,.066,h),'polymer')
        self.box('Cristal de pantalla clínica',parent,col,(x,y-.036,z+.012),(w*.89,.010,h*.82),'counter')
        if trace:
            for i,color in enumerate(('green','cyan','yellow')):
                baseline=z+h*(.26-i*.26)
                path=[(x+w*dx,y-.042,baseline+h*dy) for dx,dy in
                      [(-.38,0),(-.26,0),(-.22,.05),(-.18,0),(-.11,-.04),
                       (-.06,.085),(-.017,-.035),(.035,0),(.14,0),(.19,.02),(.32,0)]]
                self.tube('Trazo de monitor simulado',parent,col,path,.0047,color)
        else:
            for i,color in enumerate(('cyan','green','cyan')):
                self.box('Indicador del instrumento',parent,col,(x,y-.043,z+h*(.23-i*.21)),(w*.63,.007,h*.056),color)
        for key in range(4):
            self.disc('Tecla de monitor',parent,col,(x+w*(-.28+key*.16),y-.04,z-h*.435),
                      h*.09,.012,'enamel',pitch=pi/2)

    def monitor_cart(self, parent, col, x, y):
        unit=self.group('Monitor multiparámetro en carro',parent,col,x,y)
        self.box('Base lastrada de monitor',unit,col,(0,0,.14),(.50,.46,.12),'steel')
        for wx in (-.19,.19):
            for wy in (-.17,.17):
                self.disc('Rodaja clínica',unit,col,(wx,wy,.07),.092,.034,'polymer',roll=pi/2)
        self.disc('Columna elevable',unit,col,(0,.05,.72),.075,1.10,'steel')
        self.box('Bandeja de monitorización',unit,col,(0,-.02,1.075),(.43,.33,.055),'enamel')
        self.box('Carcasa trasera de monitor',unit,col,(0,.064,1.38),(.52,.182,.37),'enamel')
        self.display(unit,col,0,-.031,1.385,.49,.34)
        self.tube('Bucle de cable de paciente',unit,col,
                  [(.18,.05,1.10),(.25,-.08,.92),(.33,-.16,.68),(.41,-.04,.86)],.011,'polymer')

    def iv(self, parent, col, x, y, with_pump=False):
        obj=self.group('Soporte de infusión',parent,col,x,y)
        self.disc('Mástil telescópico',obj,col,(0,0,1.10),.033,2.04,'steel')
        for n in range(5):
            a=n*2*pi/5
            ex,ey=.25*cos(a),.25*sin(a)
            self.tube('Pata radial del soporte',obj,col,[(0,0,.12),(.7*ex,.7*ey,.11),(ex,ey,.083)],.018,'steel')
            self.disc('Rueda de perfusión',obj,col,(ex,ey,.057),.077,.032,'polymer',roll=pi/2)
        self.tube('Gancho de bolsa de suero',obj,col,[(-.16,0,2.03),(-.105,0,2.13),(.11,0,2.13),(.16,0,2.04)],.012,'steel')
        self.box('Bolsa de fluido de simulación',obj,col,(.116,0,1.954),(.135,.056,.212),'white')
        self.box('Etiqueta de bolsa',obj,col,(.116,-.032,1.964),(.085,.008,.065),'cyan')
        self.tube('Línea de infusión',obj,col,[(.117,0,1.84),(.10,-.025,1.60),(.077,-.065,1.30),(.02,-.12,1.06)],.006,'glass')
        if with_pump:
            self.box('Bomba volumétrica',obj,col,(0,-.10,1.37),(.251,.242,.29),'enamel')
            self.display(obj,col,0,-.228,1.40,.185,.14,False)

    def service_rail(self, parent, col, x, y, length=1.65):
        obj=self.group('Cabecero de gases y electricidad',parent,col,x,y)
        self.box('Canal técnico de cabecera',obj,col,(0,0,1.27),(length,.12,.25),'enamel')
        for idx,color in enumerate(('green','yellow','white')):
            dx=length*(-.36+idx*.12)
            self.disc('Boca de toma clínica',obj,col,(dx,-.065,1.28),.081,.021,color,pitch=pi/2)
            self.disc('Acople de toma clínica',obj,col,(dx,-.081,1.28),.041,.027,'steel',pitch=pi/2)
        for dx in (length*.11,length*.25,length*.39):
            self.box('Placa de alimentación clínica',obj,col,(dx,-.065,1.27),(.104,.013,.09),'white')
            for h in (-.019,.019):
                self.box('Ranura de alimentación',obj,col,(dx+h,-.074,1.27),(.008,.010,.029),'polymer')

    def crash_cart(self,parent,col,x,y):
        obj=self.group('Carro rojo de reanimación',parent,col,x,y)
        self.box('Cuerpo del carro de parada',obj,col,(0,0,.53),(.66,.55,.79),'red')
        for i in range(4):
            z=.25+i*.155
            self.box('Frente de cajón de reanimación',obj,col,(0,-.28,z),(.591,.044,.125),'red')
            self.box('Asa del cajón rojo',obj,col,(0,-.321,z+.02),(.29,.039,.028),'enamel')
        for wx in (-.245,.245):
            for wy in (-.20,.20):
                self.disc('Rueda del carro rojo',obj,col,(wx,wy,.081),.13,.039,'polymer',roll=pi/2)
        self.box('Tablero lavable del carro',obj,col,(0,0,.967),(.70,.60,.07),'steel')
        self.box('Cuerpo portátil del desfibrilador',obj,col,(0,0,1.115),(.47,.37,.235),'yellow')
        self.display(obj,col,-.07,-.191,1.135,.275,.17)
        self.disc('Selector del desfibrilador',obj,col,(.15,-.204,1.13),.072,.034,'polymer',pitch=pi/2)
        self.tube('Asa del desfibrilador',obj,col,[(-.15,.038,1.20),(-.12,.038,1.28),(.12,.038,1.28),(.15,.038,1.2)],.018,'polymer')
        self.tube('Cable de desfibrilación',obj,col,[(.2,-.11,1.09),(.33,-.20,.88),(.28,-.30,.72),(.21,-.26,.84)],.01,'polymer')

    def curtain(self,parent,col,x,y,span):
        obj=self.group('Cortina clínica recogida',parent,col,x,y)
        self.tube('Riel suspendido de privacidad',obj,col,[(0,0,2.14),(0,span,2.14)],.022,'steel')
        vertices=[]
        steps=32
        # One pleated panel, gathered at the head so the bed remains legible.
        for idx in range(steps+1):
            along=idx/steps*.50
            fold=sin(idx*pi/2)*.044
            vertices.extend([(fold,along,.45+.025*cos(idx*pi/4)),(fold,along,2.064)])
        faces=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(steps)]
        mesh=bpy.data.meshes.new('Paño clínico plisado')
        mesh.from_pydata(vertices,[],faces)
        mesh.materials.append(self.mats['curtain'])
        panel=bpy.data.objects.new('Paño clínico plisado',mesh)
        col.objects.link(panel)
        panel.parent=obj
        for i in range(6):
            self.disc('Corredor de la cortina',obj,col,(0,.09*i,2.09),.031,.053,'steel')

    def bench(self,parent,col,x,y,width,wall=False):
        obj=self.group('Mueble técnico de laboratorio',parent,col,x,y)
        self.box('Tablero fenólico de laboratorio',obj,col,(0,0,.93),(width,.74,.067),'counter')
        if wall:
            self.box('Remate impermeable de encimera',obj,col,(0,.342,1.007),(width,.059,.11),'counter')
        bays=max(2,round(width/.62))
        for i in range(bays):
            dx=(i+.5-bays/2)*width/bays
            if i==1 and bays>3 and not wall:
                continue
            pitch=width/bays
            self.box('Caja de armario técnico',obj,col,(dx,0,.49),(pitch-.027,.59,.78),'cabinet')
            fronts=[(.36,.52),(.721,.164)] if i%2==0 else [(.30,.29),(.575,.21),(.762,.141)]
            for z,h in fronts:
                self.box('Puerta o cajón separado',obj,col,(dx,-.305,z),(pitch-.057,.033,h),'enamel')
                self.box('Tirador de acero',obj,col,(dx,-.337,z+h*.24),(min(.19,pitch*.53),.035,.024),'steel')
            for off in (-.21,.21):
                self.box('Pata de nivelación',obj,col,(dx,off,.057),(.066,.060,.077),'polymer')
        for end in (-1,1):
            self.box('Costado de mesa',obj,col,(end*(width/2-.027),0,.48),(.053,.61,.83),'cabinet')

    def sink(self,parent,col,x,y):
        obj=self.group('Lavamanos de acero con grifería',parent,col,x,y)
        self.box('Mueble de lavamanos',obj,col,(0,0,.47),(.66,.53,.80),'enamel')
        self.box('Puertas del lavamanos',obj,col,(0,-.272,.49),(.60,.025,.60),'cabinet')
        for side in (-1,1):
            self.box('Borde de cubeta inoxidable',obj,col,(side*.28,0,.897),(.081,.56,.042),'steel')
            self.box('Borde de cubeta inoxidable',obj,col,(0,side*.236,.897),(.57,.081,.042),'steel')
        self.box('Fondo visible de cubeta',obj,col,(0,0,.845),(.477,.397,.018),'counter')
        self.disc('Desagüe de cubeta',obj,col,(0,0,.858),.072,.015,'steel')
        self.tube('Grifo cuello de cisne',obj,col,
                  [(0,.239,.91),(0,.238,1.115),(0,.198,1.222),(0,.103,1.197),(0,.075,1.125)],.016,'steel')
        self.box('Sensor de grifería',obj,col,(0,.226,1.011),(.052,.032,.047),'polymer')

    def rack(self,parent,col,x,y,base=.97,rows=2,columns=5):
        obj=self.group('Gradilla con tubos identificables',parent,col,x,y,base)
        self.box('Base de gradilla',obj,col,(0,0,.013),(columns*.041+.025,rows*.043+.023,.023),'white')
        self.box('Marco perforado de gradilla',obj,col,(0,0,.062),(columns*.041+.022,rows*.043+.021,.014),'steel')
        colors=('purple','red','yellow','purple','red')
        for i in range(rows):
            for j in range(columns):
                xx=(j+.5-columns/2)*.041
                yy=(i+.5-rows/2)*.043
                self.disc('Cuerpo translúcido de tubo',obj,col,(xx,yy,.068),.021,.116,'glass')
                self.disc('Contenido de muestra simulado',obj,col,(xx,yy,.044),.014,.043,'burgundy')
                self.disc('Tapón codificado de tubo',obj,col,(xx,yy,.13),.024,.022,colors[j%len(colors)])

    def analyzer(self,parent,col,mode,base=.97):
        desktop=mode=='hematology'
        width=.48 if desktop else .87
        depth=.47 if desktop else .61
        height=.51 if desktop else .61
        self.box('Cuerpo del analizador clínico',parent,col,(0,0,base+height*.49),(width,depth,height),'enamel')
        self.box('Panel técnico frontal',parent,col,(0,-depth*.502,base+height*.48),(width*.94,.028,height*.86),'polymer')
        self.box('Tapa gris del instrumento',parent,col,(0,0,base+height),(width*.99,depth*.94,.037),'steel')
        if desktop:
            self.display(parent,col,.069,-depth*.56,base+.36,.27,.20,False)
            self.box('Guía de aspiración de hematología',parent,col,(-.107,-.277,base+.155),(.15,.105,.19),'steel')
            self.disc('Portatubo de aspiración',parent,col,(-.114,-.341,base+.101),.041,.12,'purple')
            self.box('Base de sonda',parent,col,(-.114,-.326,base+.236),(.092,.071,.07),'polymer')
        else:
            self.display(parent,col,.259,-depth*.56,base+.414,.278,.21,False)
            self.box('Tapa de acceso al rotor',parent,col,(-.157,.056,base+height+.015),(.483,.411,.039),'glass')
            self.disc('Aro de carrusel de reactivos',parent,col,(-.157,.055,base+height+.041),.359,.018,'steel')
            for i in range(10):
                t=i*2*pi/10
                self.disc('Pocillo de carrusel',parent,col,
                          (-.157+.139*cos(t),.055+.139*sin(t),base+height+.058),.035,.019,
                          'yellow' if i%3==0 else 'enamel')
            self.box('Bandeja de entrada de muestras',parent,col,(-.173,-.346,base+.064),(.37,.205,.046),'steel')
            self.rack(parent,col,-.173,-.382,base+.09,1,5)
        for i in range(5):
            self.box('Rejilla de ventilación',parent,col,(width*.489,.107,base+.116+i*.029),(.026,.18,.015),'steel')

    def microscope(self,parent,col,x,y,angle=0):
        obj=self.group('Microscopio binocular con platina',parent,col,x,y,.97,angle)
        self.box('Pie del microscopio',obj,col,(0,0,.034),(.28,.36,.068),'enamel')
        self.tube('Brazo curvo del microscopio',obj,col,
                  [(0,.119,.06),(0,.143,.182),(0,.105,.323),(0,.031,.385)],.059,'enamel')
        self.box('Platina del microscopio',obj,col,(0,-.057,.17),(.18,.161,.032),'polymer')
        self.box('Portaobjetos',obj,col,(0,-.063,.191),(.057,.099,.009),'glass')
        self.disc('Revólver de objetivos',obj,col,(0,-.047,.269),.13,.049,'steel')
        for ox,oy in [(-.035,-.072),(.041,-.060),(0,-.012)]:
            self.disc('Objetivo óptico',obj,col,(ox,oy,.23),.031,.054,'polymer')
        for side in (-1,1):
            ox=side*.05
            self.tube('Cabezal binocular',obj,col,[(ox*.42,.023,.349),(ox,-.017,.391),(ox,-.078,.45)],.027,'polymer')
            self.disc('Ocular de goma',obj,col,(ox,-.085,.457),.065,.039,'polymer',pitch=.65)
            self.disc('Mando de enfoque',obj,col,(side*.105,.102,.197),.075,.039,'polymer',roll=pi/2)

    def centrifuge(self,parent,col,x,y):
        obj=self.group('Centrífuga de sobremesa con rotor',parent,col,x,y,.97)
        self.box('Carcasa de centrífuga',obj,col,(0,0,.114),(.43,.38,.228),'enamel')
        self.disc('Boca de centrífuga',obj,col,(0,.020,.238),.271,.028,'polymer')
        self.disc('Rotor equilibrado de centrífuga',obj,col,(0,.020,.255),.202,.023,'steel')
        for i in range(8):
            a=i*2*pi/8
            self.disc('Alojamiento de microtubo',obj,col,(.078*cos(a),.020+.078*sin(a),.272),.028,.012,
                      'purple' if i%2==0 else 'polymer')
        self.disc('Tapa abierta de centrífuga',obj,col,(0,.167,.36),.303,.026,'blue',pitch=1.20)
        self.display(obj,col,0,-.196,.115,.23,.109,False)

    def pipettes(self,parent,col,x,y):
        obj=self.group('Estación de micropipetas',parent,col,x,y,.97)
        self.box('Base del soporte de micropipetas',obj,col,(0,0,.015),(.34,.20,.03),'enamel')
        for side in (-1,1):
            self.disc('Soporte vertical de micropipetas',obj,col,(side*.14,.053,.145),.022,.26,'steel')
        self.box('Travesaño portapipetas',obj,col,(0,.039,.251),(.32,.056,.033),'enamel')
        for i,color in enumerate(('blue','yellow','purple')):
            dx=(i-1)*.095
            self.disc('Cuerpo de micropipeta',obj,col,(dx,.007,.207),.027,.115,'enamel')
            self.disc('Botón de micropipeta',obj,col,(dx,.007,.268),.027,.026,color)
            self.disc('Punta de micropipeta',obj,col,(dx,.007,.133),.011,.057,'polymer')
        self.box('Caja de puntas de micropipeta',obj,col,(0,-.156,.051),(.15,.12,.095),'cyan')

    def phlebotomy(self,parent,col,x,y,angle=0):
        obj=self.group('Butaca de extracción con apoyabrazos clínicos',parent,col,x,y,0,angle)
        self.box('Trineo metálico de butaca',obj,col,(0,.07,.075),(.60,.65,.14),'steel')
        self.box('Columna elevable de butaca',obj,col,(0,.07,.30),(.19,.23,.44),'steel')
        self.box('Asiento de flebotomía',obj,col,(0,0,.58),(.59,.48,.15),'blue')
        back=self.box('Respaldo reclinado de flebotomía',obj,col,(0,.31,.927),(.58,.145,.78),'blue')
        back.rotation_euler.x=-.28
        self.box('Reposapiés de flebotomía',obj,col,(0,-.40,.31),(.45,.26,.082),'blue')
        for side in (-1,1):
            self.disc('Columna ajustable de apoyo',obj,col,(side*.355,-.11,.70),.038,.31,'steel')
            self.box('Apoyabrazo almohadillado de extracción',obj,col,(side*.355,-.18,.855),(.16,.51,.080),'polymer')
        self.box('Bandeja de material de extracción',obj,col,(.72,-.14,.93),(.38,.33,.049),'steel')
        self.disc('Pata de bandeja de extracción',obj,col,(.72,-.14,.44),.051,.86,'steel')
        self.box('Base de carro de extracción',obj,col,(.72,-.14,.075),(.30,.31,.073),'enamel')
        self.rack(obj,col,.74,-.13,.963,1,3)
