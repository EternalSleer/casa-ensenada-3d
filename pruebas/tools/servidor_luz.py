"""Servidor local del horno de luz: sirve el proyecto y recibe por POST lo que hornea la pagina.

    python tools/servidor_luz.py [--puerto 8766] [--capturas CARPETA]

Solo escucha en 127.0.0.1, solo escribe en luz/ (y en la carpeta de capturas si se indica) y solo acepta
peticiones de su propia pagina."""
import argparse, http.server, pathlib, re, urllib.parse

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser()
ap.add_argument('--puerto', type=int, default=8766)
ap.add_argument('--capturas', type=pathlib.Path)
A = ap.parse_args()
DESTINOS = {'/guardar': RAIZ / 'luz'}
if A.capturas:
    DESTINOS['/captura'] = A.capturas
TOPE = 80 * 1024 * 1024
PROPIO = {f'localhost:{A.puerto}', f'127.0.0.1:{A.puerto}'}


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(RAIZ), **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *a):
        pass

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        nombre = urllib.parse.parse_qs(u.query).get('nombre', [''])[0]
        n = int(self.headers.get('Content-Length') or 0)
        origen = urllib.parse.urlparse(self.headers.get('Origin') or '').netloc
        if self.headers.get('Host') not in PROPIO or origen not in PROPIO:
            return self.send_error(403)
        if u.path not in DESTINOS or not re.fullmatch(r'[a-z0-9_-]{1,60}\.(bin|json|webp|png|jpg)', nombre) or not 0 < n <= TOPE:
            return self.send_error(400)
        d = DESTINOS[u.path]
        d.mkdir(parents=True, exist_ok=True)
        tmp = d / (nombre + '.tmp')
        tmp.write_bytes(self.rfile.read(n))
        tmp.replace(d / nombre)
        print(u.path, nombre, n // 1024, 'KB', flush=True)
        self.send_response(204)
        self.end_headers()


print(f'http://localhost:{A.puerto}/_luz.html', flush=True)
http.server.ThreadingHTTPServer(('127.0.0.1', A.puerto), H).serve_forever()
