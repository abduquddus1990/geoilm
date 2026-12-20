"""ElevenLabs TTS (timestamps bilan) → voice/01.mp3 + voice/01.json (kalit so'zlar vaqti).
Ishlatish: python tools/el_voice.py <matn.txt> <voice_id>   (ELEVENLABS_API_KEY muhitda)
Chiqish: stdout'ga render uchun query qismi: vd=..&k1=..&k2=.."""
import base64, json, os, re, sys, requests

ROOT = os.path.join(os.path.dirname(__file__), "..")
KEY = os.environ["ELEVENLABS_API_KEY"]
H = {"xi-api-key": KEY}


def voices():
    r = requests.get("https://api.elevenlabs.io/v1/voices", headers=H, timeout=60); r.raise_for_status()
    return r.json()["voices"]


def by_timbre(vs):
    """Tarixda yo'q bo'lsa: Hormuz ovoziga tembr bo'yicha eng yaqin ovozni topamiz (preview mp3, MFCC + d-vektorsiz oddiy o'xshashlik)."""
    import numpy as np, librosa, tempfile
    def emb(path):
        y, sr = librosa.load(path, sr=16000, mono=True, duration=40)
        y, _ = librosa.effects.trim(y, top_db=30)
        m = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=24)[1:]
        return np.concatenate([m.mean(1), m.std(1)])
    ref = np.mean([emb(os.path.join(ROOT, "..", "hormuz", "voice", f"{k:02d}.mp3")) for k in (1, 3, 5)], 0)
    sc = []
    for v in vs:
        u = v.get("preview_url")
        if not u: continue
        try:
            f = tempfile.NamedTemporaryFile(suffix=".mp3", delete=False); f.write(requests.get(u, timeout=60).content); f.close()
            e = emb(f.name); d = float(np.linalg.norm((e - ref) / (np.abs(ref) + 1)))
            sc.append((d, v["voice_id"], v["name"]))
        except Exception as ex:
            print("  preview xato:", v["name"], ex, file=sys.stderr)
    sc.sort()
    print("Tembr bo'yicha eng yaqinlari:", file=sys.stderr)
    for d, i, n in sc[:6]: print(f"  {d:.3f}  {n}  {i}", file=sys.stderr)
    return sc[0][1]


def main():
    text = open(sys.argv[1], encoding="utf-8").read().strip()
    vid = (sys.argv[2] if len(sys.argv) > 2 else "").strip()
    vs = voices()
    print("Hisobdagi ovozlar:", file=sys.stderr)
    for v in vs: print(f"  {v['voice_id']}  {v['name']}  ({v.get('category')})", file=sys.stderr)
    if vid.lower().startswith("hormuz"):   # Hormuz/Malakka ovozlari qaysi ovozda yasalgan bo'lsa — o'sha
        vid = ""
        r = requests.get("https://api.elevenlabs.io/v1/history?page_size=1000", headers=H, timeout=60)
        items = r.json().get("history", []) if r.ok else []
        if not r.ok: print("history o'qilmadi:", r.status_code, r.text[:200], file=sys.stderr)
        hit = [h for h in items if re.search(r"hormuz|malakka|bo'g'oz", h.get("text") or "", re.I)]
        pool = hit or items
        pool = [h for h in pool if h.get("voice_id")]
        if pool:
            from collections import Counter
            vid = Counter(h["voice_id"] for h in pool).most_common(1)[0][0]
            nm = next(h.get("voice_name") for h in pool if h["voice_id"] == vid)
            print(f"Hormuzdagi ovoz: {nm} ({vid}) · tarixdan {len(hit)} ta mos yozuv", file=sys.stderr)
        if not vid:
            vid = by_timbre(vs)
    if vid and not re.fullmatch(r"[A-Za-z0-9]{16,32}", vid):   # nom berilgan bo'lsa — ID'ga aylantiramiz
        m = [v for v in vs if v["name"].lower().startswith(vid.lower())]
        if not m: sys.exit(f"'{vid}' nomli ovoz topilmadi")
        vid = m[0]["voice_id"]
    if not vid: vid = vs[0]["voice_id"]
    # Oylik chegara: hisobdagi sarf + shu matn > EL_BUDGET bo'lsa — to'xtaymiz
    budget = int(os.environ.get("EL_BUDGET", "120000"))
    r = requests.get("https://api.elevenlabs.io/v1/user/subscription", headers=H, timeout=60)
    if r.ok:
        sub = r.json(); used = sub.get("character_count", 0); lim = sub.get("character_limit", 0)
        print(f"ElevenLabs: shu oy {used} / {lim} kredit ishlatilgan · chegara {budget} · bu matn {len(text)} belgi", file=sys.stderr)
        if used + len(text) > min(budget, lim or budget):
            sys.exit(f"⛔ Oylik chegara: {used} + {len(text)} > {min(budget, lim or budget)} — ovoz yasalmadi")
    else:
        print(f"Obuna ma'lumoti o'qilmadi ({r.status_code}) — repodagi hisob daftari ishlatiladi", file=sys.stderr)
    # Repodagi hisob daftari (kalitda User:read ruxsati bo'lmasa ham chegara ishlaydi)
    import datetime as _dt
    LED = os.path.join(ROOT, "..", "..", "uzun", "state", "elevenlabs_usage.json")
    led = json.load(open(LED)) if os.path.exists(LED) else {}
    mon = _dt.date.today().strftime("%Y-%m")
    if led.get(mon, 0) + len(text) > budget:
        sys.exit(f"⛔ Oylik chegara (daftar): {led.get(mon, 0)} + {len(text)} > {budget} — ovoz yasalmadi")
    model = os.environ.get("EL_MODEL", "eleven_v3")
    body = {"text": text, "model_id": model, "language_code": "uz",
            "voice_settings": {"stability": float(os.environ.get("EL_STABILITY", "0.0")), "similarity_boost": 0.8, "style": 0.0, "use_speaker_boost": True}}
    r = requests.post(f"https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps?output_format=mp3_44100_192",
                      headers=H, json=body, timeout=300)
    if r.status_code in (400, 422) and "language_code" in r.text:
        body.pop("language_code"); r = requests.post(r.request.url, headers=H, json=body, timeout=300)
    if not r.ok: sys.exit(f"ElevenLabs xato {r.status_code}: {r.text[:400]}")
    j = r.json()
    led[mon] = led.get(mon, 0) + len(text); os.makedirs(os.path.dirname(LED), exist_ok=True)
    json.dump(led, open(LED, "w"), indent=1)
    os.makedirs(os.path.join(ROOT, "voice"), exist_ok=True)
    open(os.path.join(ROOT, "voice", "01.mp3"), "wb").write(base64.b64decode(j["audio_base64"]))
    al = j.get("normalized_alignment") or j["alignment"]
    chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    full = "".join(chars)
    json.dump({"voice_id": vid, "model": model, "text": full, "start": st, "end": en}, open(os.path.join(ROOT, "voice", "01.json"), "w"), ensure_ascii=False)

    def at(word):
        i = full.lower().find(word.lower())
        return round(st[i], 3) if i >= 0 else None
    k1, k2 = at("Ikki yil"), at("Misr")
    vd = round(max(e for e in en if e), 3)
    q = f"vd={vd}" + (f"&k1={k1}" if k1 else "") + (f"&k2={k2}" if k2 else "")
    print(f"ovoz: {vid} · {model} · {vd}s · k1={k1} k2={k2}", file=sys.stderr)
    print(q)


if __name__ == "__main__":
    main()
