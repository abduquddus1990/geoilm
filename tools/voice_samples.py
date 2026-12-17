"""Ovoz tanlash: bir xil o'zbekcha matnni bir nechta bepul ovozda o'qitib, Telegram botga yuboradi.
Eshitib ko'r, yoqqanining nomini repo Variables'ga GEOILM_VOICE / GEOILM_RATE / GEOILM_PITCH qilib yoz.
  python tools/voice_samples.py
"""
import os, sys
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from tts_edge import synth  # noqa: E402

TEXT = ("Bu qaysi davlat? To'g'ri, bu — Indoneziya! O'n yetti mingdan ortiq orolda "
        "ikki yuz yetmish million odam yashaydi. Nechtasini topdingiz? Izohda yozing!")
CANDIDATES = [
    ("uz-UZ-SardorNeural", "+0%", "+0Hz", "Sardor — asl"),
    ("uz-UZ-SardorNeural", "-6%", "-4Hz", "Sardor — sekinroq, chuqurroq (hujjatli film)"),
    ("uz-UZ-SardorNeural", "+8%", "+0Hz", "Sardor — tezroq (Shorts)"),
    ("uz-UZ-MadinaNeural", "+0%", "+0Hz", "Madina — asl"),
    ("uz-UZ-MadinaNeural", "-4%", "-2Hz", "Madina — yumshoqroq"),
    ("en-US-AndrewMultilingualNeural", "+0%", "+0Hz", "Andrew Multilingual (o'zbekcha o'qiy oladimi — sinov)"),
    ("en-US-BrianMultilingualNeural", "+0%", "+0Hz", "Brian Multilingual (sinov)"),
]


def main():
    tok, chat = os.environ["TG_BOT_TOKEN"], os.environ["TG_ADMIN_CHAT_ID"]
    out = ROOT / "output" / "samples"
    for i, (v, r, p, name) in enumerate(CANDIDATES, 1):
        try:
            wav = synth(TEXT, out / f"{i}.wav", v, r, p)
            ogg = wav.with_suffix(".ogg")
            os.system(f'ffmpeg -y -loglevel error -i "{wav}" -c:a libopus -b:a 64k "{ogg}"')
            cap = f"{i}. {name}\nGEOILM_VOICE={v}\nGEOILM_RATE={r}\nGEOILM_PITCH={p}"
            with open(ogg, "rb") as f:
                requests.post(f"https://api.telegram.org/bot{tok}/sendAudio",
                              data={"chat_id": chat, "caption": cap, "title": name}, files={"audio": f}, timeout=60)
            print("yuborildi:", name)
        except Exception as e:
            print("xato:", name, e)


if __name__ == "__main__":
    main()
