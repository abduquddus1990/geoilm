"""YouTube Data API v3 — Geoilm kanaliga yuklash (faqat requests, Google kutubxonalarisiz).

ENV (GitHub Secrets): YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN, YT_CHANNEL_ID
Token olish (bir marta, lokal): python tools/yt_auth.py <client_secret.json>
Video vaqtida chiqishi uchun: privacyStatus=private + publishAt (YouTube o'zi aniq vaqtda ochadi).
"""
import json, os, time
from pathlib import Path
import requests

API = "https://www.googleapis.com/youtube/v3"
UPLOAD = "https://www.googleapis.com/upload/youtube/v3"
KEYS = ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN")


def configured():
    return all(os.environ.get(k) for k in KEYS)


def access_token():
    r = requests.post("https://oauth2.googleapis.com/token", timeout=60, data={
        "client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"],
        "refresh_token": os.environ["YT_REFRESH_TOKEN"], "grant_type": "refresh_token"})
    if r.status_code != 200:
        raise RuntimeError(f"YouTube token yangilanmadi ({r.status_code}): {r.text[:300]} — "
                           "tools/yt_auth.py bilan yangi token ol (OAuth ilova 'In production' bo'lishi shart)")
    return r.json()["access_token"]


def check_channel(tok):
    """Token kerakli kanalga tegishliligini tekshiradi — boshqa kanalga yuklab yubormaslik uchun."""
    r = requests.get(f"{API}/channels", params={"part": "snippet", "mine": "true"},
                     headers={"Authorization": f"Bearer {tok}"}, timeout=60)
    r.raise_for_status()
    items = r.json().get("items", [])
    if not items:
        raise RuntimeError("Token hech qaysi YouTube kanalga bog'lanmagan")
    ch = items[0]
    want = os.environ.get("YT_CHANNEL_ID", "").strip()
    if want and ch["id"] != want:
        raise RuntimeError(f"Token boshqa kanalniki: {ch['snippet']['title']} ({ch['id']}), kutilgan {want}")
    return ch["id"], ch["snippet"]["title"]


def upload(tok, path, title, description, tags, publish_at=None, short=False, tries=3):
    """Videoni yuklaydi, video id qaytaradi. publish_at — UTC datetime yoki None (darhol public)."""
    title = title.strip()
    if short and "#shorts" not in (title + description).lower():
        description = description.rstrip() + "\n\n#Shorts"
    status = {"privacyStatus": "public", "selfDeclaredMadeForKids": False, "embeddable": True}
    if publish_at:
        status.update(privacyStatus="private", publishAt=publish_at.strftime("%Y-%m-%dT%H:%M:%SZ"))
    tags = [t for t in (tags or []) if t.lower() != "shorts"][:30]
    while sum(len(t) + 3 for t in tags) > 480:          # YouTube teglar chegarasi ~500 belgi
        tags.pop()
    body = {"snippet": {"title": title[:100], "description": description[:4900], "tags": tags,
                        "categoryId": "27", "defaultLanguage": "uz", "defaultAudioLanguage": "uz"},
            "status": status}
    size = Path(path).stat().st_size
    last = None
    for i in range(tries):
        try:
            init = requests.post(f"{UPLOAD}/videos", params={"uploadType": "resumable", "part": "snippet,status"},
                                 headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json; charset=UTF-8",
                                          "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)},
                                 data=json.dumps(body), timeout=120)
            if init.status_code >= 400:
                raise RuntimeError(f"YouTube upload init {init.status_code}: {init.text[:500]}")
            with open(path, "rb") as f:
                r = requests.put(init.headers["Location"], data=f, timeout=3600,
                                 headers={"Authorization": f"Bearer {tok}", "Content-Type": "video/mp4"})
            if r.status_code in (200, 201):
                return r.json()["id"]
            last = RuntimeError(f"YouTube upload {r.status_code}: {r.text[:500]}")
            if r.status_code < 500:
                raise last                                     # 4xx (kvota, ruxsat) — qayta urinish foydasiz
        except (requests.ConnectionError, requests.Timeout) as ex:
            last = ex
        time.sleep(20 * (i + 1))
    raise last


def set_thumbnail(tok, video_id, jpg):
    """Muqova (faqat uzun video; kanal telefon bilan tasdiqlangan bo'lishi kerak). Xato bo'lsa — matn qaytaradi."""
    with open(jpg, "rb") as f:
        r = requests.post(f"{UPLOAD}/thumbnails/set", params={"videoId": video_id}, data=f, timeout=300,
                          headers={"Authorization": f"Bearer {tok}", "Content-Type": "image/jpeg"})
    return None if r.status_code == 200 else f"{r.status_code}: {r.text[:200]}"
