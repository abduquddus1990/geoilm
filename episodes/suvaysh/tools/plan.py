"""timing.json + film.js'dagi GAP/CHAP/CARD → davomiylik, bo'laklar, boblar, muqova vaqti. GITHUB_OUTPUT'ga yozadi."""
import json, math, os, re
ROOT = os.path.join(os.path.dirname(__file__), "..")
js = open(os.path.join(ROOT, "js", "film.js"), encoding="utf-8").read()
GAP = json.loads(re.search(r"const GAP = (\[[^\]]+\])", js).group(1))
CHAP = json.loads(re.search(r"const CHAP = (\[.*?\]);", js, re.S).group(1).replace("'", '"'))
CARD = json.loads(re.search(r"const CARD = (\[[^\]]+\])", js).group(1))
TAIL = float(re.search(r"const END = SEC\[NS - 1\]\.t0 \+ SEC\[NS - 1\]\.dur \+ ([\d.]+);", js).group(1))
S = json.load(open(os.path.join(ROOT, "voice", "timing.json")))["sections"]
a = 0; SEC = []
for i, s in enumerate(S): a += GAP[i]; SEC.append((a, s["dur"])); a += s["dur"]
END = SEC[-1][0] + SEC[-1][1] + TAIL
chap = [[0, "Kirish"]] + [[round(SEC[i][0] - GAP[i], 1), CHAP[i]] for i in range(len(S)) if CARD[i]]
json.dump(chap, open(os.path.join(ROOT, "chapters.json"), "w"), ensure_ascii=False)
CH = int(os.environ.get("CHUNK", "0")) or max(15, math.ceil(END / 20)); n = math.ceil(END / CH)
chunks = [{"k": f"{i:02d}", "a": i * CH, "b": min(END, (i + 1) * CH)} for i in range(n)]
thumb = SEC[1][0] + SEC[1][1] - 1.2   # sarlavha to'liq ko'ringan payt
print(f"Davomiylik {END/60:.2f} daq · {n} bo'lak · muqova {thumb:.1f}s")
out = os.environ.get("GITHUB_OUTPUT")
if out:
    with open(out, "a") as f:
        f.write(f"matrix={json.dumps({'include': chunks})}\nduration={END:.2f}\nthumb={thumb:.2f}\n")
