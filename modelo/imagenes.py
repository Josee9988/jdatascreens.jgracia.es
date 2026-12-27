"""Pasa las fotos a WebP y crea la imagen para compartir y los iconos. Uso: python3 modelo/imagenes.py <fotos> <public> <carpeta de los .ttf>"""
import pathlib, sys
from PIL import Image, ImageDraw, ImageFont

fotos, publica = map(pathlib.Path, sys.argv[1:3])
(publica / "fotos").mkdir(exist_ok=True)

def letra(px, peso):
    """Pillow no lee woff2: usa los .ttf originales, en la carpeta del tercer argumento."""
    return ImageFont.truetype(f"{sys.argv[3]}/SairaExtraCondensed-{peso}.ttf", px)

def logo(d, x, y, k):
    for i, r in enumerate((24, 16.2, 8.4)):
        c, w = "#ffb020" if i == 0 else "#ffffff", 6.2
        d.rectangle([x + (30 + r - w) * k, y + 4 * k, x + (30 + r) * k, y + 32.6 * k], fill=c)
        d.arc([x + (30 - r) * k, y + (32.5 - r) * k, x + (30 + r) * k, y + (32.5 + r) * k], 0, 180, fill=c, width=round(w * k))

for f in sorted(fotos.glob("*.png")):
    if f.stem not in ("compartir", "final", "final-movil"):
        Image.open(f).convert("RGB").save(publica / "fotos" / f"{f.stem}.webp", quality=80, method=6)

# Escena final: la foto de Race con el reloj a la derecha. El fondo de la izquierda se estira para hacer sitio al texto.
f = Image.open(fotos / "carrera.png").convert("RGB")
corte, hueco, k = 400, 640, 1.12
g = f.resize((round(1600 * k), round(900 * k)), Image.LANCZOS).crop((0, 54, round(1600 * k), 954))
c = round(corte * k)
final = Image.new("RGB", (1600, 900))
final.paste(g.crop((0, 0, c, 900)).resize((hueco, 900), Image.BICUBIC), (0, 0))
final.paste(g.crop((c, 0, c + 1600 - hueco, 900)), (hueco, 0))
final.save(publica / "fotos" / "final.webp", quality=80, method=6)

for sufijo, lineas in (("", ("Tu carrera,", "de un vistazo.", "Pantallas de carrera para", "relojes Garmin")),
                       ("-en", ("Your run,", "at a glance.", "Running data screens", "for Garmin watches"))):
    im = Image.open(fotos / "compartir.png").convert("RGB").resize((2400, 1260), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    logo(d, 112, 150, 2.6)
    d.text((290, 262), "JData", font=letra(120, "Bold"), fill="#fff", anchor="ls")
    d.text((126, 640), lineas[0], font=letra(250, "Bold"), fill="#fff", anchor="ls")
    d.text((126, 868), lineas[1], font=letra(250, "Bold"), fill="#3ddc84", anchor="ls")
    d.text((132, 1010), lineas[2], font=letra(84, "Medium"), fill="#cfd4da", anchor="ls")
    d.text((132, 1108), lineas[3], font=letra(84, "Medium"), fill="#cfd4da", anchor="ls")
    im.resize((1200, 630), Image.LANCZOS).save(publica / "fotos" / f"compartir{sufijo}.jpg", quality=88, optimize=True)

for nombre, n in (("apple-touch-icon", 180), ("favicon-96", 96)):
    g = Image.new("RGB", (960, 960), "#000")
    logo(ImageDraw.Draw(g), 100, 108, 12.7)
    g.resize((n, n), Image.LANCZOS).save(publica / f"{nombre}.png", optimize=True)
