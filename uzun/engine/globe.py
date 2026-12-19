"""Geoilm "Hormuz uslubi" kadrlari: fotoreal globus (libglobe.so) + cairo grafika + HUD + sepiya.

Shot turlari (ep.json → sections[].shots[]):
  {"t":"globe", "from":{lon,lat,alt,tilt,head}, "to":{...}, "sepia":false, "outline":["Egypt"], "labels":[["Port Said",32.3,31.26]],
   "routes":[{"pts":"suez"|[[lon,lat],..],"color":"orange"|"white","draw":[0,0.7]}], "arrows":[{"pts":[[lon,lat],..],"t":[0.2,0.8],"label":"Isroil"}],
   "pins":[[lon,lat]], "number":{"big":"10,3","unit":"mlrd $","sub":"...","at":"so'z"}, "card":{"kicker":"","title":"","sub":""}, "bars":{...}}
  {"t":"photo", "file":"File:....jpg", "cap":"...", "sepia":true}
Kamera: alt — Yer radiusida balandlik (2.4 ≈ butun globus, 0.08 ≈ mintaqa, 0.01 ≈ kanal), tilt — qiyalik (0 tik pastga, 55 — ufq ko'rinadi), head — qarash yo'nalishi (0 shimol).
"""
import ctypes, json, math, os, subprocess
from pathlib import Path
import cv2, numpy as np
import cairocffi as cairo
from util import UZUN, REPO, CACHE, FPS, ENC, ensure_fonts

ENG = Path(__file__).resolve().parent
TEX = REPO / "quiz_generator" / "tex"
ORANGE = (0.95, 0.47, 0.20)
CREAM = (0.96, 0.92, 0.84)
_lib = None
_keep = []


# ------------------------------------------------------------------ C kutubxona va teksturalar
def lib():
    global _lib
    if _lib is None:
        so = ENG / "libglobe.so"
        src = ENG / "globe.c"
        if not so.exists() or so.stat().st_mtime < src.stat().st_mtime:
            subprocess.run(["gcc", "-O3", "-march=native", "-ffast-math", "-fopenmp", "-shared", "-fPIC", str(src), "-o", str(so), "-lm"], check=True)
        _lib = ctypes.CDLL(str(so))
        D3 = ctypes.POINTER(ctypes.c_double)
        _lib.set_tex.argtypes = [ctypes.c_int, ctypes.c_void_p, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_double, ctypes.c_double, ctypes.c_double]
        _lib.render.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_int, D3, D3, D3, D3, ctypes.c_double, D3,
                                ctypes.c_double, ctypes.c_double, ctypes.c_double, ctypes.c_double, ctypes.c_double]
        load_global()
    return _lib


def _set(slot, img, lon0=-180.0, lat1=90.0, ppd=None):
    img = np.ascontiguousarray(img)
    _keep.append(img)
    ch = 1 if img.ndim == 2 else img.shape[2]
    ppd = ppd or img.shape[1] / 360.0
    _lib.set_tex(slot, img.ctypes.data, img.shape[1], img.shape[0], ch, lon0, lat1, ppd)


def night_texture():
    p = CACHE / "tex" / "night.jpg"
    if p.exists():
        return p
    p.parent.mkdir(parents=True, exist_ok=True)
    import requests
    for url in ("https://eoimages.gsfc.nasa.gov/images/imagerecords/144000/144898/BlackMarble_2016_3km_gray.jpg",
                "https://eoimages.gsfc.nasa.gov/images/imagerecords/144000/144898/BlackMarble_2016_01deg_gray.jpg",
                "https://eoimages.gsfc.nasa.gov/images/imagerecords/79000/79765/dnb_land_ocean_ice.2012.3600x1800.jpg"):
        try:
            r = requests.get(url, timeout=120, headers={"User-Agent": "geoilm/1.0"})
            if r.ok and len(r.content) > 100000:
                p.write_bytes(r.content); print("  tungi chiroqlar:", url.rsplit("/", 1)[-1]); return p
        except Exception:
            pass
    print("  tungi chiroqlar yuklanmadi")
    return None


def load_global():
    day = cv2.cvtColor(cv2.imread(str(TEX / "day.jpg")), cv2.COLOR_BGR2RGB)
    # Blue Marble'ni Hormuz videosidagidek iliqroq va to'yinganroq qilamiz
    spec = cv2.imread(str(TEX / "spec.jpg"), cv2.IMREAD_GRAYSCALE)
    water = cv2.GaussianBlur(spec, (0, 0), 2).astype(np.float32)[:, :, None] / 255.0
    d = day.astype(np.float32)
    navy = d * np.array([0.42, 0.62, 0.92], np.float32) + np.array([2, 8, 26], np.float32)     # chuqur to'q ko'k okean
    land = np.clip((d - 128) * 1.08 + 128, 0, 255) * np.array([1.04, 1.0, 0.92], np.float32)  # iliqroq quruqlik
    day = np.clip(land * (1 - water) + navy * water, 0, 255).astype(np.uint8)
    _set(0, day)
    n = night_texture()
    if n:
        ni = cv2.imread(str(n), cv2.IMREAD_GRAYSCALE)
        _set(1, ni)
    _set(2, cv2.imread(str(TEX / "clouds.jpg"), cv2.IMREAD_GRAYSCALE))
    _set(3, cv2.imread(str(TEX / "spec.jpg"), cv2.IMREAD_GRAYSCALE))
    _set(4, cv2.cvtColor(cv2.imread(str(TEX / "stars.jpg")), cv2.COLOR_BGR2RGB))


PATCHES = []          # [(lon0, lon1, lat0, lat1, ppd)] — yuklangan yamoqlar (xiralik nazorati uchun)


def set_patches(boxes):
    """boxes: [(lon0, lon1, lat0, lat1, z)] — Sentinel-2 2016 mozaikalari (quiz_generator/tiles.py)."""
    lib()
    for k in range(8, 24):
        _lib.set_tex(k, None, 0, 0, 0, 0, 0, 0)
    PATCHES.clear()
    slot = 8
    for lon0, lon1, lat0, lat1, z in boxes:
        ppd = round(256 * 2 ** z / 360, 2)
        key = f"{lon0}_{lon1}_{lat0}_{lat1}_{z}"
        out = CACHE / "maps" / f"s2_{key}.jpg"
        out.parent.mkdir(parents=True, exist_ok=True)
        if not out.exists() and not os.environ.get("GEOILM_NO_TILES"):
            try:
                import sys
                sys.path.insert(0, str(REPO / "quiz_generator"))
                import tiles
                tiles.mosaic(str(out), z, lon0, lon1, lat0, lat1, ppd)
            except Exception as ex:
                print("  yamoq olinmadi", key, str(ex)[:120])
        im = cv2.imread(str(out)) if out.exists() else None
        if im is None or im.mean() < 4:
            continue
        im = cv2.cvtColor(im, cv2.COLOR_BGR2RGB)
        im = cv2.convertScaleAbs(im, alpha=1.06, beta=-6)       # Sentinel → Blue Marble ohangiga yaqin
        _set(slot, im, lon0, lat1, im.shape[1] / (lon1 - lon0))
        PATCHES.append((lon0, lon1, lat0, lat1, im.shape[1] / (lon1 - lon0)))
        slot += 1
        if slot >= 24:
            break
    print(f"  yamoqlar: {slot - 8} ta")


# ------------------------------------------------------------------ kamera
def ecef(lon, lat, r=1.0):
    lo, la = math.radians(lon), math.radians(lat)
    return np.array([r * math.cos(la) * math.cos(lo), r * math.cos(la) * math.sin(lo), r * math.sin(la)])


def camera(lon, lat, alt, tilt, head):
    T = ecef(lon, lat)
    lo, la = math.radians(lon), math.radians(lat)
    east = np.array([-math.sin(lo), math.cos(lo), 0.0])
    north = np.array([-math.sin(la) * math.cos(lo), -math.sin(la) * math.sin(lo), math.cos(la)])
    h, tt, hd = alt, math.radians(tilt), math.radians(head)
    look = math.cos(hd) * north + math.sin(hd) * east
    C = T + h * (math.cos(tt) * T - math.sin(tt) * look)
    f = T - C; f /= np.linalg.norm(f)
    upg = look * math.cos(tt) + T * math.sin(tt)
    r = np.cross(f, upg); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    return C, f, r, u


def lerp_cam(a, b, k):
    out = {}
    for key in ("lon", "lat", "tilt", "head"):
        out[key] = a.get(key, 0) + (b.get(key, a.get(key, 0)) - a.get(key, 0)) * k
    out["alt"] = math.exp(math.log(a["alt"]) + (math.log(b.get("alt", a["alt"])) - math.log(a["alt"])) * k)
    return out


def ease(x):
    x = min(1.0, max(0.0, x)); return x * x * (3 - 2 * x)


def ease_io(x):
    x = min(1.0, max(0.0, x)); return 0.5 - 0.5 * math.cos(math.pi * x)


class View:
    def __init__(self, cam, W, H, fov=34.0):
        self.C, self.f, self.r, self.u = camera(cam["lon"], cam["lat"], cam["alt"], cam.get("tilt", 0), cam.get("head", 0))
        self.W, self.H = W, H
        self.th = math.tan(math.radians(fov) / 2)

    def proj(self, lon, lat, r=1.0):
        P = ecef(lon, lat, r)
        if np.dot(P, self.C) < 1.0:          # Yerning orqa tomoni
            return None
        v = P - self.C
        z = float(np.dot(v, self.f))
        if z <= 1e-6:
            return None
        k = (self.H / 2) / (z * self.th)
        return (self.W / 2 + float(np.dot(v, self.r)) * k, self.H / 2 - float(np.dot(v, self.u)) * k)


def sun_vec(lon, lat):
    return ecef(lon, lat)


def render_globe(view, cam, W, H, sun, clouds=0.85, night=1.0):
    L = lib()
    buf = np.empty((H, W, 3), np.uint8)
    D = lambda v: (ctypes.c_double * 3)(*[float(x) for x in v])
    alt = cam["alt"]
    ca = clouds * float(np.clip((alt - 0.02) / 0.25, 0.0, 1.0))      # yaqinda bulut siyrak
    L.render(buf.ctypes.data, W, H, D(view.C), D(view.f), D(view.r), D(view.u), view.th, D(sun),
             cam.get("cloud_rot", 0.0), ca, night, 0.75, 0.92)
    return film(buf)


_flut = None


def film(img):
    """Yumshoq S-egri (kino ko'rinishi): soyalar chuqurroq, oq joylar yumshoq."""
    global _flut
    if _flut is None:
        x = np.arange(256) / 255.0
        y = np.clip(x + 0.10 * np.sin(2 * np.pi * (x - 0.5)) * -0.5 * 2 * (x * (1 - x)) * 4, 0, 1)
        y = 1 - (1 - y) ** 1.08
        _flut = (y * 255).astype(np.uint8)
    return cv2.LUT(img, _flut)


# ------------------------------------------------------------------ rang: sepiya, plyonka, vinyetka
_grain = None
_vig = {}


def sepia(img, t, strength=1.0):
    global _grain
    m = np.array([[0.131, 0.534, 0.272], [0.168, 0.686, 0.349], [0.189, 0.769, 0.393]], np.float32)   # BGR → sepiya BGR
    s = cv2.transform(img, m)
    s = cv2.addWeighted(s, strength, img, 1 - strength, 0) if strength < 1 else s
    s = cv2.convertScaleAbs(s, alpha=0.82, beta=-6)
    H, W = img.shape[:2]
    if _grain is None or _grain[0].shape[:2] != (H, W):
        rng = np.random.default_rng(7)
        _grain = [cv2.merge([cv2.resize((rng.normal(128, 22, (H // 2, W // 2))).clip(0, 255).astype(np.uint8), (W, H))] * 3) for _ in range(6)]
    g = _grain[int(t * 12) % 6]
    return cv2.addWeighted(s, 1.0, g, 0.10, -12.8)


def vignette(img):
    H, W = img.shape[:2]
    if (W, H) not in _vig:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
        v = np.clip(1.0 - 0.35 * np.clip(d - 0.6, 0, 1) ** 1.5, 0, 1)
        _vig[(W, H)] = cv2.merge([(v * 255).astype(np.uint8)] * 3)
    return cv2.multiply(img, _vig[(W, H)], scale=1 / 255)


# ------------------------------------------------------------------ cairo qatlam
class Ov:
    def __init__(self, W, H):
        self.W, self.H = W, H
        self.s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        self.cr = cairo.Context(self.s)
        self.u = H / 1080.0

    def clear(self):
        self.cr.save(); self.cr.set_operator(cairo.OPERATOR_CLEAR); self.cr.paint(); self.cr.restore()

    def comp(self, img):
        self.s.flush()
        a = np.ndarray((self.H, self.W, 4), np.uint8, self.s.get_data(), strides=(self.s.get_stride(), 4, 1))
        al = a[:, :, 3]
        if not al.any():
            return img
        return cv2.add(cv2.multiply(img, cv2.merge([255 - al] * 3), scale=1 / 255), a[:, :, :3])

    def font(self, fam, size, bold=False, italic=False):
        self.cr.select_font_face(fam, cairo.FONT_SLANT_ITALIC if italic else cairo.FONT_SLANT_NORMAL,
                                 cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
        self.cr.set_font_size(size)

    def text(self, s, x, y, size, fam="Lora", bold=False, italic=False, color=(1, 1, 1), alpha=1.0, anchor="c", spacing=0.0, shadow=0.6):
        cr = self.cr
        self.font(fam, size, bold, italic)
        if spacing:
            ws = [cr.text_extents(ch)[4] for ch in s]
            tw = sum(ws) + size * spacing * (len(s) - 1)
        else:
            tw = cr.text_extents(s)[4]
        x0 = x - tw / 2 if anchor == "c" else (x if anchor == "l" else x - tw)
        for off, col, al in ((1, (0, 0, 0), shadow), (0, color, 1.0)):
            if al <= 0:
                continue
            cr.set_source_rgba(*col, alpha * al)
            if spacing:
                xx = x0
                for ch, w in zip(s, ws):
                    cr.move_to(xx + off * 2 * self.u, y + off * 2 * self.u); cr.show_text(ch); xx += w + size * spacing
            else:
                cr.move_to(x0 + off * 2 * self.u, y + off * 2 * self.u); cr.show_text(s)
        return tw

    def line(self, pts, color, width, alpha=1.0, glow=True, dash=None):
        if len(pts) < 2:
            return
        cr = self.cr
        cr.set_line_join(cairo.LINE_JOIN_ROUND); cr.set_line_cap(cairo.LINE_CAP_ROUND)
        for w, al in (((width * 5, 0.10), (width * 2.4, 0.25), (width, 1.0)) if glow else ((width, 1.0),)):
            cr.new_path(); cr.move_to(*pts[0])
            for p in pts[1:]:
                cr.line_to(*p)
            cr.set_source_rgba(*color, alpha * al); cr.set_line_width(w); cr.set_dash(dash or []); cr.stroke()
        cr.set_dash([])

    def dot(self, x, y, r, color, alpha=1.0, pulse=0.0):
        cr = self.cr
        if pulse > 0:
            cr.arc(x, y, r * (1 + 2.5 * pulse), 0, 7); cr.set_source_rgba(*color, alpha * (1 - pulse) * 0.8)
            cr.set_line_width(2 * self.u); cr.stroke()
        cr.arc(x, y, r * 2.4, 0, 7); cr.set_source_rgba(*color, alpha * 0.22); cr.fill()
        cr.arc(x, y, r, 0, 7); cr.set_source_rgba(*color, alpha); cr.fill()


WORLD = None


def world():
    global WORLD
    if WORLD is None:
        WORLD = {}
        for c in json.loads((UZUN / "assets" / "world50.json").read_text()):
            WORLD.setdefault(c["n"], []).extend(ring for poly in c["p"] for ring in poly)
    return WORLD


def densify(pts, step=1.0):
    out = []
    for (a, b), (c, d) in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(c - a, d - b) / step))
        for k in range(n):
            out.append((a + (c - a) * k / n, b + (d - b) * k / n))
    out.append(tuple(pts[-1]))
    return out


def proj_poly(view, pts, r=1.0):
    """Ko'rinadigan bo'laklarga bo'lingan ekran polilinlari."""
    segs, cur = [], []
    for lon, lat in pts:
        p = view.proj(lon, lat, r)
        if p is None or not (-2000 < p[0] < view.W + 2000 and -2000 < p[1] < view.H + 2000):
            if len(cur) > 1:
                segs.append(cur)
            cur = []
        else:
            cur.append(p)
    if len(cur) > 1:
        segs.append(cur)
    return segs


def partial(pts, frac):
    if frac >= 1 or len(pts) < 2:
        return pts
    seg = [math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1)]
    goal, acc, out = sum(seg) * max(0.0, frac), 0.0, [pts[0]]
    for i, s in enumerate(seg):
        if acc + s >= goal:
            k = (goal - acc) / s if s else 0
            out.append((pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k))
            return out
        out.append(pts[i + 1]); acc += s
    return out


ROUTES = {
    "suez": [(121.8, 31.0), (122.5, 25.5), (117.0, 19.0), (109.5, 10.5), (104.6, 1.6), (100.2, 3.6), (96.5, 5.8), (88.0, 6.0),
             (80.6, 5.5), (72.0, 9.5), (60.0, 13.0), (51.0, 12.4), (43.4, 12.6), (41.0, 15.5), (38.0, 21.0), (34.5, 26.5),
             (32.6, 29.7), (32.35, 30.5), (32.3, 31.3), (29.0, 33.0), (20.0, 35.2), (11.5, 37.3), (5.0, 37.0), (-5.6, 35.95),
             (-9.5, 37.5), (-9.8, 43.0), (-5.5, 48.5), (-1.5, 50.0), (1.7, 51.0), (4.1, 51.95)],
}
ROUTES["cape"] = ROUTES["suez"][:4] + [(106.5, -2.5), (105.6, -6.2), (95.0, -12.0), (75.0, -24.0), (52.0, -33.0), (40.0, -35.0),
                                       (26.0, -35.6), (18.4, -35.0), (12.0, -24.0), (6.0, -8.0), (-6.0, 2.0), (-15.5, 8.5), (-18.5, 16.0),
                                       (-17.5, 26.0), (-12.5, 34.0), (-9.8, 38.5)] + ROUTES["suez"][-5:]
ROUTES["canal"] = [(32.30, 31.30), (32.31, 31.10), (32.32, 30.85), (32.30, 30.62), (32.28, 30.55), (32.33, 30.42), (32.38, 30.33),
                   (32.45, 30.25), (32.53, 30.12), (32.57, 29.98), (32.56, 29.93)]
ROUTES["hormuz_suez"] = [(56.3, 26.6), (58.5, 23.5), (60.0, 20.0), (55.0, 14.0), (51.0, 12.4), (43.4, 12.6), (41.0, 15.5), (38.0, 21.0),
                         (34.5, 26.5), (32.6, 29.7), (32.35, 30.5), (32.3, 31.3)]
ROUTES["china_suez"] = ROUTES["suez"][:20]


def draw_overlay(ov, view, shot, t, dur, words_at):
    u = ov.u
    W, H = ov.W, ov.H
    sep = shot.get("sepia")
    acc = (0.98, 0.80, 0.55) if sep else ORANGE
    # barcha chegaralar — xira oq (etalondagidek)
    if shot.get("borders", True):
        cr = ov.cr
        for name, rings in world().items():
            for ring in rings:
                if len(ring) < 8:
                    continue
                for seg in proj_poly(view, ring):
                    cr.new_path(); cr.move_to(*seg[0])
                    for p in seg[1:]:
                        cr.line_to(*p)
        cr.set_source_rgba(1, 1, 1, 0.16); cr.set_line_width(1.0 * u); cr.stroke()
    # davlat konturlari
    for name in shot.get("outline", []):
        a = ease((t - 0.2) / 0.8)
        for ring in world().get(name, []):
            for seg in proj_poly(view, densify(ring, 0.25)):
                ov.line(seg, acc, 2.2 * u, alpha=a)
                cr = ov.cr; cr.new_path(); cr.move_to(*seg[0])
                for p in seg[1:]:
                    cr.line_to(*p)
                cr.close_path(); cr.set_source_rgba(*acc, 0.10 * a); cr.fill()
    # marshrutlar
    for rt in shot.get("routes", []):
        pts = ROUTES[rt["pts"]] if isinstance(rt["pts"], str) else [tuple(p) for p in rt["pts"]]
        d0, d1 = rt.get("draw", [0.1, 0.75])
        k = ease_io((t / dur - d0) / max(0.01, d1 - d0))
        col = (1, 1, 1) if rt.get("color") == "white" else ((0.95, 0.25, 0.2) if rt.get("color") == "red" else acc)
        for seg in proj_poly(view, densify(pts, 0.4), 1.001):
            pass
        segs = proj_poly(view, densify(pts, 0.4), 1.001)
        allp = [p for s in segs for p in s]
        if allp:
            pp = partial(allp, k)
            ov.line(pp, col, 2.6 * u, dash=[9 * u, 7 * u] if rt.get("dash") else None)
            if 0 < k < 1:
                ov.dot(*pp[-1], 5 * u, col)
        if rt.get("label") and k > 0.95:
            lx, ly = rt["label_at"]
            p = view.proj(lx, ly)
            if p:
                ov.text(rt["label"], p[0], p[1], 30 * u, fam="Lora", color=col, alpha=ease((t / dur - d1) / 0.08))
    # strelkalar (urush harakatlari)
    for ar in shot.get("arrows", []):
        a0, a1 = ar.get("t", [0.15, 0.75])
        k = ease_io((t / dur - a0) / max(0.01, a1 - a0))
        if k <= 0:
            continue
        segs = proj_poly(view, densify([tuple(p) for p in ar["pts"]], 0.2), 1.002)
        allp = [p for s in segs for p in s]
        if len(allp) < 2:
            continue
        pp = partial(allp, k)
        col = (0.92, 0.22, 0.18) if not sep else (0.75, 0.25, 0.15)
        ov.line(pp, col, 7 * u, alpha=0.9)
        if len(pp) >= 2:
            (x1, y1), (x2, y2) = pp[-2], pp[-1]
            ang = math.atan2(y2 - y1, x2 - x1); L = 26 * u
            cr = ov.cr; cr.new_path(); cr.move_to(x2 + math.cos(ang) * L * 0.6, y2 + math.sin(ang) * L * 0.6)
            cr.line_to(x2 + math.cos(ang + 2.5) * L, y2 + math.sin(ang + 2.5) * L)
            cr.line_to(x2 + math.cos(ang - 2.5) * L, y2 + math.sin(ang - 2.5) * L); cr.close_path()
            cr.set_source_rgba(*col, 0.95); cr.fill()
        if ar.get("label") and k > 0.3:
            lx, ly = allp[0]
            ov.text(ar["label"], lx, ly - 18 * u, 28 * u, fam="Lora", bold=True, color=(1, 1, 1), alpha=ease((k - 0.3) / 0.3))
    # nuqtalar
    for i, pin in enumerate(shot.get("pins", [])):
        p = view.proj(pin[0], pin[1])
        if p:
            ov.dot(p[0], p[1], 5 * u, acc, ease((t - 0.3 - i * 0.2) / 0.4), pulse=(t * 0.7 + i * 0.3) % 1)
    # yorliqlar (serif, ingichka ko'rsatkich chiziq bilan — etalondagi "Toşkent")
    for i, lb in enumerate(shot.get("labels", [])):
        txt, lon, lat = lb[:3]
        side = lb[3] if len(lb) > 3 else "r"
        a = ease((t - 0.5 - i * 0.35) / 0.5)
        p = view.proj(lon, lat)
        if p and a > 0:
            dx = 46 * u if side == "r" else -46 * u
            cr = ov.cr
            cr.move_to(p[0], p[1]); cr.line_to(p[0] + dx * 0.6, p[1] - 28 * u); cr.line_to(p[0] + dx, p[1] - 28 * u)
            cr.set_source_rgba(1, 1, 1, 0.85 * a); cr.set_line_width(1.4 * u); cr.stroke()
            ov.dot(p[0], p[1], 3.5 * u, (1, 1, 1), a)
            ov.text(txt, p[0] + dx + (8 if side == "r" else -8) * u, p[1] - 18 * u, 34 * u, fam="Lora", alpha=a, anchor="l" if side == "r" else "r")
    # katta raqam (serif, birlik kichik, ostida kursiv izoh)
    nb = shot.get("number")
    if nb:
        t0 = words_at(nb.get("at")) if nb.get("at") else 0.5
        a = ease((t - t0) / 0.4) * (1 - ease((t - t0 - nb.get("dur", 4.0)) / 0.4))
        if a > 0:
            y = H * nb.get("y", 0.30)
            ov.font("Lora", 150 * u, bold=True); bw = ov.cr.text_extents(nb["big"])[4]
            ov.font("Lora", 60 * u, bold=False); uw = ov.cr.text_extents(nb.get("unit", ""))[4] if nb.get("unit") else 0
            x0 = W / 2 - (bw + uw + 18 * u) / 2
            ov.text(nb["big"], x0, y, 150 * u, bold=True, alpha=a, anchor="l", shadow=0.7)
            if nb.get("unit"):
                ov.text(nb["unit"], x0 + bw + 18 * u, y, 60 * u, alpha=a, anchor="l", shadow=0.7)
            if nb.get("sub"):
                ov.text(nb["sub"], W / 2, y + 62 * u, 46 * u, italic=False, alpha=a * 0.95, shadow=0.7)
    # bob kartochkasi
    cd = shot.get("card")
    if cd:
        a = ease((t - 0.3) / 0.6) * (1 - ease((t - cd.get("dur", 4.2)) / 0.5))
        if a > 0:
            cr = ov.cr
            g = cairo.RadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.45)
            g.add_color_stop_rgba(0, 0, 0, 0, 0.42 * a); g.add_color_stop_rgba(1, 0, 0, 0, 0)
            cr.set_source(g); cr.paint()
            if cd.get("kicker"):
                ov.text(cd["kicker"].upper(), W / 2, H * 0.40, 22 * u, fam="Inter", bold=True, color=acc, alpha=a, spacing=0.35, shadow=0.3)
            lines = cd["title"].upper().split("\n")
            for j, ln in enumerate(lines):
                ov.text(ln, W / 2, H * 0.50 + j * 100 * u - (len(lines) - 1) * 50 * u, 96 * u, bold=True, color=CREAM, alpha=a, spacing=0.03)
            if cd.get("sub"):
                ov.text(cd["sub"], W / 2, H * 0.50 + (len(lines) - 1) * 50 * u + 64 * u, 34 * u, italic=True, color=(0.9, 0.9, 0.88), alpha=a * 0.9)
    # ustunli diagramma
    bars = shot.get("bars")
    if bars:
        mx = max(v for _, v in bars["data"])
        n = len(bars["data"])
        x0, x1, yb, yt = W * 0.30, W * 0.70, H * 0.74, H * 0.36
        bw = (x1 - x0) / n * 0.5
        ov.text(bars.get("title", ""), W / 2, H * 0.25, 40 * u, alpha=ease(t / 0.5))
        for k, (lab, v) in enumerate(bars["data"]):
            g = ease_io((t - 0.5 - k * 0.6) / 1.0)
            cx = x0 + (k + 0.5) * (x1 - x0) / n
            h = (yb - yt) * v / mx * g
            cr = ov.cr; cr.rectangle(cx - bw / 2, yb - h, bw, h)
            cr.set_source_rgba(*(ORANGE if k == 0 else (0.92, 0.92, 0.9)), 0.9); cr.fill()
            ov.text(lab, cx, yb + 44 * u, 32 * u, fam="Inter", alpha=ease(t / 0.6))
            if g > 0.05:
                ov.text(f"{v * g:.1f}".replace(".", ","), cx, yb - h - 20 * u, 54 * u, bold=True, alpha=g)
        if bars.get("note"):
            ov.text(bars["note"], W / 2, H * 0.84, 22 * u, fam="Inter", alpha=0.7, shadow=0.4)


def draw_hud(ov, hud, tg):
    """Etalondagi HUD: yuqori chap — sarlavha; pastki chap — bob raqami va nomi; pastki o'ng — GEOILM; progress chiziq."""
    if not hud:
        return
    u, W, H = ov.u, ov.W, ov.H
    ov.text(hud["title"], 60 * u, 62 * u, 17 * u, fam="Inter", bold=True, alpha=0.85, anchor="l", spacing=0.28, shadow=0.4)
    ch = None
    for c in hud["chapters"]:
        if tg >= c["t"]:
            ch = c
    if ch:
        x = 60 * u
        w = ov.text(f"{ch['n']:02d}", x, H - 74 * u, 17 * u, fam="Inter", bold=True, color=ORANGE, anchor="l", spacing=0.2, shadow=0.4)
        ov.text(ch["name"].upper(), x + w + 16 * u, H - 74 * u, 17 * u, fam="Inter", bold=True, alpha=0.85, anchor="l", spacing=0.28, shadow=0.4)
    # GEOILM
    ov.font("Inter", 22 * u, bold=True)
    w2 = ov.cr.text_extents("ILM")[4] + 0.3 * 22 * u * 2
    xr = W - 60 * u
    ov.text("ILM", xr, H - 74 * u, 22 * u, fam="Inter", bold=True, color=ORANGE, anchor="r", spacing=0.3, shadow=0.4)
    ov.text("GEO", xr - w2 - 8 * u, H - 74 * u, 22 * u, fam="Inter", bold=True, anchor="r", spacing=0.3, shadow=0.4)
    # progress
    y = H - 48 * u; x0, x1 = 60 * u, W - 60 * u
    cr = ov.cr
    cr.set_source_rgba(1, 1, 1, 0.25); cr.set_line_width(1.4 * u); cr.move_to(x0, y); cr.line_to(x1, y); cr.stroke()
    k = min(1, tg / hud["total"])
    cr.set_source_rgba(*ORANGE, 0.95); cr.set_line_width(2 * u); cr.move_to(x0, y); cr.line_to(x0 + (x1 - x0) * k, y); cr.stroke()
    for c in hud["chapters"]:
        xx = x0 + (x1 - x0) * c["t"] / hud["total"]
        cr.arc(xx, y, 3.2 * u, 0, 7); cr.set_source_rgba(*(ORANGE if tg >= c["t"] else (1, 1, 1)), 0.9 if tg >= c["t"] else 0.5); cr.fill()


# ------------------------------------------------------------------ kadr yozish
def _pipe(W, H, out):
    return subprocess.Popen(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
                             "-r", str(FPS), "-i", "-", *ENC, str(out)], stdin=subprocess.PIPE)


def min_alt(lon, lat, H, fov=34.0):
    """Mavjud eng aniq tekstura 1,3 baravardan ortiq kattalashmaydigan eng past balandlik."""
    ppd = 8192 / 360.0
    for lo0, lo1, la0, la1, p in PATCHES:
        if lo0 <= lon <= lo1 and la0 <= lat <= la1:
            ppd = max(ppd, p)
    pixang = 2 * math.tan(math.radians(fov) / 2) / H
    return 1.0 / (1.3 * ppd * pixang * 57.29578)


def default_sun(cam):
    return sun_vec(cam["lon"] - 38, 10)


def globe_frame(shot, t, dur, W, H, ov, hud=None, tg=0.0, words_at=lambda w: 0.5):
    a, b = shot["from"], shot.get("to", shot["from"])
    k = ease_io(t / dur) if shot.get("ease", True) else t / dur
    cam = lerp_cam(a, b, k)
    cam["alt"] = max(cam["alt"], min_alt(cam["lon"], cam["lat"], H, shot.get("fov", 34)))   # hech qachon xira bo'lmasin
    cam["cloud_rot"] = -t * 0.15
    view = View(cam, W, H, shot.get("fov", 34))
    sun = sun_vec(*shot["sun"]) if shot.get("sun") else default_sun(shot["from"])
    img = render_globe(view, cam, W, H, sun, clouds=shot.get("clouds", 0.85), night=shot.get("night", 1.0))
    if shot.get("dim"):
        img = cv2.convertScaleAbs(img, alpha=1 - shot["dim"])
    if shot.get("sepia"):
        img = sepia(img, t)
    img = vignette(img)
    ov.clear()
    draw_overlay(ov, view, shot, t, dur, words_at)
    draw_hud(ov, hud, tg)
    return ov.comp(img)


def photo_frame(shot, t, dur, W, H, ov, bg, photo, hud=None, tg=0.0):
    img = bg.copy()
    if photo is not None:
        ph, pw = photo.shape[:2]
        maxw, maxh = W * 0.62, H * 0.66
        s = min(maxw / pw, maxh / ph) * (1.0 + 0.05 * ease_io(t / dur))
        nw, nh = int(pw * s), int(ph * s)
        im = cv2.resize(photo, (nw, nh), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
        if shot.get("sepia", True):
            im = sepia(im, t, 0.85)
        bd = max(4, int(8 * ov.u))
        x0, y0 = (W - nw) // 2, int(H * 0.44 - nh / 2)
        sh = img[max(0, y0 + 14):y0 + nh + 2 * bd + 14, max(0, x0 + 14):x0 + nw + 2 * bd + 14]
        img[max(0, y0 + 14):y0 + nh + 2 * bd + 14, max(0, x0 + 14):x0 + nw + 2 * bd + 14] = (sh * 0.45).astype(np.uint8)
        img[y0:y0 + nh + 2 * bd, x0:x0 + nw + 2 * bd] = (232, 236, 242)
        img[y0 + bd:y0 + bd + nh, x0 + bd:x0 + bd + nw] = im
    a = ease(t / 0.4)
    if a < 1:
        img = cv2.addWeighted(img, a, bg, 1 - a, 0)
    ov.clear()
    if shot.get("cap"):
        ov.text(shot["cap"], W / 2, H * 0.86, 34 * ov.u, italic=True, color=CREAM, alpha=ease((t - 0.3) / 0.5))
    if shot.get("credit"):
        ov.text(shot["credit"], W - 60 * ov.u, H * 0.90, 15 * ov.u, fam="Inter", alpha=0.5, anchor="r", shadow=0.3)
    draw_hud(ov, hud, tg)
    return ov.comp(img)


def render_shot(shot, dur, W, H, out, hud=None, t0=0.0, words_at=lambda w: 0.5, photo_path=None):
    ensure_fonts()
    lib()
    out = Path(out); part = out.with_name(out.stem + ".part.mp4")
    ov = Ov(W, H)
    n = max(1, int(round(dur * FPS)))
    p = _pipe(W, H, part)
    if shot["t"] == "photo":
        bgshot = {"from": shot.get("bg", {"lon": 31, "lat": 27, "alt": 1.6, "tilt": 0}), "clouds": 0.6}
        cam = bgshot["from"]
        bg = render_globe(View(cam, W, H), cam, W, H, default_sun(cam))
        bg = cv2.GaussianBlur(cv2.resize(bg, (W // 4, H // 4)), (0, 0), 5)
        bg = cv2.convertScaleAbs(cv2.resize(bg, (W, H)), alpha=0.45)
        bg = vignette(sepia(bg, 0))
        photo = cv2.imread(str(photo_path)) if photo_path else None
        for i in range(n):
            p.stdin.write(photo_frame(shot, i / FPS, dur, W, H, ov, bg, photo, hud, t0 + i / FPS).tobytes())
    else:
        for i in range(n):
            t = i / FPS
            f = globe_frame(shot, t, dur, W, H, ov, hud, t0 + t, words_at)
            if t < 0.25 and shot.get("fade_in", True):
                f = cv2.convertScaleAbs(f, alpha=ease(t / 0.25))
            p.stdin.write(f.tobytes())
    p.stdin.close()
    if p.wait():
        raise RuntimeError("ffmpeg")
    part.rename(out)
    return out


def still(shot, t, dur, W, H, path, hud=None, tg=0.0, photo_path=None):
    """Bitta kadr (kadrlar varag'i uchun)."""
    ensure_fonts(); lib()
    ov = Ov(W, H)
    if shot["t"] == "photo":
        cam = shot.get("bg", {"lon": 31, "lat": 27, "alt": 1.6, "tilt": 0})
        bg = render_globe(View(cam, W, H), cam, W, H, default_sun(cam))
        bg = cv2.GaussianBlur(cv2.resize(bg, (W // 4, H // 4)), (0, 0), 5)
        bg = vignette(sepia(cv2.convertScaleAbs(cv2.resize(bg, (W, H)), alpha=0.45), 0))
        img = photo_frame(shot, t, dur, W, H, ov, bg, cv2.imread(str(photo_path)) if photo_path else None, hud, tg)
    else:
        img = globe_frame(shot, t, dur, W, H, ov, hud, tg)
    cv2.imwrite(str(path), img, [cv2.IMWRITE_JPEG_QUALITY, 92])
    return path
