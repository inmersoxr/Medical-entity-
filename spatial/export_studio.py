"""Bake editable studio geometry to batches without changing its metric scale."""
import json
import sys
from collections import defaultdict
from pathlib import Path

import bpy


def export(output):
    scene=bpy.context.scene
    for layer in bpy.context.view_layer.layer_collection.children:
        layer.hide_viewport=False
        layer.collection.hide_render=False
    bpy.context.view_layer.update()
    depsgraph=bpy.context.evaluated_depsgraph_get()
    geometry=[obj for obj in scene.objects if obj.type in ('MESH','CURVE','FONT')]
    batches=defaultdict(lambda: ([],[],[]))
    for obj in geometry:
        anchor=obj.parent
        while anchor and not anchor.get('spatialId'):
            anchor=anchor.parent
        if not anchor:
            continue
        cut=any(collection.name.startswith('03 ·') for collection in obj.users_collection)
        evaluated=obj.evaluated_get(depsgraph)
        mesh=evaluated.to_mesh()
        matrix=anchor.matrix_world.inverted() @ obj.matrix_world
        transformed=[tuple(matrix @ vertex.co) for vertex in mesh.vertices]
        material_batches=defaultdict(list)
        for polygon in mesh.polygons:
            material_batches[polygon.material_index].append(polygon)
        for index,polygons in material_batches.items():
            material=mesh.materials[index] if len(mesh.materials)>index else None
            vertices,faces,smooth=batches[anchor,material,cut]
            remap={}
            for polygon in polygons:
                face=[]
                for vertex in polygon.vertices:
                    if vertex not in remap:
                        remap[vertex]=len(vertices)
                        vertices.append(transformed[vertex])
                    face.append(remap[vertex])
                faces.append(face)
                smooth.append(polygon.use_smooth)
        evaluated.to_mesh_clear()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in scene.objects:
        if obj.get('spatialId'):
            obj.select_set(True)
    for (anchor,material,cut),(vertices,faces,smooth) in batches.items():
        name=material.name if material else 'Arquitectura'
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(vertices,[],faces)
        mesh.polygons.foreach_set('use_smooth',smooth)
        if material:
            mesh.materials.append(material)
        node=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(node)
        node.parent=anchor
        node.select_set(True)
        if cut:
            node['cutWall']=True
    floor=next(obj for obj in scene.objects if obj.get('kind')=='Floor')
    roots=[obj for obj in floor.children if obj.get('kind')=='Room']
    integrated=bool(floor.get('studioIntegrated'))
    root=floor if integrated else roots[0]
    metadata={'key':root['spatialId'],'floor':floor['spatialId'],
              'anchors':sorted(obj['spatialId'] for obj in scene.objects
                               if obj != floor and obj.get('spatialId'))}
    if integrated:
        metadata['placement']={'offset':list(floor['studioOffset']),'angle':floor['studioAngle']}
        metadata['sections']=sorted(room['spatialId'] for room in roots)
    bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',
                              export_extras=True,export_lights=False,use_selection=True)
    output.with_suffix('.json').write_text(json.dumps(metadata),encoding='utf-8')


export(Path(sys.argv[sys.argv.index('--')+1]))
