"""Recorta la letra a los caracteres del español y el inglés y le cambia el nombre, como pide su licencia (OFL, nombre reservado "Saira").
Uso: python3 modelo/letra.py <carpeta con SairaExtraCondensed-*.ttf> <carpeta de salida>   (necesita fonttools y brotli)"""
import pathlib, sys
from fontTools import subset
from fontTools.ttLib import TTFont

LETRAS = [*range(0x20, 0x7F), *range(0xA0, 0x100), 0x113, 0x131, 0x152, 0x153, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x20AC, 0x2212]
origen, destino = map(pathlib.Path, sys.argv[1:3])
for peso in ("Bold", "Medium"):
    t = TTFont(origen / f"SairaExtraCondensed-{peso}.ttf")
    o = subset.Options()
    o.layout_features, o.hinting, o.name_IDs = ["kern", "mark", "mkmk", "ccmp", "locl", "liga", "tnum", "lnum"], False, [0, 1, 2, 3, 4, 5, 6, 13, 14]
    s = subset.Subsetter(o)
    s.populate(unicodes=LETRAS)
    s.subset(t)
    for n in t["name"].names:
        nuevo = {1: f"JData Condensed {peso}", 2: "Regular", 3: f"JDataCondensed-{peso}", 4: f"JData Condensed {peso}", 6: f"JDataCondensed-{peso}"}.get(n.nameID)
        if nuevo: n.string = nuevo
    t.flavor = "woff2"
    t.save(destino / f"JDataCondensed-{peso}.woff2")
