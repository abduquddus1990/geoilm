"""Arxiv suratlari — Wikimedia Commons'dan ANIQ fayllar (qo'lda tanlangan). Ishlatish: python tools/getimg.py"""
import json, os, sys, time, requests
ROOT = os.path.join(os.path.dirname(__file__), "..")
S = requests.Session(); S.headers["User-Agent"] = "geoilm-video-tool/1.0 (educational; github.com/abduquddus1990/geoilm)"
IMGS = [  # fayl, [Commons nomlari — birinchi topilgani], kenglik, izoh (videodagi yozuv)
    ("lesseps.jpg", ["Ferdinand de Lesseps by Nadar.jpg"], 900, None),
    ("qurilish.jpg", ["SuezCanalElGuisr.jpg"], 1400, None),
    ("nosir.jpg", ["Stevan Kragujevic, Gamal Abdel Naser u Beogradu, 1962.jpg"], 1000, None),
    ("portsaid1956.jpg", ["The Suez Crisis (operation Musketeer) 1956 MH23509.jpg",
                          "THE SUEZ CRISIS (OPERATION MUSKETEER) 1956 MH23509.jpg",
                          "The Suez Crisis (operation Musketeer) 1956 MH23500.jpg"], 1400,
     {"MH23500": "Port Said, noyabr 1956 · Britaniya desanti qirgʻoqqa tushmoqda"}),
    ("asvon.jpg", ["High Dam Burg, Aswan, Egypt, Oct 2004.jpg"], 1400, None),
    ("kesib1973.jpg", ["Egyptians Crossing Suez Canal - Flickr - The Central Intelligence Agency.jpg",
                       "Egyptians Crossing Suez Canal - Flickr - The Central Intelligence Agency (1).jpg",
                       "Bridge Crossing.jpg"], 1400, None),
    ("kempdevid.jpg", ["Close up of Menahem Begin, Jimmy Carter and Anwar Sadat at Camp David., 09-07-1978 - NARA - 181133.tif",
                       "Begin, Carter and Sadat at Camp David 1978.jpg"], 1400, None),
    ("evergiven.jpg", ["Container Ship 'Ever Given' stuck in the Suez Canal, Egypt - March 24th, 2021 cropped.jpg",
                       "Ever Given Suez Canal 24 March 2021.jpg"], 1400, None),
    # to'liq ekran suratlar (26.12)
    ("f_qantara.jpg", ["CMA CGM Thalassa (ship, 2008) 001.jpg"], 2560, None),
    ("f_portsaid.jpg", ["Conti Singa (ship, 1996) 001.jpg"], 2560, None),
    ("f_1967.jpg", ['Six Day War. An Israeli troop carrier on the east bank of the Suez Canal opposite Ismailia. June 1967. D326-110.jpg'], 2560, None),
    ("f_uss.jpg", ["USS Oscar Austin transits the Suez Canal (10025629).jpg"], 2560, None),
    ("f_evergiven.jpg", ["Container Ship 'Ever Given' stuck in the Suez Canal, Egypt - March 24th, 2021 cropped.jpg"], 2560, None),
    ("f_koprik.jpg", ["Suez Canal Bridge.jpg"], 2100, None),
    ("ochilish.jpg", ["L'inauguration du canal de Suez, 17 November 1869 Gal18 riou 001f.jpg"], 2560, None),
]
API = "https://commons.wikimedia.org/w/api.php"
def info(title, w):
    p = {"action": "query", "format": "json", "prop": "imageinfo", "iiprop": "url|size|extmetadata", "iiurlwidth": w, "titles": "File:" + title, "redirects": 1}
    for i in range(5):
        try: r = S.get(API, params=p, timeout=60).json(); break
        except Exception as e: print("  qayta urinish:", e); time.sleep(8 * (i + 1))
    else: return None
    pg = next(iter(r.get("query", {}).get("pages", {}).values()), None)
    if not pg or "imageinfo" not in pg: return None
    return pg["title"][5:], pg["imageinfo"][0]
cred = []; bad = []
os.makedirs(os.path.join(ROOT, "assets", "img"), exist_ok=True)
caps = {}
for f, ts, w, cmap in IMGS:
    x = None
    for t in ts:
        time.sleep(1.2); x = info(t, w)
        if x: break
        print("  yoʻq:", t)
    if not x: bad.append(f); print("TOPILMADI:", f); continue
    for key, c in (cmap or {}).items():
        if key in x[0]: caps[f] = c
    title, ii = x; m = ii.get("extmetadata", {})
    url = ii.get("thumburl") or ii["url"]
    for i in range(5):
        rr = S.get(url, timeout=120)
        if rr.ok and rr.headers.get("content-type", "").startswith("image"): break
        print("  yuklab olish qayta:", rr.status_code); time.sleep(8 * (i + 1))
    from PIL import Image, ImageFile; import io; ImageFile.LOAD_TRUNCATED_IMAGES = True; Image.MAX_IMAGE_PIXELS = None
    for i in range(6):   # uzilgan yuklash — qayta; oxirgi urinishlarda asl fayl
        try:
            im = Image.open(io.BytesIO(rr.content)); im.load(); break
        except Exception as e:
            print("  qayta:", e); time.sleep(5 * (i + 1)); rr = S.get(url if i < 3 else ii["url"], timeout=180)
    im = im.convert("RGB"); im.thumbnail((w, w * 2)); im.save(os.path.join(ROOT, "assets", "img", f), quality=91)
    strip = lambda s: __import__("re").sub("<[^>]+>", "", s or "").strip()
    cred.append({"file": f, "title": title, "author": strip(m.get("Artist", {}).get("value"))[:60] or "?", "license": m.get("LicenseShortName", {}).get("value", "?"),
                 "url": "https://commons.wikimedia.org/wiki/File:" + title.replace(" ", "_")})
    print(f"{f:18} ← {title} · {ii.get('thumbwidth', ii['width'])}x{ii.get('thumbheight', ii['height'])} · {cred[-1]['license']}")
json.dump(cred, open(os.path.join(ROOT, "assets", "img", "credits.json"), "w"), ensure_ascii=False, indent=1)
json.dump(caps, open(os.path.join(ROOT, "assets", "img", "captions.json"), "w"), ensure_ascii=False, indent=1)
if bad: sys.exit("Suratlar topilmadi: " + ", ".join(bad))
