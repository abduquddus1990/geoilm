"""Tayyor videoni YouTube'ga yuklash + muqova + izoh + botga xabar.
Ishlatish: python tools/yt_upload.py <video.mp4> <thumb.jpg> <chapters.json> [publish: now|auto|ISO-UTC]"""
import datetime as dt, json, os, sys, requests
ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, os.path.join(ROOT, "..", "..", "uzun", "engine"))
import youtube as yt

def tg(text, photo=None):
    tok = os.environ.get("GEOILM_BOT_TOKEN") or os.environ.get("TG_BOT_TOKEN"); chat = os.environ.get("TG_ADMIN_CHAT_ID")
    if not tok or not chat: return
    if photo:
        with open(photo, "rb") as f:
            requests.post(f"https://api.telegram.org/bot{tok}/sendPhoto", data={"chat_id": chat, "caption": text[:1000], "parse_mode": "HTML"}, files={"photo": f}, timeout=120)
    else:
        requests.post(f"https://api.telegram.org/bot{tok}/sendMessage", data={"chat_id": chat, "text": text[:4000], "parse_mode": "HTML", "disable_web_page_preview": "true"}, timeout=60)

def main():
    video, thumb, chp = sys.argv[1], sys.argv[2], sys.argv[3]; mode = (sys.argv[4] if len(sys.argv) > 4 else "auto") or "auto"
    M = json.load(open(os.path.join(ROOT, "meta.json"), encoding="utf-8"))
    ch = json.load(open(chp, encoding="utf-8"))
    chapters = "\n".join(f"{int(t // 60):02d}:{int(t % 60):02d} {n}" for t, n in ch)
    cred = json.load(open(os.path.join(ROOT, "assets", "img", "credits.json"), encoding="utf-8"))
    desc = M["description"].replace("{chapters}", chapters)
    desc += "\n\nManbalar:\n" + "\n".join(M["sources"])
    desc += ("\n\nMualliflik:\nSun'iy yo'ldosh: Sentinel-2 cloudless 2016 © EOX IT Services (CC BY 4.0), Copernicus Sentinel ma'lumotlari\n"
             "Yer teksturalari: Solar System Scope (CC BY 4.0)\nMusiqa: \"Lightless Dawn\", \"Desert City\" — Kevin MacLeod (incompetech.com), CC BY 4.0\n"
             "Suratlar (Wikimedia Commons):\n" + "\n".join(f"• {c['title']} — {c['author']}, {c['license']}" for c in cred))
    now = dt.datetime.now(dt.timezone.utc); tash = now + dt.timedelta(hours=5)
    pub = None
    if mode == "auto":
        if not (9 <= tash.hour < 22):
            day = tash.date() + dt.timedelta(days=1 if tash.hour >= 22 else 0)
            pub = dt.datetime(day.year, day.month, day.day, 16, 0, tzinfo=dt.timezone.utc)   # 21:00 Toshkent
    elif mode != "now":
        pub = dt.datetime.fromisoformat(mode.replace("Z", "+00:00"))
    open("description.txt", "w", encoding="utf-8").write(desc)
    if not yt.configured():
        tg("⚠️ YouTube kalitlari sozlanmagan — video yuklanmadi."); sys.exit(1)
    tok = yt.access_token()
    cid, cname = yt.check_channel(tok)
    if "geo" not in cname.lower():
        tg(f"⛔ YouTube tokeni «{cname}» kanaliga tegishli, Geoilm emas — video yuklanmadi."); sys.exit(1)
    print("Kanal:", cname, cid)
    vid = yt.upload(tok, video, M["title"], desc, M["tags"], publish_at=pub)
    note = yt.set_thumbnail(tok, vid, thumb) if thumb and os.path.exists(thumb) else None
    try:
        r = requests.post("https://www.googleapis.com/youtube/v3/commentThreads", params={"part": "snippet"},
                          headers={"Authorization": f"Bearer {tok}"}, json={"snippet": {"videoId": vid, "topLevelComment": {"snippet": {"textOriginal": M["pinned_comment"]}}}}, timeout=60)
        cm = "izoh qo'shildi (qadab qo'yish — YouTube Studio'da)" if r.ok else f"izoh qo'shilmadi: {r.status_code}"
    except Exception as e:
        cm = f"izoh qo'shilmadi: {e}"
    st = requests.get("https://www.googleapis.com/youtube/v3/videos", params={"part": "status", "id": vid}, headers={"Authorization": f"Bearer {tok}"}, timeout=60).json()
    status = (st.get("items") or [{}])[0].get("status", {})
    when = "darhol ochiq" if not pub else (pub + dt.timedelta(hours=5)).strftime("%d.%m %H:%M (Toshkent) da ochiladi")
    lock = status.get("privacyStatus") == "private" and not pub
    msg = (f"✅ <b>Suvaysh kanali</b> YouTube'ga yuklandi — {when}\nhttps://youtu.be/{vid}\n\n<b>Nomi:</b> {M['title']}\n\n"
           f"<b>Qadab qo'yiladigan izoh:</b>\n{M['pinned_comment']}\n\n{cm}" + (f"\nMuqova: {note}" if note else "") +
           ("\n\n⚠️ Video 'private' bo'lib qoldi — Google API loyihasi tekshiruvdan o'tmagan bo'lishi mumkin. YouTube Studio'da qo'lda 'Public' qiling." if lock else ""))
    tg(msg, thumb)
    tg("<b>Tavsif:</b>\n" + desc[:3800])
    print(msg)

if __name__ == "__main__":
    main()
