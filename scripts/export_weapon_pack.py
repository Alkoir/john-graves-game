import bpy
import json
import os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SOURCE = os.path.join(ROOT, "assets", "weapons", "Guns.blend")
OUT = os.path.join(ROOT, "assets", "weapons", "guns-pack.glb")
MANIFEST = os.path.join(ROOT, "assets", "weapons", "manifest.json")

if not os.path.exists(SOURCE):
    raise RuntimeError("Missing source asset: " + SOURCE)

bpy.ops.wm.open_mainfile(filepath=SOURCE)

mesh_objects = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
if not mesh_objects:
    raise RuntimeError("No mesh objects found in Guns.blend")

depsgraph = bpy.context.evaluated_depsgraph_get()
items = []
for obj in mesh_objects:
    evaluated = obj.evaluated_get(depsgraph)
    corners = [evaluated.matrix_world @ Vector(corner) for corner in evaluated.bound_box]
    minimum = [min(v[i] for v in corners) for i in range(3)]
    maximum = [max(v[i] for v in corners) for i in range(3)]
    items.append({
        "name": obj.name,
        "parent": obj.parent.name if obj.parent else None,
        "collections": [collection.name for collection in obj.users_collection],
        "vertices": len(obj.data.vertices),
        "polygons": len(obj.data.polygons),
        "dimensions": [round(maximum[i] - minimum[i], 5) for i in range(3)],
        "location": [round(v, 5) for v in obj.matrix_world.translation],
    })

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.object.select_all(action="DESELECT")
for obj in mesh_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = mesh_objects[0]

result = bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_animations=True,
    export_cameras=False,
    export_lights=False,
)
if "FINISHED" not in result or not os.path.exists(OUT):
    raise RuntimeError("glTF export failed: " + str(result))

with open(MANIFEST, "w", encoding="utf-8") as handle:
    json.dump({
        "source": "Guns.blend",
        "meshObjectCount": len(items),
        "objects": items,
    }, handle, ensure_ascii=False, indent=2)

print("EXPORTED_GLB=" + OUT)
print("MESH_OBJECTS=" + str(len(items)))
for item in items:
    print("PACK_OBJECT=" + item["name"] + " | polygons=" + str(item["polygons"]) + " | parent=" + str(item["parent"]))
