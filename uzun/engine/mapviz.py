"""Sun'iy yo'ldosh xaritasi kadrlari: NASA Blue Marble (dunyo) + EOX Sentinel-2 2016 (yaqin kadr, CC BY 4.0).

Rejimlar (ep.json shots: {"t": "map", "mode": ...}):
  zoom    — dunyodan nuqtaga sho'ng'ish: to=[lon,lat], s0, s1 (1 = butun dunyo ekranga sig'adi), labels, highlight
  canal   — Suvaysh kanali: Port Said → Suvaysh chizig'i chiziladi
  routes  — Osiyo → Yevropa: Suvaysh orqali va Afrika atrofidagi yo'l, masofa hisoblagichi
Kadrlar cv2 bilan (uint8), ustki qatlam cairo bilan chiziladi va to'g'ridan-to'g'ri ffmpeg'ga uzatiladi.
"""
import json, math, subprocess, sys
from pathlib import Path
import cv2, numpy as np
import cairocffi as cairo
from util import UZUN, REPO, CACHE, FPS, ENC, ensure_fonts

DAY = REPO / "quiz_generator" / "tex" / "day.jpg"
WORLD = UZUN / "assets" / "world50.json"
CYAN, ORANGE, YEL, WHITE = (0.22, 0.86, 1.0), (1.0, 0.58, 0.18), (1.0, 0.84, 0.21), (1, 1, 1)

_world = None
_src = {}


def world():
    global _world
    if _world is None:
        _world = []
        for c in json.loads(WORLD.read_text()):
            for poly in c["p"]:
                for ring in poly:
                    a = np.array(ring, dtype=np.float32)
                    _world.append((c["n"], a, a[:, 0].min(), a[:, 0].max(), a[:, 1].min(), a[:, 1].max()))
    return _world


# ---------------------------------------------------------------- manbalar (fon tasvirlari)
class Src:
    """Ekvidistant tasvir: lon0 (chap), lat1 (tepa), ppd (piksel/daraja). Piramida — kichraytirishda shovqin bo'lmasin."""
    def __init__(self, img, lon0, lat1, ppd):
        self.lon0, self.lat1, self.ppd = lon0, lat1, ppd
        self.lv = [img]
        while min(self.lv[-1].shape[:2]) > 600:
            self.lv.append(cv2.pyrDown(self.lv[-1]))
        h, w = img.shape[:2]
        self.lon1, self.lat0 = lon0 + w / ppd, lat1 - h / ppd

    def covers(self, l0, l1, b0, b1):
        return self.lon0 <= l0 and self.lon1 >= l1 and self.lat0 <= b0 and self.lat1 >= b1

    def warp(self, lon, lat, ppd, W, H):
        s = ppd / self.ppd
        k = 0
        while s < 0.55 and k + 1 < len(self.lv):
            s *= 2; k += 1
        img, sp = self.lv[k], self.ppd / 2 ** k
        M = np.float32([[s, 0, W / 2 - (lon - self.lon0) * sp * s], [0, s, H / 2 - (self.lat1 - lat) * sp * s]])
        return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP if self.lon1 - self.lon0 >= 359 else cv2.BORDER_REFLECT)


def day_src():
    if "day" not in _src:
        img = cv2.imread(str(DAY))
        _src["day"] = Src(img, -180, 90, img.shape[1] / 360)
    return _src["day"]


_online = None


def tiles_online():
    """Plitka serveri javob beradimi (bir marta, 8 s). Yo'q bo'lsa — faqat Blue Marble."""
    global _online
    if _online is None:
        import os, requests
        if os.environ.get("GEOILM_NO_TILES"):
            _online = False
        else:
            try:
                r = requests.get("https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/3/3/4.jpg", timeout=8,
                                 headers={"User-Agent": "geoilm-video-tool/1.0"})
                _online = r.ok and len(r.content) > 1000
            except Exception:
                _online = False
        print("  sun'iy yo'ldosh plitkalari:", "bor" if _online else "yo'q (Blue Marble)")
    return _online


def tile_src(lon0, lon1, lat0, lat1, z, ppd):
    """EOX mozaikasi (quiz_generator/tiles.py) — internet yo'q bo'lsa None (Blue Marble bilan davom etadi)."""
    key = f"z{z}_{lon0:.2f}_{lon1:.2f}_{lat0:.2f}_{lat1:.2f}_{ppd}"
    if key in _src:
        return _src[key]
    out = CACHE / "maps" / f"{key}.jpg"
    out.parent.mkdir(parents=True, exist_ok=True)
    if not out.exists() and tiles_online():
        try:
            sys.path.insert(0, str(REPO / "quiz_generator"))
            import tiles
            tiles.mosaic(str(out), z, lon0, lon1, lat0, lat1, ppd)
        except Exception as ex:
            print("  (sun'iy yo'ldosh plitkalari olinmadi:", str(ex)[:120], ")")
    img = cv2.imread(str(out)) if out.exists() else None
    if img is None or img.mean() < 3:
        _src[key] = None
        return None
    # Sentinel ranglarini Blue Marble'ga yaqinlashtirish (biroz to'qroq, kontrastli)
    img = cv2.convertScaleAbs(img, alpha=0.92, beta=-4)
    _src[key] = Src(img, lon0, lat1, ppd)
    return _src[key]


def prepare(view_boxes):
    """Kerakli yaqin manbalarni oldindan yuklaydi. view_boxes: [(lon, lat, ppd, W, H)] — eng yaqin kadrlar."""
    out = []
    for lon, lat, ppd, W, H in view_boxes:
        if ppd <= day_src().ppd * 1.3:
            continue
        z = max(4, min(12, math.ceil(math.log2(ppd * 360 / 256))))
        zp = 256 * 2 ** z / 360
        hw, hh = W / ppd * 0.75, H / ppd * 0.75
        s = tile_src(round(lon - hw, 2), round(lon + hw, 2), round(lat - hh, 2), round(lat + hh, 2), z, round(min(zp, ppd * 1.25), 1))
        if s:
            out.append(s)
    return out


def base(lon, lat, ppd, W, H, fine):
    l0, l1 = lon - W / 2 / ppd, lon + W / 2 / ppd
    b0, b1 = lat - H / 2 / ppd, lat + H / 2 / ppd
    img = day_src().warp(lon, lat, ppd, W, H)
    for s in sorted(fine, key=lambda s: s.ppd):
        if s.covers(l0, l1, b0, b1) and ppd > day_src().ppd * 0.9:
            a = float(np.clip((ppd - day_src().ppd * 0.9) / (day_src().ppd * 1.2), 0, 1))
            f = s.warp(lon, lat, ppd, W, H)
            img = f if a >= 1 else cv2.addWeighted(f, a, img, 1 - a, 0)
    return img


# ---------------------------------------------------------------- rang va vinyetka
_lut = None
_vig = {}


def grade(img):
    global _lut
    if _lut is None:
        x = np.arange(256) / 255.0
        c = np.clip((x - 0.5) * 1.12 + 0.5, 0, 1)
        b = np.clip(c * 1.02 + 0.03 * (1 - c), 0, 1)      # soyalarda biroz ko'kish (teal)
        g = np.clip(c * 1.0 + 0.012 * (1 - c), 0, 1)
        r = np.clip(c * 0.98 + 0.03 * c ** 2, 0, 1)
        _lut = np.dstack([(b * 255).astype(np.uint8), (g * 255).astype(np.uint8), (r * 255).astype(np.uint8)]).reshape(1, 256, 3)
    img = cv2.LUT(img, _lut)
    H, W = img.shape[:2]
    if (W, H) not in _vig:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
        v = np.clip(1.0 - 0.42 * np.clip(d - 0.55, 0, 1) ** 1.6, 0, 1)
        _vig[(W, H)] = cv2.merge([(v * 255).astype(np.uint8)] * 3)
    return cv2.multiply(img, _vig[(W, H)], scale=1 / 255)


# ---------------------------------------------------------------- cairo ustki qatlam
class Overlay:
    def __init__(self, W, H):
        self.W, self.H = W, H
        self.surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        self.cr = cairo.Context(self.surf)
        self.u = min(W, H) / 1080

    def clear(self):
        cr = self.cr
        cr.save(); cr.set_operator(cairo.OPERATOR_CLEAR); cr.paint(); cr.restore()

    def composite(self, img):
        self.surf.flush()
        a = np.ndarray((self.H, self.W, 4), np.uint8, self.surf.get_data(), strides=(self.surf.get_stride(), 4, 1))
        bgr, al = a[:, :, :3], a[:, :, 3]
        if not al.any():
            return img
        inv = cv2.merge([255 - al] * 3)
        return cv2.add(cv2.multiply(img, inv, scale=1 / 255), bgr)

    # --- yordamchilar
    def polyline(self, pts, color, width, alpha=1.0, glow=True, dash=None):
        cr = self.cr
        if len(pts) < 2:
            return
        cr.set_line_join(cairo.LINE_JOIN_ROUND); cr.set_line_cap(cairo.LINE_CAP_ROUND)
        passes = [(width * 4.5, alpha * 0.12), (width * 2.2, alpha * 0.28), (width, alpha)] if glow else [(width, alpha)]
        for w, al in passes:
            cr.new_path()
            cr.move_to(*pts[0])
            for p in pts[1:]:
                cr.line_to(*p)
            cr.set_source_rgba(*color, al); cr.set_line_width(w)
            cr.set_dash(dash or [])
            cr.stroke()
        cr.set_dash([])

    def dot(self, x, y, r, color, alpha=1.0, ring=0.0):
        cr = self.cr
        if ring > 0:
            cr.arc(x, y, r * (1 + 2.2 * ring), 0, 2 * math.pi)
            cr.set_source_rgba(*color, alpha * (1 - ring) * 0.7); cr.set_line_width(2.2 * self.u); cr.stroke()
        cr.arc(x, y, r * 2.2, 0, 2 * math.pi); cr.set_source_rgba(*color, alpha * 0.25); cr.fill()
        cr.arc(x, y, r, 0, 2 * math.pi); cr.set_source_rgba(*color, alpha); cr.fill()

    def text(self, s, x, y, size, color=WHITE, alpha=1.0, bold=True, anchor="c", spacing=0.08, shadow=True):
        cr = self.cr
        cr.select_font_face("Inter", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
        cr.set_font_size(size)
        sp = size * spacing
        ws = [cr.text_extents(ch)[4] for ch in s]
        tw = sum(ws) + sp * (len(s) - 1)
        x0 = x - tw / 2 if anchor == "c" else (x if anchor == "l" else x - tw)
        yb = y + size * 0.36
        for pass_ in ((1, 0.55), (0, 1)) if shadow else ((0, 1),):
            off, al = pass_
            xx = x0
            for ch, w in zip(s, ws):
                cr.move_to(xx + off * 2 * self.u, yb + off * 2.5 * self.u)
                if off:
                    cr.set_source_rgba(0, 0, 0, alpha * al)
                else:
                    cr.set_source_rgba(*color, alpha)
                cr.show_text(ch)
                xx += w + sp
        return tw

    def label(self, s, x, y, alpha, pin=True):
        u = self.u
        if pin:
            self.dot(x, y, 5 * u, YEL, alpha)
            self.cr.move_to(x, y - 8 * u); self.cr.line_to(x, y - 34 * u)
            self.cr.set_source_rgba(1, 1, 1, alpha * 0.8); self.cr.set_line_width(1.6 * u); self.cr.stroke()
            self.text(s, x, y - 52 * u, 30 * u, WHITE, alpha)
        else:
            self.text(s, x, y, 32 * u, WHITE, alpha * 0.92, spacing=0.22)


def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def ease_io(x):
    x = min(1.0, max(0.0, x))
    return 0.5 - 0.5 * math.cos(math.pi * x)


def proj(lon, lat, cam, W, H):
    clon, clat, ppd = cam
    return (W / 2 + (lon - clon) * ppd, H / 2 + (clat - lat) * ppd)


def draw_countries(ov, cam, highlight, t, fade):
    """Chegaralar (xira) + tanlangan davlat (yorqin kontur, puls)."""
    W, H = ov.W, ov.H
    clon, clat, ppd = cam
    l0, l1 = clon - W / 2 / ppd, clon + W / 2 / ppd
    b0, b1 = clat - H / 2 / ppd, clat + H / 2 / ppd
    cr = ov.cr
    bw = max(0.6, min(1.6, ppd / 25)) * ov.u
    hi = []
    cr.new_path()
    for name, a, x0, x1, y0, y1 in world():
        if x1 < l0 or x0 > l1 or y1 < b0 or y0 > b1:
            continue
        if (x1 - x0) * ppd < 2 and (y1 - y0) * ppd < 2:
            continue
        xs = W / 2 + (a[:, 0] - clon) * ppd
        ys = H / 2 + (clat - a[:, 1]) * ppd
        step = max(1, int(len(xs) / max(8, (x1 - x0 + y1 - y0) * ppd / 3)))
        cr.move_to(float(xs[0]), float(ys[0]))
        for x, y in zip(xs[::step][1:], ys[::step][1:]):
            cr.line_to(float(x), float(y))
        cr.close_path()
        if name in highlight:
            hi.append((xs, ys, step))
    cr.set_source_rgba(1, 1, 1, 0.22 * fade); cr.set_line_width(bw); cr.stroke()
    if hi:
        pulse = 0.5 + 0.5 * math.sin(t * 2.4)
        for fill in (True, False):
            cr.new_path()
            for xs, ys, step in hi:
                cr.move_to(float(xs[0]), float(ys[0]))
                for x, y in zip(xs[::step][1:], ys[::step][1:]):
                    cr.line_to(float(x), float(y))
                cr.close_path()
            if fill:
                cr.set_source_rgba(*YEL, (0.10 + 0.06 * pulse) * fade); cr.fill()
            else:
                for w, al in ((7, 0.18), (2.6, 0.95)):
                    cr.set_source_rgba(*YEL, al * fade); cr.set_line_width(w * ov.u); cr.stroke_preserve()
                cr.new_path()


# ---------------------------------------------------------------- yo'llar (dengiz marshrutlari)
ROUTE_SUEZ = [(121.8, 31.0), (122.5, 25.5), (117.0, 19.0), (109.5, 10.5), (104.6, 1.6), (100.2, 3.6), (96.5, 5.8), (88.0, 6.0),
              (80.6, 5.5), (72.0, 9.5), (60.0, 13.0), (51.0, 12.4), (43.4, 12.6), (41.0, 15.5), (38.0, 21.0), (34.5, 26.5),
              (32.6, 29.7), (32.35, 30.5), (32.3, 31.3), (29.0, 33.0), (20.0, 35.2), (11.5, 37.3), (5.0, 37.0), (-5.6, 35.95),
              (-9.5, 37.5), (-9.8, 43.0), (-5.5, 48.5), (-1.5, 50.0), (1.7, 51.0), (4.1, 51.95)]
ROUTE_CAPE = ROUTE_SUEZ[:4] + [(106.5, -2.5), (105.6, -6.2), (95.0, -12.0), (75.0, -24.0), (52.0, -33.0), (40.0, -35.0), (26.0, -35.6), (18.4, -35.0), (12.0, -24.0),
                                 (6.0, -8.0), (-6.0, 2.0), (-15.5, 8.5), (-18.5, 16.0), (-17.5, 26.0), (-12.5, 34.0),
                                 (-9.8, 38.5)] + ROUTE_SUEZ[-5:]
CANAL = [(32.30, 31.30), (32.31, 31.10), (32.32, 30.85), (32.30, 30.62), (32.28, 30.55), (32.33, 30.42), (32.38, 30.33),
         (32.45, 30.25), (32.53, 30.12), (32.57, 29.98), (32.56, 29.93)]


def hav(a, b):
    R = 6371.0
    la1, la2 = math.radians(a[1]), math.radians(b[1])
    d = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(math.radians(b[0] - a[0]) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(d))


def route_len(r):
    return sum(hav(r[i], r[i + 1]) for i in range(len(r) - 1))


def partial(pts, frac):
    """Polilinining frac qismi (ekran koordinatalarida)."""
    if frac <= 0:
        return pts[:1]
    seg = [math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1)]
    tot, goal, acc, out = sum(seg), sum(seg) * min(1, frac), 0.0, [pts[0]]
    for i, s in enumerate(seg):
        if acc + s >= goal:
            k = (goal - acc) / s if s else 0
            out.append((pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k))
            return out
        out.append(pts[i + 1]); acc += s
    return out


def smooth(r, n=6):
    """Marshrutni Catmull-Rom bilan silliqlash (burchaklar ko'rinmasin)."""
    p = [r[0]] + list(r) + [r[-1]]
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in range(2)))
    out.append(r[-1])
    return out


# ---------------------------------------------------------------- kadr generatorlari
def _vmask(cam, W, H, top=62.0, bot=-44.0):
    y0 = proj(0, top, cam, W, H)[1]; y1 = proj(0, bot, cam, W, H)[1]
    y = np.arange(H, dtype=np.float32)
    m = np.clip(np.minimum((y - y0) / 160 + 1, (y1 - y) / 160 + 1), 0.12, 1.0)
    return cv2.merge([np.tile((m * 255).astype(np.uint8)[:, None], (1, W))] * 3)


def world_ppd(W):
    return W / 360.0


def plan_cam(shot, W, H, dur):
    """t -> (lon, lat, ppd). Qaytaradi: funksiya va eng yaqin ko'rinishlar (oldindan plitka yuklash uchun)."""
    mode = shot.get("mode", "zoom")
    wp = world_ppd(max(W, H * 16 / 9))
    if mode == "zoom":
        lon1, lat1 = shot["to"]
        p0, p1 = wp * shot.get("s0", 1.2), wp * shot.get("s1", 8)
        lon0, lat0 = shot.get("from", [lon1 + 8 * (1.2 / max(shot.get("s0", 1.2), 1)), lat1 + 4])
        T = min(dur * 0.8, max(3.0, dur * 0.7))

        def cam(t):
            k = ease_io(t / T)
            ppd = math.exp(math.log(p0) + (math.log(p1) - math.log(p0)) * k) * (1 + 0.012 * max(0, t - T))
            # markaz ppd bilan log-moslik: uzoqdan yaqinlashganda "sho'ng'ish" hissi
            kk = (math.log(ppd) - math.log(p0)) / max(1e-6, math.log(p1) - math.log(p0)) if p1 != p0 else k
            return (lon0 + (lon1 - lon0) * min(1, kk), lat0 + (lat1 - lat0) * min(1, kk), ppd)
        return cam, [(lon1, lat1, p1 * 1.06, W, H)]
    if mode == "canal":
        p = H / 1.75 if H <= W else W / 1.15
        if not tiles_online():
            p = min(p, day_src().ppd * 5.5)

        def cam(t):
            return (32.40, 30.62 - 0.05 * t / dur, p * (1 + 0.06 * t / dur))
        return cam, [(32.40, 30.6, p * 1.07, W, H)]
    if mode == "routes":
        if W >= H:
            c0, p0 = (52.0, 8.5), min(W / 158, H / 96)
        else:
            c0, p0 = (55.0, 9.0), W / 152

        def cam(t):
            return (c0[0] - 3 * t / dur, c0[1], p0 * (1 + 0.04 * t / dur))
        return cam, []
    raise ValueError(f"noma'lum xarita rejimi: {mode}")


def render(shot, dur, W, H, out):
    """Xarita kadrini mp4 (ovozsiz) qilib yozadi."""
    ensure_fonts()
    if not tiles_online():
        cap = day_src().ppd * 5.5 / max(1.0, world_ppd(max(W, H * 16 / 9)))
        shot = dict(shot)
        if shot.get("mode", "zoom") == "zoom" and shot.get("s1", 8) > cap:
            shot["s1"] = cap
    out = Path(out)
    part = out.with_name(out.stem + ".part.mp4")
    cam_fn, near = plan_cam(shot, W, H, dur)
    fine = prepare(near)
    ov = Overlay(W, H)
    u = ov.u
    mode = shot.get("mode", "zoom")
    hl = set(shot.get("highlight", []))
    n = max(1, int(round(dur * FPS)))
    proc = subprocess.Popen(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
                             "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", *ENC, str(part)], stdin=subprocess.PIPE)
    rs = smooth(ROUTE_SUEZ) if mode == "routes" else None
    rc = smooth(ROUTE_CAPE) if mode == "routes" else None
    ls_, lc_ = (route_len(ROUTE_SUEZ), route_len(ROUTE_CAPE)) if mode == "routes" else (0, 0)
    for i in range(n):
        t = i / FPS
        cam = cam_fn(t)
        img = grade(base(*cam, W, H, fine))
        if mode == "routes" and H > W:          # vertikal: qutblarni qorong'ilashtiramiz, matn uchun joy
            img = cv2.multiply(img, _vmask(cam, W, H), scale=1 / 255)
        ov.clear()
        fade = ease(t / 0.6)
        if mode in ("zoom", "canal"):
            draw_countries(ov, cam, hl if mode == "zoom" else {"Egypt"} if shot.get("highlight") else set(), t, fade)
        if mode == "zoom":
            for j, (txt, lon, lat) in enumerate(shot.get("labels", [])):
                a = ease((t - dur * 0.45 - j * 0.35) / 0.5)
                if a > 0:
                    x, y = proj(lon, lat, cam, W, H)
                    ov.label(txt, x, y, a, pin=len(shot.get("labels", [])) <= 2)
        elif mode == "canal":
            pts = [proj(lo, la, cam, W, H) for lo, la in CANAL]
            pts = [(x, y) for x, y in pts]
            k = ease_io((t - 0.4) / max(1.5, dur * 0.55))
            ov.polyline(partial(pts, k), CYAN, 5 * u)
            for j, (txt, lo, la, side) in enumerate([("PORT SAID", 32.30, 31.26, "l"), ("ISMOILIYA", 32.27, 30.59, "l"),
                                                     ("KATTA ACHCHIQ KO'L", 32.40, 30.33, "r"), ("SUVAYSH", 32.55, 29.97, "r")]):
                a = ease((t - 0.6 - j * dur * 0.14) / 0.5)
                if a > 0:
                    x, y = proj(lo, la, cam, W, H)
                    ov.dot(x, y, 6 * u, YEL, a, ring=(t * 0.8 + j * 0.3) % 1)
                    ov.text(txt, x + (24 if side == "l" else -24) * u, y, 28 * u, WHITE, a, anchor="l" if side == "l" else "r")
            a = ease((t - dur * 0.55) / 0.6)
            if a > 0:
                ov.text("193 KM", W * (0.80 if W > H else 0.5), H * (0.5 if W > H else 0.86), 84 * u, YEL, a, spacing=0.04)
        elif mode == "routes":
            ps = [proj(lo, la, cam, W, H) for lo, la in rs]
            pc = [proj(lo, la, cam, W, H) for lo, la in rc]
            k1 = ease_io((t - 0.5) / max(2.5, dur * 0.42))
            k2 = ease_io((t - 0.5 - dur * 0.18) / max(2.5, dur * 0.5))
            ov.polyline(partial(pc, k2), ORANGE, 3.5 * u, dash=[10 * u, 9 * u])
            ov.polyline(partial(ps, k1), CYAN, 4.5 * u)
            for pp, k, col in ((ps, k1, CYAN), (pc, k2, ORANGE)):
                if 0 < k < 1:
                    x, y = partial(pp, k)[-1]
                    ov.dot(x, y, 7 * u, col, 1.0)
            for txt, lo, la in (("SHANXAY", 121.5, 31.2), ("ROTTERDAM", 4.4, 51.9)):
                x, y = proj(lo, la, cam, W, H)
                ov.dot(x, y, 6 * u, WHITE, fade)
                ov.text(txt, x, y - 30 * u, 26 * u, WHITE, fade)
            big = W > H
            bx, by = (W * 0.05, H * 0.78) if big else (W * 0.08, H * 0.70)
            fs = 34 * u
            a1, a2 = ease((t - 1.0) / 0.5), ease((t - 1.0 - dur * 0.18) / 0.5)
            if a1 > 0:
                ov.text(f"SUVAYSH ORQALI  ≈ {int(ls_ * min(1, k1) / 100) * 100:,} KM".replace(",", " "), bx, by, fs, CYAN, a1, anchor="l")
            if a2 > 0:
                ov.text(f"AFRIKA ATROFIDA  ≈ {int(lc_ * min(1, k2) / 100) * 100:,} KM".replace(",", " "), bx, by + fs * 1.6, fs, ORANGE, a2, anchor="l")
            a3 = ease((t - dur * 0.75) / 0.5)
            if a3 > 0:
                ov.text(f"+{int((lc_ - ls_) / 500) * 500:,} KM  ·  +7–15 KUN".replace(",", " "), bx, by + fs * 3.3, fs * 1.15, YEL, a3, anchor="l")
        img = ov.composite(img)
        if t < 0.3:
            img = cv2.convertScaleAbs(img, alpha=ease(t / 0.3))
        proc.stdin.write(img.tobytes())
    proc.stdin.close()
    if proc.wait() != 0:
        raise RuntimeError("ffmpeg xarita kadrida xato")
    part.rename(out)
    return out


if __name__ == "__main__":
    # sinov: python mapviz.py '{"mode":"routes"}' 6 1920 1080 out.mp4
    render(json.loads(sys.argv[1]), float(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5])
