"""Bepul stok kadrlar: Pexels → Pixabay → NASA Images → Wikimedia Commons.

  PEXELS_API_KEY, PIXABAY_API_KEY — GitHub Secrets (ikkalasi ham bepul; bo'lmasa NASA + Commons ishlatiladi).
Litsenziya: Pexels/Pixabay — tijoratga ruxsat, kredit shart emas (baribir tavsifga yoziladi).
Commons — faqat Public domain / CC0 / CC BY (SA, NC, ND olinmaydi). NASA — asosan public domain.
Har kadr bir epizodda bir marta ishlatiladi (used to'plami).
"""
import hashlib, json, os, re, time
from pathlib import Path
import requests
from util import CACHE

S = requests.Session()
S.headers["User-Agent"] = "GeoilmVideoBot/1.0 (https://github.com/abduquddus1990/geoilm; educational YouTube channel)"
DIR = CACHE / "stock"
OK_LIC = re.compile(r"^(cc0|public domain|pd|cc by \d|cc-by-\d|attribution)", re.I)
BAD_LIC = re.compile(r"(sa|nc|nd)\b|share", re.I)


def _get(url, **kw):
    for k in range(3):
        try:
            r = S.get(url, timeout=40, **kw)
            if r.status_code == 429:
                time.sleep(10 * (k + 1)); continue
            return r
        except requests.RequestException:
            time.sleep(3 * (k + 1))
    return None


def _download(url, name):
    DIR.mkdir(parents=True, exist_ok=True)
    p = DIR / name
    if p.exists() and p.stat().st_size > 20000:
        return p
    for k in range(3):
        try:
            with S.get(url, timeout=180, stream=True) as r:
                if not r.ok:
                    time.sleep(3); continue
                tmp = p.with_suffix(p.suffix + ".part")
                with open(tmp, "wb") as f:
                    for ch in r.iter_content(1 << 20):
                        f.write(ch)
                if tmp.stat().st_size > 20000:
                    tmp.rename(p); return p
        except requests.RequestException:
            time.sleep(5)
    return None


# ------------------------------------------------------------ manbalar
def pexels(q, portrait, want_video=True):
    key = os.environ.get("PEXELS_API_KEY")
    if not key:
        return []
    ori = "portrait" if portrait else "landscape"
    out = []
    if want_video:
        r = _get("https://api.pexels.com/videos/search", params={"query": q, "orientation": ori, "per_page": 15, "size": "medium"},
                 headers={"Authorization": key})
        for v in (r.json().get("videos", []) if r is not None and r.ok else []):
            files = [f for f in v.get("video_files", []) if f.get("file_type") == "video/mp4" and f.get("width")]
            need = 1080 if portrait else 1920
            big = [f for f in files if max(f["width"], f["height"]) >= need and max(f["width"], f["height"]) <= 2600]
            if not big:
                big = sorted(files, key=lambda f: -f["width"])[:1]
            if big:
                f = sorted(big, key=lambda f: f["width"])[0]
                out.append({"id": f"pexels_v{v['id']}", "url": f["link"], "kind": "video", "dur": v.get("duration", 0),
                            "credit": f"Pexels / {v.get('user', {}).get('name', '')}".strip(" /"), "ext": "mp4"})
    r = _get("https://api.pexels.com/v1/search", params={"query": q, "orientation": ori, "per_page": 10}, headers={"Authorization": key})
    for p in (r.json().get("photos", []) if r is not None and r.ok else []):
        out.append({"id": f"pexels_p{p['id']}", "url": p["src"]["large2x"], "kind": "photo", "credit": f"Pexels / {p.get('photographer', '')}", "ext": "jpg"})
    return out


def pixabay(q, portrait, want_video=True):
    key = os.environ.get("PIXABAY_API_KEY")
    if not key:
        return []
    out = []
    if want_video:
        r = _get("https://pixabay.com/api/videos/", params={"key": key, "q": q, "per_page": 15, "safesearch": "true"})
        for v in (r.json().get("hits", []) if r is not None and r.ok else []):
            vv = v.get("videos", {})
            f = vv.get("large") if (vv.get("large") or {}).get("url") else vv.get("medium")
            if f and f.get("url"):
                if portrait == (f.get("height", 0) > f.get("width", 1)) or not portrait:
                    out.append({"id": f"pixabay_v{v['id']}", "url": f["url"], "kind": "video", "dur": v.get("duration", 0),
                                "credit": f"Pixabay / {v.get('user', '')}", "ext": "mp4"})
    r = _get("https://pixabay.com/api/", params={"key": key, "q": q, "per_page": 10, "image_type": "photo", "safesearch": "true",
                                                  "orientation": "vertical" if portrait else "horizontal"})
    for p in (r.json().get("hits", []) if r is not None and r.ok else []):
        out.append({"id": f"pixabay_p{p['id']}", "url": p.get("largeImageURL"), "kind": "photo", "credit": f"Pixabay / {p.get('user', '')}", "ext": "jpg"})
    return out


def nasa(q, portrait, want_video=True):
    r = _get("https://images-api.nasa.gov/search", params={"q": q, "media_type": "image", "page_size": 12})
    out = []
    for it in (r.json().get("collection", {}).get("items", []) if r is not None and r.ok else []):
        d = (it.get("data") or [{}])[0]
        href = next((l["href"] for l in it.get("links", []) if l.get("render") == "image"), None)
        if href:
            big = href.replace("~thumb", "~large")
            out.append({"id": f"nasa_{d.get('nasa_id')}", "url": big, "kind": "photo", "credit": "NASA", "ext": "jpg"})
    return out


def commons(q, portrait, want_video=True):
    out = []
    for ft in (["video", "bitmap"] if want_video else ["bitmap"]):
        r = _get("https://commons.wikimedia.org/w/api.php", params={
            "action": "query", "format": "json", "generator": "search", "gsrnamespace": 6, "gsrlimit": 15,
            "gsrsearch": f"{q} filetype:{ft}", "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime",
            "iiurlwidth": 1920 if not portrait else 1280})
        pages = (r.json().get("query", {}).get("pages", {}) if r is not None and r.ok else {})
        for pg in pages.values():
            ii = (pg.get("imageinfo") or [{}])[0]
            em = ii.get("extmetadata", {})
            lic = (em.get("LicenseShortName", {}) or {}).get("value", "")
            if not OK_LIC.search(lic) or BAD_LIC.search(lic.lower().replace("cc by", "")):
                continue
            artist = re.sub(r"<[^>]+>", "", (em.get("Artist", {}) or {}).get("value", "")).strip()[:60]
            title = pg.get("title", "").replace("File:", "")
            keys = [w for w in re.findall(r"[a-z]{4,}", q.lower()) if w not in ("aerial", "close", "night", "with", "from")]
            if re.search(r"goes|viirs|modis|noaa|landsat|sentinel|satellite|\bmap\b|chart|diagram|logo|graph|flag|coat of arms", title.lower()) \
                    and not re.search(r"satellite|nasa|space", q.lower()):
                continue                     # ob-havo/sun'iy yo'ldosh suratlari stok o'rniga chiqmasin
            if keys and not any(k[:5] in title.lower() for k in keys):
                continue                     # Commons qidiruvi tasodifiy natija beradi — nomida kalit so'z bo'lsin
            cred = f"Wikimedia Commons / {artist or title} ({lic})"
            if ft == "video" and ii.get("mime", "").startswith("video"):
                if (ii.get("width") or 0) >= 1000:
                    out.append({"id": "commons_" + hashlib.md5(title.encode()).hexdigest()[:10], "url": ii["url"], "kind": "video",
                                "dur": 0, "credit": cred, "ext": ii["url"].rsplit(".", 1)[-1][:5]})
            elif ft == "bitmap" and (ii.get("width") or 0) >= 1200:
                out.append({"id": "commons_" + hashlib.md5(title.encode()).hexdigest()[:10], "url": ii.get("thumburl") or ii["url"],
                            "kind": "photo", "credit": cred, "ext": "jpg"})
    return out


SOURCES = [pexels, pixabay, nasa, commons]


def find(query, portrait, used, need_dur=4.0, prefer_video=True):
    """Birinchi mos, hali ishlatilmagan kadrni yuklab beradi: {path, kind, credit} yoki None."""
    if os.environ.get("GEOILM_NO_STOCK"):
        return _local_test(query, used)
    srcs = SOURCES if "nasa" not in query.lower() else [nasa] + SOURCES
    for fn in srcs:
        if fn is nasa and not any(w in query.lower() for w in ("nasa", "from space", "satellite", "astronaut")):
            continue
        try:
            cands = fn(query, portrait, prefer_video)
        except Exception as ex:
            print("  stok xato", fn.__name__, ex); cands = []
        cands = [c for c in cands if c["id"] not in used]
        if prefer_video:
            cands.sort(key=lambda c: (c["kind"] != "video", c.get("dur", 0) and c.get("dur", 0) < need_dur * 0.5))
        for c in cands[:4]:
            p = _download(c["url"], f"{c['id']}.{c['ext']}")
            if p:
                used.add(c["id"])
                return {"path": str(p), "kind": c["kind"], "credit": c["credit"], "id": c["id"]}
    return None


def _local_test(query, used):
    """Internetsiz sinov: Blue Marble'dan tasodifiy hudud rasmi (faqat lokal tekshiruv uchun)."""
    import cv2, random
    from util import REPO
    p = DIR / f"test_{abs(hash(query)) % 10000}.jpg"
    if not p.exists():
        DIR.mkdir(parents=True, exist_ok=True)
        im = cv2.imread(str(REPO / "quiz_generator" / "tex" / "day.jpg"))
        r = random.Random(query)
        x, y = r.randint(0, 6000), r.randint(800, 2600)
        cv2.imwrite(str(p), im[y:y + 1100, x:x + 1960])
    return {"path": str(p), "kind": "photo", "credit": "test", "id": p.stem}
