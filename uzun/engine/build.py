"""Epizodni to'liq yig'ish: ovoz → sinxron → kadrlar → montaj → grafika → musiqa → uzun video + 3 short + muqova + meta.

  python uzun/engine/build.py <seriya> <ovoz_fayli> [--only long|shorts] [--jobs 3]
Natija: uzun/build/<seriya>/  long.mp4 long.jpg long.md long.srt  s1.mp4 s1.md ...
"""
import argparse, json, math, os, random, re, shutil, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import cv2, numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from util import UZUN, FPS, ENC, ff, probe, load_ep, ensure_fonts   # noqa: E402
import align, gfx, mapviz, music, stock                              # noqa: E402

LONG_TAIL = 9.0          # yakuniy kartochka (YouTube end screen uchun ≥ 5 s)
WEEK = ["dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba", "yakshanba"]


# ------------------------------------------------------------------ kadr rejasi
def plan_shots(ep, tl, use=None, offset=0.0, total=None, tail=0.0):
    """Har bo'lim vaqtini kadrlarga bo'ladi. Qaytaradi: [(t0, dur, shot, sec_id)]."""
    secs = [s for s in tl["sections"] if use is None or s["id"] in use]
    src = {s["id"]: s for s in ep["sections"]}
    out = []
    for i, s in enumerate(secs):
        a = (0.0 if i == 0 else s["start"] - offset)
        b = (secs[i + 1]["start"] - offset) if i + 1 < len(secs) else (total if total else s["end"] - offset + tail)
        shots = [x for x in src[s["id"]].get("shots", []) if use is None or x.get("t") != "end"]
        if use is not None:
            shots = [x for x in shots if not (x.get("t") == "map" and x.get("mode") == "routes" and not x.get("short", True))] or shots
        if not shots:
            shots = [{"t": "stock", "q": "ocean ship aerial"}]
        span = b - a
        ends = [x for x in shots if x.get("t") == "end"]
        body = [x for x in shots if x.get("t") != "end"]
        end_d = 0.0
        if ends and use is None:
            end_d = min(span - 2.0, tail + 3.0)
        k = max(1, min(len(body), int((span - end_d) // 2.2)))
        body = body[:k]
        d = (span - end_d) / len(body)
        for j, x in enumerate(body):
            out.append((a + j * d, d, x, s["id"]))
        if end_d > 0:
            out.append((b - end_d, end_d, ends[0], s["id"]))
    return out


# ------------------------------------------------------------------ bitta kadrni chizish
def render_stock_video(path, dur, W, H, out, seed):
    info = probe(path)
    sd = info["dur"] or dur
    rnd = random.Random(seed)
    speed = 1.0
    if sd < dur:
        speed = min(1.7, dur / max(0.5, sd))           # qisqa klip — sekinlashtirish (slow-motion hissi)
    off = 0 if sd * (1 / speed) <= dur + 0.2 else rnd.uniform(0.1, max(0.1, sd - dur / speed - 0.1))
    zx = 1.10
    pan = rnd.choice(["l", "r", "c"])
    xexpr = {"l": f"(iw-ow)*t/{dur:.3f}", "r": f"(iw-ow)*(1-t/{dur:.3f})", "c": "(iw-ow)/2"}[pan]
    vf = (f"setpts={speed:.4f}*PTS,fps={FPS},scale={int(W * zx)}:{int(H * zx)}:force_original_aspect_ratio=increase:flags=lanczos,"
          f"crop={W}:{H}:x='{xexpr}':y='(ih-oh)/2',eq=contrast=1.05:saturation=1.08,"
          f"fade=t=in:st=0:d=0.12")
    part = Path(out).with_name(Path(out).stem + ".part.mp4")
    ff("-ss", f"{off:.2f}", "-stream_loop", "-1", "-i", path, "-t", f"{dur:.3f}", "-vf", vf, *ENC, part)
    part.rename(out)


def render_photo(path, dur, W, H, out, seed):
    """Ken Burns: sekin yaqinlashish + siljish (cv2.warpAffine, sub-piksel silliq)."""
    img = cv2.imread(str(path))
    if img is None:
        raise RuntimeError("rasm o'qilmadi")
    h, w = img.shape[:2]
    s0 = max(W / w, H / h) * 1.02
    if s0 > 1.0:                      # kichik rasm — avval kattalashtirib olamiz
        img = cv2.resize(img, (int(w * s0 * 1.15), int(h * s0 * 1.15)), interpolation=cv2.INTER_CUBIC)
        h, w = img.shape[:2]; s0 = max(W / w, H / h) * 1.02
    img = cv2.convertScaleAbs(img, alpha=1.04, beta=-2)
    rnd = random.Random(seed)
    z1 = rnd.uniform(1.08, 1.16)
    dx, dy = rnd.uniform(-0.04, 0.04), rnd.uniform(-0.03, 0.03)
    n = int(round(dur * FPS))
    import subprocess
    part = Path(out).with_name(Path(out).stem + ".part.mp4")
    p = subprocess.Popen(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", *ENC, str(part)], stdin=subprocess.PIPE)
    for i in range(n):
        k = mapviz.ease_io(i / max(1, n - 1))
        s = s0 * (1 + (z1 - 1) * k)
        cx, cy = w / 2 + dx * w * k, h / 2 + dy * h * k
        M = np.float32([[s, 0, W / 2 - cx * s], [0, s, H / 2 - cy * s]])
        f = cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        if i < 4:
            f = cv2.convertScaleAbs(f, alpha=(i + 1) / 5)
        p.stdin.write(f.tobytes())
    p.stdin.close()
    if p.wait():
        raise RuntimeError("ffmpeg")
    part.rename(out)


def render_shot(job):
    """Pool ishchisi. job: (idx, dur, shot, W, H, outdir, media, ep_light)."""
    idx, dur, shot, W, H, outdir, media, epl = job
    out = Path(outdir) / f"{idx:03d}.mp4"
    if out.exists():
        return str(out)
    t = shot.get("t")
    try:
        if t == "map":
            mapviz.render(shot, dur, W, H, out)
        elif t == "chart":
            gfx.chart(shot, dur, W, H, out)
        elif t == "end":
            gfx.endcard(epl, dur, W, H, out)
        elif media and media["kind"] == "video":
            render_stock_video(media["path"], dur, W, H, out, idx)
        elif media:
            render_photo(media["path"], dur, W, H, out, idx)
        else:
            raise RuntimeError("kadr topilmadi")
    except Exception as ex:
        print(f"  ⚠ kadr {idx} ({t} {shot.get('q', '')}): {ex} → zaxira xarita")
        mapviz.render({"mode": "zoom", "to": [32.4, 30.5], "s0": 2, "s1": 3}, dur, W, H, out)
    return str(out)


def fetch_media(plan, portrait, used):
    """Stok kadrlarni ketma-ket yuklaydi (API cheklovlari uchun), topilmasa — oldingilardan biri."""
    media, credits, pool = [], [], []
    for t0, d, shot, sid in plan:
        m = None
        if shot.get("t") == "stock":
            m = stock.find(shot["q"], portrait, used, need_dur=d)
            if not m and shot.get("q2"):
                m = stock.find(shot["q2"], portrait, used, need_dur=d)
            if not m:
                generic = ["cargo ship ocean", "container ship aerial", "sea waves aerial", "port cranes", "ship sailing sea"]
                for g in generic:
                    m = stock.find(g, portrait, used, need_dur=d)
                    if m:
                        break
            if not m and pool:
                m = random.Random(len(media)).choice(pool)
            if m:
                pool.append(m)
                if m["credit"] not in credits:
                    credits.append(m["credit"])
            print(f"  kadr: {shot['q'][:38]:38} → {(m or {}).get('id', '—')}")
        media.append(m)
    return media, credits


def render_all(plan, media, W, H, outdir, epl, jobs):
    outdir.mkdir(parents=True, exist_ok=True)
    js = [(i, d, s, W, H, str(outdir), m, epl) for i, ((t0, d, s, sid), m) in enumerate(zip(plan, media))]
    # og'ir xarita kadrlari birinchi — parallel yaxshiroq taqsimlanadi
    order = sorted(js, key=lambda j: -(j[1] * (3 if j[2].get("t") in ("map", "end", "chart") else 1)))
    with ProcessPoolExecutor(jobs) as ex:
        list(ex.map(render_shot, order))
    lst = outdir / "list.txt"
    lst.write_text("".join(f"file '{outdir / f'{i:03d}.mp4'}'\n" for i in range(len(js))))
    joined = outdir / "joined.mp4"
    ff("-f", "concat", "-safe", 0, "-i", lst, "-c", "copy", joined)
    return joined


# ------------------------------------------------------------------ yakuniy montaj
def composite(video, audio, ass_path, W, H, dur, out, overlays):
    """overlays: [(png, x, y, t0, t1, slide)] — slide=True: chapdan sirpanib kiradi."""
    ins = ["-i", video, "-i", audio]
    fc, last = [], "[0:v]"
    for k, (png, x, y, a, b, slide) in enumerate(overlays):
        ins += ["-loop", "1", "-i", png]
        src = f"[{k + 2}:v]"
        if b < 1e8:
            fc.append(f"{src}format=rgba,fade=t=in:st={a:.2f}:d=0.35:alpha=1,fade=t=out:st={b - 0.45:.2f}:d=0.45:alpha=1[o{k}]")
            src = f"[o{k}]"
        xx = f"if(lt(t,{a:.2f}+0.45),{x}-120*(1-(t-{a:.2f})/0.45),{x})" if slide else str(x)
        fc.append(f"{last}{src}overlay=x='{xx}':y={y}:enable='between(t,{a:.2f},{b:.2f})':shortest=1[v{k}]")
        last = f"[v{k}]"
    fc.append(f"{last}ass={ass_path}:fontsdir={UZUN / 'assets' / 'fonts'},format=yuv420p[vo]")
    part = Path(out).with_name(Path(out).stem + ".part.mp4")
    ff(*ins, "-filter_complex", ";".join(fc), "-map", "[vo]", "-map", "1:a", "-t", f"{dur:.2f}",
       "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", FPS, "-pix_fmt", "yuv420p",
       "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", part)
    part.rename(out)


def progress_overlay(png, W, H, dur):
    return (png, f"-w+w*t/{dur:.2f}", H - 6, 0.0, 1e9, False)


def thumbnail(ep, frame_src, out, W=1280, H=720):
    """Muqova: kadr + katta sariq/oq yozuv + GEOILM."""
    ensure_fonts()
    import cairocffi as cairo
    img = cv2.resize(frame_src, (W, H))
    img = cv2.convertScaleAbs(img, alpha=0.85, beta=-10)
    grad = np.tile(np.linspace(1, 0.35, W, dtype=np.float32)[None, :, None], (H, 1, 3))
    img = (img * grad[:, ::-1] if False else img * np.clip(1.2 - grad * 0.6, 0.4, 1)).astype(np.uint8)
    ov = mapviz.Overlay(W, H)
    words = (ep.get("thumb_text") or ep["hook_text"]).upper().split()
    lines, cur = [], ""
    for w in words:
        if len(cur) + len(w) > 12 and cur:
            lines.append(cur); cur = w
        else:
            cur = (cur + " " + w).strip()
    lines.append(cur)
    cr = ov.cr
    cr.select_font_face("Anton"); size = 118 if len(lines) <= 3 else 96
    for i, ln in enumerate(lines[:4]):
        cr.set_font_size(size)
        y = 120 + i * size * 1.02
        col = (1, 0.84, 0.21) if i == len(lines[:4]) - 1 else (1, 1, 1)
        for dx, dy, c in ((5, 6, (0, 0, 0)), (0, 0, col)):
            cr.move_to(56 + dx, y + size * 0.8 + dy); cr.set_source_rgb(*c); cr.show_text(ln)
    img = ov.composite(img)
    lg = cv2.imread(str(UZUN.parent / "brand" / "logo_A_nom_oq.png"), cv2.IMREAD_UNCHANGED)
    if lg is not None and lg.shape[2] == 4:
        lw = 230; lg = cv2.resize(lg, (lw, int(lg.shape[0] * lw / lg.shape[1])))
        y0, x0 = H - lg.shape[0] - 28, W - lw - 28
        a = lg[:, :, 3:4] / 255.0
        img[y0:y0 + lg.shape[0], x0:x0 + lw] = (img[y0:y0 + lg.shape[0], x0:x0 + lw] * (1 - a) + lg[:, :, :3] * a).astype(np.uint8)
    cv2.imwrite(str(out), img, [cv2.IMWRITE_JPEG_QUALITY, 92])


def meta_md(ep, tl, kind, out, credits, short=None):
    m = ep.get("meta", {})
    L = [f"# {ep['series']} · {kind}", "", "## Sarlavha variantlari"]
    titles = [short["title"]] if short else m.get("titles", [])
    L += [f"{i + 1}. {t}" for i, t in enumerate(titles)]
    desc = m.get("description", "")
    if not short:
        ch, src = [], {s["id"]: s for s in ep["sections"]}
        ch.append("0:00 Kirish")
        for s in tl["sections"]:
            c = src[s["id"]].get("chapter")
            if c:
                t = s["start"]; ch.append(f"{int(t // 60)}:{int(t % 60):02d} {c}")
        desc += "\n\nBo'limlar:\n" + "\n".join(ch)
        if m.get("sources"):
            desc += "\n\nManbalar:\n" + "\n".join(f"• {u}" for u in m["sources"])
    else:
        desc = f"{short['title']}\n\nTo'liq video — Geoilm kanalida. 🎮 Bepul o'yinlar: https://t.me/gamebozorbot"
    if credits:
        desc += "\n\nKadrlar: " + "; ".join(credits[:25])
    desc += "\nXarita: NASA Blue Marble; Sentinel-2 cloudless 2016 by EOX IT Services GmbH (CC BY 4.0). Musiqa: Geoilm (original)."
    tags = m.get("tags", [])
    L += ["", "## Tavsif", desc.strip(), "", "## Teglar", ", ".join(tags), "", "## Pinned comment", m.get("pinned_comment", "")]
    Path(out).write_text("\n".join(L) + "\n", encoding="utf-8")


# ------------------------------------------------------------------ asosiy
def build(series, voice, only=None, jobs=3):
    ensure_fonts()
    ep = load_ep(series)
    nxt_day = ""
    try:
        import datetime as dt
        d = dt.date.fromisoformat(series[:10])
        nd = d + dt.timedelta(days=4 if d.weekday() == 5 else 3)
        nxt_day = f"{WEEK[nd.weekday()]} · 21:00"
    except Exception:
        pass
    epl = {"next": ep.get("next", ""), "next_day": ep.get("next_day", nxt_day)}
    B = UZUN / "build" / series
    B.mkdir(parents=True, exist_ok=True)
    wav = B / "voice.wav"
    t_0 = time.time()
    print("1) ovoz tozalanmoqda"); align.clean(voice, wav)
    print("2) ssenariy bilan sinxronlash")
    tlp = B / "timeline.json"
    tl = json.loads(tlp.read_text()) if tlp.exists() and only else align.timeline(ep, wav, tlp)
    align.srt(tl, B / "long.srt")
    used = set()
    chapters = [s for s, e in zip(tl["sections"], ep["sections"]) if e.get("chapter") or s is tl["sections"][0]]

    if only in (None, "long"):
        W, H = 1920, 1080
        total = tl["duration"] + LONG_TAIL
        plan = plan_shots(ep, tl, total=total, tail=LONG_TAIL)
        print(f"3) uzun video: {len(plan)} kadr, {total:.0f} s")
        media, credits = fetch_media(plan, False, used)
        joined = render_all(plan, media, W, H, B / "shots_long", epl, jobs)
        print("4) musiqa va miks")
        G = {"format": "long", "mood": ep.get("mood", "tension"),
             "score_tl": {"duration": tl["duration"], "sections": [{"start": s["start"], "end": s["end"]} for s in chapters]}}
        mix = music.mix(G, tl, wav, B / "mix_long.wav", B, tail=LONG_TAIL)
        print("5) grafika va yakuniy kodlash")
        ov = B / "ov"; ov.mkdir(exist_ok=True)
        lg = gfx.logo(ov / "logo.png", W)
        bar = gfx.bar(ov / "bar.png", W)
        pl = gfx.pill(ov / "like.png", "like", "YOQDIMI? LIKE BOSING", "Bu bizga yangi qismlar uchun kuch beradi")
        ps = gfx.pill(ov / "sub.png", "bell", "OBUNA BO'LING", "Har chorshanba va shanba 21:00")
        pc = gfx.pill(ov / "com.png", "comment", "FIKRINGIZNI YOZING", "Eng qiziq izohlarga javob beramiz")
        secs = {s["id"]: s for s in tl["sections"]}
        srcs = {s["id"]: s for s in ep["sections"]}
        ctas = [(pl, total * 0.22)]
        for sid, e in srcs.items():
            if e.get("cta") == "subscribe":
                ctas.append((ps, secs[sid]["start"] + 0.5))
            elif e.get("cta") == "comment":
                ctas.append((pc, secs[sid]["start"] + 3.0))
        if len(ctas) < 3:
            ctas += [(ps, total * 0.5), (pc, total * 0.8)][: 3 - len(ctas)]
        overlays = [progress_overlay(str(bar), W, H, total), (str(lg), W - 40 - cv2.imread(str(lg), -1).shape[1], 34, 0.0, total - LONG_TAIL + 0.5, False)]
        overlays += [(str(p), 48, H - 150, a, a + 5.0, True) for p, a in ctas]
        ap = gfx.ass(ep, tl, W, H, B / "long.ass")
        composite(joined, mix, ap, W, H, total, B / "long.mp4", overlays)
        # muqova — 'star' bo'limidagi birinchi stok kadrdan
        fr = None
        first = tl["sections"][0]["id"]
        for (t0, d, s, sid), m in zip(plan, media):
            if m and sid == first:
                cap = cv2.VideoCapture(str(B / "shots_long" / f"{plan.index((t0, d, s, sid)):03d}.mp4"))
                cap.set(cv2.CAP_PROP_POS_FRAMES, int(d * FPS * 0.5)); ok, fr = cap.read()
                if ok:
                    break
        if fr is None:
            cap = cv2.VideoCapture(str(B / "long.mp4")); cap.set(cv2.CAP_PROP_POS_FRAMES, 60); _, fr = cap.read()
        thumbnail(ep, fr, B / "long.jpg")
        meta_md(ep, tl, "long", B / "long.md", credits)
        print(f"   ✓ long.mp4 {probe(B / 'long.mp4')}  ({(time.time() - t_0) / 60:.1f} daq)")

    if only in (None, "shorts"):
        W, H = 1080, 1920
        ov = B / "ov"; ov.mkdir(exist_ok=True)
        lg = gfx.logo(ov / "logo_v.png", W)
        gb = gfx.gamebozor_banner(ov / "gamebozor.png", W)
        gbw = cv2.imread(str(gb), -1).shape[1]
        for sh in ep.get("shorts", []):
            secs = [s for s in tl["sections"] if s["id"] in sh["sections"]]
            off = secs[0]["start"] - 0.35
            body = secs[-1]["end"] - off
            total = body + 2.2
            print(f"6) short {sh['id']}: {total:.1f} s")
            stl = {"duration": body, "sections": [{**s, "start": s["start"] - off, "end": s["end"] - off,
                                                   "words": [{**w, "s": w["s"] - off, "e": w["e"] - off} for w in s["words"]]} for s in secs]}
            plan = plan_shots(ep, stl, use=sh["sections"], total=total)
            media, credits = fetch_media(plan, True, used)
            joined = render_all(plan, media, W, H, B / f"shots_{sh['id']}", epl, jobs)
            narr = B / f"{sh['id']}_voice.wav"
            ff("-ss", f"{off:.3f}", "-t", f"{body:.3f}", "-i", wav, "-af", "afade=t=in:d=0.05,afade=t=out:st=%.2f:d=0.25" % (body - 0.25), narr)
            G = {"format": "short", "mood": ep.get("mood", "tension")}
            mix = music.mix(G, stl, narr, B / f"{sh['id']}_mix.wav", B, tail=2.2)
            ap = gfx.ass(ep, tl, W, H, B / f"{sh['id']}.ass", short=sh)
            overlays = [(str(lg), W - 36 - cv2.imread(str(lg), -1).shape[1], int(H * 0.115), 0.0, 1e9, False),
                        (str(gb), (W - gbw) // 2, int(H * 0.735), 1.2, 1e9, False)]
            composite(joined, mix, ap, W, H, total, B / f"{sh['id']}.mp4", overlays)
            meta_md(ep, tl, sh["id"], B / f"{sh['id']}.md", credits, short=sh)
            print(f"   ✓ {sh['id']}.mp4 {probe(B / (sh['id'] + '.mp4'))}")
    print(f"TAYYOR: {B}  ({(time.time() - t_0) / 60:.1f} daq)")
    return B


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("series"); ap.add_argument("voice")
    ap.add_argument("--only", choices=["long", "shorts"]); ap.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2) - 1))
    a = ap.parse_args()
    build(a.series, a.voice, a.only, a.jobs)
