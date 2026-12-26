"""GeoIlm ovoz miksi: diktor + musiqa (avtomatik pasaytirish) + tovush effektlari -> -14 LUFS.
Ishlatish:
  python mix.py long  <events.json> <chiqish.wav>
  python mix.py short <events.json> <chiqish.wav> <bo'lim_raqami>
"""
import sys, os, json, subprocess, tempfile
import numpy as np

SR = 48000
ROOT = os.path.join(os.path.dirname(__file__), "..")
LD = os.path.join(ROOT, "assets", "raw", "Lightless_Dawn.mp3")
DC = os.path.join(ROOT, "assets", "raw", "Desert_City.mp3")


def load(path, filt=None):
    cmd = ["ffmpeg", "-v", "error", "-i", path]
    if filt: cmd += ["-af", filt]
    cmd += ["-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()


# Egasining ovozi oldindan tozalangan (uzun/tools/ovoz_tozalash.py): bu yerda faqat iliqlik va himoya
VOICE_FX = "equalizer=f=180:t=q:w=1.0:g=1.0,alimiter=limit=0.92:level=0"


def db(x): return 10 ** (x / 20)


def place(buf, x, at, gain=1.0):
    i = int(round(at * SR))
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n] += x[:n] * gain


def env_follow(x, att=0.08, rel=0.45):
    """Diktor ovozi konverti (0..1), sekin qo'yib yuboriladi — musiqa 'nafas oladi'."""
    m = np.abs(x).max(1); hop = 480
    m = m[: len(m) // hop * hop].reshape(-1, hop).max(1)
    on = (m > 0.02).astype(float)
    out = np.zeros_like(on); s = 0.0
    a_up, a_dn = np.exp(-hop / SR / att), np.exp(-hop / SR / rel)
    for i, v in enumerate(on):
        a = a_up if v > s else a_dn; s = a * s + (1 - a) * v; out[i] = s
    return np.repeat(out, hop)


def room(v):
    """Qisqa, yumshoq xona aksi — quruq yozuv musiqa bilan bitta makonda eshitilsin."""
    from scipy.signal import fftconvolve, butter, sosfilt
    r = np.random.default_rng(7); n = int(0.42 * SR); t = np.arange(n) / SR
    ir = r.standard_normal((n, 2)) * np.exp(-t / 0.085)[:, None]; ir[: int(0.012 * SR)] = 0
    ir = sosfilt(butter(2, [250, 4200], "band", fs=SR, output="sos"), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0))
    return np.stack([fftconvolve(v[:, c], ir[:, c])[: len(v)] for c in (0, 1)], 1).astype(np.float32)


def carve(m, e):
    """Nutq paytida musiqaning 900–4200 Hz qismini yana ~4 dB pasaytirish: so'z tiniq, musiqa esa to'la qoladi."""
    from scipy.signal import butter, sosfiltfilt
    b = sosfiltfilt(butter(2, [900, 4200], "band", fs=SR, output="sos"), m, axis=0).astype(np.float32)
    return m - b * (e * 0.38)[:, None]


def level(m, target=-22.0, amount=0.65):
    """Musiqaning juda past va juda baland joylarini sekin (≈5 s) tekislash — butun video bo'yicha fon bir xil sezilsin."""
    from scipy.ndimage import gaussian_filter1d
    hop = SR // 10; n = len(m) // hop
    p = gaussian_filter1d((m[: n * hop].reshape(n, -1) ** 2).mean(1), 25)
    g = np.clip((target - 10 * np.log10(p + 1e-9)) * amount, -10, 12)
    return m * (10 ** (np.interp(np.arange(len(m)) / hop, np.arange(n) + .5, gaussian_filter1d(g, 15)) / 20))[:, None].astype(np.float32)


def sfx(name, d=0):
    x = load(os.path.join(ROOT, "assets", "sfx", name + ".wav"))
    if d and len(x) > d * SR:
        x = x[: int(d * SR)].copy(); f = int(0.6 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]
    return x


def loudnorm(inp, out, target=-14):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", inp, "-af", f"loudnorm=I={target}:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    js = json.loads(r.stderr[r.stderr.rfind("{"): r.stderr.rfind("}") + 1])
    af = (f"loudnorm=I={target}:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:"
          f"measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true:print_format=summary")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", inp, "-af", af, "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    print("\n".join(l for l in r.stderr.splitlines()[-12:] if "I:" in l or "Peak:" in l))


def main():
    mode, evp, out = sys.argv[1], sys.argv[2], sys.argv[3]
    E = json.load(open(evp, encoding="utf-8")); D = E["D"]; secs = E["sections"]; T0 = E["T0"]
    N = int((D + 0.5) * SR)
    voice = np.zeros((N, 2), np.float32); music = np.zeros((N, 2), np.float32); fx = np.zeros((N, 2), np.float32)
    idx = [int(sys.argv[4]) - 1] if mode == "short" else range(len(secs))
    for k in idx:
        v = load(os.path.join(ROOT, "voice", f"{k + 1:02d}.mp3"), VOICE_FX)
        place(voice, v, secs[k]["t0"] - T0)
    M = level(load(LD)); Dm = level(load(DC)); xf = 2.5; F = int(xf * SR); fin = np.linspace(0, 1, F)[:, None]
    while len(M) < (D + 120) * SR:   # uzun video: musiqa yetmasa — silliq ulab takrorlaymiz
        G = int(4 * SR); r = np.linspace(0, 1, G)[:, None]; head = M[:G] * r; tail = M[-G:] * (1 - r)
        M = np.concatenate([M[:-G], tail + head, M[G:len(M) if len(M) < 400 * SR else int(380 * SR)]])
    if mode == "long":
        # Lightless Dawn → tarix bo'limlari (5–6) ostida Desert City → yana Lightless Dawn (to'xtagan joyidan)
        t5 = secs[int(os.environ.get("HIST_SEC", "5")) - 1]["t0"] - T0 - 2.0
        a = M[: int((t5 + xf) * SR)].copy(); a[-F:] *= 1 - fin
        d = Dm.copy(); d[:F] *= fin; d[-F:] *= 1 - fin
        tb = t5 + len(d) / SR - xf
        b = M[int(t5 * SR): int((t5 + D - tb + 1) * SR)].copy(); b[:F] *= fin
        place(music, a, 0); place(music, d, t5); place(music, b, tb)
    else:
        src, start = {1: (M, 0.0), 2: (M, 40.0), 5: (Dm, 0.0), 7: (M, 200.0)}[int(sys.argv[4])]
        seg = src[int(start * SR): int((start + D + 1) * SR)].copy()
        if len(seg) < int(D * SR): seg = np.concatenate([seg, src[: int(D * SR) - len(seg) + SR]])
        f = int(1.0 * SR); seg[:f] *= np.linspace(0, 1, f)[:, None]
        place(music, seg, 0)
    # oxirida so'nish
    f = int(3.0 * SR); music[N - f - int(0.5 * SR): N - int(0.5 * SR)] *= np.linspace(1, 0, f)[:, None]; music[N - int(0.5 * SR):] = 0
    voice += room(voice) * db(-19)
    e = env_follow(voice); e = np.pad(e, (0, max(0, N - len(e))))[:N]
    gain = db(-8) * (1 - e) + db(-15.5) * e
    music = carve(music, e) * gain[:, None]
    cache = {}
    for ev in E["ev"]:
        key = (ev["s"], ev.get("d", 0))
        if key not in cache: cache[key] = sfx(*key)
        duck = db(-3) if e[min(N - 1, int(max(0, ev["t"]) * SR))] > 0.5 else 1.0
        place(fx, cache[key], ev["t"], db(ev["g"]) * duck)
    mixd = voice * db(-1) + music + fx * db(-2)
    mixd /= max(1.0, np.abs(mixd).max() / 0.95)
    tmp = os.path.join(tempfile.gettempdir(), "geoilm_premix.wav")
    import wave
    with wave.open(tmp, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mixd, -1, 1) * 32767).astype(np.int16).tobytes())
    loudnorm(tmp, out)
    print("ok", out, f"{D:.1f} s")


if __name__ == "__main__":
    main()
