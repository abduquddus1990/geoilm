"""Arxiv suratlari — Wikimedia Commons'dan ANIQ fayllar (qo'lda tanlangan). Ishlatish: python tools/getimg.py"""
import json, os, sys, time, requests
ROOT = os.path.join(os.path.dirname(__file__), "..")
S = requests.Session(); S.headers["User-Agent"] = "geoilm-video-tool/1.0 (educational; github.com/abduquddus1990/geoilm)"
IMGS = [  # fayl, Commons nomi (yoki qidiruv), kenglik
    ("lesseps.jpg", "Ferdinand de Lesseps by Nadar.jpg", 900),
    ("qurilish.jpg", "SuezCanalElGuisr.jpg", 1400),
    ("ochilish.jpg", "L'inauguration du canal de Suez, 17 November 1869 Gal18 riou 001f.jpg", 1920),
    ("nosir.jpg", "Stevan Kragujevic, Gamal Abdel Naser u Beogradu, 1962.jpg", 1000),
    ("portsaid1956.jpg", "?MH 23509 Suez Port Said oil tanks smoke 1956", 1400),
    ("asvon.jpg", "High Dam Burg, Aswan, Egypt, Oct 2004.jpg", 1400),
    ("kesib1973.jpg", "?Egyptians Crossing Suez Canal Central Intelligence Agency", 1400),
    ("kempdevid.jpg", "Close up of Menahem Begin, Jimmy Carter and Anwar Sadat at Camp David., 09-07-1978 - NARA - 181133.tif", 1400),
    ("evergiven.jpg", "Container Ship 'Ever Given' stuck in the Suez Canal, Egypt - March 24th, 2021 cropped.jpg", 1400),
]
API = "https://commons.wikimedia.org/w/api.php"
def info(title, w):
    p = {"action": "query", "format": "json", "prop": "imageinfo", "iiprop": "url|size|extmetadata", "iiurlwidth": w}
    if title.startswith("?"):
        p.update(generator="search", gsrsearch=title[1:], gsrnamespace=6, gsrlimit=1)
    else:
        p["titles"] = "File:" + title
    r = S.get(API, params=p, timeout=60).json()
    pg = next(iter(r.get("query", {}).get("pages", {}).values()), None)
    if not pg or "imageinfo" not in pg: return None
    return pg["title"][5:], pg["imageinfo"][0]
cred = []; bad = []
os.makedirs(os.path.join(ROOT, "assets", "img"), exist_ok=True)
for f, t, w in IMGS:
    time.sleep(1.5)
    x = info(t, w)
    if not x: bad.append(f); print("TOPILMADI:", f, t); continue
    title, ii = x; m = ii.get("extmetadata", {})
    url = ii.get("thumburl") or ii["url"]
    open(os.path.join(ROOT, "assets", "img", f), "wb").write(S.get(url, timeout=120).content)
    strip = lambda s: __import__("re").sub("<[^>]+>", "", s or "").strip()
    cred.append({"file": f, "title": title, "author": strip(m.get("Artist", {}).get("value"))[:60] or "?", "license": m.get("LicenseShortName", {}).get("value", "?"),
                 "url": "https://commons.wikimedia.org/wiki/File:" + title.replace(" ", "_")})
    print(f"{f:18} ← {title} · {ii.get('thumbwidth', ii['width'])}x{ii.get('thumbheight', ii['height'])} · {cred[-1]['license']}")
json.dump(cred, open(os.path.join(ROOT, "assets", "img", "credits.json"), "w"), ensure_ascii=False, indent=1)
if bad: sys.exit("Suratlar topilmadi: " + ", ".join(bad))
