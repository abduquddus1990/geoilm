import json, re, os
VOICE = [27.246, 34.691, 43.651, 38.922, 59.559, 43.154, 37.799, 32.758, 22.518, 32.444]
GAP = [1.5, 2.0, 2.2, 1.8, 2.2, 1.8, 2.0, 1.8, 1.6, 1.8]
T = []; a = 0
for i in range(10): a += GAP[i]; T.append(a); a += VOICE[i]
js = open('js/film.js', encoding='utf-8').read()
caps = js[js.index('const CAPS = {'):]; caps = caps[:caps.index('\n};')]
C = {}
for m in re.finditer(r'(\d+): \[(.*?)\]\],?\n\s*(?=\d+:|$)', caps + '\n', re.S): pass
for k in (1, 2, 5, 7):
    blk = re.search(rf'\n  {k}: (\[.*?\]\]),?\n  (?:\d+:|$)', caps + '\n  ', re.S).group(1)
    C[k] = [[float(x), float(y), z] for x, y, z in re.findall(r"\[([0-9.]+), ([0-9.]+), '([^']*)'\]", blk)]
tr = json.load(open('transcript.json', encoding='utf-8'))
D = os.path.expanduser('~/Downloads/Hormuz_ovoz_matni/')
def chunks(text):
    text = re.sub(r"\s+", " ", text.replace("'", "ʻ").replace('"', '«', 1)).strip()
    text = re.sub(r'«([^«]*?)"', r'«\1»', text); text = text.replace('"', '»')
    sents = re.findall(r'[^.!?:]+[.!?:»]*', text)
    out = []
    for s in sents:
        s = s.strip()
        if not s: continue
        while len(s) > 80:
            cut = [m.end() for m in re.finditer(r'[,—;]\s', s) if 25 < m.end() < len(s) - 15]
            if not cut: break
            c = min(cut, key=lambda x: abs(x - len(s) / 2)); out.append(s[:c].strip()); s = s[c:].strip()
        out.append(s)
    R = [('Ikki ming yigirma toʻrtinchi yilda','2024-yilda'),('Ikki ming yigirma oltinchi yilda','2026-yilda'),
         ('Bir ming besh yuz yettinchi yilda','1507-yilda'),('Bir ming besh yuz oʻn beshinchi yilga','1515-yilga'),
         ('Bir ming olti yuz yigirma ikkinchi yilda','1622-yilda'),('yigirma million','20 million'),
         ('qirq kilometr','40 kilometr'),('uch kilometr','3 kilometr'),('ikki yarim million','2,5 million'),
         ('isteʻ','isteʼ'),('qalʻa','qalʼa'),('taʻsir','taʼsir'),('maʻ','maʼ'),('saʻ','saʼ')]
    fixed = []
    for c in out:
        for a, b in R: c = c.replace(a, b)
        fixed.append(c)
    return fixed
for k in range(1, 11):
    if k in C: continue
    W = [w for seg in tr[f'{k:02d}'] for w in seg['w']]
    ch = chunks(open(D + f'{k:02d}.txt', encoding='utf-8').read())
    ns = [len(c.split()) for c in ch]; N = sum(ns); M = len(W); res = []; acc = 0
    for c, n in zip(ch, ns):
        i0 = min(M - 1, round(acc * M / N)); i1 = max(i0, min(M - 1, round((acc + n) * M / N) - 1)); acc += n
        res.append([W[i0][0], W[i1][1], c])
    C[k] = res
def ts(x): x = max(0, x); return f"{int(x//3600):02}:{int(x%3600//60):02}:{int(x%60):02},{int(round((x%1)*1000))%1000:03}"
def write(path, secs, off):
    out = []; n = 1
    for k in secs:
        L = C[k]
        for j, (a, b, t) in enumerate(L):
            e = T[k-1] + b + 0.25
            if j + 1 < len(L): e = min(e, T[k-1] + L[j+1][0] - 0.02)
            out.append(f"{n}\n{ts(T[k-1]+a-off)} --> {ts(e-off)}\n{t}\n"); n += 1
    open(path, 'w', encoding='utf-8').write('\n'.join(out))
write('out/hormuz_16x9.uz.srt', range(1, 11), 0)
for k in (1, 2, 5, 7): write(f'out/hormuz_short{k}.uz.srt', [k], T[k-1] - 0.9)
print({k: len(v) for k, v in C.items()})
