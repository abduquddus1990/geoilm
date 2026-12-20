"""Nashr: YouTube'ga oldindan yuklash (publishAt — aniq vaqtda o'zi ochiladi) + @geoilmbot'ga yetkazish.

  python uzun/tools/publish.py upload <seriya>    # produce oxirida: hamma qism → YouTube (rejalashtirilgan) + bot
  python uzun/tools/publish.py check              # cron: chiqqanini tekshiradi, yuklanmay qolganini qayta urinadi
  python uzun/tools/publish.py plan               # jadvalni ko'rsatish
ENV: GEOILM_BOT_TOKEN|TG_BOT_TOKEN, TG_ADMIN_CHAT_ID, YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN, [YT_CHANNEL_ID], UZUN_YT (0 — o'chirish)
"""
import datetime as dt, json, os, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))
from util import UZUN, TZ, now, probe                 # noqa: E402
import schedule                                       # noqa: E402

QF = UZUN / "state" / "queue.json"
REPO = os.environ.get("GITHUB_REPOSITORY", "abduquddus1990/geoilm")
DAYS = ["Dush", "Sesh", "Chor", "Pay", "Juma", "Shan", "Yak"]


def load():
    return json.loads(QF.read_text(encoding="utf-8")) if QF.exists() else []


def save(q):
    QF.parent.mkdir(exist_ok=True)
    QF.write_text(json.dumps(q, indent=1, ensure_ascii=False), encoding="utf-8")


def md_section(md, title):
    m = re.search(rf"^## {re.escape(title)}\s*\n(.*?)(?=^## |\Z)", md, re.S | re.M)
    return m.group(1).strip() if m else ""


def when(t):
    return f"{DAYS[t.weekday()]} {t:%d.%m %H:%M}"


def _yt_ok():
    import youtube as yt
    return yt.configured()


def yt_token(tg):
    import youtube as yt
    if os.environ.get("UZUN_YT") == "0" or not yt.configured():
        return None
    try:
        tok = yt.access_token()
        yt.check_channel(tok)
        return tok
    except Exception as ex:
        tg.message(f"⛔ <b>YouTube ulanmadi</b> — videolar botga keladi, qo'lda yukla.\n<code>{str(ex)[:600]}</code>")
        return None


def yt_upload(tok, e, B, md):
    import youtube as yt
    first = (md_section(md, "Sarlavha variantlari").splitlines() or ["1. Geoilm"])[0]
    title = re.sub(r"^\d+\.\s*", "", first).strip()
    tags = [t.strip() for t in md_section(md, "Teglar").split(",") if t.strip()]
    pub = dt.datetime.fromisoformat(e["publish_at"])
    pa = pub.astimezone(dt.timezone.utc) if pub - now() > dt.timedelta(minutes=10) else None
    vid = yt.upload(tok, B / f"{e['part']}.mp4", title, md_section(md, "Tavsif"), tags, publish_at=pa, short=e["part"] != "long")
    if e["part"] == "long" and (B / "long.jpg").exists():
        err = yt.set_thumbnail(tok, vid, B / "long.jpg")
        if err:
            e["thumb_err"] = err
    return vid


def upload(series):
    import tg
    B = UZUN / "build" / series
    q = [e for e in load() if e["series"] != series]
    times = schedule.plan(series)
    tok = yt_token(tg)
    tag = f"uzun-{series}"
    lines = []
    for part, t in times.items():
        f = B / f"{part}.mp4"
        if not f.exists():
            continue
        e = {"series": series, "part": part, "publish_at": t.isoformat(timespec="minutes"), "tag": tag, "yt": None, "announced": False}
        md = (B / f"{part}.md").read_text(encoding="utf-8")
        if tok:
            try:
                e["yt"] = yt_upload(tok, e, B, md)
            except Exception as ex:
                e["yt_err"] = str(ex)[:300]
        long = part == "long"
        url = (f"https://youtu.be/{e['yt']}" if long else f"https://youtube.com/shorts/{e['yt']}") if e["yt"] else None
        ytl = f"▶️ YouTube: {url} (⏰ {when(t)} da o'zi ochiladi)" if url else \
              (f"⚠️ YouTube'ga yuklanmadi — {when(t)} da qo'lda yukla" + (f"\n<code>{e['yt_err'][:200]}</code>" if e.get("yt_err") else ""))
        title = (md_section(md, "Sarlavha variantlari").splitlines() or [""])[0]
        try:
            v = f if f.stat().st_size <= tg.LIMIT else tg.fit_size(f, f.with_name(f"{part}_tg.mp4"), 720 if long else None)
            full = f"\n⬇️ To'liq sifat: https://github.com/{REPO}/releases/download/{tag}/{part}.mp4" if long else ""
            cap = f"{'🎬 <b>UZUN VIDEO</b>' if long else '📱 <b>SHORTS</b>'} · {when(t)}\n<b>{title}</b>\n\n{ytl}{full}"
            tg.send_video(v, cap, B / "long.jpg" if long else None)
            tg.send_doc(B / f"{part}.md", "📋 Sarlavha, tavsif, teglar, pinned comment")
            if long and (B / "long.srt").exists():
                tg.send_doc(B / "long.srt", "Subtitr (YouTube → Subtitles → Upload file)")
        except Exception as ex:
            tg.message(f"⛔ {series}/{part} botga yuborilmadi: <code>{str(ex)[:500]}</code>")
        q.append(e)
        lines.append(f"{when(t)}  {part:5} {'YouTube ✓' if e['yt'] else 'qo‘lda'}")
    q.sort(key=lambda e: e["publish_at"])
    save(q)
    tg.message(f"✅ <b>{series}</b> tayyor.\n<code>" + "\n".join(lines) + "</code>")


def fetch_release(e):
    """Build fayllari runner'da yo'q bo'lsa — GitHub Release'dan olib keladi."""
    import subprocess
    B = UZUN / "build" / e["series"]
    B.mkdir(parents=True, exist_ok=True)
    for name in (f"{e['part']}.mp4", f"{e['part']}.md", "long.jpg"):
        if not (B / name).exists():
            subprocess.run(["gh", "release", "download", e["tag"], "--repo", REPO, "-p", name, "-D", str(B), "--clobber"], capture_output=True)
    return B


def check():
    """Slot vaqti o'tgach: YouTube'da ochildimi? Yuklanmay qolganlarni qayta urinish."""
    import tg
    q = load()
    tok = None
    changed = False
    for e in q:
        t = dt.datetime.fromisoformat(e["publish_at"])
        B = UZUN / "build" / e["series"]
        if not e.get("yt") and t - now() > dt.timedelta(minutes=15) and os.environ.get("UZUN_YT") != "0" and _yt_ok():
            B = fetch_release(e)
        if not e.get("yt") and t - now() > dt.timedelta(minutes=15) and (B / f"{e['part']}.mp4").exists():
            tok = tok or yt_token(tg)
            if tok:
                try:
                    e["yt"] = yt_upload(tok, e, B, (B / f"{e['part']}.md").read_text(encoding="utf-8")); e.pop("yt_err", None); changed = True
                except Exception as ex:
                    e["yt_err"] = str(ex)[:300]
        if not e["announced"] and now() >= t + dt.timedelta(minutes=5):
            if e.get("yt"):
                tok = tok or yt_token(tg)
                st = None
                if tok:
                    import requests
                    r = requests.get("https://www.googleapis.com/youtube/v3/videos", params={"part": "status", "id": e["yt"]},
                                     headers={"Authorization": f"Bearer {tok}"}, timeout=60)
                    items = r.json().get("items", []) if r.ok else []
                    st = items[0]["status"] if items else None
                if st and st.get("privacyStatus") == "public":
                    tg.message(f"✅ Chiqdi: {e['series']} · {e['part']} — https://youtu.be/{e['yt']}")
                else:
                    tg.message(f"⚠️ {e['series']} · {e['part']} vaqti keldi, lekin YouTube'da hali <b>public</b> emas "
                               f"({(st or {}).get('privacyStatus', '?')}). Studio'da tekshir: video 'Locked as private' bo'lsa, "
                               f"API loyihasi auditdan o'tmagan — botdagi faylni qo'lda yukla.")
            else:
                tg.message(f"⏰ Hozir chiqish vaqti: {e['series']} · {e['part']}. YouTube avtomatik yuklanmagan — botdagi videoni qo'lda yukla.")
            e["announced"] = True; changed = True
    if changed:
        save(q)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "plan"
    if cmd == "upload":
        upload(sys.argv[2])
    elif cmd == "check":
        check()
    else:
        for e in schedule.episodes():
            for k, v in schedule.plan(e["series"]).items():
                print(when(v), e["series"], k)
