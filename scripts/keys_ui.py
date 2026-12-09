#!/usr/bin/env python3
"""Page locale de gestion des clés video-toolbox.
- Écoute uniquement sur 127.0.0.1, port aléatoire, jeton unique dans l'URL et exigé sur chaque requête.
- Les clés vont directement dans le trousseau du système (vault.py) ; elles ne sont jamais réaffichées.
- S'arrête seule après 15 min d'inactivité ou via le bouton Terminer."""
import json, os, pathlib, secrets, sys, threading, time, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import vault
TOKEN = secrets.token_urlsafe(24); LAST = [time.time()]; IDLE = 15 * 60
PAGE = (pathlib.Path(__file__).resolve().parent.parent / "templates" / "keys.html").read_text()

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _ok_origin(self):
        host = self.headers.get("Host", "")
        return host == f"127.0.0.1:{self.server.server_port}" or host == f"localhost:{self.server.server_port}"
    def _send(self, code, body, ctype="application/json"):
        b = body.encode() if isinstance(body, str) else body
        self.send_response(code); self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store"); self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'")
        self.send_header("Referrer-Policy", "no-referrer"); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        LAST[0] = time.time()
        if not self._ok_origin(): return self._send(403, '{"error":"host"}')
        if self.path == f"/?t={TOKEN}":
            return self._send(200, PAGE.replace("__TOKEN__", TOKEN), "text/html")
        if self.path == "/api/status" and secrets.compare_digest(self.headers.get("X-Token", ""), TOKEN):
            return self._send(200, json.dumps({"keyring": vault.available(), "status": vault.status(), "registry": vault.REG}))
        self._send(404, '{"error":"not found"}')
    def do_POST(self):
        LAST[0] = time.time()
        if not self._ok_origin() or not secrets.compare_digest(self.headers.get("X-Token", ""), TOKEN):
            return self._send(403, '{"error":"jeton"}')
        n = int(self.headers.get("Content-Length", 0) or 0)
        if n > 8192: return self._send(413, '{"error":"trop long"}')
        try: d = json.loads(self.rfile.read(n) or b"{}")
        except ValueError: return self._send(400, '{"error":"json"}')
        allowed = {k["env"] for k in vault.REG["keys"]}
        if self.path == "/api/stop":
            self._send(200, '{"ok":true}'); threading.Thread(target=self.server.shutdown, daemon=True).start(); return
        name = d.get("name")
        if name not in allowed: return self._send(400, '{"error":"clé inconnue"}')
        try:
            if self.path == "/api/save":
                v = (d.get("value") or "").strip()
                if not v or len(v) > 4096 or any(c in v for c in "\r\n"): return self._send(400, '{"error":"valeur invalide"}')
                vault.put(name, v)
            elif self.path == "/api/delete": vault.delete(name)
            else: return self._send(404, '{"error":"not found"}')
        except Exception as e:
            return self._send(500, json.dumps({"error": str(e)}))
        self._send(200, json.dumps({"ok": True, "status": vault.status()}))

def idle(srv):
    while True:
        time.sleep(20)
        if time.time() - LAST[0] > IDLE: srv.shutdown(); return

if __name__ == "__main__":
    srv = ThreadingHTTPServer(("127.0.0.1", 0), H)
    url = f"http://127.0.0.1:{srv.server_port}/?t={TOKEN}"
    print(f"Page des clés : {url}\n(locale uniquement, s'arrête après 15 min d'inactivité)", flush=True)
    if "--no-browser" not in sys.argv:
        try: webbrowser.open(url)
        except Exception: pass
    threading.Thread(target=idle, args=(srv,), daemon=True).start()
    srv.serve_forever(); print("Page des clés fermée.")
