#!/usr/bin/env python3
"""Static dev server for Tidewake: serves the repo root with caching off.

    python3 tools/serve.py [port] [directory]
    python3 tools/serve.py --lan     (so a phone on the same network can open it too)

The port comes from the first argument, else $PORT, else 8767. The directory
defaults to the checkout this script lives in, so it works unchanged from a
git worktree.
"""
import functools
import http.server
import os
import socket
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *args):
        pass


def address():
    """This machine's address on the local network (nothing is sent: a UDP socket only picks its way out)."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(('192.0.2.1', 9))
            return s.getsockname()[0]
        except OSError:
            return socket.gethostname()


def main():
    args = [a for a in sys.argv[1:] if a != '--lan']
    lan = '--lan' in sys.argv[1:]
    port = int(args[0] if args else os.environ.get('PORT', 8770 if lan else 8767))
    directory = args[1] if len(args) > 1 else ROOT
    handler = functools.partial(Handler, directory=directory)
    if lan:
        print(f'On the phone, open  http://{address()}:{port}/?measure\nCtrl+C stops it.', flush=True)
    http.server.ThreadingHTTPServer(('0.0.0.0' if lan else '127.0.0.1', port), handler).serve_forever()


if __name__ == '__main__':
    main()
