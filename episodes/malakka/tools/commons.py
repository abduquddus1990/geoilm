import sys, json, requests
S = requests.Session(); S.headers["User-Agent"] = "geoilm-video-tool/1.0 (educational)"
def search(q, ns=6, n=12, ft=None):
    p = {"action":"query","format":"json","generator":"search","gsrsearch":q + (f" filetype:{ft}" if ft else ""),"gsrnamespace":ns,"gsrlimit":n,
         "prop":"imageinfo","iiprop":"url|size|extmetadata|mime|mediatype","iiurlwidth":1920}
    import time; time.sleep(2)
    try: r = S.get("https://commons.wikimedia.org/w/api.php", params=p, timeout=60).json()
    except Exception as e: print("ERR", e); return
    for pg in sorted(r.get("query",{}).get("pages",{}).values(), key=lambda x:x.get("index",0)):
        ii = pg["imageinfo"][0]; m = ii.get("extmetadata",{})
        lic = m.get("LicenseShortName",{}).get("value","?")
        print(f'{pg["title"][5:][:70]:70} {ii["width"]}x{ii["height"]} {ii.get("duration","")} {ii["size"]//1024}KB | {lic}')
for q in sys.argv[1:]:
    ft = None
    if q.startswith("V:"): q, ft = q[2:], "video"
    print("=== ", q, ft or ""); search(q, ft=ft)
