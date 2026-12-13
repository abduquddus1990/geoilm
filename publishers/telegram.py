"""Telegram: videoni kanalga yuborish va admin'ga hisobot."""
import os, requests

API = "https://api.telegram.org/bot{token}/{method}"


def send_video(path: str, caption: str, chat_id: str | None = None) -> dict:
    token, chat_id = os.environ["TG_BOT_TOKEN"], chat_id or os.environ["TG_CHAT_ID"]
    with open(path, "rb") as f:
        r = requests.post(API.format(token=token, method="sendVideo"),
                          data={"chat_id": chat_id, "caption": caption[:1024], "supports_streaming": "true",
                                "width": 1080, "height": 1920},
                          files={"video": f}, timeout=300)
    r.raise_for_status()
    return r.json()


def notify(text: str) -> None:
    """Admin chatiga qisqa xabar (TG_ADMIN_CHAT_ID bo'lmasa — jim o'tadi)."""
    token, chat = os.getenv("TG_BOT_TOKEN"), os.getenv("TG_ADMIN_CHAT_ID")
    if token and chat:
        try:
            requests.post(API.format(token=token, method="sendMessage"),
                          data={"chat_id": chat, "text": text[:4000]}, timeout=30)
        except requests.RequestException:
            pass


def _esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def fit_for_bot(path: str, limit_mb: float = 48) -> str:
    """Bot API 50 MB dan katta faylni qabul qilmaydi: kerak bo'lsa sifatni saqlab bitreytni pasaytiradi."""
    import subprocess
    if os.path.getsize(path) <= limit_mb * 1024 * 1024:
        return path
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                               capture_output=True, text=True).stdout)
    kbps = int(limit_mb * 8 * 1024 * 0.93 / dur) - 200
    out = path[:-4] + "_tg.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-c:v", "libx264", "-preset", "slow", "-b:v", f"{kbps}k",
                    "-maxrate", f"{int(kbps * 1.25)}k", "-bufsize", f"{kbps * 2}k", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out], check=True)
    return out


def _post(*a, **kw):
    """Tarmoq uzilsa 3 marta qayta urinadi."""
    import time
    for k in range(3):
        try:
            return requests.post(*a, **kw)
        except requests.ConnectionError:
            if k == 2:
                raise
            time.sleep(10 * (k + 1))


def send_manual(path: str, cap: dict, chat_ids: list[str]) -> None:
    """Qo'lda joylash uchun: videoni va nusxa olinadigan matnlarni (YouTube sarlavha/tavsif, Instagram) yuboradi."""
    token = os.environ["TG_BOT_TOKEN"]
    path = fit_for_bot(path)
    sent = 0
    for chat in chat_ids:
        with open(path, "rb") as f:
            r = _post(API.format(token=token, method="sendVideo"),
                              data={"chat_id": chat, "caption": "🌍 GeoIlm — tayyor video. Matnlar pastda 👇 (bosib nusxa oling)",
                                    "supports_streaming": "true", "width": 1080, "height": 1920},
                              files={"video": f}, timeout=600)
        if not r.ok:   # odatda: foydalanuvchi botga hali /start bosmagan
            print(f"⚠️ {chat}: {r.json().get('description')}")
            continue
        sent += 1
        for label, text in (("▶️ YouTube sarlavha", cap["yt_title"]), ("▶️ YouTube tavsif", cap["yt_desc"]),
                            ("📸 Instagram matni", cap["instagram"])):
            _post(API.format(token=token, method="sendMessage"), timeout=30, data={
                "chat_id": chat, "parse_mode": "HTML",
                "text": f"<b>{label}</b>\n<pre>{_esc(text)}</pre>"[:4096]}).raise_for_status()
    if not sent:
        raise RuntimeError("Hech bir chatga yuborilmadi — botga /start bosilganini tekshiring")
