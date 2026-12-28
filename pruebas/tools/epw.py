"""Convierte un archivo de clima EPW en sol/clima.bin (radiación global, directa normal y difusa de las 8760 horas, uint16, Wh/m2).

    python tools/epw.py ARCHIVO.epw

El de Ensenada: climate.onebuilding.org, MEX_BCN_Ensenada.760500_TMYx (estación 760500; radiación de ERA5)."""
import array, pathlib, sys
L = pathlib.Path(sys.argv[1]).read_text(encoding='latin-1').splitlines()
F = [l.split(',') for l in L[8:] if l.count(',') > 20]
F = [f for f in F if not (f[1] == '2' and f[2] == '29')]
assert len(F) == 8760, len(F)
a = array.array('H')
for c in (13, 14, 15):
    v = [int(float(f[c])) for f in F]
    assert max(v) < 1500 and min(v) >= 0, 'dato faltante'
    a.extend(v)
if sys.byteorder == 'big': a.byteswap()
(pathlib.Path(__file__).resolve().parent.parent / 'sol' / 'clima.bin').write_bytes(a.tobytes())
print(L[0]); print('kWh/m2 al anio: global %.0f, directa normal %.0f, difusa %.0f' % tuple(sum(a[i * 8760:(i + 1) * 8760]) / 1000 for i in range(3)))
