"""Tayyor Short'ni botga ko'rish uchun yuboradi:  python uzun/navbat/yubor.py <fayl.mp4> <izoh>"""
import os, subprocess, sys
from pathlib import Path
import requests
f = Path(sys.argv[1]); cap = sys.argv[2]
tok, chat = os.environ.get("GEOILM_BOT_TOKEN") or os.environ.get("TG_BOT_TOKEN"), os.environ.get("TG_ADMIN_CHAT_ID")
if not (tok and chat):
    sys.exit("bot tokeni yo'q, o'tkazib yuborildi")
if f.stat().st_size > 48 * 1048576:                    # Telegram bot chegarasi 50 MB
    d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)], capture_output=True, text=True).stdout)
    kb = int(42 * 8192 / d - 128); g = f.with_name(f.stem + "_tg.mp4")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(f), "-c:v", "libx264", "-preset", "medium", "-b:v", f"{kb}k", "-maxrate", f"{kb}k",
                    "-bufsize", f"{kb * 2}k", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(g)], check=True); f = g
with open(f, "rb") as h:
    r = requests.post(f"https://api.telegram.org/bot{tok}/sendVideo", data={"chat_id": chat, "caption": cap, "supports_streaming": "true"}, files={"video": h}, timeout=600)
print("bot:", r.status_code)
