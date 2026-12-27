"""Fotos fijas del reloj para la web: versión sin 3D, imagen de espera e imagen para compartir.
Mismas posturas que src/guion.ts, en horizontal y en vertical.

Uso: blender -b --factory-startup -P modelo/fotos.py -- <carpeta del vídeo> <pantallas> <salida>
"""
import math, pathlib, sys
import bpy

origen, pantallas, salida = sys.argv[sys.argv.index("--") + 1:]
sys.dont_write_bytecode = True
sys.path.insert(0, origen)
import reloj

ZONA = ["#d3dbe4", "#35a7ff", "#3ddc84", "#ffb020", "#ff5a4d"]
# nombre: (pantalla, luz, giro, horizontal (x, distancia), vertical (altura, distancia))
FOTOS = {
    "inicio": ("inicio", ZONA[1], (7, -30, 8), (2.25, 21.5), (.08, 22.5)),
    "arco": ("arco", ZONA[2], (2, 8, 1), (0, 25.5), (.1, 25)),
    "carrera": ("carrera", ZONA[4], (3, 8, 1), (0, 25.5), (.1, 25)),
    "marea": ("marea", ZONA[3], (3, 8, 1), (0, 25.5), (.1, 25)),
    "calles": ("calles", ZONA[3], (3, 8, 1), (0, 25.5), (.1, 25)),
    "final": ("arco", ZONA[3], (2, 198, 0), (1.75, 20.5), (.2, 27)),
}

def foto(nombre, vertical, pantalla, luz, giro, x, y, dist, alto, ancho_px, alto_px):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    reloj.ROOT = bpy.data.objects.new("Reloj", None)
    sc.collection.objects.link(reloj.ROOT)
    reloj.build(f"{pantallas}/{pantalla}.png", f"{pantallas}/grabado.png")
    reloj.studio(luz, dist, -x)
    sc.camera.location.y = -y
    cam = sc.camera.data
    cam.sensor_fit, cam.sensor_height = "VERTICAL", 24
    cam.lens = 24 / 2 / (alto / 50)
    cam.dof.use_dof = False
    reloj.ROOT.rotation_euler = [math.radians(v) for v in giro]
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    cy = sc.cycles
    cy.device, cy.samples, cy.use_adaptive_sampling, cy.adaptive_threshold = "GPU", 96, True, .02
    cy.use_denoising, cy.denoiser, cy.denoising_use_gpu = True, "OPENIMAGEDENOISE", True
    cy.max_bounces, cy.sample_clamp_indirect = 6, 4
    sc.render.resolution_x, sc.render.resolution_y = ancho_px, alto_px
    sc.view_settings.view_transform = "Khronos PBR Neutral"
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = str(pathlib.Path(salida) / f"{nombre}{'-movil' if vertical else ''}.png")
    bpy.ops.render.render(write_still=True)
    print("FOTO", sc.render.filepath)

for nombre, (pantalla, luz, giro, (x, d), (y, dm)) in FOTOS.items():
    foto(nombre, False, pantalla, luz, giro, x, 0, d, 5.96, 1600, 900)
    foto(nombre, True, pantalla, luz, giro, 0, y * 9.4, dm, 9.4, 900, 1800)
foto("compartir", False, "arco", ZONA[2], (5, -20, 5), 2.1, 0, 21.5, 5.96, 1200, 630)
