"""GeoIlm: savol tanlash, render, musiqa/ovoz qo'shish.

Formatlar (MODE):
  davlat     — "Bu qaysi davlat?"  (xaritada kontur)
  poytaxt    — "Poytaxti qaysi?"   (davlat ko'rsatiladi, poytaxt ochiladi)
  futbolchi  — "Bu qaysi futbolchi?" (klublar yo'li bo'yicha)
  viloyat    — "Bu qaysi viloyat?" (O'zbekiston viloyatlari)
"""
import json, os, random, subprocess, sys, datetime as dt
from pathlib import Path

ROOT = Path(__file__).parent
GEN = ROOT / "quiz_generator"
DATA = ROOT / "data"
OUT = ROOT / "out"
USED = DATA / "used.json"
REPEAT_DAYS = 14

MODES = {
    "davlat":    {"title": "Bu qaysi davlat?",    "page": "index.html",  "plan": {"oson": 2, "o‘rtacha": 4, "qiyin": 4}},
    "poytaxt":   {"title": "Poytaxti qaysi?",     "page": "index.html",  "plan": {"oson": 2, "o‘rtacha": 4, "qiyin": 4}},
    "futbolchi": {"title": "Bu qaysi futbolchi?", "page": "player.html", "plan": {"oson": 2, "o‘rtacha": 2, "qiyin": 2}},
    "viloyat":   {"title": "Bu qaysi viloyat?",   "page": "index.html",  "plan": {"oson": 3, "o‘rtacha": 4, "qiyin": 3}},
    "globus":    {"title": "Bu qaysi davlat?",    "page": "globe.html",  "plan": {"oson": 2, "o‘rtacha": 4, "qiyin": 4}},
    "futbolchi_globus": {"title": "Bu qaysi futbolchi?", "page": "path.html", "plan": {"oson": 2, "o‘rtacha": 2, "qiyin": 2}},
    "hikoya":    {"title": "", "page": "story.html", "plan": {}},
    "globus_poytaxt": {"title": "Poytaxti qaysi?", "page": "globe.html", "plan": {"oson": 2, "o‘rtacha": 4, "qiyin": 4}},
    "stadion":   {"title": "Qaysi klubning stadioni?", "page": "globe3d.html", "plan": {"oson": 2, "o‘rtacha": 3, "qiyin": 3}},
    "terma":     {"title": "Qaysi klub?", "subtitle": "futbolchilarning bayroqlari bo‘yicha", "page": "player.html", "plan": {"oson": 2, "o‘rtacha": 2, "qiyin": 2}},   # Chempionlar ligasi finallari (2026-12-17)
    "tuman":     {"title": "Bu qaysi tuman?",     "page": "index.html",  "plan": {"qiyin": 8}},
}
# Avtomatik jadval: kuniga 3 ta slot, TOSHKENT vaqti bilan (06:00, 12:00, 19:00). Formatlar navbat bilan
# almashadi, shuning uchun har kuni boshqacha kombinatsiya chiqadi.
SLOT_HOURS_TASHKENT = [6, 12, 19]   # 06:00 / 12:00 / 19:00 Toshkent; cloud_chain.HOURS bilan bir xil
ROTATION = ["globus", "futbolchi", "globus_poytaxt"]  # har kuni: davlat + futbol + poytaxt (viloyat/tuman olib tashlandi, 2026-12-06)

# Futbol sloti har kuni navbatdagi formatda chiqadi (2026-12-06 dan boshlab, 6 kunlik aylana)
FOOTBALL_SEQ = ["terma", "futbolchi"]   # terma = "Qaysi klub?" (bayroqlar); olib tashlangan: stadion (2026-12-06), kimkop, raqam, uzbek (2026-12-17)
FOOTBALL_START = dt.date(2026, 12, 7)


def football_mode(day: dt.date | None = None) -> str:
    day = day or (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=5)).date()
    return FOOTBALL_SEQ[(day - FOOTBALL_START).days % len(FOOTBALL_SEQ)]

STYLE = {  # xarita ko'rinishi: theme = notebook | clean | pastel | chalk
    "theme": os.getenv("GEOILM_THEME", "clean"),
    "globe": os.getenv("GEOILM_GLOBE", "1") == "1",
    "labels": os.getenv("GEOILM_LABELS", "0") == "1",
    "zoom": float(os.getenv("GEOILM_ZOOM", "0.6")),
}


ALIASES = {"davlat": "globus", "poytaxt": "globus_poytaxt"}   # davlat va poytaxt videolari doim aylanuvchi globusda


def slot_mode(slot: int) -> str:
    """Slot uchun bugungi aniq format (futbol sloti -> kunlik futbol formati)."""
    m = mode_for_now(slot); m = ALIASES.get(m, m)
    return football_mode() if m == "futbolchi" else m


def mode_for_now(slot: int | None = None) -> str:
    """Toshkent vaqti (UTC+5) bo'yicha: slot = 0 (06:00), 1 (12:00), 2 (19:00). Bermasa — hozirgi soatga eng yaqini."""
    now = dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=5)
    if slot is None:
        slot = min(range(len(SLOT_HOURS_TASHKENT)), key=lambda i: abs(SLOT_HOURS_TASHKENT[i] - now.hour))
    rot = [m for m in ROTATION if m != "tuman" or (DATA / "uz_districts.geojson").exists()]
    n, base = len(rot), now.date().toordinal() * len(SLOT_HOURS_TASHKENT)
    shift = base // n if n % 3 == 0 else 0   # n 3 ga bo'linsa kombinatsiyalar 2 kunda takrorlanardi
    return rot[(base + shift + slot) % n]


def _players_with_coords() -> dict:
    """Klublariga koordinata bog'langan futbolchilar (kamida 3 ta klub). Manba: Wikidata yoki data/clubs.json."""
    known = {k: v for k, v in _load("clubs.json").items() if not k.startswith("_")}
    out = {}
    for lvl, lst in _players().items():
        for p in lst:
            clubs = []
            for c in p["clubs"]:
                if len(c) >= 5 and c[3] is not None:
                    clubs.append(c[:5])
                elif c[1] in known:
                    clubs.append([c[0], c[1], c[2], known[c[1]][1], known[c[1]][2]])
            if len(clubs) >= 3:
                out.setdefault(lvl, []).append({**p, "clubs": clubs})
    return out


def _players() -> dict:
    """Qo'lda yozilgan players.json + Wikidata'dan olingan players_auto.json (qo'ldagi ustun)."""
    db = {k: v for k, v in _load("players.json").items() if not k.startswith("_")}
    auto = DATA / "players_auto.json"   # Wikidata bazasi klublarni tushirib qoldiradi (masalan, Angliya klublari) — o'chirilgan
    if auto.exists() and os.getenv("GEOILM_PLAYERS_AUTO") == "1":
        known = {p["id"] for lvl in db.values() for p in lvl}
        for lvl, lst in json.loads(auto.read_text(encoding="utf-8")).items():
            if lvl.startswith("_"):
                continue
            db.setdefault(lvl, []).extend(p for p in lst if p["id"] not in known)
    return db


def _load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def _used() -> dict:
    return json.loads(USED.read_text(encoding="utf-8")) if USED.exists() else {}


def _key(mode, item_id):
    return item_id if mode in ("davlat", "globus") else f"{mode}:{item_id}"


DISTRICTS = DATA / "uz_districts.geojson"


def _region_names() -> dict:
    return {iso: name for k, v in _load("regions.json").items() if not k.startswith("_") for iso, name in v}


def pick_district_region(seed=None, region=None) -> str:
    """Tuman formati uchun viloyat: eng uzoq vaqt ishlatilmagani (yoki --region bilan berilgani)."""
    if region:
        return region
    used = _used()
    feats = json.loads(DISTRICTS.read_text(encoding="utf-8"))["features"]
    counts = {}
    for f in feats:
        counts[f["properties"]["region"]] = counts.get(f["properties"]["region"], 0) + 1
    regs = [r for r, n in counts.items() if n >= 5]
    random.Random(seed).shuffle(regs)
    return min(regs, key=lambda r: used.get(f"tuman_region:{r}", "0000-00-00"))


def pick_questions(mode="davlat", seed=None, region=None) -> list[dict]:
    rnd, used, today = random.Random(seed), _used(), dt.date.today()
    if mode == "hikoya":
        done = {k.split(":", 1)[1] for k in used if k.startswith("hikoya:")}
        for f in sorted((DATA / "stories").glob("*.json")):
            st = json.loads(f.read_text(encoding="utf-8"))
            if st["id"] not in done:
                return [{"id": st["id"], "story": st, "level": "-", "name": st["title"]}]
        raise SystemExit("HIKOYALAR_TUGADI: data/stories/ dagi barcha hikoyalar chiqarilgan — yangi ssenariy qo'shing.")
    if mode == "tuman":
        if not DISTRICTS.exists():
            raise SystemExit("Tumanlar ma'lumoti yo'q. Avval:  python tools/fetch_districts.py")
        reg = pick_district_region(seed, region)
        feats = [f for f in json.loads(DISTRICTS.read_text(encoding="utf-8"))["features"] if f["properties"]["region"] == reg]
        pool = [{"id": f["properties"]["id"], "a2": "UZ", "name": f["properties"]["name"], "level": "qiyin", "region": reg} for f in feats]
        pool.sort(key=lambda c: used.get(_key(mode, c["id"]), "0000-00-00"))
        return rnd.sample(pool[:max(8, len(pool) // 2 + 4)], min(8, len(pool)))
    if mode in ("davlat", "globus"):
        db = {k: [{"id": c[0], "a2": c[1], "name": c[2]} for c in v] for k, v in _load("countries.json").items()}
    elif mode in ("poytaxt", "globus_poytaxt"):
        db ={k: [{"id": c[0], "a2": c[1], "name": c[2], "cap": c[3], "lat": c[4], "lon": c[5]} for c in v]
              for k, v in _load("capitals.json").items()}
    elif mode in ("stadion", "terma"):
        f = {"stadion": "stadiums.json"}.get(mode, f"{mode}.json")
        db = {k: v for k, v in _load(f).items() if not k.startswith("_")}
    elif mode == "viloyat":
        db = {k: [{"id": c[0], "a2": "UZ", "name": c[1]} for c in v]
              for k, v in _load("regions.json").items() if not k.startswith("_")}
    elif mode == "futbolchi_globus":
        db = _players_with_coords()
    else:
        db = _players()
    items = []
    for level, count in MODES[mode]["plan"].items():
        pool = db[level]
        fresh = [c for c in pool if _key(mode, c["id"]) not in used
                 or (today - dt.date.fromisoformat(used[_key(mode, c["id"])])).days >= REPEAT_DAYS]
        if len(fresh) < count:
            fresh = sorted(pool, key=lambda c: used.get(_key(mode, c["id"]), "0000-00-00"))[:max(count, len(pool))]
        if mode == "terma":   # bitta videoda bir klub ikki marta chiqmasin (masalan, ikki xil yilgi Real Madrid)
            taken, picked = {i["name"] for i in items}, []
            for c in rnd.sample(fresh, len(fresh)):
                if len(picked) < count and c["name"] not in taken:
                    picked.append(c); taken.add(c["name"])
            fresh, count = picked or fresh, len(picked) or count
        for c in rnd.sample(fresh, min(count, len(fresh))):
            items.append({**c, "level": level})
    return items


def mark_used(mode: str, items: list[dict]) -> None:
    used = _used()
    if mode == "hikoya":
        used[f"hikoya:{items[0]['id']}"] = dt.date.today().isoformat()
        USED.write_text(json.dumps(used, ensure_ascii=False, indent=1), encoding="utf-8")
        return
    if mode == "tuman" and items:
        used[f"tuman_region:{items[0]['region']}"] = dt.date.today().isoformat()
    for it in items:
        used[_key(mode, it["id"])] = dt.date.today().isoformat()
    USED.write_text(json.dumps(used, ensure_ascii=False, indent=1), encoding="utf-8")


def _run(cmd):
    print("$", " ".join(map(str, cmd)))
    subprocess.run(list(map(str, cmd)), check=True)


def _names() -> dict:
    return {c[0]: c[2] for lvl in _load("countries.json").values() for c in lvl}


def build_story_video(st: dict) -> Path:
    OUT.mkdir(exist_ok=True)
    stamp = dt.datetime.now().strftime("%Y%m%d_%H%M")
    (GEN / "quiz.js").write_text("window.QUIZ=" + json.dumps({"story": st}, ensure_ascii=False) + ";", encoding="utf-8")
    silent, events, sfx = OUT / "silent.mp4", OUT / "events.json", OUT / "sfx.wav"
    _run(["node", GEN / "render.js", silent, events, "story.html"])
    sys.path.insert(0, str(GEN))
    from sfx import build_story
    from music import generate as gen_music
    duration = build_story(str(events), str(sfx))
    track = OUT / "music.wav"
    gen_music("geo", duration + 1, str(track), random.randrange(10**6))
    final = OUT / f"geoilm_hikoya_{st['id']}_{stamp}.mp4"
    filt = (f"[2:a]volume=0.32,afade=t=in:d=1,afade=t=out:st={max(0, duration - 2):.2f}:d=2[m];"
            f"[1:a][m]amix=inputs=2:duration=first:normalize=0[a]")
    _run(["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", sfx, "-i", track, "-filter_complex", filt,
          "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", f"{duration:.2f}",
          "-movflags", "+faststart", final])
    for p in (silent, sfx, track):
        Path(p).unlink(missing_ok=True)
    return final


# Realistik 3D globus (Three.js + Sentinel-2 suratlar). GPU kerak — noutbukda yoqilgan (.env: GEOILM_GLOBE3D=1)
GLOBE3D = os.getenv("GEOILM_GLOBE3D", "0") == "1"
PROMO = os.getenv("GEOILM_PROMO", "@gamebozorbot")   # video ostidagi reklama (bo'sh qiymat = o'chiq)


# Oson bosqichdan keyingi Gamebozor reklamasi (quiz_generator/promo_ad.js). O'chirish: GEOILM_AD=0
AD_ON = (os.getenv("GEOILM_AD") or "1") != "0"
AD_VOICE = [GEN / "voice" / f"reklama_gamebozor.{e}" for e in ("mp3", "wav", "m4a", "ogg")]   # ElevenLabs ovozi shu nom bilan qo'yiladi


def _ad_voice() -> Path | None:
    return next((p for p in AD_VOICE if p.exists()), None)


def _ad_config() -> dict | None:
    """Reklama sozlamasi. Ovoz fayli bo'lsa, reklama uzunligi ovozga moslanadi."""
    if not AD_ON:
        return None
    v = _ad_voice()
    if not v:
        return {}
    d = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(v)]))
    return {"dur": round(d + 0.8, 2)}


def _globe3d_plan(items: list[dict]) -> None:
    """Har savolga kamera rejasi (item["plan"]) va kerak bo'lsa sun'iy yo'ldosh mozaikasi."""
    OUT.mkdir(exist_ok=True)
    fi, fp = OUT / "g3d_items.json", OUT / "g3d_plan.json"
    fi.write_text(json.dumps(items, ensure_ascii=False), encoding="utf-8")
    _run(["node", GEN / "plan.mjs", fi, fp])
    sys.path.insert(0, str(GEN))
    from tiles import mosaic
    (GEN / "tex" / "patch").mkdir(parents=True, exist_ok=True)
    for it, p in zip(items, json.loads(fp.read_text())):
        if p["patch"]:
            f = GEN / "tex" / "patch" / f"{it['id']}_{p['patch']['z']}.jpg"
            if not f.exists():
                mosaic(str(f), p["patch"]["z"], *p["patch"]["b"], p["patch"]["ppd"])
            p["patch"]["file"] = f"tex/patch/{f.name}"
        it["plan"] = p


def _point_plan(items: list[dict], alt: float = 0.9) -> None:
    """Nuqtali savollar (stadion va h.k.): kamera nuqtaga, atrofiga sun'iy yo'ldosh mozaikasi."""
    import math
    sys.path.insert(0, str(GEN))
    from tiles import mosaic
    (GEN / "tex" / "patch").mkdir(parents=True, exist_ok=True)
    for it in items:
        lon, lat = it["lon"], it["lat"]; cos = max(.2, math.cos(math.radians(lat)))
        lh, ah = 11.7 * alt * 2.2 / cos, 20.8 * alt * 1.7
        b = [lon - lh, lon + lh, max(-80, lat - ah * .85), min(80, lat + ah * 1.2)]
        plan = {"c": [lon, lat], "alt": alt, "patch": None}
        if b[0] > -180 and b[1] < 180:
            ppd = min(52 / alt, 4800 / (b[1] - b[0]), 4800 / (b[3] - b[2]))
            z = min(12, max(3, math.ceil(math.log2(ppd * 360 / 256 * cos))))
            f = GEN / "tex" / "patch" / f"pt_{it['id']}_{z}.jpg"
            if not f.exists():
                mosaic(str(f), z, *[round(x, 4) for x in b], round(ppd, 2))
            plan["patch"] = {"b": [round(x, 4) for x in b], "ppd": round(ppd, 2), "z": z, "file": f"tex/patch/{f.name}"}
        it["plan"] = plan


def build_video(mode: str, items: list[dict], handle="@geoilm") -> Path:
    if mode == "hikoya":
        return build_story_video(items[0]["story"])
    OUT.mkdir(exist_ok=True)
    cfg = MODES[mode]
    stamp = dt.datetime.now().strftime("%Y%m%d_%H%M")
    style = dict(STYLE, globe=False, labels=False) if mode in ("viloyat", "tuman") else STYLE
    quiz = {"title": cfg["title"], "handle": handle, "items": items, "style": style, "names": _names(), "promo": PROMO,
            "mode": {"poytaxt": "capital", "globus_poytaxt": "capital", "viloyat": "region", "stadion": "stadium"}.get(mode, mode)}
    ad = _ad_config()
    if ad is not None:
        quiz["ad"] = ad
    if cfg.get("subtitle"):
        quiz["subtitle"] = cfg["subtitle"]
    if mode == "viloyat":
        quiz["regions"] = json.loads((DATA / "uz_regions.geojson").read_text(encoding="utf-8"))
    if mode == "tuman":
        reg = items[0]["region"]
        quiz["mode"] = "district"
        quiz["regions"] = {"type": "FeatureCollection", "features": [
            f for f in json.loads(DISTRICTS.read_text(encoding="utf-8"))["features"] if f["properties"]["region"] == reg]}
        quiz["area"] = next(f for f in json.loads((DATA / "uz_regions.geojson").read_text(encoding="utf-8"))["features"]
                            if f["properties"]["shapeISO"] == reg)
        quiz["subtitle"] = _region_names().get(reg, "")
    page = cfg["page"]
    if mode in ("globus", "globus_poytaxt") and GLOBE3D:
        page = "globe3d.html"
        _globe3d_plan(items)
    if mode == "stadion":
        _point_plan(items)
    (GEN / "quiz.js").write_text("window.QUIZ=" + json.dumps(quiz, ensure_ascii=False) + ";", encoding="utf-8")

    silent, events, sfx = OUT / "silent.mp4", OUT / "events.json", OUT / "sfx.wav"
    _run(["node", GEN / "render.js", silent, events, page])

    # ovoz: 1) voice/<mode>.mp3 — o'zing yozgan savol ovozi; 2) voice/lines/*.wav — Navoiy TTS kutubxonasi
    vtmp = OUT / "vtmp"; vtmp.mkdir(exist_ok=True)

    def to_wav(src, name):
        dst = vtmp / f"{name}.wav"
        _run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-ac", "1", "-ar", "44100", dst])
        return str(dst)

    if os.getenv("GEOILM_TTS", "0") == "1":   # sukut bo'yicha O'CHIQ, yoqish: Variables GEOILM_TTS=1   # bepul Edge TTS: yo'q iboralarni avtomatik o'qitadi
        try:
            import tts_edge
            tts_edge.ensure_for(mode, items)
        except Exception as e:
            print("TTS o'tkazib yuborildi:", e, flush=True)
    lines = GEN / "voice" / "lines"
    title_src = next((GEN / "voice" / f"{mode}.{e}" for e in ("mp3", "m4a", "ogg", "opus", "wav")
                      if (GEN / "voice" / f"{mode}.{e}").exists()), None) or \
        (lines / f"title_{mode}.wav" if (lines / f"title_{mode}.wav").exists() else None)
    voice_wav = to_wav(title_src, "title") if title_src else None
    answers = []
    for i, it in enumerate(items):
        vmode = {"globus": "davlat", "globus_poytaxt": "poytaxt", "futbolchi_globus": "futbolchi"}.get(mode, mode)
        f = lines / f"ans_{vmode}_{it['id']}.wav"
        answers.append(to_wav(f, f"ans{i}") if f.exists() else None)
    outro_wav = to_wav(lines / "outro.wav", "outro") if (lines / "outro.wav").exists() else None
    tts_used = any(answers) or bool(outro_wav) or (title_src is not None and title_src.parent == lines)
    print(f"Ovoz: savol={'bor' if voice_wav else 'yo‘q'}, javoblar={sum(1 for a in answers if a)}/{len(items)}, yakun={'bor' if outro_wav else 'yo‘q'}")
    (OUT / "tts_used.flag").write_text("1" if tts_used else "0")

    sys.path.insert(0, str(GEN))
    from sfx import build as build_sfx
    duration = build_sfx(str(events), str(sfx), voice_wav, answers, outro_wav, to_wav(_ad_voice(), "reklama") if AD_ON and _ad_voice() else None)

    final = OUT / f"geoilm_{mode}_{stamp}.mp4"
    # fon musiqasi: avval music/<mode>/ yoki music/ dagi o'z treklaring, bo'lmasa — original trek generatsiya qilinadi
    own = [p for d in (GEN / "music" / mode, GEN / "music") if d.exists()
           for p in sorted(d.glob("*")) if p.suffix.lower() in {".mp3", ".wav", ".m4a", ".ogg"}]
    if own:
        track, vol = random.choice(own), 0.14
        print("Musiqa (o'zingniki):", track.name)
    else:
        from music import generate as gen_music
        track, vol = OUT / "music.wav", 0.20
        gen_music("sport" if mode == "futbolchi" else "geo", duration + 1, str(track), random.randrange(10**6))
        print("Musiqa: original generatsiya")
    ad = json.loads(events.read_text(encoding="utf-8")).get("ad")   # reklamaning o'z kuyi bor — fon musiqasi shu payt pasayadi
    duck = f",volume=0.12:enable='between(t,{ad['t']:.2f},{ad['t'] + ad['d']:.2f})'" if ad else ""
    filt = (f"[2:a]volume={vol}{duck},afade=t=in:d=1,afade=t=out:st={max(0, duration - 2):.2f}:d=2[m];"
            f"[1:a][m]amix=inputs=2:duration=first:normalize=0[a]")
    _run(["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", sfx, "-stream_loop", "-1", "-i", track,
          "-filter_complex", filt, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
          "-t", f"{duration:.2f}", "-movflags", "+faststart", final])
    if not own:
        Path(track).unlink(missing_ok=True)
    import shutil
    shutil.rmtree(vtmp, ignore_errors=True)
    for p in (silent, sfx):
        Path(p).unlink(missing_ok=True)
    return final


def _fit_tags(candidates: list[str], max_chars: int = 450, max_count: int = 30) -> list[str]:
    """YouTube teglar ro'yxatini tozalaydi, takrorlarni olib tashlaydi va 500 belgi limitiga moslaydi."""
    out, seen, total = [], set(), 0
    for raw in candidates:
        t = str(raw).strip().lstrip("#").replace("<", "").replace(">", "").replace(",", "")
        key = t.casefold()
        if len(t) < 2 or key in seen:
            continue
        cost = len(t) + (1 if out else 0)
        if total + cost > max_chars or len(out) >= max_count:
            break
        seen.add(key)
        out.append(t)
        total += cost
    return out


def captions(mode: str, items: list[dict]) -> dict:
    if mode == "hikoya":
        st = items[0]["story"]
        text = f"{st['caption']}\n\nObuna bo‘ling: @geoilm\n\n{st.get('tags', '')}"
        raw_tags = [t.lstrip("#") for t in st.get("tags", "").split() if t.strip()]
        return {
            "instagram": text,
            "telegram": text,
            "yt_title": f"{st['title']} #shorts"[:100],
            "yt_desc": text + " #shorts",
            "yt_tags": _fit_tags(raw_tags + ["geografiya", "geoilm", "qiziqarli faktlar", "shorts"]),
            "yt_comment": "",
        }
    n = len(items)
    base = "#geoilm #viktorina #quiz #bilim #oʻzbekiston"
    base_tags = ["geoilm", "viktorina", "quiz", "bilim", "o'zbekiston", "shorts"]
    if mode in ("futbolchi", "futbolchi_globus"):
        head, tags, what = "⚽ Bu qaysi futbolchi? Klublaridan toping!", "#futbol #football #futbolchi " + base, "futbolchi"
        answers = "\n".join(f"{i+1}. {it['name']}" for i, it in enumerate(items))
        mode_tags = ["futbol", "football", "futbolchi", "bu qaysi futbolchi", "futbol viktorina"] + [it["name"] for it in items]
    elif mode == "stadion":
        head, tags, what = "🏟 Qaysi klubning stadioni?", "#futbol #football #stadion " + base, "stadion"
        answers = "\n".join(f"{i+1}. {it['club']} — {it['stadium']}" for i, it in enumerate(items))
        mode_tags = ["futbol", "football", "stadion", "qaysi stadion"] + [it["club"] for it in items] + [it["stadium"] for it in items]
    elif mode == "terma":
        head, tags, what = "⚽ Qaysi klub? Futbolchilarning bayroqlaridan toping!", "#futbol #football #chempionlarligasi " + base, "klub"
        answers = "\n".join(f"{i+1}. {it['name']} ({it['q']})" for i, it in enumerate(items))
        mode_tags = ["futbol", "football", "terma jamoa", "jahon chempionati"] + [it["name"] for it in items]
    elif mode == "tuman":
        rname = _region_names().get(items[0]["region"], "") if items else ""
        head, tags, what = f"🇺🇿 {rname}: bu qaysi tuman?", "#oʻzbekiston #tumanlar #geografiya " + base, "tuman"
        answers = "\n".join(f"{i+1}. {it['name']}" for i, it in enumerate(items))
        mode_tags = ["geografiya", "tumanlar", "bu qaysi tuman", rname] + [it["name"] for it in items]
    elif mode == "viloyat":
        head, tags, what = "🇺🇿 Bu qaysi viloyat?", "#oʻzbekiston #viloyatlar #geografiya " + base, "viloyat"
        answers = "\n".join(f"{i+1}. {it['name']}" for i, it in enumerate(items))
        mode_tags = ["geografiya", "viloyatlar", "bu qaysi viloyat"] + [it["name"] for it in items]
    elif mode in ("poytaxt", "globus_poytaxt"):
        head, tags, what = "🏛 Poytaxti qaysi shahar?", "#geografiya #poytaxt " + base, "poytaxt"
        answers = "\n".join(f"{i+1}. {it['name']} — {it['cap']}" for i, it in enumerate(items))
        mode_tags = ["geografiya", "poytaxt", "poytaxti qaysi", "davlatlar"] + [it["name"] for it in items] + [it["cap"] for it in items]
    else:  # davlat, globus
        head, tags, what = "🌍 Bu qaysi davlat?", "#geografiya #buqaysidavlat " + base, "davlat"
        answers = "\n".join(f"{i+1}. {it['name']}" for i, it in enumerate(items))
        mode_tags = ["geografiya", "bu qaysi davlat", "davlatlar", "xarita", "globus"] + [it["name"] for it in items]
    promo = f"Bu savollar sizga oson tuyuldimi? 😏\nQiyinroqlari {PROMO}'da kutmoqda 🎮\n\n" if PROMO else ""
    insta = f"{head} {n} ta savol — osondan qiyinga!\nNechtasini topdingiz? Izohda yozing 👇\n\n{promo}Har kuni yangi viktorina — obuna bo‘ling: @geoilm\n\n{tags}"
    title = {"davlat": "Bu qaysi davlat? 🌍", "poytaxt": "Poytaxti qaysi? 🏛", "futbolchi": "Bu qaysi futbolchi? ⚽",
             "viloyat": "Bu qaysi viloyat? 🇺🇿", "tuman": "Bu qaysi tuman? 🇺🇿", "globus": "Globusdan toping: bu qaysi davlat? 🌍",
             "globus_poytaxt": "Poytaxti qaysi? 🌍🏛", "stadion": "Qaysi klubning stadioni? 🏟",
             "terma": "Qaysi klub? Bayroqlardan toping ⚽",
             "futbolchi_globus": "Transfer yo‘lidan toping: bu qaysi futbolchi? ⚽🌍"}[mode]
    credit = {"viloyat": "\n\nXarita: geoBoundaries, © OpenStreetMap hissadorlari (ODbL)",
              "tuman": "\n\nXarita: © OpenStreetMap hissadorlari (ODbL)"}.get(mode, "")
    if mode == "stadion":
        credit = "\n\nSuratlar (Wikimedia Commons): " + "; ".join(f"{it['stadium']} — {it['author'] or 'muallif'} ({it['license']})" for it in items)
    flag = OUT / "tts_used.flag"
    if flag.exists() and flag.read_text() == "1":
        credit += "\nOvoz: Navoiy TTS (sun’iy intellekt)"
    yt_comment = f"✅ To‘g‘ri javoblar:\n{answers}\n\nNechtasini topdingiz? Izohda yozing 👇"
    yt_desc = f"{head}\n3 soniyada javob bering! Nechta {what}ni topdingiz? Izohda yozing 👇\n\n📌 Javoblar birinchi izohda!{credit}\n\n{tags} #shorts"
    if credit:
        insta += credit
    return {
        "instagram": insta,
        "telegram": insta,
        "yt_title": f"{title} {n} ta savol #shorts"[:100],
        "yt_desc": yt_desc,
        "yt_tags": _fit_tags(mode_tags + base_tags),
        "yt_comment": yt_comment,
    }


if __name__ == "__main__":
    m = sys.argv[1] if len(sys.argv) > 1 else "davlat"
    qs = pick_questions(m)
    print(json.dumps(qs, ensure_ascii=False, indent=1))
    print(build_video(m, qs))
