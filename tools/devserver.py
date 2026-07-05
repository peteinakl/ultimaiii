#!/usr/bin/env python3
"""Dev server: serves the game statically and accepts canvas snapshots.

POST /shot with a data:image/png;base64,... body writes shot.png next to
this file (tools/shot.png), so the agent/dev can inspect exact frames.
"""
import base64
import http.server
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shot.png')
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8471


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        # never let browsers cache modules — stale code confuses playtesting
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_POST(self):
        if self.path != '/shot':
            self.send_error(404)
            return
        length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(length).decode()
        b64 = body.split(',', 1)[1] if ',' in body else body
        with open(OUT, 'wb') as f:
            f.write(base64.b64decode(b64))
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(b'ok')

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    with http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler) as srv:
        print(f'serving {ROOT} on http://localhost:{PORT}')
        srv.serve_forever()
