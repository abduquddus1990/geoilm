"""Bright illustrated map texture for the close-up region: assets/map.jpg (lon 40..80, lat 18..50)."""
import json, numpy as np, cv2, cairocffi as cairo
cv2.setNumThreads(2)
LON0, LON1, LAT0, LAT1 = 40, 80, 18, 50
W, H = 6144, 4915
sx = W / (LON1 - LON0); sy = H / (LAT1 - LAT0)
P = lambda lon, lat: ((lon - LON0) * sx, (LAT1 - lat) * sy)
m = json.load(open('build/map.json'))
BASE = {'Uzbekistan': '#F4B762', 'Turkmenistan': '#F2D98A', 'Iran': '#EBC291', 'Afghanistan': '#DDB487', 'Kazakhstan': '#DCD48C',
        'Kyrgyzstan': '#BFD68A', 'Tajikistan': '#CDD08E', 'Pakistan': '#D3D99A', 'Russia': '#CFDCA0', 'China': '#E6D2A2',
        'India': '#DCD69C', 'Oman': '#F0D49C', 'United Arab Emirates': '#F0D49C', 'Saudi Arabia': '#F2D39A', 'Iraq': '#E8CB98',
        'Azerbaijan': '#D3D79A', 'Georgia': '#C7D894', 'Armenia': '#DCCB98', 'Turkey': '#DCD29C', 'Qatar': '#F0D49C', 'Kuwait': '#F0D49C', 'Bahrain': '#F0D49C'}
hx = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))

def path(ctx, ring):
    for i, (x, y) in enumerate(ring):
        px, py = P(x, y)
        (ctx.line_to if i else ctx.move_to)(px, py)
    ctx.close_path()

def surf():
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); return s, cairo.Context(s)
def arr(s):
    a = np.frombuffer(s.get_data(), np.uint8).reshape(H, s.get_stride() // 4, 4)[:, :W]
    return a.copy()

# 1. country base colours (land mask = alpha)
s, c = surf()
for co in m['countries']:
    c.set_source_rgb(*hx(BASE.get(co['name'], '#E3CFA0')))
    c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
    for poly in co['polys']:
        for ring in poly: path(c, ring)
        c.fill()
A = arr(s); land = A[..., 3].astype(np.float32) / 255; base = A[..., :3].astype(np.float32)  # BGR premult (alpha 1 inside)
base = base / np.maximum(land[..., None], 1e-3)
print('countries ok')

# 2. terrain modulation from satellite + hillshade
sat = cv2.resize(cv2.imread('assets/region.jpg'), (W, H), interpolation=cv2.INTER_LINEAR).astype(np.float32)
sat = cv2.GaussianBlur(sat, (0, 0), 3)
b, g, r = sat[..., 0], sat[..., 1], sat[..., 2]
lum = (b + g + r) / 3
green = np.clip((g - r + 4) / 26, 0, 1)
snow = np.clip((lum - 178) / 35, 0, 1) * np.clip((lum - (b + g + r) / 3 + 1), 0, 1)
del sat, b, g, r
sr = cv2.imread('build/shadedrelief.jpg')
x0, x1, y0, y1 = (LON0 + 180) * 30, (LON1 + 180) * 30, (90 - LAT1) * 30, (90 - LAT0) * 30
gr = cv2.cvtColor(sr[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY).astype(np.float32); del sr
sh = np.clip((gr - cv2.GaussianBlur(gr, (0, 0), 8)) / 34, -1.3, 1.3)
sh = cv2.resize(sh, (W, H), interpolation=cv2.INTER_CUBIC)
mtn = np.clip((cv2.GaussianBlur(np.abs(sh), (0, 0), 25) - .12) / .15, 0, 1)
snow = snow * mtn
grn = np.array([110, 200, 132], np.float32)  # BGR of #84C86E
landc = base * (1 - green[..., None] * .55) + grn * green[..., None] * .55
landc = landc * (1 + .13 * cv2.GaussianBlur(sh, (0, 0), 2)[..., None])
landc = landc * (1 - snow[..., None]) + 250 * snow[..., None]
del base, green, snow, sh
print('terrain ok')

# 3. ocean with depth-like gradient
water = (land < .5).astype(np.uint8)
dist = cv2.distanceTransform(water * 255, cv2.DIST_L2, 5) / sx  # degrees
k = np.exp(-dist / .45)[..., None]; k2 = np.exp(-dist / 3)[..., None]
deep = np.array([150, 70, 18], np.float32); midc = np.array([200, 120, 35], np.float32); shal = np.array([228, 190, 80], np.float32)
ocean = deep + (midc - deep) * k2 + (shal - midc) * k * .85
img = landc * land[..., None] + ocean * (1 - land[..., None])
del landc, ocean, dist, k, k2
img = np.clip(img, 0, 255).astype(np.uint8)
print('ocean ok')

# 4. vector overlays: lakes, rivers, coast, borders
s, c = surf()
c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
c.set_source_rgb(*hx('#2F9BE0'))
for p in m['lakes']:
    for ring in p: path(c, ring)
    c.fill()
c.set_source_rgb(*hx('#3AA6EA'))
c.set_line_width(3.4);c.set_line_cap(cairo.LINE_CAP_ROUND);c.set_line_join(cairo.LINE_JOIN_ROUND)
for l in m['rlines']:
    for i,(x,y) in enumerate(l):
        px,py=P(x,y);(c.line_to if i else c.move_to)(px,py)
    c.stroke()
for p in m['rivers']:
    for ring in p: path(c, ring)
    c.fill()
# coastline outline (from country polygons outer rings) - light rim
c.set_line_join(cairo.LINE_JOIN_ROUND)
c.set_source_rgba(1, 1, 1, .55); c.set_line_width(2.2)
for co in m['countries']:
    for poly in co['polys']:
        path(c, poly[0]); c.stroke()
for p in m['lakes']:
    path(c, p[0]); c.stroke()
# borders: dark shadow + white dashed-ish line
for lw, col in ((7, (0, 0, 0, .18)), (3.2, (1, 1, 1, .92))):
    c.set_line_width(lw); c.set_source_rgba(*col)
    for l in m['borders']:
        for i, (x, y) in enumerate(l):
            px, py = P(x, y); (c.line_to if i else c.move_to)(px, py)
        c.stroke()
O = arr(s).astype(np.float32)
a = O[..., 3:4] / 255
img = np.clip(img.astype(np.float32) * (1 - a) + O[..., :3], 0, 255).astype(np.uint8)
cv2.imwrite('assets/map.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, 90])
cv2.imwrite('/tmp/map_prev.jpg', cv2.resize(img, (960, 768), interpolation=cv2.INTER_AREA))
cv2.imwrite('/tmp/map_crop.jpg', img[1300:2500, 3000:4200])
print('done')
