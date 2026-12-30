"""Pantallas y grabado para las fotos fijas (fotos.py). Uso: python3 modelo/pantallas_fijas.py <carpeta del vídeo> <salida> [en]"""
import pathlib, sys

origen, salida = sys.argv[1], pathlib.Path(sys.argv[2])
sys.dont_write_bytecode = True
sys.path.insert(0, origen)
import pantallas as P, texturas as X

if sys.argv[3:] == ["en"]:  # las mismas etiquetas que la app en inglés, y punto decimal
    EN = {"medio": "avg", "tiempo": "time", "final": "finish"}
    texto, ancho = P.Pantalla.text, P.Pantalla.width
    ingles = lambda s: EN.get(s, s.replace(",", "."))
    P.Pantalla.text = lambda self, x, y, size, s, *a, **k: texto(self, x, y, size, ingles(s), *a, **k)
    P.Pantalla.width = lambda self, size, s, *a, **k: ancho(self, size, ingles(s), *a, **k)

salida.mkdir(parents=True, exist_ok=True)
v = dict(pace="4:48", avg="4:56", dist="8,42", time="41:30")
def con(pos, **mas): return {**v, "bpm": str(round(95 + 95 * pos)), **mas}
P.arco(con(.31), .31, px=1280).save(salida / "inicio.png")
P.arco(con(.55), .55, px=1280).save(salida / "arco.png")
P.carrera(con(.91, pace="4:12", avg="4:14", dist="12,65", time="53:34", final="1:29:19"), .91, 24, px=1280).save(salida / "carrera.png")
P.marea(con(.70), .70, px=1280).save(salida / "marea.png")
P.calles(con(.76), .76, px=1280).save(salida / "calles.png")
X.grabado(salida / "grabado.png", 2048)

# Foto de los cuatro relojes: el fotograma del vídeo en el que están en fila (render.py -- <salida>/fila <destino> 1366 1367 final)
F, SEGUNDO = 1366, 45.5  # el render va a 30 fotogramas por segundo
# En el vídeo los datos corren más deprisa; en la foto, ritmo medio, distancia y tiempo tienen que cuadrar.
valores = X.valores
def cuadrados(t, carrera=False):
    pos, d = valores(t, carrera)
    return pos, {**d, **(dict(dist="12,65", time="53:34") if carrera else dict(dist="8,50", time="41:56"))}
X.valores = cuadrados
fila = salida / "fila"
fila.mkdir(exist_ok=True)
X.dibuja(SEGUNDO, 1680).save(fila / f"{F}.png")
X.dibuja(SEGUNDO, 1680).save(fila / "0200.png")
for d in ("carrera", "marea", "calles"):
    for n in (1260, F):
        X.fila(SEGUNDO, d, 1680).save(fila / f"{d}-{n}.png")
X.grabado(fila / "grabado.png")
