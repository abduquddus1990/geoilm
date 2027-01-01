"""Builds earth textures: assets/earth_8k.jpg (global) + assets/region.jpg (40-80E, 18-50N, hi-res)."""
import cv2, numpy as np
from global_land_mask import globe
cv2.setNumThreads(2)
bm = cv2.imread('build/bmng.jpg')            # 5400x2700  15 px/deg
sr = cv2.imread('build/shadedrelief.jpg')    # 10800x5400 30 px/deg
M = ~globe._mask                              # 21600x43200 True=land (120 px/deg, row0 = 90N)

def shade_from(sr_img):
    g = cv2.cvtColor(sr_img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    lo = cv2.GaussianBlur(g, (0, 0), 6)
    return np.clip((g - lo) / 40.0, -1.2, 1.2)  # hill-shade detail

def build(W, H, lon0, lon1, lat0, lat1, out):
    # sample sources in this lon/lat window
    def crop(img, ppd):
        x0 = (lon0 + 180) * ppd; x1 = (lon1 + 180) * ppd; y0 = (90 - lat1) * ppd; y1 = (90 - lat0) * ppd
        c = img[int(y0):int(np.ceil(y1)), int(x0):int(np.ceil(x1))]
        return cv2.resize(c, (W, H), interpolation=cv2.INTER_CUBIC if c.shape[1] < W else cv2.INTER_AREA)
    col = crop(bm, 15).astype(np.float32)
    sh = shade_from(crop(sr, 30)) if True else 0
    land = crop(M.astype(np.uint8) * 255, 120).astype(np.float32) / 255.0
    land = cv2.GaussianBlur(land, (0, 0), 0.7)
    b, g, r = col[..., 0], col[..., 1], col[..., 2]
    lake = ((b > r + 12) & (b > g - 4) & (b < 150)).astype(np.float32)
    lake = cv2.morphologyEx(lake, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    lake = cv2.GaussianBlur(lake, (0, 0), 1.2)
    water = np.clip(np.maximum(1 - land, lake), 0, 1)
    # land colour filled across coast mismatches (normalised convolution)
    wl = (1 - lake) * (land > .5)
    k = max(3, W // 600)
    lc = cv2.GaussianBlur(col * wl[..., None], (0, 0), k) / (cv2.GaussianBlur(wl, (0, 0), k)[..., None] + 1e-4)
    landcol = np.where((wl > .5)[..., None], col, lc)
    landcol *= (1 + 0.22 * sh[..., None])
    landcol = (landcol - 128) * 1.08 + 132          # a touch more contrast
    # ocean: deep blue with shallow coastal tint
    dist = cv2.distanceTransform(((water > .5) * 255).astype(np.uint8), cv2.DIST_L2, 5) / (W / (lon1 - lon0))  # degrees
    shallow = np.exp(-dist / 0.35)[..., None]
    deep = np.array([118, 58, 14], np.float32); mid = np.array([150, 92, 30], np.float32); sh_c = np.array([170, 150, 70], np.float32)
    oc = deep + (mid - deep) * np.exp(-dist / 2.5)[..., None] + (sh_c - mid) * shallow * .55
    oc = oc + (col - col.mean()) * .15
    out_img = landcol * (1 - water[..., None]) + oc * water[..., None]
    cv2.imwrite(out, np.clip(out_img, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
    print(out, W, H)

build(8192, 4096, -180, 180, -90, 90, 'assets/earth_8k.jpg')
build(4800, 3840, 40, 80, 18, 50, 'assets/region.jpg')   # 120 px/deg
