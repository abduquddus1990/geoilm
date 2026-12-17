"""Bepul diktor ovozi (Microsoft Edge TTS) — kerakli iboralarni video yasashdan oldin avtomatik o'qitadi.

Qaysi ovoz — repo Settings -> Secrets and variables -> Actions -> Variables orqali (kod o'zgarmaydi):
  GEOILM_VOICE   uz-UZ-SardorNeural (default) | uz-UZ-MadinaNeural | en-US-AndrewMultilingualNeural ...
  GEOILM_RATE    tezlik, masalan  -5%  yoki  +8%       (default +0%)
  GEOILM_PITCH   ohang,  masalan  -3Hz yoki  +2Hz      (default +0Hz)
Tayyor fayllar quiz_generator/voice/lines/<kalit>.wav ga yoziladi va repoga saqlanadi —
bir ibora faqat bir marta o'qitiladi (keyingi safar keshdan olinadi).
Ovoz sozlamasi o'zgarsa, eski fayllar avtomatik qayta o'qitiladi (lines/.voice faylida belgi turadi)."""
import asyncio, json, os, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LINES = ROOT / "quiz_generator" / "voice" / "lines"
VOICE = os.getenv("GEOILM_VOICE") or "uz-UZ-SardorNeural"
RATE = os.getenv("GEOILM_RATE") or "+0%"
PITCH = os.getenv("GEOILM_PITCH") or "+0Hz"
SIGN = f"{VOICE}|{RATE}|{PITCH}"

# diktor ovozi: past shovqinni kesish, yumshoq kompressor, ravshanlik, bir xil balandlik
MASTER = ("silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
          "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
          "highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2,"
          "equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=3200:t=q:w=1.2:g=2,"
          "loudnorm=I=-16:TP=-1.5:LRA=7,apad=pad_dur=0.08")

_texts = None


def _all_texts() -> dict:
    global _texts
    if _texts is None:
        sys.path.insert(0, str(ROOT / "tools"))
        import voice_lines
        _texts = voice_lines.build()
    return _texts


async def _say(text: str, mp3: Path, voice=VOICE, rate=RATE, pitch=PITCH):
    import edge_tts
    for attempt in range(3):
        try:
            await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(str(mp3))
            if mp3.stat().st_size > 1000:
                return
        except Exception as e:
            print(f"  TTS urinish {attempt + 1}: {e}", flush=True)
        await asyncio.sleep(2 + attempt * 3)
    raise RuntimeError(f"TTS ishlamadi: {text!r}")


def synth(text: str, wav: Path, voice=VOICE, rate=RATE, pitch=PITCH) -> Path:
    wav.parent.mkdir(parents=True, exist_ok=True)
    mp3 = wav.with_suffix(".mp3")
    asyncio.run(_say(text, mp3, voice, rate, pitch))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), "-af", MASTER,
                    "-ac", "1", "-ar", "44100", str(wav)], check=True)
    mp3.unlink(missing_ok=True)
    return wav


def ensure(keys) -> int:
    """Berilgan kalitlar uchun yo'q (yoki boshqa ovozda o'qitilgan) fayllarni o'qitadi."""
    LINES.mkdir(parents=True, exist_ok=True)
    sign_f = LINES / ".voice"
    if sign_f.exists() and sign_f.read_text().strip() != SIGN:      # ovoz almashdi -> keshni yangilash
        for w in LINES.glob("*.wav"):
            w.unlink()
    sign_f.write_text(SIGN)
    texts, made = _all_texts(), 0
    for k in keys:
        wav = LINES / f"{k}.wav"
        if wav.exists() or k not in texts:
            continue
        synth(texts[k], wav)
        made += 1
        print(f"  ovoz: {k} -> {texts[k]}", flush=True)
    return made


def ensure_for(mode: str, items: list) -> int:
    vmode = {"globus": "davlat", "globus_poytaxt": "poytaxt", "futbolchi_globus": "futbolchi"}.get(mode, mode)
    keys = [f"title_{mode}", "outro"] + [f"ans_{vmode}_{it['id']}" for it in items]
    n = ensure(keys)
    print(f"TTS ({VOICE} {RATE} {PITCH}): {n} ta yangi ibora o'qitildi", flush=True)
    return n


if __name__ == "__main__":      # python tts_edge.py "Matn" out.wav
    synth(sys.argv[1], Path(sys.argv[2]))
