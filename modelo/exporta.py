"""Exporta el reloj del vídeo a GLB para la web, con menos polígonos y las sombras horneadas en los vértices.

Uso: blender -b --factory-startup -P modelo/exporta.py -- <carpeta con reloj.py> <salida.glb>, y después modelo/comprime.mjs
Los materiales se recrean en Three.js (src/reloj.ts): aquí solo viajan la forma, los UV y la oclusión.
"""
import pathlib, sys
import bpy

origen, salida = sys.argv[sys.argv.index("--") + 1:]
sys.dont_write_bytecode = True
sys.path.insert(0, origen)
import reloj

bpy.ops.wm.read_factory_settings(use_empty=True)
escena = bpy.context.scene
reloj.ROOT = bpy.data.objects.new("Reloj", None)
escena.collection.objects.link(reloj.ROOT)

# --- Menos polígonos que en el vídeo ---
revolve, loft, rounded, section = reloj.revolve, reloj.loft, reloj.rounded, reloj.section
reloj.rounded = lambda perfil, r=.35, steps=6: rounded(perfil, r, 3)
reloj.section = lambda hw, hh, r, n=8: section(hw, hh, r, 4)

def revolve_web(name, profile, mat, n=256):
    return revolve(name, profile[::4] if name == "Cristal" else profile, mat, 128)

def loft_web(name, rings, mat, caps=True, uvs=None, closed=False):
    paso = {"Correa": 5, "Asa": 3, "Cuerno": 2}.get(name, 1)
    if paso > 1:
        n = len(rings[0])
        ks = sorted({*range(0, len(rings), paso), len(rings) - 1})
        if uvs:
            uvs = [uv for k in ks for uv in uvs[k * n:(k + 1) * n]]
        rings = [rings[k] for k in ks]
    if name == "Correa":
        # A lo ancho 0..1 (el reverso se queda en 0, sin ranuras); a lo largo 0..1 en toda la correa
        largo = max(v for _, v in uvs)
        print(f"CORREA {largo:.3f} mm")
        uvs = [((u + 8.75) / 17.5 if u < 50 else 0, v / largo) for u, v in uvs]
    return loft(name, rings, mat, caps, uvs, closed)

reloj.revolve, reloj.loft = revolve_web, loft_web

blanco = bpy.data.images.new("blanco", 4, 4)
blanco.filepath_raw = str(pathlib.Path(bpy.app.tempdir) / "blanco.png")
blanco.file_format = "PNG"
blanco.save()
reloj.build(blanco.filepath_raw, blanco.filepath_raw)

# --- Un objeto por material ---
piezas = [o for o in escena.objects if o.type == "MESH"]
for o in piezas:
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    for m in list(o.modifiers):
        m.segments = 3
        bpy.ops.object.modifier_apply(modifier=m.name)
grupos = {}
for o in piezas:
    grupos.setdefault(o.data.materials[0].name, []).append(o)
for nombre, objetos in grupos.items():
    bpy.ops.object.select_all(action="DESELECT")
    for o in objetos:
        o.select_set(True)
        while len(o.data.uv_layers) and nombre not in ("Correa", "Cristal", "Dorso"):
            o.data.uv_layers.remove(o.data.uv_layers[0])
    bpy.context.view_layer.objects.active = objetos[0]
    if len(objetos) > 1:
        bpy.ops.object.join()
    objetos[0].name = objetos[0].data.name = nombre

# --- Oclusión en los vértices: hace de sombra entre la caja, las asas y la correa ---
escena.render.engine = "CYCLES"
escena.cycles.samples = 256
escena.world = bpy.data.worlds.new("Mundo")
escena.world.light_settings.distance = 1.6
piezas = [o for o in escena.objects if o.type == "MESH"]
for o in piezas:
    o.data.color_attributes.new("Color", "BYTE_COLOR", "POINT")
    o.data.attributes.active_color_name = "Color"
bpy.ops.object.select_all(action="DESELECT")
for o in piezas:
    o.select_set(True)
bpy.context.view_layer.objects.active = piezas[0]
bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
# El dorso es un disco con pocos vértices: con sombra saldría una estrella en el centro
for c in bpy.data.objects["Dorso"].data.color_attributes["Color"].data:
    c.color = (1, 1, 1, 1)

total = 0
for o in piezas:
    o.data.calc_loop_triangles()
    total += len(o.data.loop_triangles)
    print(f"PIEZA {o.name}: {len(o.data.loop_triangles)} triángulos")
print(f"TOTAL {total} triángulos")

bpy.ops.export_scene.gltf(
    filepath=salida, export_format="GLB", export_yup=False, export_animations=False,
    export_materials="PLACEHOLDER", export_vertex_color="ACTIVE", export_all_vertex_colors=False,
)
