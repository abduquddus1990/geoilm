"""Marshrut videolarini kadrma-kadr chizish (GPU shart emas).
  python render.py stills <epizod> 1,2.5,7  [papka]
  python render.py video  <epizod> chiqish.mp4 [fps] [bo'lak/jami]"""
import http.server, os, socketserver, subprocess, sys, threading
from playwright.sync_api import sync_playwright

D = os.path.dirname(os.path.abspath(__file__))


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=D, **k)
    def log_message(s, *a): pass


srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
kind, ep = sys.argv[1], sys.argv[2]
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1080, "height": 1920})
    pg.on("pageerror", lambda e: (errors.append(str(e)), print("XATO", e, flush=True)))
    pg.on("console", lambda m: print("JS", m.text[:600], flush=True) if m.type == "error" else None)
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/player.html?ep={ep}")
    for _ in range(1200):
        if errors or pg.evaluate("window.ready===true"): break
        pg.wait_for_timeout(250)
    if errors: sys.exit("sahifa ochilmadi")
    if kind == "stills":
        out = sys.argv[4] if len(sys.argv) > 4 else "st"
        os.makedirs(out, exist_ok=True)
        for t in sys.argv[3].split(","):
            pg.evaluate(f"window.render({t})")
            pg.screenshot(path=f"{out}/{t}.jpg", type="jpeg", quality=88)
    else:
        out = sys.argv[3]; fps = int(sys.argv[4]) if len(sys.argv) > 4 else 30
        n = round(pg.evaluate("window.DUR") * fps); i0, i1 = 0, n
        if len(sys.argv) > 5:
            if "-" in sys.argv[5]: i0, i1 = map(int, sys.argv[5].split("-"))   # faqat shu kadrlar: 100-200
            else: k, m = map(int, sys.argv[5].split("/")); i0, i1 = n * k // m, n * (k + 1) // m
        ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(fps), "-c:v", "mjpeg", "-i", "-",
                               "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
        for i in range(i0, i1):
            pg.evaluate(f"window.render({i / fps})")
            ff.stdin.write(pg.screenshot(type="jpeg", quality=92))
            if (i - i0) % 100 == 0: print(out, i - i0, "/", i1 - i0, flush=True)
        ff.stdin.close()
        if ff.wait(): sys.exit("ffmpeg xatosi")
        print("tayyor", out, flush=True)
    b.close()
if errors: sys.exit(1)
