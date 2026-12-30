"""Bitta tayyor videoni belgilangan vaqtda Instagram va YouTube'ga chiqaradi. Kunlik viktorina tizimiga tegmaydi.
  python chiqar/chiqar.py youtube <id>    hozir yuklaydi (yopiq), YouTube uni vaqtida o'zi ochadi
  python chiqar/chiqar.py sina <id>       Instagram'da videoni qayta ishlatib ko'radi, hech narsa e'lon qilmaydi
  python chiqar/chiqar.py kut <id> <daq>  vaqtdan <daq> daqiqa oldingacha kutadi (ko'pi bilan 5 soat 40 daqiqa)
  python chiqar/chiqar.py chiqar <id>     Instagram'ni tayyorlaydi, vaqtida e'lon qiladi, izohlarni yozadi
Ikki marta chiqmaydi: avval kanal va akkauntda shu nomli video bor-yo'qligi tekshiriladi."""
import datetime as dt, json, os, sys, time
from pathlib import Path
import requests

R = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(R), str(R / "uzun" / "engine")]
TZ = dt.timezone(dt.timedelta(hours=5)); REPO = os.environ.get("GITHUB_REPOSITORY", "abduquddus1990/geoilm")
cmd, E = sys.argv[1], json.loads((R / "chiqar" / f"{sys.argv[2]}.json").read_text(encoding="utf-8"))
T = dt.datetime.fromisoformat(E["vaqt"]).replace(tzinfo=TZ); VIDEO = R / "chiqar" / E["fayl"]
URL = f"https://raw.githubusercontent.com/{REPO}/{os.environ.get('GITHUB_SHA', 'claude/nashr')}/chiqar/{E['fayl']}"   # Instagram videoni shu ochiq havoladan oladi
left = lambda: (T - dt.datetime.now(TZ)).total_seconds()


def clean(x):
    s = str(x)
    for k in ("IG_TOKEN", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN", "TG_BOT_TOKEN"):
        if os.environ.get(k): s = s.replace(os.environ[k], "***")
    return s[:900]


def bot(t):
    t = clean(t); print(t, flush=True); tok, chat = os.environ.get("TG_BOT_TOKEN"), os.environ.get("TG_ADMIN_CHAT_ID")
    if tok and chat:
        try: requests.post(f"https://api.telegram.org/bot{tok}/sendMessage", data={"chat_id": chat, "text": t, "disable_web_page_preview": "true"}, timeout=60)
        except requests.RequestException: print("bot xabari ketmadi")


# ---------------- YouTube
def yt_find(tok):
    import youtube as yt
    h = {"Authorization": f"Bearer {tok}"}
    up = requests.get(f"{yt.API}/channels", params={"part": "contentDetails", "mine": "true"}, headers=h, timeout=60).json()["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
    j = requests.get(f"{yt.API}/playlistItems", params={"part": "snippet", "playlistId": up, "maxResults": 50}, headers=h, timeout=60); j.raise_for_status()
    return next((i["snippet"]["resourceId"]["videoId"] for i in j.json().get("items", []) if i["snippet"]["title"].strip() == E["nom"]), None)


def youtube():
    import youtube as yt
    if left() < 600: sys.exit("Vaqtga 10 daqiqadan kam qoldi, YouTube'ga yuklanmadi")
    tok = yt.access_token(); cid, name = yt.check_channel(tok); print("Kanal:", name)
    if "geo" not in name.lower(): sys.exit(f"Token boshqa kanalniki: {name}")
    vid = yt_find(tok)
    if vid: print("YouTube'da allaqachon bor:", vid)
    else:
        vid = yt.upload(tok, VIDEO, E["nom"], E["youtube"], E["teglar"], publish_at=T.astimezone(dt.timezone.utc), short=True)
    s = requests.get(f"{yt.API}/videos", params={"part": "status,snippet,contentDetails", "id": vid}, headers={"Authorization": f"Bearer {tok}"}, timeout=60).json()["items"][0]
    print("Holat:", s["status"], s["contentDetails"].get("duration"))
    assert s["status"].get("publishAt"), "publishAt o'rnatilmagan"
    bot(f"🗓 YouTube: «{E['nom']}» yuklandi, {T:%d.%m %H:%M} da o'zi ochiladi\nhttps://youtube.com/shorts/{vid}")


def yt_comment():
    import youtube as yt
    tok = yt.access_token(); vid = yt_find(tok); h = {"Authorization": f"Bearer {tok}"}
    if not vid: raise RuntimeError("video topilmadi")
    for _ in range(20):
        st = requests.get(f"{yt.API}/videos", params={"part": "status", "id": vid}, headers=h, timeout=60).json()["items"][0]["status"]["privacyStatus"]
        if st == "public": break
        time.sleep(30)
    if st != "public": raise RuntimeError(f"video hali ochilmadi ({st}): https://youtu.be/{vid}")
    r = requests.post(f"{yt.API}/commentThreads", params={"part": "snippet"}, headers=h, json={"snippet": {"videoId": vid, "topLevelComment": {"snippet": {"textOriginal": E["izoh"]}}}}, timeout=60)
    bot(f"▶️ YouTube'da chiqdi: https://youtube.com/shorts/{vid}\n" + ("💬 Izoh yozildi, uni qadab qo'y." if r.ok else f"⚠️ Izoh yozilmadi ({r.status_code})"))


# ---------------- Instagram
def ig_container():
    from publishers import instagram as ig
    tok = os.environ["IG_TOKEN"]; a = ig.account()
    if a["username"].lower() != "geoilm": raise RuntimeError(f"Token @{a['username']} niki, @geoilm emas")
    j = ig._check(requests.get(ig._api(f"{a['user_id']}/media"), params={"fields": "caption,permalink", "limit": 25, "access_token": tok}, timeout=60)).json()
    old = next((m["permalink"] for m in j.get("data", []) if (m.get("caption") or "").startswith(E["nom"])), None)
    if old: return a, None, old
    err = None
    for k in range(3):
        try:
            c = ig._check(requests.post(ig._api(f"{a['user_id']}/media"), data={"media_type": "REELS", "video_url": URL, "caption": E["instagram"], "share_to_feed": "true", "thumb_offset": E["muqova_ms"], "access_token": tok}, timeout=60)).json()["id"]
            ig._wait(c, tok); return a, c, None
        except Exception as e: err = e; print("urinish", k + 1, clean(e), flush=True); time.sleep(20)
    raise err


def chiqar():
    from publishers import instagram as ig
    bad = []; tok = os.environ["IG_TOKEN"]
    if left() < -5400: sys.exit("Vaqtidan 1,5 soatdan ko'p o'tgan, nashr qilinmadi")
    try:
        a, c, old = ig_container()
        if old: bot(f"📸 Instagram'da allaqachon bor: {old}")
        else:
            print("Instagram tayyor, kutilmoqda", round(left()), "s", flush=True); time.sleep(max(0, left()))
            mid = ig._check(requests.post(ig._api(f"{a['user_id']}/media_publish"), data={"creation_id": c, "access_token": tok}, timeout=120)).json()["id"]
            link = requests.get(ig._api(mid), params={"fields": "permalink", "access_token": tok}, timeout=60).json().get("permalink", mid)
            r = requests.post(ig._api(f"{mid}/comments"), data={"message": E["izoh"], "access_token": tok}, timeout=60)
            bot(f"📸 Instagram'da chiqdi: {link}\n" + ("💬 Izoh yozildi, uni qadab qo'y." if r.ok else f"⚠️ Izohni o'zing yozib qada:\n{E['izoh']}"))
    except Exception as e: bad.append(e); bot(f"❌ Instagram: «{E['nom']}» chiqmadi: {clean(e)}\nVideo: {URL}")
    time.sleep(max(0, left() + 60))
    try: yt_comment()
    except Exception as e: bad.append(e); bot(f"⚠️ YouTube izohi: {clean(e)}")
    sys.exit(1 if bad else 0)


if cmd == "youtube": youtube()
elif cmd == "sina": a, c, old = ig_container(); print("Instagram videoni qabul qildi:", bool(c), "| allaqachon bor:", old)
elif cmd == "kut": s = min(left() - 60 * float(sys.argv[3]), 5 * 3600 + 2400); print("Kutish:", round(s / 60), "daqiqa", flush=True); time.sleep(max(0, s))
elif cmd == "chiqar": chiqar()
