"""Ovoz manbasi.
  python uzun/tools/voice.py fetch <telegram_file_id> <out>   # @geoilmbot'ga yuborilgan ovozni yuklash
  python uzun/tools/voice.py tts <seriya> <out>               # SINOV: Edge TTS (Sardor) bilan vaqtinchalik ovoz
"""
import asyncio, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))
from util import UZUN, ff, load_ep   # noqa: E402


def fetch(fid, out):
    import tg
    raw = Path(out).with_suffix(".src")
    tg.download(fid, raw)
    ff("-i", raw, "-ar", 44100, "-ac", 1, out)
    print("ovoz:", out)


async def _tts(series, out):
    import edge_tts
    ep = load_ep(series)
    out = Path(out).resolve()
    work = out.parent / "tts"
    work.mkdir(parents=True, exist_ok=True)
    parts = []
    for i, s in enumerate(ep["sections"]):
        p = work / f"{i:02d}.mp3"
        await edge_tts.Communicate(s["text"], "uz-UZ-SardorNeural", rate="-4%", pitch="-2Hz").save(str(p))
        parts.append(p)
    lst = work / "l.txt"
    sil = work / "sil.wav"
    ff("-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", "0.9", sil)
    lst.write_text("".join(f"file '{p}'\nfile '{sil}'\n" for p in parts))
    ff("-f", "concat", "-safe", 0, "-i", lst, "-ar", 44100, "-ac", 1, out)
    print("tts ovoz:", out)


if __name__ == "__main__":
    if sys.argv[1] == "fetch":
        fetch(sys.argv[2], sys.argv[3])
    else:
        asyncio.run(_tts(sys.argv[2], sys.argv[3]))
