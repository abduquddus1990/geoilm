import sys, json, os, time, requests
S = requests.Session(); S.headers["User-Agent"] = "geoilm-video-tool/1.0 (educational documentary)"
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
credits = []
for spec in sys.argv[2:]:
    name, title = spec.split("=", 1)
    for attempt in range(4):
        try:
            r = S.get("https://commons.wikimedia.org/w/api.php", params={"action":"query","format":"json","titles":"File:"+title,
                "prop":"imageinfo","iiprop":"url|extmetadata","iiurlwidth":2560}, timeout=60).json(); break
        except Exception as e: print("retry", e); time.sleep(10)
    pg = next(iter(r["query"]["pages"].values())); ii = pg["imageinfo"][0]; m = ii["extmetadata"]
    url = ii["thumburl"] if ii.get("thumburl") and ii.get("thumbwidth",0) < ii.get("width",0) else ii["url"]
    from urllib.parse import urlparse; ext = os.path.splitext(urlparse(url).path)[1].lower(); ext = ".jpg" if ext in (".jpeg", ".tif", ".tiff") and "thumb" in url else ext
    for k in range(6):
        resp = S.get(url, timeout=300)
        if resp.ok and len(resp.content) > 20000: break
        print("  kutish", resp.status_code); time.sleep(90)
    data = resp.content
    open(os.path.join(out, name + ext), "wb").write(data)
    import re
    art = re.sub("<[^>]+>", "", m.get("Artist",{}).get("value","?")).strip()
    credits.append({"file": name+ext, "title": title, "author": art, "license": m.get("LicenseShortName",{}).get("value","?"), "url": ii["descriptionurl"]})
    print(name, len(data)//1024, "KB", credits[-1]["license"], art[:40]); time.sleep(60)
p = os.path.join(out, "credits.json"); old = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else []
old = [c for c in old if c["file"] not in {x["file"] for x in credits}] + credits
json.dump(old, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
