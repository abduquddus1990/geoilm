"""EOX Sentinel-2 cloudless (2016, CC BY 4.0) plitkalaridan ekvidistant (lon/lat) mozaika yasaydi.
Ishlatish: python tiles.py <chiqish.jpg> <zoom> <lon0> <lon1> <lat0> <lat1> <px_per_deg>"""
import sys, os, math, io, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np, requests
from PIL import Image

URL = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg"
CACHE = os.path.join(os.path.dirname(__file__), "..", "assets", "raw", "tiles")
S = requests.Session(); S.headers["User-Agent"] = "geoilm-video-tool/1.0"


def tile(z, x, y):
    p = os.path.join(CACHE, f"{z}_{x}_{y}.jpg")
    if not os.path.exists(p):
        for k in range(5):
            try:
                r = S.get(URL.format(z=z, x=x, y=y), timeout=60)
                if r.ok: open(p, "wb").write(r.content); break
            except Exception: pass
            time.sleep(2 * (k + 1))
    return p


def merc_y(lat, z):
    s = math.sin(math.radians(lat)); return (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * 256 * 2 ** z


def main():
    out, z, lon0, lon1, lat0, lat1, ppd = sys.argv[1], int(sys.argv[2]), *map(float, sys.argv[3:8])
    os.makedirs(CACHE, exist_ok=True)
    n = 2 ** z
    px0, px1 = (lon0 + 180) / 360 * 256 * n, (lon1 + 180) / 360 * 256 * n
    py0, py1 = merc_y(lat1, z), merc_y(lat0, z)
    tx0, tx1, ty0, ty1 = int(px0 // 256), int(px1 // 256), int(py0 // 256), int(py1 // 256)
    jobs = [(z, x, y) for y in range(ty0, ty1 + 1) for x in range(tx0, tx1 + 1)]
    print(f"{len(jobs)} plitka", flush=True)
    with ThreadPoolExecutor(6) as ex:
        paths = list(ex.map(lambda j: tile(*j), jobs))
    W, H = (tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256
    merc = Image.new("RGB", (W, H))
    for (zz, x, y), p in zip(jobs, paths):
        try: merc.paste(Image.open(p).convert("RGB"), ((x - tx0) * 256, (y - ty0) * 256))
        except Exception as e: print("yo'q:", p, e)
    M = np.asarray(merc)
    ow, oh = int((lon1 - lon0) * ppd), int((lat1 - lat0) * ppd)
    lons = lon0 + (np.arange(ow) + 0.5) / ow * (lon1 - lon0)
    lats = lat1 - (np.arange(oh) + 0.5) / oh * (lat1 - lat0)
    X = ((lons + 180) / 360 * 256 * n - tx0 * 256)
    s = np.sin(np.radians(lats)); Y = (0.5 - np.log((1 + s) / (1 - s)) / (4 * np.pi)) * 256 * n - ty0 * 256
    xi = np.clip(X, 0, W - 1.001); yi = np.clip(Y, 0, H - 1.001)
    x0 = xi.astype(int); y0 = yi.astype(int); fx = (xi - x0)[None, :, None]; fy = (yi - y0)[:, None, None]
    a = M[y0][:, x0].astype(np.float32); b = M[y0][:, x0 + 1]; c = M[y0 + 1][:, x0]; d = M[y0 + 1][:, x0 + 1]
    E = a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy
    Image.fromarray(E.clip(0, 255).astype(np.uint8)).save(out, quality=92)
    print("ok", out, ow, oh)


if __name__ == "__main__":
    main()
