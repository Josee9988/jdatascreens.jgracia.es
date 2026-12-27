"""Pantallas y grabado para las fotos fijas (fotos.py). Uso: python3 modelo/pantallas_fijas.py <carpeta del vídeo> <salida>"""
import pathlib, sys

origen, salida = sys.argv[1], pathlib.Path(sys.argv[2])
sys.dont_write_bytecode = True
sys.path.insert(0, origen)
import pantallas as P, texturas as X

salida.mkdir(parents=True, exist_ok=True)
v = dict(pace="4:48", avg="4:56", dist="8,42", time="41:30")
def con(pos, **mas): return {**v, "bpm": str(round(95 + 95 * pos)), **mas}
P.arco(con(.31), .31, px=1280).save(salida / "inicio.png")
P.arco(con(.55), .55, px=1280).save(salida / "arco.png")
P.carrera(con(.91, pace="4:12", avg="4:14", dist="12,65", time="52:38", final="1:29:19"), .91, 24, px=1280).save(salida / "carrera.png")
P.marea(con(.70), .70, px=1280).save(salida / "marea.png")
P.calles(con(.76), .76, px=1280).save(salida / "calles.png")
X.grabado(salida / "grabado.png", 2048)
