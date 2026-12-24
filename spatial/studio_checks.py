"""Geometric route and catalogue checks for architectural reviews."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from healthcare.catalog import topology


class StudioChecks:
    def __init__(self, service_key, floor_key, nested_parents=()):
        scene_objects = bpy.context.scene.objects
        root = scene_objects[service_key]
        catalogue = {item['key']: item for item in topology()}
        entity_parents = (service_key, *nested_parents)
        expected = {floor_key, service_key} | {
            item['key'] for item in catalogue.values()
            if item['attributes'].get('parent') in entity_parents
        }
        anchors = {obj['spatialId']: obj for obj in scene_objects if 'spatialId' in obj}
        assert set(anchors) == expected, set(anchors) ^ expected
        for key, obj in anchors.items():
            if obj.parent:
                assert obj.parent['spatialId'] == catalogue[key]['attributes']['parent'], key

        # Bounds below head clearance. Sliding doors are modeled at their parked positions.
        self.obstacles = []
        for obj in root.children_recursive:
            if obj.type not in ('MESH', 'CURVE') or obj.name.startswith('Corredera'):
                continue
            corners = [obj.matrix_world @ Vector(vertex) for vertex in obj.bound_box]
            extents = [(min(p[i] for p in corners), max(p[i] for p in corners)) for i in range(3)]
            if extents[2][0] < 1.95 and extents[2][1] > .016:
                self.obstacles.append((obj.name, extents))

    def clear(self, label, x, v, width, depth):
        for name, ((x1, x2), (y1, y2), _) in self.obstacles:
            overlaps_x = x2 > x - width / 2 and x1 < x + width / 2
            overlaps_y = y2 > -v - depth / 2 and y1 < -v + depth / 2
            assert not (overlaps_x and overlaps_y), (label, name, x, v)

    def vertical(self, label, x, start, end, margin=1.05):
        self.clear(label, x, (start + end) / 2, .80, abs(end - start) + 2 * margin)

    def horizontal(self, label, v, start, end, margin=1.05):
        self.clear(label, (start + end) / 2, v, abs(end - start) + 2 * margin, .80)

    def turn(self, label, x, v):
        self.clear(label, x, v, 2.25, 2.25)
