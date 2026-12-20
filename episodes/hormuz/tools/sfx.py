"""GeoIlm hujjatli film uchun original tovush effektlari (100% sintez, litsenziya muammosi yo'q).
Ishlatish: python sfx.py <chiqish_papka>"""
import sys, os, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)


def save(path, x):
    x = np.asarray(x, np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.89
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def t_(d):
    return np.arange(int(d * SR)) / SR


def onepole_lp(x, fc):
    """Vaqt bo'yicha o'zgaruvchan fc (massiv yoki son) bilan bir qutbli past chastota filtri."""
    fc = np.broadcast_to(np.asarray(fc, float), x.shape)
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s = (1 - a[i]) * x[i] + a[i] * s
        y[i] = s
    return y


def lp(x, fc, n=2):
    for _ in range(n):
        x = onepole_lp(x, fc)
    return x


def hp(x, fc):
    return x - lp(x, fc, 1)


def fft_filter(x, lo=None, hi=None):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: m *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * m, len(x))


def reverb(x, tail=2.5, mix=0.35, stereo=True):
    n = int(tail * SR)
    out = []
    for ch in range(2 if stereo else 1):
        ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / tail)
        ir = fft_filter(ir, hi=6000)
        ir[0] = 0; ir /= np.sqrt(np.sum(ir ** 2))
        L = len(x) + n
        wet = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)
        dry = np.concatenate([x, np.zeros(n)])
        out.append(dry * (1 - mix) + wet * mix)
    return np.stack(out, 1) if stereo else out[0]


def env(t, a, d):
    return np.minimum(t / max(a, 1e-4), 1) * np.exp(-np.maximum(t - a, 0) / d)


def whoosh(d=3.0):
    t = t_(d); n = rng.standard_normal(len(t))
    shape = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2.2
    fc = 300 + 5000 * np.sin(np.pi * t / d) ** 3
    x = lp(n, fc, 2) * shape
    pan = np.sin(np.pi * t / d - np.pi / 2) * 0.7
    st = np.stack([x * (1 - pan) / 2, x * (1 + pan) / 2], 1)
    return st + reverb(x, 1.2, 0.25)[: len(x)] * 0.5


def boom(d=6.0):
    t = t_(d)
    f = 48 * np.exp(-t * 0.8) + 28
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * env(t, 0.005, 1.6)
    sub = np.sin(ph * 0.5) * env(t, 0.01, 2.4) * 0.6
    crack = lp(rng.standard_normal(len(t)), 900) * env(t, 0.001, 0.08) * 3
    x = body + sub + crack
    return reverb(np.tanh(x * 1.5), 4.0, 0.4)


def tick(d=0.12):
    t = t_(d)
    x = np.sin(2 * np.pi * 2400 * t) * env(t, 0.0005, 0.012) + np.sin(2 * np.pi * 5200 * t) * env(t, 0.0003, 0.005) * 0.5
    return x


def ping(d=5.0):
    t = t_(d)
    x = (np.sin(2 * np.pi * 1180 * t) + 0.3 * np.sin(2 * np.pi * 2360 * t)) * env(t, 0.004, 0.55)
    x += 0.35 * np.concatenate([np.zeros(int(0.9 * SR)), x[: -int(0.9 * SR)]])  # suv ostidan aks-sado
    return reverb(lp(x, 4000, 1), 4.0, 0.55)


def waves(d=20.0):
    t = t_(d); n = rng.standard_normal(len(t))
    brown = np.cumsum(n); brown -= lp(brown, 3, 1); brown /= np.max(np.abs(brown))
    swell = 0.55 + 0.45 * np.sin(2 * np.pi * t / 6.5) ** 2 * (0.7 + 0.3 * np.sin(2 * np.pi * t / 17))
    hiss = fft_filter(n, lo=800, hi=7000) * (np.sin(2 * np.pi * t / 6.5 - 0.6).clip(0) ** 3) * 0.25
    L = brown * swell + hiss
    R = np.roll(brown, 9000) * swell + np.roll(hiss, 5000)
    fade = np.minimum(1, np.minimum(t, d - t) / 2)
    return np.stack([L * fade, R * fade], 1)


def horn(d=7.0):
    t = t_(d)
    f0 = 92 * (1 + 0.004 * np.sin(2 * np.pi * 4.5 * t))
    ph = 2 * np.pi * np.cumsum(f0) / SR
    x = sum(np.sin(k * ph) / k ** 0.9 for k in range(1, 14))
    a = np.clip(t / 0.35, 0, 1) * np.clip((4.2 - t) / 0.6, 0, 1)
    x = lp(x * a, 1400, 2)
    x = fft_filter(x, lo=60)
    return reverb(x, 5.0, 0.6)  # uzoqdan, okean ustida


def riser(d=4.0):
    t = t_(d)
    f = 120 * (2 ** (3 * t / d))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = (np.sin(ph) + 0.5 * np.sin(2.01 * ph)) * (t / d) ** 2
    nz = lp(rng.standard_normal(len(t)), 300 + 8000 * (t / d) ** 2) * (t / d) ** 3
    x = tone * 0.4 + nz
    x[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))
    return reverb(x, 1.5, 0.3)


def hit(d=3.5):
    t = t_(d)
    x = np.sin(2 * np.pi * 55 * t) * env(t, 0.002, 0.4) + lp(rng.standard_normal(len(t)), 2500) * env(t, 0.001, 0.05) * 2
    x += np.sin(2 * np.pi * 220 * t) * env(t, 0.002, 0.25) * 0.3
    return reverb(np.tanh(x * 2), 3.0, 0.45)


def projector(d=12.0):
    t = t_(d)
    clicks = np.zeros(len(t))
    for k in np.arange(0, d, 1 / 24):
        i = int(k * SR); clicks[i:i + 60] += rng.standard_normal(60) * np.exp(-np.arange(60) / 12)
    hum = 0.08 * np.sin(2 * np.pi * 50 * t) + 0.03 * np.sin(2 * np.pi * 100 * t)
    crackle = (rng.random(len(t)) < 0.0007) * rng.standard_normal(len(t)) * 3
    x = fft_filter(clicks * 0.5 + crackle, lo=900, hi=6000) + hum
    fade = np.minimum(1, np.minimum(t, d - t) / 1.0)
    return x * fade


def port(d=20.0):
    t = t_(d); n = rng.standard_normal(len(t))
    rumble = fft_filter(n, hi=180) * 3 + fft_filter(n, lo=300, hi=1500) * 0.15
    x = rumble.copy()
    for _ in range(14):  # metall zarbalar (konteynerlar)
        s = rng.uniform(0.5, d - 2); i = int(s * SR); L = int(1.5 * SR)
        tt = np.arange(L) / SR; fr = rng.uniform(140, 420)
        clank = sum(np.sin(2 * np.pi * fr * m * tt) for m in (1, 2.76, 5.4)) * np.exp(-tt * rng.uniform(4, 9))
        x[i:i + L] += clank * rng.uniform(0.15, 0.4)
    for _ in range(3):  # kran signali
        s = rng.uniform(1, d - 3); i = int(s * SR); L = int(1.2 * SR); tt = np.arange(L) / SR
        x[i:i + L] += 0.12 * np.sign(np.sin(2 * np.pi * 900 * tt)) * (np.sin(2 * np.pi * 2 * tt) > 0) * np.exp(-tt * 0.5)
    fade = np.minimum(1, np.minimum(t, d - t) / 2)
    return reverb(lp(x, 5000, 1) * fade, 2.0, 0.5)


def drone(d=20.0, f=55):
    t = t_(d)
    x = sum(np.sin(2 * np.pi * f * k * t * (1 + 0.0015 * k * np.sin(2 * np.pi * 0.07 * t + k))) / k for k in (1, 2, 3, 4.01))
    x *= 0.6 + 0.4 * np.sin(2 * np.pi * t / 9) ** 2
    fade = np.minimum(1, np.minimum(t, d - t) / 3)
    return reverb(lp(x, 800, 1) * fade, 3, 0.4)


def blip(d=0.25):
    t = t_(d)
    return np.sin(2 * np.pi * (1600 - 1500 * t / d) * t) * env(t, 0.001, 0.04) * 0.7


def alarm(d=4.0):  # qaroqchilar uchun past, bosiq signal
    t = t_(d)
    f = 440 + 120 * np.sign(np.sin(2 * np.pi * 1.5 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 * np.clip((d - t) / 1.0, 0, 1)
    return reverb(lp(x, 1500, 2), 2.5, 0.6)


if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name, fn in [("whoosh", whoosh), ("boom", boom), ("tick", tick), ("ping", ping), ("waves", waves), ("horn", horn),
                     ("riser", riser), ("hit", hit), ("projector", projector), ("port", port), ("drone", drone),
                     ("blip", blip), ("alarm", alarm)]:
        save(os.path.join(out, name + ".wav"), fn()); print("ok", name, flush=True)
