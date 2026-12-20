from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
bg = Image.open('qa/thumb/f_0126.00.jpg').convert('RGB').crop((60, 135, 1500, 945)).resize((1280, 720), Image.LANCZOS)
bg = ImageEnhance.Color(ImageEnhance.Contrast(bg).enhance(1.15)).enhance(1.15); W, H = bg.size
grad = Image.new('L', (W, H)); g = ImageDraw.Draw(grad)
for x in range(W): g.line([(x, 0), (x, H)], fill=int(235 * max(0, 1 - x / (W * 0.62)) ** 1.4))
bg = Image.composite(Image.new('RGB', (W, H), (4, 8, 14)), bg, grad)
glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); cx, cy = int(892 / 1440 * W), int(396 / 810 * H)
ImageDraw.Draw(glow).ellipse([cx - 90, cy - 90, cx + 90, cy + 90], fill=(255, 40, 40, 110))
bg = Image.alpha_composite(bg.convert('RGBA'), glow.filter(ImageFilter.GaussianBlur(40))); d = ImageDraw.Draw(bg)
F = 'C:/Windows/Fonts/'; f = lambda n, s: ImageFont.truetype(F + n, s)
def txt(xy, s, fo, fill, sh=8):
    for o in range(sh, 0, -2): d.text((xy[0] + o // 2, xy[1] + o // 2), s, font=fo, fill=(0, 0, 0, 110))
    d.text(xy, s, font=fo, fill=fill)
txt((56, 120), 'MALAKKA', f('seguibl.ttf', 112), (245, 238, 225)); txt((50, 225), 'YOPILSA?', f('seguibl.ttf', 150), (255, 72, 66))
d.rectangle([60, 418, 330, 424], fill=(233, 162, 59))
txt((60, 440), 'dengizdagi neftning ⅓ qismi', f('segoeuib.ttf', 40), (245, 238, 225), 4)
txt((60, 492), 'shu 2,8 km dan o‘tadi', f('segoeuib.ttf', 40), (233, 162, 59), 4)
txt((60, 648), 'GEOILM', f('seguibl.ttf', 30), (245, 238, 225), 2)
bg.convert('RGB').save('out/malakka_thumbnail.jpg', quality=93)
