"""Hormuz uslubidagi montaj (globus dvigateli). Hozircha: Shorts.

  python build_v2.py <seriya> <tayyor_ovoz.wav> --short s1
Ovoz — voice_pro.py chiqishi (to'liq matn + oxirida Shorts hook gaplari).
"""
import argparse, json, re, sys
from pathlib import Path
import cv2
sys.path.insert(0, str(Path(__file__).resolve().parent))
from util import UZUN, FPS, ff, probe, load_ep, ensure_fonts   # noqa: E402
import align, globe, gfx, music, voice_pro                     # noqa: E402

LAKE_SHIPS = [(32.335, 30.365), (32.345, 30.352), (32.36, 30.371), (32.372, 30.345), (32.385, 30.36), (32.395, 30.338), (32.405, 30.352),
              (32.35, 30.33), (32.366, 30.322), (32.38, 30.33), (32.41, 30.325), (32.42, 30.34), (32.34, 30.342), (32.39, 30.315)]

# Shorts sahnalari: "from" — shu so'zdan boshlanadi (ssenariy matnidagi so'z), oldingisi shu yerda tugaydi
SHORTS = {
    "s1": {
        "patches": [(31.6, 35.2, 27.6, 31.6, 9), (32.15, 32.65, 30.2, 30.6, 12), (32.1, 32.7, 29.85, 31.35, 11)],
        "kicker": "SUVAYSH · 1967",
        "scenes": [
            {"sec": "h1", "from": None, "shot": {"t": "globe", "sepia": True, "from": {"lon": 31.5, "lat": 24.0, "alt": 1.1, "tilt": 25},
                                                  "to": {"lon": 32.4, "lat": 29.2, "alt": 0.16, "tilt": 42}, "pins": [[32.38, 30.34]]}},
            {"sec": "c11", "from": "5-iyun", "shot": {"t": "globe", "sepia": True, "from": {"lon": 33.6, "lat": 28.4, "alt": 0.42, "tilt": 30},
                                                       "to": {"lon": 33.2, "lat": 29.2, "alt": 0.30, "tilt": 36},
                                                       "arrows": [{"pts": [[34.4, 31.3], [33.6, 31.15], [32.4, 30.95]], "t": [0.05, 0.6], "label": "ISROIL"},
                                                                  {"pts": [[34.5, 30.6], [33.7, 30.45], [32.65, 30.4]], "t": [0.12, 0.7]},
                                                                  {"pts": [[34.9, 29.9], [33.9, 29.6], [32.75, 29.95]], "t": [0.2, 0.8]},
                                                                  {"pts": [[34.95, 29.5], [34.6, 28.6], [34.33, 27.9]], "t": [0.25, 0.85]}],
                                                       "labels": [["Sinay", 33.8, 29.4, "l"]],
                                                       "number": {"big": "6", "unit": "kun", "sub": "butun Sinay egallandi", "at": "Olti", "y": 0.20, "dur": 3.0}}},
            {"sec": "c11", "from": "Suvaysh", "shot": {"t": "globe", "sepia": True, "from": {"lon": 32.36, "lat": 30.25, "alt": 0.06, "tilt": 40},
                                                        "to": {"lon": 32.38, "lat": 30.45, "alt": 0.045, "tilt": 44},
                                                        "routes": [{"pts": "canal", "color": "red", "draw": [0.0, 0.5]}],
                                                        "labels": [["Front chizig'i", 32.31, 30.9, "r"]]}},
            {"sec": "c11", "from": "Kanal", "shot": {"t": "globe", "sepia": True, "from": {"lon": 32.37, "lat": 30.27, "alt": 0.022, "tilt": 38},
                                                      "to": {"lon": 32.375, "lat": 30.3, "alt": 0.013, "tilt": 42}, "pins": LAKE_SHIPS,
                                                      "labels": [["Katta Achchiq ko'l", 32.38, 30.39, "r"]],
                                                      "number": {"big": "14", "unit": "kema", "sub": "ko'l o'rtasida qamalib qoldi", "at": "14", "y": 0.25, "dur": 3.2}}},
            {"sec": "c11", "from": "Ular", "shot": {"t": "globe", "sepia": True, "from": {"lon": 32.375, "lat": 30.3, "alt": 0.013, "tilt": 42},
                                                     "to": {"lon": 32.375, "lat": 30.31, "alt": 0.03, "tilt": 30}, "pins": LAKE_SHIPS,
                                                     "number": {"big": "8", "unit": "yil", "sub": "1967 — 1975", "at": "Sakkiz", "y": 0.27, "dur": 3.5}}},
            {"sec": "c11", "from": "Kemalarni", "shot": {"t": "photo", "commons": "Category:Yellow Fleet", "cap": "\"Sariq flot\" · Katta Achchiq ko'l",
                                                          "bg": {"lon": 32.4, "lat": 30.3, "alt": 0.5, "tilt": 20}}},
        ],
    },
}


def word_index(words, token, start=0):
    if token is None:
        return 0
    key = align.norm(token)
    for i in range(start, len(words)):
        if align.norm(words[i]["w"]).startswith(key[:6]):
            return i
    return None


def ass_short(words_tl, W, H, hook, kicker, end_text, path, dur):
    """Karaoke subtitr (Lora, aytilayotgan so'z to'q sariq) + hook + yakun yozuvi."""
    u = W / 1080
    OR, WH = "&H002078F2", "&H00F0EBE4"
    st = [f"Style: Cap,Lora,{round(84 * u)},{WH},{WH},&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,{round(5 * u)},{round(2 * u)},5,50,50,0,1",
          f"Style: Hook,Lora,{round(96 * u)},{WH},{WH},&H00000000,&HA0000000,-1,0,0,0,100,100,0,0,1,{round(6 * u)},{round(3 * u)},5,60,60,0,1",
          f"Style: Kick,Inter,{round(26 * u)},&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,7,0,1,{round(2 * u)},0,7,0,0,0,1",
          f"Style: End,Lora,{round(80 * u)},{WH},{WH},&H00000000,&HA0000000,-1,0,0,0,100,100,0,0,1,{round(5 * u)},{round(2 * u)},5,60,60,0,1"]
    ts = lambda t: f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"
    ev = []
    add = lambda a, b, s, txt, l=1: ev.append(f"Dialogue: {l},{ts(max(0, a))},{ts(b)},{s},,0,0,0,,{txt}") if b > a else None
    pages, cur = [], []
    for w in words_tl:
        cur.append(w)
        if len(cur) >= 3 or len(" ".join(x["w"] for x in cur)) >= 16 or re.search(r"[.!?;:,—]$", w["w"]):
            pages.append(cur); cur = []
    if cur:
        pages.append(cur)
    y = round(H * 0.64)
    for pi, pg in enumerate(pages):
        pend = pages[pi + 1][0]["s"] if pi + 1 < len(pages) else pg[-1]["e"] + 0.4
        for wi, w in enumerate(pg):
            b = pg[wi + 1]["s"] if wi + 1 < len(pg) else pend
            parts = [(f"{{\\c{OR}}}" + x["w"].upper().rstrip(",;") + f"{{\\c{WH}}}") if j == wi else x["w"].upper().rstrip(",;") for j, x in enumerate(pg)]
            pop = "\\fscx92\\fscy92\\t(0,80,\\fscx100\\fscy100)" if wi == 0 else ""
            add(w["s"], b, "Cap", f"{{\\pos({W // 2},{y}){pop}}}" + " ".join(parts), 2)
    add(0, 3.0, "Hook", f"{{\\pos({W // 2},{round(H * 0.23)})\\fad(150,250)}}" + hook.replace("\n", "\\N"), 5)
    add(0, dur, "Kick", f"{{\\pos({round(60 * u)},{round(H * 0.075)})}}" + kicker, 3)
    add(dur - 2.2, dur, "End", f"{{\\pos({W // 2},{round(H * 0.40)})\\fad(250,0)}}" + end_text.upper(), 5)
    head = (f"[Script Info]\nScriptType: v4.00+\nPlayResX: {W}\nPlayResY: {H}\nWrapStyle: 0\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\n"
            "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, "
            "ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n" + "\n".join(st) +
            "\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
    Path(path).write_text(head + "\n".join(ev) + "\n", encoding="utf-8")


def fetch_commons(spec, dst):
    """Commons kategoriyasidan birinchi mos rasm (PD / CC0 / CC BY / CC BY-SA — kredit bilan)."""
    import requests
    S = requests.Session(); S.headers["User-Agent"] = "GeoilmVideoBot/1.0 (educational; github.com/abduquddus1990/geoilm)"
    try:
        if spec.startswith("Category:"):
            r = S.get("https://commons.wikimedia.org/w/api.php", timeout=40, params={
                "action": "query", "format": "json", "generator": "categorymembers", "gcmtitle": spec, "gcmtype": "file", "gcmlimit": 30,
                "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime", "iiurlwidth": 1600})
        else:
            r = S.get("https://commons.wikimedia.org/w/api.php", timeout=40, params={
                "action": "query", "format": "json", "titles": spec, "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime", "iiurlwidth": 1600})
        pages = sorted(r.json().get("query", {}).get("pages", {}).values(), key=lambda p: p.get("title", ""))
        for pg in pages:
            ii = (pg.get("imageinfo") or [{}])[0]
            if not ii.get("mime", "").startswith("image/") or (ii.get("width") or 0) < 700:
                continue
            em = ii.get("extmetadata", {})
            lic = (em.get("LicenseShortName", {}) or {}).get("value", "")
            if re.search(r"\b(nc|nd)\b|non-?commercial|fair use", lic, re.I):
                continue
            artist = re.sub(r"<[^>]+>", "", (em.get("Artist", {}) or {}).get("value", "")).strip()[:50]
            im = S.get(ii.get("thumburl") or ii["url"], timeout=90)
            if im.ok:
                Path(dst).write_bytes(im.content)
                print("  arxiv surat:", pg["title"], lic)
                return {"title": pg["title"], "license": lic, "artist": artist}
    except Exception as ex:
        print("  arxiv surat olinmadi:", ex)
    return None


def build_short(series, voice, sid):
    ensure_fonts()
    ep = voice_pro.ep_with_hooks(load_ep(series))
    cfg = SHORTS[sid]
    sh = next(s for s in ep["shorts"] if s["id"] == sid)
    B = UZUN / "build" / series
    B.mkdir(parents=True, exist_ok=True)
    tlp = B / "timeline_v2.json"
    tl = json.loads(tlp.read_text()) if tlp.exists() else align.timeline(ep, voice, tlp)
    secs = {s["id"]: s for s in tl["sections"]}
    # short audio: hook + bo'limlar (orasida 0,35 s)
    order = [sh.get("hook_voice")] + sh["sections"] if sh.get("hook_voice") else sh["sections"]
    pieces, words, t = [], [], 0.0
    for k, sec_id in enumerate(order):
        s = secs[sec_id]
        a, b = max(0, s["start"] - 0.08), s["end"] + 0.18
        p = B / f"{sid}_a{k}.wav"
        ff("-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", voice, "-af", "afade=t=in:d=0.02,afade=t=out:st=%.3f:d=0.06" % (b - a - 0.06), p)
        pieces.append(p)
        for w in s["words"]:
            words.append({"w": w["w"], "s": w["s"] - a + t, "e": w["e"] - a + t, "sec": sec_id})
        t += (b - a) + 0.35
    lst = B / f"{sid}_a.txt"
    sil = B / "sil035.wav"
    ff("-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", "0.35", sil)
    lst.write_text("".join(f"file '{p.resolve()}'\nfile '{sil.resolve()}'\n" for p in pieces))
    narr = B / f"{sid}_voice.wav"
    ff("-f", "concat", "-safe", 0, "-i", lst, "-ar", 44100, "-ac", 1, narr)
    body = probe(narr)["dur"]
    total = body + 2.4
    # sahna vaqtlari
    W, H = 1080, 1920
    globe.set_patches(cfg["patches"])
    starts, last = [], {}
    for sc in cfg["scenes"]:
        if sc["from"] is None:
            starts.append(next(w["s"] for w in words if w["sec"] == sc["sec"]) - 0.08 if any(w["sec"] == sc["sec"] for w in words) else 0)
            continue
        sw = [w for w in words if w["sec"] == sc["sec"]]
        i = word_index(sw, sc["from"], last.get(sc["sec"], 0))      # ketma-ket qidiruv: oldingi sahnadan keyin
        if i is not None:
            last[sc["sec"]] = i + 1
        starts.append(sw[i]["s"] - 0.12 if i is not None else starts[-1] + 3)
    starts[0] = 0.0
    out_dir = B / f"v2_{sid}"; out_dir.mkdir(exist_ok=True)
    files = []
    for k, sc in enumerate(cfg["scenes"]):
        a = starts[k]; b = starts[k + 1] if k + 1 < len(starts) else total
        dur = max(0.8, b - a)
        shot = dict(sc["shot"])
        f = out_dir / f"{k:02d}.mp4"
        wa = lambda tok, a=a: next((w["s"] - a for w in words if w["s"] >= a - 0.1 and align.norm(w["w"]).startswith(align.norm(tok)[:6])), 0.5)
        photo = None
        if shot["t"] == "photo":
            pp = out_dir / "photo.jpg"
            meta = fetch_commons(shot["commons"], pp) if not pp.exists() else {"title": "", "license": "", "artist": ""}
            if pp.exists():
                photo = pp
                shot["credit"] = f"Wikimedia Commons · {meta.get('artist') or ''} · {meta.get('license') or ''}".strip(" ·")
            else:
                shot = {"t": "globe", "sepia": True, "from": shot["bg"], "to": dict(shot["bg"], alt=shot["bg"]["alt"] * 0.8), "pins": LAKE_SHIPS}
        if not f.exists():
            print(f"  sahna {k}: {dur:.1f} s")
            globe.render_shot(shot, dur, W, H, f, hud=None, t0=a, words_at=wa, photo_path=photo)
        files.append(f)
    lstv = out_dir / "list.txt"
    lstv.write_text("".join(f"file '{p.resolve()}'\n" for p in files))
    joined = out_dir / "joined.mp4"
    ff("-f", "concat", "-safe", 0, "-i", lstv, "-c", "copy", joined)
    # musiqa (sokin, ovoz ostida pasayadi)
    stl = {"duration": body, "sections": [{"start": 0, "end": body}]}
    mix = music.mix({"format": "short", "mood": "tension"}, stl, narr, B / f"{sid}_mix.wav", B, tail=2.4)
    ap = B / f"{sid}_v2.ass"
    ass_short(words, W, H, sh["hook"], cfg["kicker"], sh.get("end_text", "Geoilm"), ap, total)
    ov = B / "ov"; ov.mkdir(exist_ok=True)
    gb = gfx.gamebozor_banner(ov / "gamebozor.png", W)
    lg = ov / "geoilm_v.png"
    _wordmark(lg, W)
    gbw = cv2.imread(str(gb), -1).shape[1]
    lgw = cv2.imread(str(lg), -1).shape[1]
    out = B / f"{sid}_v2.mp4"
    fc = (f"[0:v][2:v]overlay=x={W - lgw - 60}:y={int(H * 0.066)}[v1];"
          f"[v1][3:v]overlay=x={(W - gbw) // 2}:y={int(H * 0.74)}:enable='gte(t,1.2)'[v2];"
          f"[v2]ass={ap}:fontsdir={UZUN / 'assets' / 'fonts'},format=yuv420p[vo]")
    ff("-i", joined, "-i", mix, "-loop", "1", "-i", lg, "-loop", "1", "-i", gb, "-filter_complex", fc, "-map", "[vo]", "-map", "1:a",
       "-t", f"{total:.2f}", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", FPS, "-pix_fmt", "yuv420p",
       "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out)
    print("TAYYOR:", out, probe(out))
    return out


def _wordmark(path, W):
    """GEO (oq) + ILM (to'q sariq) — etalondagi belgi."""
    import cairocffi as cairo, numpy as np
    u = W / 1080
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, int(220 * u), int(50 * u)); cr = cairo.Context(s)
    cr.select_font_face("Inter", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); cr.set_font_size(30 * u)
    x = 4 * u
    for txt, col in (("GEO", (1, 1, 1)), ("ILM", (0.95, 0.47, 0.20))):
        for ch in txt:
            cr.move_to(x + 1.5 * u, 36 * u + 1.5 * u); cr.set_source_rgba(0, 0, 0, 0.5); cr.show_text(ch)
            cr.move_to(x, 36 * u); cr.set_source_rgb(*col); cr.show_text(ch)
            x += cr.text_extents(ch)[4] + 30 * u * 0.3
    s.flush()
    a = np.ndarray((s.get_height(), s.get_width(), 4), np.uint8, s.get_data(), strides=(s.get_stride(), 4, 1)).copy()
    al = a[:, :, 3:4].astype(np.float32) / 255
    rgb = np.where(al > 0, a[:, :, :3] / np.maximum(al, 1e-3), 0).clip(0, 255).astype(np.uint8)
    cv2.imwrite(str(path), np.dstack([rgb, a[:, :, 3]]))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("series"); ap.add_argument("voice"); ap.add_argument("--short", default="s1")
    a = ap.parse_args()
    build_short(a.series, a.voice, a.short)
