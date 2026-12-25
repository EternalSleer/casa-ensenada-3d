"""Monta el modulo de luz calculada (luz/luz.js) sobre una copia de index.html.

    python tools/montar_luz.py                     -> escribe _luz.html (copia de prueba y de horneado)
    python tools/montar_luz.py index.html salida.html

Cada insercion busca un ancla de texto unica; si index.html cambia y un ancla ya no aparece, se dice cual es.
Las mismas inserciones estan explicadas en luz/INTEGRACION.md."""
import pathlib, sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ent = RAIZ / (sys.argv[1] if len(sys.argv) > 1 else 'index.html')
sal = RAIZ / (sys.argv[2] if len(sys.argv) > 2 else '_luz.html')
s = ent.read_text(encoding='utf-8')
fallas = []


def pon(ancla, texto, antes=False, cambia=False):
    global s
    n = s.count(ancla)
    if n != 1:
        fallas.append(f'{n} veces: {ancla[:90]!r}')
        return
    s = s.replace(ancla, texto if cambia else (texto + ancla if antes else ancla + texto))


# 1. la importacion
pon("import { Reflector } from 'three/addons/objects/Reflector.js';\n",
    "import { montarLuz } from './luz/luz.js';\n")

# 2. montaje: con la escena ya unida y los materiales definitivos, antes de compilar
pon("const useBloom = !MOBILE;\n", """/* ---------- luz calculada (luz/luz.js, horneada con tools/horno.js) ---------- */
const HORNO = new URLSearchParams(location.search).has('horno'), SINLUZ = new URLSearchParams(location.search).has('sinluz');
mat.tile.color.setRGB(1.55, 1.6, 1.65);   // el roble del piso media 0.25: con luz real se veia nogal
mat.wall.color.setRGB(1.22, 1.25, 1.30);   // el aplanado de la biblioteca es beige (0.58): con luz calculada el muro blanco tiene que ser blanco (0.76)
const LZ_CTX = { THREE, scene, renderer, camera, mat, KMAT, ZONES, LOOKS, U, sun, hemi, CX, CZ, MOBILE, mover: [pedGate, flames], fuera: [backdrop, skyDome, ...mirrors], up1, up2, up3, perg, paIn, furn, paFurn, tFurn, pedGate, flames };
LZ = HORNO || SINLUZ ? null : await montarLuz(LZ_CTX, lookName);
""", antes=True)

# 3. cada cuadro
pon("  if (!LAMPS) LAMPS = [mat.glow,", """  if (LZ) LZ.cuadro({ lit, de: LZ_A, a: lookName, k: ease(clamp((performance.now() - lookT0) / 1400)) });
""", antes=True)
pon("  if (!LOOKS[name]) return; lookFrom = mkLook({});", """  if (!LOOKS[name]) return;
  if (LZ && !LZ.lista(name)) { LZ.carga(name, lookName).then(() => setLook(name), e => console.warn('[luz]', e.message)); return; }   // primero llega la luz, luego el fundido
  LZ_A = lookName; lookFrom = mkLook({});""", cambia=True)
pon("let lookName = 'dorada';\n", "let LZ = null, LZ_A = null;   // luz calculada; la hora de la que viene el fundido\n")

# 3b. la hora dorada menos naranja: el muro blanco con sol se lee crema, no durazno; y la gradacion calida ya no hace falta
pon("dorada:   { warm: 1, az: 212, el: 21, sunCol: 0xffb36e,", "dorada:   { warm: .3, az: 212, el: 21, sunCol: 0xffc792,", cambia=True)

pon("noche:    { warm: -.35,", "noche:    { warm: .25,", cambia=True)   # con las lamparas encendidas la noche es calida; -.35 la enfriaba

# 3c. lo que brilla por si solo no sube con la exposicion del cuarto; la vineta, a la mitad: los plafones se ven claros
pon("m.emissiveIntensity = e * lerp(1, lampsK, lit); });", " if (LZ) LAMPS.forEach(([m]) => { m.emissiveIntensity *= LZ.brillo; }); if (LZ && KMAT['sheerLinen~2']) KMAT['sheerLinen~2'].emissiveIntensity *= LZ.brillo;")
pon("dust.visible = walkK > .01;", " if (LZ) dust.material.uniforms.uOn.value *= LZ.brillo * .35;")
pon("u.uVig.value = .26 * walkK;", "u.uVig.value = (LZ ? .14 : .26) * walkK;", cambia=True)
pon("new EffectComposer(renderer);", "new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: SINLUZ ? 0 : 4 }));", cambia=True)

# 4. la oclusion en pantalla: con la luz calculada solo queda el contacto fino
pon("  gtao.blendIntensity = .9; composer.addPass(gtao);",
    " if (LZ) LZ.oclusion(gtao);")

# 5. el horno: ?horno
pon("window.__ready = true;\n", "if (HORNO) import('./tools/horno.js').then(m => m.abrir(LZ_CTX));\nwindow.__LZ = LZ; window.__LZCTX = LZ_CTX;\n")

if fallas:
    print('ANCLAS QUE YA NO COINCIDEN:')
    print('\n'.join('  ' + f for f in fallas))
    sys.exit(1)
sal.write_text(s, encoding='utf-8', newline='\n')
print('listo:', sal.name, len(s) // 1024, 'KB')
