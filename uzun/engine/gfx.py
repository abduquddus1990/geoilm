"""Grafika: CTA "pill"lar, Gamebozor banneri, logo, diagramma va yakuniy kartochka kadrlari, ASS matn qatlami."""
import math, re, subprocess
from pathlib import Path
import cv2, numpy as np
import cairocffi as cairo
from util import REPO, FPS, ENC, ensure_fonts
import mapviz

RED = (0.93, 0.16, 0.16)
YEL = (1.0, 0.84, 0.21)


def _surf(w, h):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    return s, cairo.Context(s)


def _rrect(cr, x, y, w, h, r):
    cr.new_sub_path()
    cr.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    cr.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    cr.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    cr.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    cr.close_path()


def _font(cr, size, bold=True):
    cr.select_font_face("Inter", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    cr.set_font_size(size)


def _icon(cr, kind, cx, cy, r):
    cr.set_source_rgb(1, 1, 1)
    if kind == "like":           # bosh barmoq
        cr.save(); cr.translate(cx, cy); cr.scale(r / 10, r / 10)
        _rrect(cr, -8, -1, 4, 9, 1); cr.fill()
        cr.move_to(-3, 8); cr.line_to(5, 8); cr.curve_to(7, 8, 8, 6, 8, 5); cr.line_to(8.6, 0); cr.curve_to(8.8, -2, 7.5, -3, 6, -3)
        cr.line_to(2, -3); cr.line_to(2.6, -7); cr.curve_to(2.8, -9, 0, -9.5, -0.5, -7.5); cr.line_to(-3, -1); cr.close_path(); cr.fill()
        cr.restore()
    elif kind == "bell":
        cr.save(); cr.translate(cx, cy); cr.scale(r / 10, r / 10)
        cr.move_to(-7, 5); cr.curve_to(-5, 3, -6, -6, 0, -7); cr.curve_to(6, -6, 5, 3, 7, 5); cr.close_path(); cr.fill()
        cr.arc(0, 7, 2.2, 0, math.pi * 2); cr.fill(); cr.arc(0, -8, 1.4, 0, math.pi * 2); cr.fill()
        cr.restore()
    elif kind == "comment":
        cr.save(); cr.translate(cx, cy); cr.scale(r / 10, r / 10)
        _rrect(cr, -8, -7, 16, 11, 3); cr.fill()
        cr.move_to(-4, 3); cr.line_to(-6, 8); cr.line_to(1, 3); cr.close_path(); cr.fill()
        cr.restore()
    elif kind == "play":
        cr.move_to(cx - r * 0.35, cy - r * 0.5); cr.line_to(cx + r * 0.55, cy); cr.line_to(cx - r * 0.35, cy + r * 0.5); cr.close_path(); cr.fill()
    elif kind == "pad":          # o'yin pulti (Gamebozor)
        cr.save(); cr.translate(cx, cy); cr.scale(r / 10, r / 10)
        _rrect(cr, -10, -5.5, 20, 11, 5.5); cr.fill()
        cr.set_source_rgb(0.2, 0.12, 0.45)
        cr.rectangle(-7, -1, 5, 2); cr.fill(); cr.rectangle(-5.5, -2.5, 2, 5); cr.fill()
        cr.arc(4.5, -1.2, 1.3, 0, 7); cr.fill(); cr.arc(7, 1.2, 1.3, 0, 7); cr.fill()
        cr.restore()


def pill(path, kind, text, sub, scale=1.0):
    """Pastki-chap burchakdagi yumshoq eslatma: [ikonka] MATN · izoh."""
    ensure_fonts()
    h = int(86 * scale)
    s0, c0 = _surf(10, 10)
    _font(c0, 30 * scale); tw = c0.text_extents(text)[4]
    _font(c0, 22 * scale, False); sw = c0.text_extents(sub)[4] if sub else 0
    w = int(h + 22 * scale + max(tw, sw) + 34 * scale)
    s, cr = _surf(w + 20, h + 20)
    cr.translate(10, 10)
    _rrect(cr, 0, 0, w, h, h / 2); cr.set_source_rgba(0.05, 0.07, 0.10, 0.78); cr.fill_preserve()
    cr.set_source_rgba(1, 1, 1, 0.16); cr.set_line_width(1.5 * scale); cr.stroke()
    col = {"like": (0.16, 0.48, 0.98), "bell": RED, "comment": (0.12, 0.72, 0.45), "play": RED}[kind]
    cr.arc(h / 2, h / 2, h / 2 - 9 * scale, 0, 2 * math.pi); cr.set_source_rgb(*col); cr.fill()
    _icon(cr, kind, h / 2, h / 2, h * 0.24)
    x = h + 14 * scale
    _font(cr, 30 * scale); cr.set_source_rgb(1, 1, 1)
    cr.move_to(x, h / 2 + (0 if sub else 11 * scale) - (2 * scale if sub else 0)); cr.show_text(text)
    if sub:
        _font(cr, 22 * scale, False); cr.set_source_rgba(1, 1, 1, 0.72); cr.move_to(x, h / 2 + 27 * scale); cr.show_text(sub)
    s.write_to_png(str(path))
    return path


def gamebozor_banner(path, W):
    """Shorts uchun: '🎮 Telegram'da bepul o'yinlar · @gamebozorbot'."""
    ensure_fonts()
    sc = W / 1080
    h = int(74 * sc)
    s0, c0 = _surf(10, 10)
    t1, t2 = "BEPUL O'YINLAR", "Telegram: @gamebozorbot"
    _font(c0, 27 * sc); w1 = c0.text_extents(t1)[4]
    _font(c0, 25 * sc, False); w2 = c0.text_extents(t2)[4]
    w = int(h + 18 * sc + max(w1, w2) + 30 * sc)
    s, cr = _surf(w + 16, h + 16)
    cr.translate(8, 8)
    g = cairo.LinearGradient(0, 0, w, 0); g.add_color_stop_rgba(0, 0.42, 0.20, 0.95, 0.92); g.add_color_stop_rgba(1, 0.95, 0.25, 0.55, 0.92)
    _rrect(cr, 0, 0, w, h, h / 2); cr.set_source(g); cr.fill()
    _icon(cr, "pad", h / 2 + 4 * sc, h / 2, h * 0.34)
    _font(cr, 27 * sc); cr.set_source_rgb(1, 1, 1); cr.move_to(h + 6 * sc, h / 2 - 3 * sc); cr.show_text(t1)
    _font(cr, 25 * sc, False); cr.set_source_rgba(1, 1, 1, 0.9); cr.move_to(h + 6 * sc, h / 2 + 25 * sc); cr.show_text(t2)
    s.write_to_png(str(path))
    return path


def logo(path, W):
    """GEOILM belgisi: shaffof ikonka (brand/logo_A_150_watermark.png) + yozuv, 85% ko'rinish."""
    ensure_fonts()
    sc = W / 1920 if W > 1500 else W / 1080 * 0.9
    h = int(64 * sc)
    icon = cv2.imread(str(REPO / "brand" / "logo_A_150_watermark.png"), cv2.IMREAD_UNCHANGED)
    s0, c0 = _surf(10, 10); c0.select_font_face("Anton"); c0.set_font_size(46 * sc); tw = c0.text_extents("GEOILM")[4]
    w = int(h + 12 * sc + tw + 10)
    s, cr = _surf(w, h + 8)
    if icon is not None:
        ic = cv2.resize(icon, (h, h), interpolation=cv2.INTER_AREA)
        b, g, r, a = cv2.split(ic)
        pm = cv2.merge([cv2.multiply(c, a, scale=1 / 255) for c in (b, g, r)] + [a])
        isurf = cairo.ImageSurface.create_for_data(bytearray(pm.tobytes()), cairo.FORMAT_ARGB32, h, h, h * 4)
        cr.set_source_surface(isurf, 0, 2); cr.paint()
    cr.select_font_face("Anton"); cr.set_font_size(46 * sc)
    for dx, col in ((2, (0, 0, 0, 0.55)), (0, (1, 1, 1, 1))):
        cr.move_to(h + 12 * sc + dx, h * 0.5 + 17 * sc + dx); cr.set_source_rgba(*col); cr.show_text("GEOILM")
    s.flush()
    arr = np.ndarray((h + 8, w, 4), np.uint8, s.get_data(), strides=(s.get_stride(), 4, 1)).copy()
    arr = (arr.astype(np.float32) * 0.85).astype(np.uint8)      # premultiplied → 85% shaffoflik
    al = arr[:, :, 3:4].astype(np.float32) / 255
    rgb = np.where(al > 0, arr[:, :, :3] / np.maximum(al, 1e-3), 0).clip(0, 255).astype(np.uint8)
    cv2.imwrite(str(path), np.dstack([rgb, arr[:, :, 3]]))
    return path


def bar(path, W):
    im = np.zeros((6, W, 4), np.uint8); im[:, :] = (53, 215, 255, 235)
    cv2.imwrite(str(path), im)
    return path


# ------------------------------------------------------------------ to'liq kadrlar (shot)
def _bg(W, H, lon=34, lat=27, ppd=None):
    img = mapviz.grade(mapviz.base(lon, lat, ppd or W / 40, W, H, []))
    img = cv2.GaussianBlur(cv2.resize(img, (W // 4, H // 4)), (0, 0), 6)
    img = cv2.resize(img, (W, H))
    return cv2.convertScaleAbs(img, alpha=0.38, beta=6)


def _encode(frames_fn, n, W, H, out):
    out = Path(out); part = out.with_name(out.stem + ".part.mp4")
    p = subprocess.Popen(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
                          "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", *ENC, str(part)], stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(frames_fn(i).tobytes())
    p.stdin.close()
    if p.wait() != 0:
        raise RuntimeError("ffmpeg kodlashda xato")
    part.rename(out)
    return out


def chart(shot, dur, W, H, out):
    ensure_fonts()
    bg = _bg(W, H)
    ov = mapviz.Overlay(W, H); u = ov.u
    bars = shot["bars"]; mx = max(v for _, v in bars)
    n = int(round(dur * FPS))
    port = H > W
    x0, x1 = (W * 0.2, W * 0.8) if not port else (W * 0.12, W * 0.88)
    yb, yt = H * (0.78 if not port else 0.70), H * (0.30 if not port else 0.36)
    bw = (x1 - x0) / len(bars) * 0.56
    cols = [(0.22, 0.86, 1.0), (1.0, 0.36, 0.30), (1.0, 0.84, 0.21), (0.5, 0.9, 0.5)]

    def frame(i):
        t = i / FPS
        ov.clear(); cr = ov.cr
        ov.text(shot.get("title", "").upper(), W / 2, H * (0.17 if not port else 0.24), 40 * u, alpha=mapviz.ease(t / 0.5), spacing=0.06)
        cr.set_source_rgba(1, 1, 1, 0.35); cr.set_line_width(2 * u); cr.move_to(x0 - 20 * u, yb); cr.line_to(x1 + 20 * u, yb); cr.stroke()
        for k, (lab, v) in enumerate(bars):
            g = mapviz.ease_io((t - 0.4 - k * 0.55) / 1.1)
            cx = x0 + (k + 0.5) * (x1 - x0) / len(bars)
            h = (yb - yt) * v / mx * g
            _rrect(cr, cx - bw / 2, yb - h, bw, max(1, h), min(10 * u, bw / 4))
            cr.set_source_rgba(*cols[k % 4], 0.92); cr.fill()
            ov.text(lab, cx, yb + 34 * u, 30 * u, alpha=mapviz.ease(t / 0.6))
            if g > 0.05:
                ov.text(f"{v * g:.1f}".replace(".", ","), cx, yb - h - 34 * u, 46 * u, cols[k % 4], g)
        if shot.get("note"):
            ov.text(shot["note"], W / 2, H * (0.90 if not port else 0.78), 20 * u, alpha=0.7 * mapviz.ease(t / 1), bold=False, spacing=0.02)
        img = ov.composite(bg.copy())
        return cv2.convertScaleAbs(img, alpha=mapviz.ease(t / 0.3)) if t < 0.3 else img
    return _encode(frame, n, W, H, out)


def endcard(ep, dur, W, H, out):
    """Yakuniy kartochka: keyingi qism + obuna tugmasi. Chap/o'ng tomonda YouTube end screen elementlari uchun joy qoladi."""
    ensure_fonts()
    bg = _bg(W, H, 43, 15)
    ov = mapviz.Overlay(W, H); u = ov.u
    n = int(round(dur * FPS))
    nxt = (ep.get("next") or "").upper()
    day = ep.get("next_day", "")

    def frame(i):
        t = i / FPS
        ov.clear(); cr = ov.cr
        a = mapviz.ease(t / 0.6)
        ov.text("KEYINGI QISMDA", W / 2, H * 0.16, 30 * u, (1, 0.84, 0.21), a, spacing=0.3)
        ov.text(nxt, W / 2, H * 0.25, 76 * u, alpha=a, spacing=0.04)
        if day:
            ov.text(day.upper(), W / 2, H * 0.33, 28 * u, alpha=a * 0.8, bold=False, spacing=0.2)
        # obuna tugmasi: chiqadi → kursor bosadi → "OBUNA BO'LINDI"
        k = mapviz.ease((t - 0.8) / 0.4)
        clicked = t > 2.4
        bw_, bh = 420 * u, 96 * u
        bx, by = W / 2 - bw_ / 2, H * 0.80 - bh / 2
        sc = 1 - 0.06 * math.sin(math.pi * min(1, max(0, (t - 2.25) / 0.3)))
        k = max(k, 0.02)
        cr.save(); cr.translate(W / 2, H * 0.80); cr.scale(sc * k, sc * k); cr.translate(-W / 2, -H * 0.80)
        _rrect(cr, bx, by, bw_, bh, 14 * u)
        cr.set_source_rgba(*((0.35, 0.35, 0.38) if clicked else RED), 0.95); cr.fill()
        _font(cr, 38 * u); cr.set_source_rgb(1, 1, 1)
        txt = "OBUNA BO'LINDI ✓" if clicked else "OBUNA BO'LISH"
        tw = cr.text_extents(txt)[4]; cr.move_to(W / 2 - tw / 2, H * 0.80 + 13 * u); cr.show_text(txt)
        cr.restore()
        if 1.2 < t < 3.4:   # kursor
            p = mapviz.ease_io((t - 1.2) / 1.0)
            mx, my = W * 0.70 + (W / 2 + 60 * u - W * 0.70) * p, H * 0.97 + (H * 0.80 + 20 * u - H * 0.97) * p
            cr.move_to(mx, my); cr.line_to(mx, my + 44 * u); cr.line_to(mx + 12 * u, my + 33 * u); cr.line_to(mx + 30 * u, my + 33 * u); cr.close_path()
            cr.set_source_rgb(1, 1, 1); cr.fill_preserve(); cr.set_source_rgb(0, 0, 0); cr.set_line_width(2 * u); cr.stroke()
        if clicked:
            _icon(cr, "bell", W / 2 + bw_ / 2 + 60 * u, H * 0.80, max(0.5, 30 * u * mapviz.ease((t - 2.5) / 0.3)))
        img = ov.composite(bg.copy())
        return cv2.convertScaleAbs(img, alpha=a) if t < 0.6 else img
    return _encode(frame, n, W, H, out)


# ------------------------------------------------------------------ ASS matn qatlami
WHITE, YELASS, CYANASS = "&H00FFFFFF", "&H0035D7FF", "&H00FFDC38"


def _ts(t):
    t = max(0, t); h, r = divmod(t, 3600); m, s = divmod(r, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def _esc(s):
    return s.replace("{", "(").replace("}", ")").replace("\n", "\\N")


def _n(w):
    return re.sub(r"[^\w]", "", w.lower().replace("'", "").replace("ʻ", ""))


def ass(ep, tl, W, H, path, short=None):
    """Uzun video: bob nomlari, kallautlar, savol kartochkalari. Short: karaoke subtitr + hook + yakun yozuvi."""
    u = (W / 1080) if H > W else (H / 1080)
    styles = [
        f"Style: Cap,Anton,{round(150 * u)},{WHITE},{WHITE},&H00000000,&H96000000,0,0,0,0,100,100,1,0,1,{round(6 * u)},{round(2 * u)},5,40,40,0,1",
        f"Style: Hook,Anton,{round((170 if H > W else 140) * u)},{WHITE},{WHITE},&H00000000,&HA0000000,0,0,0,0,100,100,1,0,1,{round(7 * u)},{round(3 * u)},5,60,60,0,1",
        f"Style: Big,Anton,{round((210 if H > W else 180) * u)},{YELASS},{WHITE},&H00000000,&HA0000000,0,0,0,0,100,100,1,0,1,{round(8 * u)},{round(3 * u)},5,40,40,0,1",
        f"Style: Sub,Inter,{round(44 * u)},{WHITE},{WHITE},&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,{round(3 * u)},{round(1 * u)},5,60,60,0,1",
        f"Style: Chap,Inter,{round(30 * u)},{YELASS},{WHITE},&H00000000,&H80000000,-1,0,0,0,100,100,5,0,1,{round(2 * u)},0,7,0,0,0,1",
        f"Style: ChapT,Anton,{round(96 * u)},{WHITE},{WHITE},&H00000000,&H90000000,0,0,0,0,100,100,1,0,1,{round(4 * u)},{round(2 * u)},7,0,0,0,1",
        f"Style: Q,Anton,{round((128 if H > W else 110) * u)},{WHITE},{WHITE},&HC8101418,&HC8101418,0,0,0,0,100,100,1,0,3,{round(22 * u)},0,5,80,80,0,1",
        f"Style: QL,Inter,{round(32 * u)},{YELASS},{WHITE},&H00000000,&H00000000,-1,0,0,0,100,100,6,0,1,{round(2 * u)},0,5,0,0,0,1",
        f"Style: Cred,Inter,{round(18 * u)},&H50FFFFFF,{WHITE},&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,{round(1.2 * u)},0,1,0,0,0,1",
        f"Style: End,Anton,{round(120 * u)},{WHITE},{WHITE},&H00000000,&HA0000000,0,0,0,0,100,100,1,0,1,{round(6 * u)},{round(2 * u)},5,60,60,0,1",
    ]
    ev = []

    def add(a, b, st, txt, layer=1):
        if b > a:
            ev.append(f"Dialogue: {layer},{_ts(a)},{_ts(b)},{st},,0,0,0,,{txt}")

    secs = {s["id"]: s for s in tl["sections"]}
    src = {s["id"]: s for s in ep["sections"]}
    use = short["sections"] if short else [s["id"] for s in ep["sections"]]
    off = secs[use[0]]["start"] - 0.35 if short else 0.0       # short — o'z vaqt o'qida
    dur = (secs[use[-1]]["end"] - off) if short else tl["duration"]
    port = H > W

    for sid in use:
        s, e = secs[sid], src[sid]
        a0 = s["start"] - off
        if e.get("chapter") and not short:
            add(a0 + 0.4, a0 + 4.6, "Chap", f"{{\\pos({round(W * 0.045)},{round(H * 0.075)})\\fad(300,400)}}BOB", 3)
            add(a0 + 0.5, a0 + 4.6, "ChapT", f"{{\\pos({round(W * 0.045)},{round(H * 0.100)})\\fad(300,400)\\clip(0,0,{W},{H})}}" + _esc(e["chapter"].upper()), 3)
        qb = -1
        if e.get("question"):
            qa = a0 + 0.15 if not short or a0 > 3.0 else 3.0       # shortda hook bilan ustma-ust tushmasin
            qb = min(qa + 4.0, s["end"] - off + 0.3)
            y = round(H * (0.40 if port else 0.46))
            add(qa, qb, "QL", f"{{\\pos({W // 2},{y - round(120 * u)})\\fad(200,300)}}SAVOL", 4)
            add(qa, qb, "Q", f"{{\\pos({W // 2},{y})\\fad(200,300)\\fscx92\\fscy92\\t(0,180,\\fscx100\\fscy100)}}" + _esc(e["question"].upper()), 4)
        for co in e.get("callouts", []):
            at = a0
            key = _n(str(co.get("word", "")))
            hit = next((w for w in s["words"] if _n(w["w"]).startswith(key)), None) if key else None
            if hit:
                at = hit["s"] - off
            at += co.get("offset", 0)
            at = max(at, qb + 0.25)          # savol kartochkasi bilan ustma-ust tushmasin
            d = co.get("dur", 2.6)
            y = round(H * (0.36 if port else 0.40))
            add(at, at + d, "Big", f"{{\\pos({W // 2},{y})\\fad(60,220)\\fscx70\\fscy70\\t(0,140,\\fscx106\\fscy106)\\t(140,260,\\fscx100\\fscy100)}}" + _esc(co["text"]), 5)
            if co.get("sub"):
                add(at + 0.1, at + d, "Sub", f"{{\\pos({W // 2},{y + round(130 * u)})\\fad(120,220)}}" + _esc(co["sub"]), 5)

    if short:
        # karaoke subtitr: 2–3 so'z, aytilayotgani sariq
        cap_y = round(H * 0.63)
        for sid in use:
            ws = secs[sid]["words"]
            pages, cur = [], []
            for w in ws:
                cur.append(w)
                if len(cur) >= 3 or len(" ".join(x["w"] for x in cur)) >= 15 or re.search(r"[.!?;:,]$", w["w"]):
                    pages.append(cur); cur = []
            if cur:
                pages.append(cur)
            for pi, pg in enumerate(pages):
                pend = pages[pi + 1][0]["s"] if pi + 1 < len(pages) else pg[-1]["e"] + 0.4
                for wi, w in enumerate(pg):
                    a = w["s"] - off
                    b = (pg[wi + 1]["s"] if wi + 1 < len(pg) else pend) - off
                    parts = []
                    for wj, x in enumerate(pg):
                        t = _esc(x["w"].upper().rstrip(",;"))
                        parts.append(f"{{\\c{YELASS}\\fscx110\\fscy110}}{t}{{\\c{WHITE}\\fscx100\\fscy100}}" if wj == wi else
                                     (f"{{\\c{CYANASS}}}{t}{{\\c{WHITE}}}" if re.search(r"\d", x["w"]) else t))
                    pop = "\\fscx90\\fscy90\\t(0,70,\\fscx100\\fscy100)" if wi == 0 else ""
                    add(a, b, "Cap", f"{{\\pos({W // 2},{cap_y}){pop}}}" + " ".join(parts), 2)
        add(0, 2.8, "Hook", f"{{\\pos({W // 2},{round(H * 0.25)})\\fad(0,200)\\fscx116\\fscy116\\t(0,160,\\fscx100\\fscy100)}}" + _esc(short["hook"]), 6)
        add(dur - 0.3, dur + 2.2, "End", f"{{\\pos({W // 2},{round(H * 0.40)})\\fad(200,0)}}" + _esc(short.get("end_text", "Geoilm kanalida").upper()), 6)
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
{chr(10).join(styles)}

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    Path(path).write_text(head + "\n".join(ev) + "\n", encoding="utf-8")
    return path
