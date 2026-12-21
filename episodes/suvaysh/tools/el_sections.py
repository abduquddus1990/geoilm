"""Butun epizod ovozi: tts.json (bo'limlar ro'yxati) → voice/01.mp3 … voice/NN.mp3 + voice/timing.json
timing.json = {"sections": [{"dur": s, "words": [[so'z, boshi, oxiri], ...]}]}  (teglar [..] chiqarib tashlanadi)
Ishlatish: python tools/el_sections.py tts.json <voice_id>     (ELEVENLABS_API_KEY, EL_BUDGET, EL_STABILITY)
Allaqachon yasalgan bo'lim (voice/NN.mp3 + matni o'zgarmagan) qayta yasalmaydi — kredit tejaladi."""
import base64, datetime, hashlib, json, os, sys, time, requests

ROOT = os.path.join(os.path.dirname(__file__), "..")
VD = os.path.join(ROOT, "voice")
H = {"xi-api-key": os.environ["ELEVENLABS_API_KEY"]}
LED = os.path.join(ROOT, "..", "..", "uzun", "state", "elevenlabs_usage.json")


def words_of(chars, st, en):
    out, cur, depth = [], None, 0
    for c, a, b in zip(chars, st, en):
        if c == "[": depth += 1; continue
        if c == "]": depth = max(0, depth - 1); continue
        if depth: continue
        if c.isspace():
            if cur: out.append(cur); cur = None
            continue
        if cur is None: cur = [c, a, b]
        else: cur[0] += c; cur[2] = b
    if cur: out.append(cur)
    return [[w, round(a, 3), round(b, 3)] for w, a, b in out if any(ch.isalnum() for ch in w)]


def main():
    texts = json.load(open(sys.argv[1], encoding="utf-8")); vid = sys.argv[2]
    os.makedirs(VD, exist_ok=True)
    cache_p = os.path.join(VD, "cache.json"); cache = json.load(open(cache_p)) if os.path.exists(cache_p) else {}
    model = os.environ.get("EL_MODEL", "eleven_v3"); stab = float(os.environ.get("EL_STABILITY", "0.0"))
    todo = [i for i, t in enumerate(texts) if cache.get(f"{i+1:02d}", {}).get("h") != hashlib.sha1(f"{vid}|{model}|{stab}|{t}".encode()).hexdigest()
            or not os.path.exists(os.path.join(VD, f"{i+1:02d}.mp3"))]
    need = sum(len(texts[i]) for i in todo)
    budget = int(os.environ.get("EL_BUDGET", "120000"))
    led = json.load(open(LED)) if os.path.exists(LED) else {}
    mon = datetime.date.today().strftime("%Y-%m")
    r = requests.get("https://api.elevenlabs.io/v1/user/subscription", headers=H, timeout=60)
    used = r.json().get("character_count", 0) if r.ok else led.get(mon, 0)
    print(f"ElevenLabs: shu oy {used} ishlatilgan · kerak {need} · chegara {budget}", file=sys.stderr)
    if max(used, led.get(mon, 0)) + need > budget:
        sys.exit(f"⛔ Oylik chegara: {used} + {need} > {budget} — ovoz yasalmadi")
    for i in todo:
        t = texts[i]; k = f"{i+1:02d}"
        body = {"text": t, "model_id": model,
                "voice_settings": {"stability": stab, "similarity_boost": 0.8, "style": 0.0, "use_speaker_boost": True}}
        for a in range(4):
            rr = requests.post(f"https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps?output_format=mp3_44100_192",
                               headers=H, json=body, timeout=300)
            if rr.ok: break
            print(f"  {k}: {rr.status_code} {rr.text[:200]}", file=sys.stderr); time.sleep(10 * (a + 1))
        if not rr.ok: sys.exit(f"ElevenLabs xato ({k})")
        j = rr.json()
        open(os.path.join(VD, f"{k}.mp3"), "wb").write(base64.b64decode(j["audio_base64"]))
        al = j.get("alignment") or j["normalized_alignment"]
        ws = words_of(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"])
        cache[k] = {"h": hashlib.sha1(f"{vid}|{model}|{stab}|{t}".encode()).hexdigest(), "words": ws}
        led[mon] = led.get(mon, 0) + len(t)
        json.dump(cache, open(cache_p, "w"), ensure_ascii=False); os.makedirs(os.path.dirname(LED), exist_ok=True); json.dump(led, open(LED, "w"), indent=1)
        print(f"  {k}: {ws[-1][2]:.1f} s · {len(ws)} so'z", file=sys.stderr)
    secs = []
    for i in range(len(texts)):
        ws = cache[f"{i+1:02d}"]["words"]
        secs.append({"dur": round(ws[-1][2] + 0.25, 3), "words": ws})
    json.dump({"sections": secs}, open(os.path.join(VD, "timing.json"), "w"), ensure_ascii=False)
    tot = sum(s["dur"] for s in secs)
    print(f"Jami ovoz: {tot/60:.1f} daqiqa", file=sys.stderr)


if __name__ == "__main__":
    main()
