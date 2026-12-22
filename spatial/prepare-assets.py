"""Prepare lightweight, texture-free furniture from the local Poly Haven CC0 downloads."""
from pathlib import Path
from mathutils import Vector
import bpy

root = Path(__file__).resolve().parents[1]
source = root / ".runtime/spatial-references/cc0"
bpy.ops.wm.read_factory_settings(use_empty=True)
for name, reduction in (("wheelchair_01", .085), ("metal_office_desk", .30)):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(source / name / f"{name}.gltf"))
    objects = [obj for obj in set(bpy.context.scene.objects) - before if obj.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.modifier_add(type="DECIMATE")
    obj.modifiers[0].ratio = reduction
    bpy.ops.object.modifier_apply(modifier=obj.modifiers[0].name)
    middle = sum((Vector(corner) for corner in obj.bound_box), Vector()) / 8
    middle.z = min(corner[2] for corner in obj.bound_box)
    for vertex in obj.data.vertices:
        vertex.co -= middle
    obj.data.materials.clear()
    obj.data.name = name
    obj.name = name
    obj.location = (0, 0, 0)
    obj["source"] = f"https://polyhaven.com/a/{name}"
    obj["license"] = "CC0 1.0"
bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=False, do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=str(root / "spatial/Components.blend"),compress=True)
