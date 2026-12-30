"""YouTube navbati: yuklash, aniq vaqtda ochilish, nom, tavsif, teg, muqova va birinchi izoh.

  python uzun/navbat/navbat.py royxat         navbat va holat
  python uzun/navbat/navbat.py tekshir        hech narsa yuklamaydi: matnlar va fayllar joyidami
  python uzun/navbat/navbat.py yukla          tayyorlarini YouTube'ga rejalashtiradi, chiqqanlariga izoh yozadi
  python uzun/navbat/navbat.py bekor <id>     rejadan olib tashlaydi (video private bo'lib qoladi)

Reja: navbat.json (qo'lda tahrirlanadi). Holat: holat.json (dastur yozadi, qo'l bilan tegilmaydi).
"""
import datetime as dt, json, os, re, sys, tempfile
from pathlib import Path
import requests

HERE = Path(__file__).resolve().parent
REPO_DIR = HERE.parents[1]
sys.path.insert(0, str(REPO_DIR / "uzun" / "engine"))
import youtube as yt  # noqa: E402

REPO = os.environ.get("GITHUB_REPOSITORY", "abduquddus1990/geoilm")
TZ = dt.timezone(dt.timedelta(hours=5))
REJA, HOLAT = HERE / "navbat.json", HERE / "holat.json"
SLOTLAR = (13,)                          # o'tib ketgan video shu soatlardan birinchi bo'shiga suriladi
UZUN_NOM = {"suvaysh": "suvaysh", "bob-al-mandab": "bob al-mandab"}   # to'liq videoni kanaldan nomi bo'yicha topish


def now():
    return dt.datetime.now(TZ)


def vaqt(s):
    return dt.datetime.fromisoformat(s).replace(tzinfo=TZ)


def load():
    q = json.loads(REJA.read_text(encoding="utf-8"))
    h = json.loads(HOLAT.read_text(encoding="utf-8")) if HOLAT.exists() else {}
    return q, h


def save(h):
    HOLAT.write_text(json.dumps(h, ensure_ascii=False, indent=1), encoding="utf-8")


def bot(text):
    tok, chat = os.environ.get("GEOILM_BOT_TOKEN") or os.environ.get("TG_BOT_TOKEN"), os.environ.get("TG_ADMIN_CHAT_ID")
    print(text)
    if tok and chat:
        try:
            requests.post(f"https://api.telegram.org/bot{tok}/sendMessage", timeout=60,
                          data={"chat_id": chat, "text": text[:4000], "disable_web_page_preview": "true"})
        except requests.RequestException as e:
            print("bot xabari ketmadi:", type(e).__name__)


def url(e, fayl):
    return f"https://github.com/{REPO}/releases/download/{e['reliz']}/{fayl}"


RELIZLAR = {}


def bormi(e, fayl):
    """Reliz ichida fayl to'liq yuklanganmi (GitHub API orqali)."""
    if e["reliz"] not in RELIZLAR:
        t = os.environ.get("GH_TOKEN")
        r = requests.get(f"https://api.github.com/repos/{REPO}/releases/tags/{e['reliz']}", timeout=60,
                         headers={"Authorization": f"Bearer {t}"} if t else {})
        if r.status_code not in (200, 404):
            raise RuntimeError(f"GitHub API {r.status_code}: {r.text[:200]}")
        RELIZLAR[e["reliz"]] = {a["name"] for a in r.json().get("assets", []) if a["state"] == "uploaded"}
    return fayl in RELIZLAR[e["reliz"]]


def yuklab_ol(e, fayl, papka):
    p = Path(papka) / fayl
    with requests.get(url(e, fayl), stream=True, timeout=300) as r:
        r.raise_for_status()
        with open(p, "wb") as f:
            for b in r.iter_content(1 << 20):
                f.write(b)
    return p


def tozala(s):
    return s.replace("<", "‹").replace(">", "›").strip()        # YouTube < va > belgilarini qabul qilmaydi


def matnlar(e, uzun_link=None):
    """(nom, tavsif, teglar, izoh)"""
    if e["tur"] == "uzun":
        ep = REPO_DIR / "episodes" / e["epizod"]
        M = json.loads((ep / "meta.json").read_text(encoding="utf-8"))
        ch = json.loads((ep / "chapters.json").read_text(encoding="utf-8"))
        cred = json.loads((ep / "assets" / "img" / "credits.json").read_text(encoding="utf-8"))
        d = M["description"].replace("{chapters}", "\n".join(f"{int(t // 60):02d}:{int(t % 60):02d} {n}" for t, n in ch if t > 0))
        d += "\n\nManbalar:\n" + "\n".join(M["sources"])
        d += ("\n\nMualliflik:\nSun'iy yo'ldosh: Sentinel-2 cloudless 2016 © EOX IT Services (CC BY 4.0), Copernicus Sentinel ma'lumotlari\n"
              "Yer teksturalari: Solar System Scope (CC BY 4.0)\nMusiqa: \"Lightless Dawn\", \"Desert City\" — Kevin MacLeod (incompetech.com), CC BY 4.0\n"
              "Suratlar (Wikimedia Commons):\n" + "\n".join(f"• {c['title']} — {c['author']}, {c['license']}" for c in cred))
        return tozala(M["title"]), tozala(d), M["tags"], M["pinned_comment"]
    d = e["tavsif"] + (f"\n\n▶️ To'liq video: {uzun_link}" if uzun_link else "\n\n▶️ To'liq video Geoilm kanalida")
    d += ("\n\nSun'iy yo'ldosh: Sentinel-2 cloudless 2016 © EOX (CC BY 4.0). Yer teksturalari: Solar System Scope (CC BY 4.0). "
          "Musiqa: \"Lightless Dawn\" — Kevin MacLeod (CC BY 4.0). Suratlar: Wikimedia Commons, mualliflari to'liq video tavsifida."
          "\n\n#Shorts #geoilm #geografiya")
    return tozala(e["nom"]), tozala(d), e["teglar"], e["izoh"]


def api(tok, method, path, **kw):
    r = requests.request(method, f"{yt.API}/{path}", headers={"Authorization": f"Bearer {tok}"}, timeout=60, **kw)
    if r.status_code >= 400:
        raise RuntimeError(f"YouTube {path} {r.status_code}: {r.text[:300]}")
    return r.json() if r.text else {}


def kanal_videolari(tok):
    """Kanaldagi oxirgi 100 ta video (rejalashtirilganlari ham): [(id, nom)]"""
    up = api(tok, "GET", "channels", params={"part": "contentDetails", "mine": "true"})["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
    out, page = [], None
    for _ in range(2):
        p = {"part": "snippet", "playlistId": up, "maxResults": 50}
        if page:
            p["pageToken"] = page
        j = api(tok, "GET", "playlistItems", params=p)
        out += [(i["snippet"]["resourceId"]["videoId"], i["snippet"]["title"]) for i in j.get("items", [])]
        page = j.get("nextPageToken")
        if not page:
            break
    return out


def norm(s):
    return re.sub(r"[ʻʼ'‘’`]", "", s.lower()).strip()


def uzun_link(e, q, h, videolar):
    for x in q:
        if x["tur"] == "uzun" and x["epizod"] == e["epizod"] and h.get(x["id"], {}).get("yt"):
            return f"https://youtu.be/{h[x['id']]['yt']}"
    kalit, qisqa = UZUN_NOM.get(e["epizod"], e["epizod"]), {norm(x["nom"]) for x in q if x["tur"] == "short"}
    for vid, nom in videolar:
        if norm(nom).startswith(kalit) and norm(nom) not in qisqa:
            return f"https://youtu.be/{vid}"
    return None


def bosh_slot(band):
    t = now() + dt.timedelta(minutes=30)
    for k in range(60):
        for soat in SLOTLAR:
            c = dt.datetime.combine(t.date() + dt.timedelta(days=k), dt.time(soat), TZ)
            if c > t and c not in band:
                return c
    raise RuntimeError("bo'sh vaqt topilmadi")


def yukla():
    q, h = load()
    if not yt.configured():
        raise SystemExit("YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN topilmadi")
    tok = yt.access_token()
    _, kanal = yt.check_channel(tok)
    if "geo" not in kanal.lower():
        bot(f"⛔ YouTube tokeni «{kanal}» kanaliniki, Geoilm emas. Hech narsa yuklanmadi.")
        raise SystemExit(1)
    videolar = kanal_videolari(tok)
    band = {vaqt(h.get(e["id"], {}).get("chiqish") or e["chiqish"]) for e in q}
    xato = 0
    for e in q:
        s = h.setdefault(e["id"], {})
        if s.get("yt") or s.get("bekor"):
            continue
        try:
            if not bormi(e, e["fayl"]):
                print(f"{e['id']}: fayl hali tayyor emas ({e['reliz']}/{e['fayl']})")
                continue
            nom, tavsif, teg, _ = matnlar(e, uzun_link(e, q, h, videolar) if e["tur"] == "short" else None)
            bor = next((v for v, n in videolar if n.strip() == nom[:100].strip()), None)
            if bor:                                     # oldingi urinishda yoki qo'lda yuklangan — ikkinchi marta yuklanmaydi
                s.update(yt=bor, chiqish=e["chiqish"], oldin_bor=True); save(h)
                bot(f"ℹ️ {e['id']} kanalda allaqachon bor: https://youtu.be/{bor}")
                continue
            t = vaqt(e["chiqish"])
            if t < now() + dt.timedelta(minutes=20):
                t = bosh_slot(band); band.add(t)
            with tempfile.TemporaryDirectory() as tmp:
                f = yuklab_ol(e, e["fayl"], tmp)
                vid = yt.upload(tok, f, nom, tavsif, teg, publish_at=t.astimezone(dt.timezone.utc), short=e["tur"] == "short")
                s.update(yt=vid, chiqish=t.strftime("%Y-%m-%dT%H:%M")); save(h)      # darhol saqlanadi
                izoh = ""
                if e.get("muqova"):
                    err = yt.set_thumbnail(tok, vid, yuklab_ol(e, e["muqova"], tmp))
                    izoh = f"\n⚠️ Muqova qo'yilmadi: {err}" if err else "\n🖼 Muqova qo'yildi"
            videolar.insert(0, (vid, nom))
            bot(f"✅ Navbatga qo'yildi: {nom}\n⏰ {t:%d.%m %H:%M}\nhttps://youtu.be/{vid}{izoh}\nTo'xtatish: navbat.py bekor {e['id']}")
        except Exception as ex:
            xato += 1
            bot(f"⛔ {e['id']} yuklanmadi: {str(ex)[:500]}")
    izohlar(tok, q, h)
    save(h)
    if xato:
        raise SystemExit(1)


def izohlar(tok, q, h):
    """Video ochilgach birinchi izohni yozadi (yopiq videoga izoh yozib bo'lmaydi)."""
    kut = [e for e in q if h.get(e["id"], {}).get("yt") and not h[e["id"]].get("izoh") and not h[e["id"]].get("bekor")
           and now() >= vaqt(h[e["id"]]["chiqish"])]
    if not kut:
        return
    st = {i["id"]: i["status"] for i in api(tok, "GET", "videos", params={"part": "status", "id": ",".join(h[e["id"]]["yt"] for e in kut)})["items"]}
    for e in kut:
        s = h[e["id"]]; holat = st.get(s["yt"], {}).get("privacyStatus")
        if holat != "public":
            if not s.get("ogoh") and now() > vaqt(s["chiqish"]) + dt.timedelta(minutes=20):
                bot(f"⚠️ {e['id']} vaqti keldi, lekin video «{holat}» holatida. YouTube Studio'da tekshir: https://studio.youtube.com/video/{s['yt']}")
                s["ogoh"] = True
            continue
        try:
            matn = matnlar(e)[3]
            api(tok, "POST", "commentThreads", params={"part": "snippet"},
                json={"snippet": {"videoId": s["yt"], "topLevelComment": {"snippet": {"textOriginal": matn}}}})
            s["izoh"] = True; save(h)
            bot(f"🎉 Chiqdi: https://youtu.be/{s['yt']}\n💬 Izoh yozildi. Qadab qo'yish (pin) faqat qo'lda: izoh yonidagi ⋮ → Pin.")
        except Exception as ex:
            if not s.get("izoh_xato"):
                bot(f"⚠️ {e['id']} izohi yozilmadi: {str(ex)[:300]}")
            s["izoh_xato"] = True


def bekor(i):
    q, h = load()
    if i not in {e["id"] for e in q}:
        raise SystemExit("Bunday id yo'q. Bor: " + ", ".join(e["id"] for e in q))
    s = h.setdefault(i, {})
    if s.get("yt"):
        tok = yt.access_token()
        yt.check_channel(tok)
        st = api(tok, "GET", "videos", params={"part": "status", "id": s["yt"]})["items"][0]["status"]
        if st["privacyStatus"] == "public":
            raise SystemExit("Video allaqachon ochiq. Yopish uchun YouTube Studio'dan foydalan.")
        api(tok, "PUT", "videos", params={"part": "status"}, json={"id": s["yt"], "status": {
            "privacyStatus": "private", "selfDeclaredMadeForKids": False, "embeddable": True}})
    s["bekor"] = True; save(h)
    bot(f"🛑 {i} rejadan olib tashlandi.")


def royxat():
    q, h = load()
    for e in q:
        s = h.get(e["id"], {})
        t = vaqt(s.get("chiqish") or e["chiqish"])
        hol = "bekor" if s.get("bekor") else "chiqdi, izoh bor" if s.get("izoh") else "YouTube'da rejada" if s.get("yt") else "kutmoqda"
        print(f"{t:%d.%m %H:%M}  {e['id']:12} {hol:20} {'https://youtu.be/' + s['yt'] if s.get('yt') else ''}")


def tekshir():
    q, _ = load(); yomon = 0
    if len({e["id"] for e in q}) != len(q) or len({e["chiqish"] for e in q}) != len(q):
        print("⛔ id yoki chiqish vaqti takrorlangan"); yomon += 1
    for e in q:
        nom, tavsif, teg, izoh = matnlar(e, "https://youtu.be/XXXXXXXXXXX")
        kam = [x for x, y in (("nom>100", len(nom) > 100), ("tavsif>4900", len(tavsif) > 4900), ("izoh yo'q", not izoh), ("teg yo'q", not teg)) if y]
        fayl = "bor" if bormi(e, e["fayl"]) else "hali yo'q"
        yomon += bool(kam)
        print(f"{e['id']:12} nom {len(nom):3} · tavsif {len(tavsif):4} · fayl {fayl:9} {'⛔ ' + ', '.join(kam) if kam else 'OK'}")
    print("YouTube kalitlari:", "bor" if yt.configured() else "bu muhitda yo'q (GitHub Secrets'da bo'lsa yetadi)")
    raise SystemExit(1 if yomon else 0)


if __name__ == "__main__":
    c = sys.argv[1] if len(sys.argv) > 1 else "royxat"
    if c == "bekor" and len(sys.argv) > 2:
        bekor(sys.argv[2])
    elif c in ("royxat", "tekshir", "yukla"):
        {"royxat": royxat, "tekshir": tekshir, "yukla": yukla}[c]()
    else:
        raise SystemExit(__doc__)
