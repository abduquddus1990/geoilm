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


def send_text(chat_ids: list[str], text: str, parse_mode: str | None = None) -> None:
    """Berilgan chatlarga matnli xabar yuboradi."""
    token = os.environ["TG_BOT_TOKEN"]
    data = {"text": text[:4096]}
    if parse_mode:
        data["parse_mode"] = parse_mode
    for chat in chat_ids:
        r = _post(API.format(token=token, method="sendMessage"), timeout=30, data={**data, "chat_id": chat})
        if not r.ok:
            print(f"⚠️ {chat}: {r.json().get('description')}")


def send_copyable(chat_ids: list[str], label: str, text: str) -> None:
    """Nusxa olish oson bo'lgan (<pre>) HTML xabar yuboradi."""
    prefix = f"<b>{_esc(label)}</b>\n<pre>"
    suffix = "</pre>"
    body = _esc(text)[:4096 - len(prefix) - len(suffix)]
    send_text(chat_ids, f"{prefix}{body}{suffix}", parse_mode="HTML")


def send_manual(path: str, cap: dict, chat_ids: list[str], include_youtube: bool = True) -> None:
    """Qo'lda joylash uchun: videoni va nusxa olinadigan matnlarni yuboradi."""
    token = os.environ["TG_BOT_TOKEN"]
    path = fit_for_bot(path)
    fields = [("📸 Instagram matni", cap["instagram"])]
    if include_youtube:
        fields = [("▶️ YouTube sarlavha", cap["yt_title"]), ("▶️ YouTube tavsif", cap["yt_desc"])] + fields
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
        for label, text in fields:
            send_copyable([chat], label, text)
    if not sent:
        raise RuntimeError("Hech bir chatga yuborilmadi — botga /start bosilganini tekshiring")
