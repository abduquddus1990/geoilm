"""Ovozdagi uzun pauzalarni qisqartiradi va so'z vaqtlarini qayta hisoblaydi (kredit sarflamaydi).
  python audio/tez.py okean [--saqla]   (--saqla: pauzalar kesilmaydi)  ->  audio/voice/okean.tez.wav + okean.tez.json"""
import json, os, subprocess, sys
import numpy as np

SR = 44100; D = os.path.dirname(os.path.abspath(__file__)); p = f"{D}/voice/{sys.argv[1]}"
x = np.frombuffer(subprocess.check_output(["ffmpeg", "-loglevel", "error", "-i", p + ".mp3", "-af", "highpass=f=70", "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"]), "<i2").astype(float) / 32768
j = json.load(open(p + ".json")); ends = [l["b"] for l in j["lines"]]
hop = 441; rms = np.sqrt(np.convolve(x ** 2, np.ones(hop * 2) / (hop * 2), "same"))[::hop]; q = rms < 10 ** (-41 / 20)
v = np.sqrt(np.mean(x[np.repeat(~q, hop)[:len(x)]] ** 2)) if q.any() else x.std(); x = np.tanh(x * .16 / v)   # faqat umumiy balandlik; past-baland ohang saqlanadi
cuts, i = [], 0
while i < len(q) and "--saqla" not in sys.argv:
    if q[i]:
        k = i
        while k < len(q) and q[k]: k += 1
        a, b = i / 100, k / 100; keep = .46 if any(a - .25 < e < b + .1 for e in ends) else .30
        if b - a > keep + .05: cuts.append((a + keep * .55, b - keep * .45))
        i = k
    else: i += 1
out, last = [], 0
f = int(.008 * SR)
for a, b in cuts + [(len(x) / SR, None)]:
    s = x[int(last * SR):int(a * SR)].copy(); s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f); out.append(s); last = b
y = np.concatenate(out)
def m(t):
    d = 0
    for a, b in cuts:
        if t >= b: d += b - a
        elif t > a: d += t - a
    return round(t - d, 3)
L = [{"a": m(l["a"]), "b": m(l["b"]), "words": [[w, m(a), m(b)] for w, a, b in l["words"]]} for l in j["lines"]]
import wave
w = wave.open(p + ".tez.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes()); w.close()
json.dump({"dur": round(len(y) / SR, 3), "lines": L}, open(p + ".tez.json", "w"), ensure_ascii=False)
print(f"{len(x)/SR:.1f} -> {len(y)/SR:.1f} s")
for l in L: print(f"{l['a']:6.2f}-{l['b']:6.2f}", " ".join(f"{w}@{a}" for w, a, _ in l["words"]))
