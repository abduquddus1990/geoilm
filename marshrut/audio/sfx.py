"""Kod bilan yasalgan tovushlar. Har epizodning <nom>.audio.json fayli ularni vaqtga joylaydi."""
import json, os, sys, wave
import numpy as np

SR = 44100
R = np.random.default_rng(5)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda t: R.standard_normal(len(t))
lp = lambda x, k: np.convolve(x, np.ones(k) / k, "same")
edge = lambda t, a=.15, b=.4: np.minimum(1, t / a) * np.minimum(1, (t[-1] - t) / b)


def clank():
    t = T(1.2)
    ring = sum(np.sin(2 * np.pi * 170 * m * t + m) * np.exp(-t * (7 + 3 * i)) for i, m in enumerate([1, 1.53, 2.27, 3.1, 4.6])) / 3
    return ring * .6 + noise(t) * np.exp(-t * 60) * .4 + np.sin(2 * np.pi * (38 + 40 * np.exp(-t * 14)) * t) * np.exp(-t * 5) * 1.1
def horn():
    t = T(1.7); return sum(np.sin(2 * np.pi * f * t) * a for f, a in [(92, 1), (184, .6), (276, .4), (116, .7), (232, .35), (370, .15)]) * edge(t, .12, .5) / 3
def whoosh():
    t = T(.9); return lp(noise(t), 22) * np.sin(np.pi * t / .9) ** 2 * 3
def motor(d):
    t = T(d); f = 95 + 45 * np.sin(np.pi * t / d); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * .6 + lp(noise(t), 12) * .4) * edge(t, .3, .5)
def diesel(d):
    t = T(d); p = 2 * np.pi * np.cumsum(46 + 10 * np.sin(np.pi * t / d)) / SR; return np.tanh(2 * (np.sin(p) + .5 * np.sin(2 * p + 1) + .35 * np.sin(3 * p))) * (.8 + .2 * np.sin(p / 2)) * edge(t, .2, .6)
def train(d):
    t = T(d); s = lp(noise(t), 60) * 4; k = np.zeros_like(t)
    for c in np.arange(.15, d, .42):
        for o in (0, .09): k += np.exp(-np.maximum(t - c - o, 0) * 45) * (t >= c + o) * np.sin(2 * np.pi * 120 * (t - c - o))
    return (s * .5 + k * .6) * edge(t, .5, .6)
def brake(d):
    t = T(d); return (np.sin(2 * np.pi * 2300 * t + 3 * np.sin(2 * np.pi * 7 * t)) + .5 * np.sin(2 * np.pi * 3110 * t)) * edge(t, .3, .5)
def sea(d):
    t = T(d); return lp(noise(t), 18) * 3 * (.7 + .3 * np.sin(2 * np.pi * .45 * t)) * edge(t, .4, .5)

def rain(d):
    t = T(d); x = noise(t); return (x - lp(x, 9)) * .8 * (.9 + .1 * np.sin(2 * np.pi * .3 * t)) * edge(t, .15, .5)

def boom():   # mushak: gumburlash va chirsillash
    t = T(2.4); f = 48 + 70 * np.exp(-t * 18); b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.2) + lp(noise(t), 25) * 3 * np.exp(-t * 7)
    c = noise(t) * (R.random(len(t)) > .9965) * np.exp(-np.abs(t - .7) * 2.2) * (t > .25); return b * .8 + np.convolve(c, np.exp(-np.arange(300) / 60), "same") * .5
def wind(d):
    t = T(d); x = lp(lp(noise(t), 60), 60) * 14; return x * (.6 + .4 * np.sin(2 * np.pi * .23 * t + 1)) * edge(t, .5, .6)
def gull():
    t = T(.9); o = np.zeros_like(t)
    for k, a in ((0, 1), (.27, .8), (.5, .55)):
        u = t - k; g = (u > 0) & (u < .2); f = 1500 - 2600 * (u - .06) ** 2 * 20; ph = 2 * np.pi * np.cumsum(np.where(g, f, 0)) / SR; o += g * a * np.sin(np.pi * np.clip(u / .2, 0, 1)) * (np.sin(ph) + .5 * np.sin(2 * ph) + .25 * np.sin(3 * ph))
    return o * .5
def tick():
    t = T(.08); return (np.sin(2 * np.pi * 2100 * t) + .4 * noise(t)) * np.exp(-t * 90)


def mix(cfg, music, out):
    w = wave.open(music); n = w.getnframes(); x = np.frombuffer(w.readframes(n), "<i2").reshape(-1, 2) / 32768 * cfg["music_gain"]
    fx = np.zeros(n)
    W = np.array(cfg["warp"]) if "warp" in cfg else None; wp = (lambda q: float(np.interp(q, W[:, 0], W[:, 1]))) if W is not None else (lambda q: q)
    for name, at, *a in cfg["sfx"]:
        if name in ("rain", "sea", "train", "diesel", "wind") and len(a) == 2: a[0] = wp(at + a[0]) - wp(at)
        at = wp(at)
        s = globals()[name](*a[:-1]) * a[-1]; i = int(at * SR); m = min(len(s), n - i); fx[i:i + m] += s[:m]
    if "voice" in cfg:   # ovoz ustun: u gapirganda musiqa va tovushlar pasayadi
        v = np.zeros(n); q = wave.open(cfg["voice"]["file"]); z = np.frombuffer(q.readframes(q.getnframes()), "<i2") / 32768; i = int(cfg["voice"]["at"] * SR); z = z[:n - i]; v[i:i + len(z)] = z
        e = np.sqrt(np.convolve(v ** 2, np.ones(4410) / 4410, "same")); g = np.clip(e / .03, 0, 1); g = np.convolve(g, np.ones(13230) / 13230, "same")
        for h in cfg.get("hush_at", []):   # savoldan keyin musiqa bir nafas jim turadi
            k = np.arange(n) / SR - h; g = np.maximum(g, np.clip(1 - np.abs(k - .1) / .7, 0, 1) * 1.35)
        x = x * (1 - .62 * g)[:, None]; fx = fx * (1 - .6 * np.minimum(g, 1)) + v * 1.15
    y = x + fx[:, None]; y = np.tanh(y * 1.05) * .92
    o = wave.open(out, "wb"); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((y * 32767).astype("<i2").tobytes()); o.close()


if __name__ == "__main__":
    c = json.load(open(sys.argv[1])); w = sys.argv[1].replace(".audio.", ".warp.")
    if os.path.exists(w): c["warp"] = json.load(open(w))
    if "hush" in c:
        L = json.load(open(c["voice"]["file"].replace(".wav", ".json")))["lines"]; c["hush_at"] = [(L[i]["b"] if k == "end" else L[i]["words"][k][2]) + c["voice"]["at"] for i, k in c["hush"]]
    mix(c, sys.argv[2], sys.argv[3])
