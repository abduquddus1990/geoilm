"""Arxiv suratlari — Wikimedia Commons'dan ANIQ fayllar (qo'lda tanlangan). Ishlatish: python tools/getimg.py"""
import json, os, sys, time, requests
ROOT = os.path.join(os.path.dirname(__file__), "..")
S = requests.Session(); S.headers["User-Agent"] = "geoilm-video-tool/1.0 (educational; github.com/abduquddus1990/geoilm)"
IMGS = [  # fayl, [Commons nomlari — birinchi topilgani], kenglik, izoh
    ("f_enterprise.jpg", ["Flickr - Official U.S. Navy Imagery - USS Enterprise and USS Vicksburg transit the Bab el-Mandeb Strait..jpg"], 2560, None),
    ("f_perim.jpg", ["Perim and Shaikh Said Peninsula.jpg"], 2560, None),
    ("perim1904.jpg", ["Zicht op baai met vissersboten in Perim, RP-F-F16253-A.jpg"], 1500, None),
    ("f_adan1967.jpg", ["Aden- 1967 (8196340177).jpg"], 2560, None),
    ("kesib1973.jpg", ["Egyptians Crossing Suez Canal - Flickr - The Central Intelligence Agency.jpg",
                       "Egyptians Crossing Suez Canal - Flickr - The Central Intelligence Agency (1).jpg", "Bridge Crossing.jpg"], 1400, None),
    ("f_lemonnye.jpg", ["U.S. Airmen with the 303rd Expeditionary Rescue Squadron load a U.S. Air Force HH-60W Jolly Green II into a C-5M Super Galaxy prior to redeploying at Camp Lemonnier, Djibouti, Oct. 29, 2023.jpg"], 2560, None),
    ("xitoy_aqsh.jpg", ["CJTF-HOA 161107-Z-BT533-029.jpg"], 1500, None),
    ("f_jibuti_port.jpg", ["The container terminal at the Port of Djibouti.jpg"], 2560, None),
    ("f_galaxy.jpg", ["Car carrier Galaxy Leader.jpg"], 2560, None),
    ("f_ike.jpg", ["IKE Conducts Flight Operations in 5th Fleet Area of Operations (8223320).jpg"], 2560, None),
    ("f_kabel.jpg", ["Cable Ship - Global Sentinel - Tyco Telecom.jpg"], 2560, None),
    ("f_panama.jpg", ["Miraflores Locks, Panama - 11.jpg"], 2560, None),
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
