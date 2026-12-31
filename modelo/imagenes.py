"""Pasa las fotos a AVIF y WebP y crea la imagen para compartir y los iconos. Necesita Pillow 11.3 o posterior.
Uso: python3 modelo/imagenes.py <fotos> <fotos en inglés> <public> <carpeta de los .ttf>"""
import pathlib, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont

fotos, fotos_en, publica = map(pathlib.Path, sys.argv[1:4])

def letra(px, peso):
    """Pillow no lee woff2: usa los .ttf originales, en la carpeta del último argumento."""
    return ImageFont.truetype(f"{sys.argv[4]}/SairaExtraCondensed-{peso}.ttf", px)

def logo(d, x, y, k):
    for i, r in enumerate((24, 16.2, 8.4)):
        c, w = "#ffb020" if i == 0 else "#ffffff", 6.2
        d.rectangle([x + (30 + r - w) * k, y + 4 * k, x + (30 + r) * k, y + 32.6 * k], fill=c)
        d.arc([x + (30 - r) * k, y + (32.5 - r) * k, x + (30 + r) * k, y + (32.5 + r) * k], 0, 180, fill=c, width=round(w * k))

tareas = ThreadPoolExecutor()  # Pillow comprime fuera del bloqueo de Python: cada foto va en un núcleo
pendientes = []

def guarda(im, ruta):
    """Los navegadores sin AVIF usan el WebP."""
    pendientes.append(tareas.submit(im.save, f"{ruta}.avif", quality=62, speed=2))
    pendientes.append(tareas.submit(im.save, f"{ruta}.webp", quality=80, method=6))

def convierte(fotos, destino, lineas):
    destino.mkdir(exist_ok=True)
    for f in sorted(fotos.glob("*.png")):
        if f.stem not in ("compartir", "final", "final-movil", "fila"):
            guarda(Image.open(f).convert("RGB"), destino / f.stem)

    # Escena final: la foto de Carrera con el reloj a la derecha. El fondo de la izquierda se estira para hacer sitio al texto.
    f = Image.open(fotos / "carrera.png").convert("RGB")
    corte, hueco, k = 400, 640, 1.12
    g = f.resize((round(1600 * k), round(900 * k)), Image.LANCZOS).crop((0, 54, round(1600 * k), 954))
    c = round(corte * k)
    final = Image.new("RGB", (1600, 900))
    final.paste(g.crop((0, 0, c, 900)).resize((hueco, 900), Image.BICUBIC), (0, 0))
    final.paste(g.crop((c, 0, c + 1600 - hueco, 900)), (hueco, 0))
    guarda(final, destino / "final")

    # Los cuatro relojes en fila, sin textos: los pone la página
    if (fotos / "fila.png").exists():
        im = Image.open(fotos / "fila.png").convert("RGB").crop((0, 190, 1920, 910))
        guarda(im, destino / "fila")
        guarda(im.resize((960, 360), Image.LANCZOS), destino / "fila-960")

    im = Image.open(fotos / "compartir.png").convert("RGB").resize((2400, 1260), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    logo(d, 112, 150, 2.6)
    d.text((290, 262), "JData", font=letra(120, "Bold"), fill="#fff", anchor="ls")
    for x, y, px, peso, color, s in ((126, 640, 250, "Bold", "#fff", lineas[0]), (126, 868, 250, "Bold", "#3ddc84", lineas[1]),
                                     (132, 1010, 84, "Medium", "#cfd4da", lineas[2]), (132, 1108, 84, "Medium", "#cfd4da", lineas[3])):
        d.text((x, y), s, font=letra(px, peso), fill=color, anchor="ls")
    im.resize((1200, 630), Image.LANCZOS).save(destino / "portada.jpg", quality=88, optimize=True)

convierte(fotos, publica / "fotos", ("Tu carrera,", "de un vistazo.", "Pantallas de carrera para", "relojes Garmin"))
convierte(fotos_en, publica / "fotos/en", ("Your run,", "at a glance.", "Running data screens", "for Garmin watches"))

# En español se comparte la portada del vídeo de YouTube
portada = Image.open(pathlib.Path(__file__).with_name("portada-youtube.jpg")).convert("RGB")
portada.crop((0, 66, 1920, 1074)).resize((1200, 630), Image.LANCZOS).save(publica / "fotos/portada.jpg", quality=88, optimize=True)

for nombre, n in (("apple-touch-icon", 180), ("favicon-96", 96)):
    g = Image.new("RGB", (960, 960), "#000")
    logo(ImageDraw.Draw(g), 100, 108, 12.7)
    g.resize((n, n), Image.LANCZOS).save(publica / f"{nombre}.png", optimize=True)

for p in pendientes:
    p.result()
