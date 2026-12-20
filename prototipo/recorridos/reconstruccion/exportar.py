import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector


def cameras(file):
    poses = []
    lines = (line for line in Path(file).read_text().splitlines() if not line.startswith("#"))
    for index, line in enumerate(lines):
        if index % 2:
            continue
        fields = line.split(maxsplit=9)
        rotation = Quaternion(tuple(map(float, fields[1:5]))).inverted()
        position = rotation @ -Vector(tuple(map(float, fields[5:8])))
        poses.append((fields[9], position, rotation))
    return sorted(poses)


def gltf(vector):
    return [vector.x, vector.z, -vector.y]


def export(obj, poses, output, max_faces, alignment):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.obj(filepath=obj, axis_forward="Y", axis_up="Z")
    meshes = [mesh for mesh in bpy.context.selected_objects if mesh.type == "MESH" and mesh.data.polygons]
    if not meshes:
        raise ValueError("OpenMVS no produjo caras para exportar.")

    up = sum((rotation @ Vector((0, -1, 0)) for _, _, rotation in poses), Vector((0, 0, 0)))
    orient = up.normalized().rotation_difference(Vector((0, 0, 1))).to_matrix().to_4x4()
    bounds = [orient @ mesh.matrix_world @ Vector(corner) for mesh in meshes for corner in mesh.bound_box]
    low = Vector(tuple(min(v[i] for v in bounds) for i in range(3)))
    high = Vector(tuple(max(v[i] for v in bounds) for i in range(3)))
    center = Vector(((low.x + high.x) / 2, (low.y + high.y) / 2, low.z))
    if alignment:
        scale, yaw, x, y, z = alignment
    else:
        scale, yaw, x, y, z = 12 / (high - low).length, 0, 0, 0, 0
    transform = (Matrix.Translation((x, -z, y)) @ Matrix.Rotation(math.radians(yaw), 4, "Z")
                 @ Matrix.Scale(scale, 4) @ Matrix.Translation(-center) @ orient)
    faces = sum(len(mesh.data.polygons) for mesh in meshes)
    root = bpy.data.objects.new("Recorrido", None)
    bpy.context.collection.objects.link(root)
    root["viewpoints"] = json.dumps([
        {"position": gltf(transform @ position), "direction": gltf((transform.to_3x3() @
          (rotation @ Vector((0, 0, 1)))).normalized())}
        for _, position, rotation in poses
    ])
    for mesh in meshes:
        mesh.parent = root
        mesh.matrix_world = transform @ mesh.matrix_world
        if faces > max_faces:
            bpy.context.view_layer.objects.active = mesh
            modifier = mesh.modifiers.new("Web", "DECIMATE")
            modifier.ratio = max_faces / faces
            bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.ops.export_scene.gltf(filepath=output, export_format="GLB", export_extras=True)


if __name__ == "__main__":
    obj, images, output, limit, *alignment = sys.argv[sys.argv.index("--") + 1:]
    export(obj, cameras(images), output, int(limit), list(map(float, alignment)))
