import sys, subprocess, numpy as np
f = sys.argv[1]; w, h = 96, 54
if len(sys.argv) > 2: w, h = 54, 96
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vf", f"scale={w}:{h},format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(float)
# kadr qo'shnilaridan keskin farq qilsa (ikkala tomondan) — buzilgan
d = np.abs(a[1:-1] - (a[:-2] + a[2:]) / 2).mean((1, 2)); nb = np.abs(a[:-2] - a[2:]).mean((1, 2))
bad = [i + 1 for i in range(len(d)) if d[i] > 6 and d[i] > 3 * nb[i] + 2]
print(len(a), "kadr; buzilgan:", len(bad))
if bad:
    r = [[bad[0], bad[0]]]
    for b in bad[1:]:
        if b - r[-1][1] <= 30: r[-1][1] = b
        else: r.append([b, b])
    for x, y in r: print(f"  {x/30:.2f}-{y/30:.2f} s")
