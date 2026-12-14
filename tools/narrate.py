"""Uzun YouTube videolar (3–4 daqiqa: Hormuz, Suvaysh, Malakka...) uchun bepul diktor ovozi — Edge TTS.

Kirish: data/long/<nom>.json
  {"title": "Hormuz bo'g'ozi",
   "voice": "uz-UZ-SardorNeural", "rate": "-6%", "pitch": "-4Hz",      # ixtiyoriy (bo'lmasa Variables/default)
   "pause": 0.7,                                                       # bo'limlar orasidagi jimlik, s
   "sections": [{"id": "hook", "text": "..."}, {"id": "tarix", "text": "...", "pause": 1.2}]}

Chiqish: output/long/<nom>/
  narration.wav   — butun ovoz, diktor mastering, −14 LUFS (YouTube)
  narration.mp3   — Telegram uchun
  timeline.json   — har bo'lim boshi/oxiri + HAR BIR SO'Z vaqti (montaj/animatsiya shu bo'yicha sinxron)
  subtitles.srt   — tayyor subtitr (YouTube'ga ham yuklasa bo'ladi)
  python tools/narrate.py data/long/hormuz.json [--telegram]
"""
import asyncio, json, os, subprocess, sys, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TICK = 1e-7                      # Edge TTS vaqt birligi: 100 ns
SR = 44100
SECTION_FX = "highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2," \
             "equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=3200:t=q:w=1.2:g=2"


def ff(*a):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *map(str, a)], check=True)


async def _speak(text, mp3, voice, rate, pitch):
    import edge_tts
    for attempt in range(4):
        words, buf = [], bytearray()
        try:
            com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
            async for ch in com.stream():
                if ch["type"] == "audio":
                    buf += ch["data"]
                elif ch["type"] == "WordBoundary":
                    words.append({"w": ch["text"], "s": ch["offset"] * TICK, "e": (ch["offset"] + ch["duration"]) * TICK})
            if len(buf) > 2000:
                Path(mp3).write_bytes(buf)
                return words
        except Exception as e:
            print(f"  urinish {attempt + 1}: {e}", flush=True)
        await asyncio.sleep(3 + attempt * 4)
    raise RuntimeError("Edge TTS javob bermadi")


def dur(wav):
    with wave.open(str(wav)) as w:
        return w.getnframes() / w.getframerate()


def srt_time(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def make_srt(words, max_words=7, max_gap=0.6):
    out, cur = [], []
    for w in words:
        if cur and (len(cur) >= max_words or w["s"] - cur[-1]["e"] > max_gap or cur[-1]["w"][-1:] in ".?!"):
            out.append(cur); cur = []
        cur.append(w)
    if cur: out.append(cur)
    ends = [min(c[-1]["e"] + 0.15, out[k + 1][0]["s"] - 0.02) if k + 1 < len(out) else c[-1]["e"] + 0.15
            for k, c in enumerate(out)]
    return "\n".join(f"{i}\n{srt_time(c[0]['s'])} --> {srt_time(ends[i - 1])}\n{' '.join(x['w'] for x in c)}\n"
                     for i, c in enumerate(out, 1))


def main(path, telegram=False):
    cfg = json.loads(Path(path).read_text(encoding="utf-8"))
    voice = cfg.get("voice") or os.getenv("GEOILM_VOICE") or "uz-UZ-SardorNeural"
    rate = cfg.get("rate") or os.getenv("GEOILM_RATE") or "-4%"
    pitch = cfg.get("pitch") or os.getenv("GEOILM_PITCH") or "-2Hz"
    name = Path(path).stem
    out = ROOT / "output" / "long" / name; tmp = out / "tmp"; tmp.mkdir(parents=True, exist_ok=True)
    t, parts, timeline, all_words = 0.4, [], [], []
    ff("-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", 0.4, tmp / "lead.wav"); parts.append(tmp / "lead.wav")
    for i, sec in enumerate(cfg["sections"]):
        mp3, wav = tmp / f"{i:02}.mp3", tmp / f"{i:02}.wav"
        words = asyncio.run(_speak(sec["text"], mp3, voice, rate, pitch))
        ff("-i", mp3, "-af", SECTION_FX, "-ac", 1, "-ar", SR, wav)
        d = dur(wav)
        for w in words:
            w["s"] = round(w["s"] + t, 3); w["e"] = round(w["e"] + t, 3)
        timeline.append({"id": sec.get("id", f"s{i}"), "start": round(t, 3), "end": round(t + d, 3),
                         "text": sec["text"], "words": words})
        all_words += words; parts.append(wav); t += d
        p = sec.get("pause", cfg.get("pause", 0.7))
        if i < len(cfg["sections"]) - 1:
            pw = tmp / f"{i:02}_p.wav"; ff("-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", p, pw)
            parts.append(pw); t += p
        print(f"  {sec.get('id', i)}: {d:.1f} s, {len(words)} so'z", flush=True)
    lst = tmp / "list.txt"; lst.write_text("".join(f"file '{p.resolve()}'\n" for p in parts))
    ff("-f", "concat", "-safe", 0, "-i", lst, "-af", "loudnorm=I=-14:TP=-1.5:LRA=9,apad=pad_dur=1",
       "-ar", SR, "-ac", 1, out / "narration.wav")
    ff("-i", out / "narration.wav", "-b:a", "192k", out / "narration.mp3")
    (out / "timeline.json").write_text(json.dumps({"title": cfg.get("title", name), "voice": voice, "rate": rate,
        "pitch": pitch, "duration": round(t + 1, 2), "sections": timeline}, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "subtitles.srt").write_text(make_srt(all_words), encoding="utf-8")
    for p in tmp.iterdir(): p.unlink()
    tmp.rmdir()
    print(f"Tayyor: {out}  ({t + 1:.0f} s, {len(all_words)} so'z, {voice} {rate} {pitch})")
    if telegram:
        import requests
        tok, chat = os.environ["TG_BOT_TOKEN"], os.environ["TG_ADMIN_CHAT_ID"]
        api = f"https://api.telegram.org/bot{tok}"
        with open(out / "narration.mp3", "rb") as f:
            requests.post(f"{api}/sendAudio", data={"chat_id": chat, "title": cfg.get("title", name),
                          "caption": f"🎙 {cfg.get('title', name)} — {t / 60:.1f} daqiqa\n{voice} {rate} {pitch}"},
                          files={"audio": f}, timeout=120)
        for fn in ("subtitles.srt", "timeline.json"):
            with open(out / fn, "rb") as f:
                requests.post(f"{api}/sendDocument", data={"chat_id": chat}, files={"document": f}, timeout=60)
    return out


if __name__ == "__main__":
    main(sys.argv[1], "--telegram" in sys.argv)
