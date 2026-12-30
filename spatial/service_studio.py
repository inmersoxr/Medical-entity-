"""Editable architectural studies in metres. Plan coordinates use +v towards the viewer."""
import os
from math import atan2, hypot, pi
from pathlib import Path

import bpy
from mathutils import Vector


class Studio:
    def __init__(self, kit, key, width, depth, accent):
        self.b = kit
        self.fx = kit.clinical
        self.width, self.depth = width, depth
        bpy.data.batch_remove(ids=list(kit.site.all_objects))
        bpy.data.collections.remove(kit.site)
        self.shell = kit.collection('01 · Envolvente y circulaciones')
        self.fitout = kit.collection('02 · Mobiliario y equipamiento')
        self.cut = kit.collection('03 · Muros ocultos en corte isométrico')
        self.cut.hide_render = True
        self.scene = bpy.context.scene
        floor = kit.anchor(kit.entities[key]['attributes']['parent'], (0,0,0), self.shell)
        self.root = kit.anchor(key,(0,0,0),self.shell,floor)
        self.root['representative'] = True
        self.scene.name = self.root['label']
        self.white = kit.material('Blanco sanitario',(.83,.88,.92),0,.58)
        self.accent = kit.material('Color del servicio',accent,0,.42)
        self.metal = kit.material('Acero cepillado',(.38,.48,.56),.48,.3)
        self.ink = kit.material('Azul tinta',(.045,.109,.16))
        self.floor = kit.material('Porcelánico de galería',(.67,.74,.79),0,.42)
        self.vinyl = kit.material('Vinilo clínico',(.33,.53,.62),0,.48)
        self.wood = kit.material('Roble claro',(.66,.44,.28))
        self.green = kit.material('Hojas',(.05,.25,.085))
        self.glass = kit.material('Vidrio laminado',(.76,.88,.94),0,.13)
        shader=self.glass.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Transmission Weight'].default_value=.84
        self.part(self.root,'Losa',(width/2,-depth/2,-.16),(width,depth,.32),self.floor)

    def group(self,name,x,v,angle=0,parent=None,col=None):
        return self.fx.group(name,parent or self.root,col or self.fitout,x,-v,angle=angle)

    def anchor(self,key,x,v):
        assert self.b.entities[key]['attributes']['parent']==self.root['spatialId']
        return self.b.anchor(key,(x,-v,0),self.fitout,self.root)

    def part(self,group,name,location,dimensions,material=None,soft=False):
        return self.b.primitive(name,location,dimensions,material or self.white,
                                group,group.users_collection[0],
                                shape=self.b.rounded if soft else self.b.cube)

    def surface(self,name,x1,v1,x2,v2,material=None,*,level=.006):
        self.part(self.root,name,((x1+x2)/2,-(v1+v2)/2,level-.003),
                  (x2-x1,v2-v1,.006),material or self.vinyl)

    def wall(self,a,c,opening=None,*,hide=False,sign=None):
        dx,dv=c[0]-a[0],c[1]-a[1]
        length=hypot(dx,dv)
        angle=-atan2(dv,dx)
        wall=self.group('Muro · 3,10 m',*a,angle,col=self.cut if hide else self.shell)
        def solid(start,end,bottom=0,top=3.1):
            if end<=start:
                return
            self.part(wall,'Tabique',((start+end)/2,0,(bottom+top)/2),(end-start,.18,top-bottom))
            if bottom==0 and top>0.3:
                self.part(wall,'Zócalo',( (start+end)/2,0,.08),(end-start,.197,.15),self.ink)
        if opening:
            start,width,kind=opening
            assert 0<=start<start+width<=length+.001,(a,c,opening)
            end=start+width
            center=start+width/2
            sill=.9 if kind in ('window','hatch') else 0
            top=2.18 if kind=='equipment' else 2.4
            solid(0,start)
            solid(end,length)
            solid(start,end,top)
            if sill:
                solid(start,end,0,sill)
            for x in (start+.025,end-.025):
                self.part(wall,'Jamba',(x,0,(sill+top)/2),(.05,.22,top-sill),self.metal)
            self.part(wall,'Dintel metálico',(center,0,top-.02),(width,.224,.06),self.metal)
            if kind in ('window','screen'):
                self.part(wall,'Cristal fijo',(center,0,(sill+2.4)/2),(width-.1,.028,2.34-sill),self.glass)
                self.part(wall,'Parteluz',(center,0,(sill+2.4)/2),(.059,.081,2.4-sill),self.metal)
                self.part(wall,'Franja de contraste',(center,0,1.12),(width-.11,.047,.056),self.accent)
            if kind=='hatch':
                self.part(wall,'Cristal superior de dispensación',(center,0,1.99),
                          (width-.09,.029,.74),self.glass)
                self.part(wall,'Vierteaguas de entrega',(center,0,.945),
                          (width-.095,.44,.075),self.white)
                self.part(wall,'Perfil inferior del vidrio',(center,0,1.61),
                          (width-.09,.05,.052),self.metal)
                self.part(wall,'Parteluz de dispensación',(center,0,1.27),
                          (.071,.085,.72),self.metal)
            if kind=='sliding':
                # Leaf parked alongside the opening.
                leaf_x=end+width*.24 if length-end>=width*.51 else start-width*.24
                self.part(wall,'Corredera abierta',(leaf_x,.123,1.20),(width*.5,.045,2.34),self.glass)
                self.part(wall,'Perfil de corredera',(leaf_x,.123,1.20),(.041,.051,2.34),self.metal)
        else:
            solid(0,length)
        if sign:
            self.part(wall,'Señal', (length/2,-.104,2.72),(min(length-.14,len(sign)*.163+.31),.055,.34),self.accent)
            self.b.text('Identificación',sign,(length/2,-.139,2.642),.19,self.white,wall,wall.users_collection[0],0)

    def desk(self,x,v,width,seats=2,angle=0):
        g=self.group('Control clínico',x,v,angle)
        self.part(g,'Encimera mineral',(0,0,.938),(width,.91,.083),self.white,True)
        self.part(g,'Frente de recepción',(0,.36,.47),(width,.12,.88),self.accent,True)
        for dx in (-width/2+.09,width/2-.09):
            self.part(g,'Costado',(dx,0,.45),(.10,.78,.88),self.white)
        for i in range(seats):
            dx=width*((i+.5)/seats-.5)
            self.part(g,'Peana informática',(dx,.07,1.014),(.29,.19,.066),self.metal,True)
            self.part(g,'Brazo de pantalla',(dx,.085,1.19),(.055,.057,.32),self.metal)
            self.fx.display(g,self.fitout,dx,.085,1.35,.54,.334)
            self.part(g,'Teclado',(dx,-.249,1.006),(.39,.15,.04),self.ink,True)
            self.b.furniture('dining_chair_02','Silla de trabajo',g,self.fitout,
                             dx,-.94,.51,.55,.89,self.ink,pi)
        return g

    def bench(self,x,v,width,angle=0):
        p=self.group('Mesón técnico',x,v,angle)
        self.fx.bench(p,self.fitout,0,0,width,wall=True)
        return p

    def sofa(self,x,v,width,angle=0):
        self.b.furniture('sofa_02','Asiento de espera',self.root,self.fitout,
                         x,-v,width,.88,.96,self.ink,angle)

    def plant(self,x,v):
        p=self.group('Jardinera',x,v)
        self.b.furniture('potted_plant_01','Follaje',p,self.fitout,0,0,.77,.77,1.35,self.green)
        self.b.primitive('Maceta',(0,0,.205),(.39,.39,.41),self.white,p,self.fitout,shape=self.b.cylinder)

    def toilet(self,x,v,angle=pi):
        p=self.group('Inodoro',x,v,angle)
        self.part(p,'Cisterna',(0,.36,.52),(.46,.19,1.04),self.white,True)
        self.part(p,'Porcelana',(0,0,.29),(.40,.65,.282),self.white,True)
        self.fx.disc('Asiento',p,self.fitout,(0,-.07,.44),.39,.055,'enamel').scale.y=.53
        self.fx.disc('Cubeta',p,self.fitout,(0,-.07,.47),.27,.004,'steel').scale.y=.395
        for side in (-.33,.33):
            self.b.pipe('Asidero',[(side,.43,.78),(side,-.31,.78),(side,-.31,.68),
                                   (side,.43,.68)],.024,self.metal,p,self.fitout)
        return p

    def shelf(self,x,v,width,angle=0):
        p=self.group('Estantería con contenedores',x,v,angle)
        for dx in (-width/2,width/2):
            self.part(p,'Montante',(dx,0,1.03),(.044,.52,2.06),self.metal)
        for row,z in enumerate((.24,.63,1.03,1.42,1.81)):
            self.part(p,'Bandeja',(0,0,z),(width,.50,.047),self.metal)
            for i in range(round(width/.38)):
                n=round(width/.38)
                dx=((i+.5)/n-.5)*width
                self.part(p,'Gaveta etiquetada',(dx,.012,z+.128),(width/n-.042,.425,.20),
                          self.white if (row+i)%3==0 else self.vinyl,True)
                self.part(p,'Etiqueta',(dx,-.205,z+.148),(.105,.011,.057),self.white)

    def render(self,out):
        scene=self.scene
        out=Path(out).resolve()
        out.mkdir(parents=True,exist_ok=True)
        scene.render.engine='CYCLES'
        scene.cycles.samples=int(os.getenv('SAMPLES','16'))
        scene.cycles.use_denoising=False
        scene.render.film_transparent=True
        scene.render.image_settings.file_format='PNG'
        scene.view_settings.view_transform='AgX'
        scene.view_settings.look='AgX - Medium High Contrast'
        scene.world=bpy.data.worlds.new('Cielo de estudio')
        scene.world.use_nodes=True
        background=scene.world.node_tree.nodes.get('Background')
        background.inputs[0].default_value=(.82,.91,1,1)
        background.inputs[1].default_value=.58
        center=Vector((self.width/2,-self.depth/2,1))
        for offset,power,size in [((-6,-8,18),6800,10),((5,8,11),2900,9)]:
            bpy.ops.object.light_add(type='AREA',location=center+Vector(offset))
            light=bpy.context.object
            light.data.energy=power
            light.data.size=size
            light.rotation_euler=(center-light.location).to_track_quat('-Z','Y').to_euler()
        bpy.ops.object.camera_add(location=center+Vector((30,-36,54)))
        camera=scene.camera=bpy.context.object
        camera.data.type='ORTHO'
        camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale=(self.width*.77+self.depth*.64)*1.045
        overhead=camera.copy()
        overhead.data=camera.data.copy()
        scene.collection.objects.link(overhead)
        overhead.name='Planta cenital'
        overhead.location=(self.width/2,-self.depth/2,50)
        overhead.rotation_euler=(0,0,0)
        overhead.data.ortho_scale=max(self.width,self.depth)*1.045
        scene.render.resolution_x=int(os.getenv('SIZE','1500'))
        scene.render.resolution_y=round(scene.render.resolution_x*.86)
        scene.render.filepath=str(out/'isometrico.png')
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type=='VIEW_3D':
                    area.spaces.active.overlay.show_overlays=False
                    area.spaces.active.shading.color_type='MATERIAL'
                    area.spaces.active.region_3d.view_perspective='CAMERA'
        bpy.context.view_layer.layer_collection.children[self.cut.name].hide_viewport=True
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(out/'Servicio.blend'),compress=True)
        bpy.ops.render.render(write_still=True)
        self.cut.hide_render=False
        scene.camera=overhead
        scene.render.resolution_y=round(scene.render.resolution_x*self.depth/self.width)
        scene.render.filepath=str(out/'planta.png')
        bpy.ops.render.render(write_still=True)
