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
    if f.stem != "compartir":
        Image.open(f).convert("RGB").save(publica / "fotos" / f"{f.stem}.webp", quality=80, method=6)

im = Image.open(fotos / "compartir.png").convert("RGB").resize((2400, 1260), Image.LANCZOS)
d = ImageDraw.Draw(im)
logo(d, 112, 150, 2.6)
d.text((290, 262), "JData", font=letra(120, "Bold"), fill="#fff", anchor="ls")
d.text((126, 640), "Tu carrera,", font=letra(250, "Bold"), fill="#fff", anchor="ls")
d.text((126, 868), "de un vistazo.", font=letra(250, "Bold"), fill="#3ddc84", anchor="ls")
d.text((132, 1010), "Pantallas de carrera para", font=letra(84, "Medium"), fill="#cfd4da", anchor="ls")
d.text((132, 1108), "Garmin Forerunner 265S", font=letra(84, "Medium"), fill="#cfd4da", anchor="ls")
im.resize((1200, 630), Image.LANCZOS).save(publica / "fotos" / "compartir.jpg", quality=88, optimize=True)

for nombre, n in (("apple-touch-icon", 180), ("favicon-96", 96)):
    g = Image.new("RGB", (960, 960), "#000")
    logo(ImageDraw.Draw(g), 100, 108, 12.7)
    g.resize((n, n), Image.LANCZOS).save(publica / f"{nombre}.png", optimize=True)
