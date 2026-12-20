import sys, glob
from PIL import Image, ImageDraw
fs = sorted(glob.glob(sys.argv[1] + "/*.jpg")); cols = int(sys.argv[3]) if len(sys.argv) > 3 else 3
im0 = Image.open(fs[0]); w, h = im0.size; s = 760 / max(w, h); tw, th = int(w * s), int(h * s)
rows = (len(fs) + cols - 1) // cols; S = Image.new("RGB", (cols * tw, rows * th), (40, 40, 40)); d = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    x, y = (i % cols) * tw, (i // cols) * th; S.paste(Image.open(f).resize((tw, th)), (x, y)); d.text((x + 6, y + 6), f.split("_")[-1][:-4], fill=(255, 255, 0))
S.save(sys.argv[2], quality=88)
