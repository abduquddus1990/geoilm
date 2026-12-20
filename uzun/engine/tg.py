"""Telegram Bot API (@geoilmbot) — faqat requests.

ENV: GEOILM_BOT_TOKEN (yo'q bo'lsa TG_BOT_TOKEN), TG_ADMIN_CHAT_ID
sendVideo ≤ 50 MB: shorts odatda sig'adi; uzun video — 720p siqilgan nusxa + GitHub Release'dagi to'liq sifat havolasi.
"""
import os, time
from pathlib import Path
import requests
from util import ff, probe, env_tg_token

LIMIT = 48 * 1024 * 1024


def api(method, files=None, timeout=600, **data):
    tok = env_tg_token()
    for k in range(3):
        try:
            r = requests.post(f"https://api.telegram.org/bot{tok}/{method}", data=data, files=files, timeout=timeout)
            j = r.json()
            if j.get("ok"):
                return j["result"]
            if j.get("error_code") == 429:
                time.sleep(j.get("parameters", {}).get("retry_after", 5) + 1); continue
            raise RuntimeError(f"Telegram {method}: {j}")
        except requests.RequestException as ex:
            if k == 2:
                raise
            time.sleep(5)


def chat():
    return os.environ["TG_ADMIN_CHAT_ID"]


def message(text, chat_id=None, **kw):
    out = None
    while text:                       # 4096 belgi chegarasi — bo'lib yuboramiz
        part = text[:3900]
        if len(text) > 3900:
            cut = part.rfind("\n\n")
            part = text[:cut] if cut > 1500 else part
        out = api("sendMessage", chat_id=chat_id or chat(), text=part, parse_mode="HTML", disable_web_page_preview=True, **kw)
        text = text[len(part):].lstrip()
    return out


def fit_size(src, dst, height=None):
    d = probe(src)["dur"]
    kbps = int(LIMIT * 8 / 1024 / d * 0.9) - 160
    vf = ["-vf", f"scale=-2:{height}"] if height else []
    ff("-i", src, *vf, "-c:v", "libx264", "-preset", "medium", "-b:v", f"{kbps}k", "-maxrate", f"{int(kbps * 1.3)}k",
       "-bufsize", f"{kbps * 2}k", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", dst)
    return dst


def send_video(path, caption, thumb=None):
    info = probe(path)
    files = {"video": open(path, "rb")}
    extra = {}
    if thumb and Path(thumb).exists():
        t = Path(path).with_name("tg_thumb.jpg")
        ff("-i", thumb, "-vf", "scale=320:320:force_original_aspect_ratio=decrease", "-q:v", 4, t)
        files["thumbnail"] = open(t, "rb"); extra["thumbnail"] = "attach://thumbnail"
    try:
        return api("sendVideo", files=files, chat_id=chat(), caption=caption[:1024], parse_mode="HTML", supports_streaming=True,
                   width=info["w"], height=info["h"], duration=int(info["dur"]), **extra)
    finally:
        for f in files.values():
            f.close()


def send_doc(path, caption=""):
    with open(path, "rb") as f:
        return api("sendDocument", files={"document": f}, chat_id=chat(), caption=caption[:1024])


def download(file_id, dst):
    """Ovozli xabar / audio faylni yuklab oladi (Bot API: ≤ 20 MB)."""
    info = api("getFile", file_id=file_id, timeout=60)
    url = f"https://api.telegram.org/file/bot{env_tg_token()}/{info['file_path']}"
    r = requests.get(url, timeout=300)
    r.raise_for_status()
    Path(dst).write_bytes(r.content)
    return dst
