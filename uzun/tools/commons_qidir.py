"""Wikimedia Commons'dan nomzod suratlar: python commons_qidir.py <sorovlar.json> <papka> → varaqlar (jpg) + ro'yxat (json)"""
import json, sys, os, io, time, re, requests
from PIL import Image, ImageDraw
Q = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
S = requests.Session(); S.headers["User-Agent"] = "geoilm-video-tool/1.0 (educational; github.com/abduquddus1990/geoilm)"
def get(u, **k):
    for i in range(5):
        try:
            r = S.get(u, timeout=60, **k)
            if r.ok: return r
        except Exception as e: print(e)
        time.sleep(3 * (i + 1))
allr = {}
for key, q in Q.items():
    for tr in range(6):
      time.sleep(3 + 15 * tr)
      r = get("https://commons.wikimedia.org/w/api.php", params={"action": "query", "format": "json", "generator": "search", "gsrsearch": q + " filetype:bitmap", "gsrnamespace": 6, "gsrlimit": 40,
            "prop": "imageinfo", "iiprop": "url|size|extmetadata", "iiurlwidth": 480})
      r = r.json() if r else {}
      if "query" in r or "error" not in r and r: break
      print(key, str(r)[:200])
    L = sorted(r.get("query", {}).get("pages", {}).values(), key=lambda p: p["index"]); rows = []
    sh = Image.new("RGB", (4 * 480, 4 * 380), "#111"); d = ImageDraw.Draw(sh)
    for p in L:
        ii = p["imageinfo"][0]; m = ii.get("extmetadata", {}); lic = m.get("LicenseShortName", {}).get("value", "?")
        if ii["width"] < 1600 or ii["width"] < ii["height"] * 1.15 or re.search("NC|ND|Fair", lic): continue
        t = get(ii["thumburl"]); time.sleep(1)
        if not t: continue
        i = len(rows); im = Image.open(io.BytesIO(t.content)).convert("RGB"); im.thumbnail((476, 330)); x, y = i % 4 * 480, i // 4 * 380; sh.paste(im, (x, y))
        d.text((x + 4, y + 336), f"{i}: {p['title'][5:80]}", fill="#ff0"); d.text((x + 4, y + 352), f"{ii['width']}x{ii['height']} {lic} {re.sub('<[^>]+>','',m.get('DateTimeOriginal',{}).get('value',''))[:30]}", fill="#fff")
        rows.append(dict(i=i, title=p["title"][5:], w=ii["width"], h=ii["height"], lic=lic, desc=re.sub("<[^>]+>", "", m.get("ImageDescription", {}).get("value", ""))[:300], date=m.get("DateTimeOriginal", {}).get("value", "")[:60]))
        if len(rows) == 16: break
    sh.save(f"{out}/{key}.jpg", quality=82); allr[key] = rows; print(key, len(rows))
json.dump(allr, open(f"{out}/royxat.json", "w"), ensure_ascii=False, indent=1)
