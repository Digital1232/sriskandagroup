"""Local preview server that behaves like the live .htaccess.

/about/ serves about/index.html, /about.html redirects to /about/, and unknown pages get 404.html.
Run:  python tools/serve.py [port]
"""
import http.server
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "site"


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        path, _, query = self.path.partition("?")
        q = "?" + query if query else ""
        if path == "/index.html":
            return self._redirect("/" + q)
        stem = path.strip("/")[:-5] if path.endswith(".html") else ""
        if stem and (ROOT / stem / "index.html").is_file():  # /about.html -> /about/
            return self._redirect(f"/{stem}/" + q)
        if path != "/" and not (ROOT / path.lstrip("/")).exists():
            return self._not_found()
        return super().do_GET()  # folders: /about -> /about/ -> about/index.html

    def _redirect(self, to):
        self.send_response(301)
        self.send_header("Location", to)
        self.end_headers()

    def _not_found(self):
        body = (ROOT / "404.html").read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5181
    http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
