"""Taymer chiqillashi, 'ding' va shovqin (whoosh) effektlarini events.json bo'yicha yasaydi."""
import json, sys, wave
import numpy as np

def _ad_sound(ad: dict, sr: int, quiet: bool = False) -> np.ndarray:
    """Reklama ostidagi retro kuy: kvadrat to'lqinli arpedjio + bas + hodisa tovushlari."""
    n = int(sr * ad["d"]); out = np.zeros(n); step = 60 / 150 / 2
    sq = lambda f, d, k=9.0, duty=.5: np.where((np.arange(int(d * sr)) / sr * f) % 1 < duty, 1.0, -1.0) * np.exp(-np.arange(int(d * sr)) / sr * k)
    def put(s, t, g):
        i = int(t * sr)
        if 0 <= i < n:
            m = min(len(s), n - i); out[i:i + m] += s[:m] * g
    f = lambda m: 440 * 2 ** ((m - 69) / 12)
    chords = [(57, 60, 64), (53, 57, 60), (60, 64, 67), (55, 59, 62)]
    for k in range(int(ad["d"] / step)):
        c = chords[(k // 8) % 4]
        put(sq(f(c[[0, 1, 2, 1][k % 4]] + 12 + (12 if k % 8 > 5 else 0)), .16, 14, .25), k * step, .05)
        if k % 2 == 0:
            put(sq(f(c[0] - 12), .2, 9), k * step, .07)
    rnd = np.random.default_rng(4)
    for c in ad["cues"]:   # sahna almashishi
        t = np.arange(int(.3 * sr)) / sr
        put(np.sign(np.sin(2 * np.pi * (200 * t + 1600 * t ** 2))) * np.exp(-t * 7), c, .10)
    for at, kind in ad["hits"]:
        if kind == "tap":
            put(sq(880, .07, 30), at, .2)
        elif kind == "up":
            for j, q in enumerate((72, 76, 79)):
                put(sq(f(q), .1, 14, .25), at + j * .05, .15)
        else:
            for j, q in enumerate((72, 76, 79, 84)):
                put(sq(f(q), .35 if j == 3 else .12, 6, .5), at + j * .09, .17)
    fade = np.minimum(1, np.minimum(np.arange(n) / (.05 * sr), (n - np.arange(n)) / (.35 * sr)))
    return out * fade * (.45 if quiet else 1.0)


def build(events_path: str, out_path: str, voice_wav: str | None = None,
          answers: list | None = None, outro_wav: str | None = None, ad_wav: str | None = None) -> float:
    """voice_wav — har savol boshida; answers[i] — i-savol javobi ochilganda; outro_wav — yakunda."""
    sr = 44100
    E = json.load(open(events_path, encoding="utf-8"))
    D = E["D"]
    a = np.zeros(int(sr * (D + 0.5)))

    def put(sig, t, g=1.0):
        i = int(t * sr)
        if i >= len(a):
            return
        n = min(len(sig), len(a) - i)
        a[i:i + n] += sig[:n] * g

    t = np.arange(int(.06 * sr)) / sr
    tick = (np.sin(2 * np.pi * 1500 * t) + .5 * np.sin(2 * np.pi * 3000 * t)) * np.exp(-t * 90)
    t = np.arange(int(1.0 * sr)) / sr
    ding = (np.sin(2 * np.pi * 1046.5 * t) + .6 * np.sin(2 * np.pi * 1568 * t) + .3 * np.sin(2 * np.pi * 2093 * t)) * np.exp(-t * 4.5)
    n = np.random.default_rng(1).normal(0, 1, int(.7 * sr))
    whoosh = np.convolve(n, np.ones(40) / 40, "same") * np.sin(np.linspace(0, np.pi, len(n))) ** 2
    t = np.arange(int(.5 * sr)) / sr
    level_up = np.concatenate([np.sin(2 * np.pi * f * t[: sr // 8]) * np.exp(-t[: sr // 8] * 12) for f in (660, 880, 1175)])

    for e in E["ev"]:
        put(whoosh, max(0, e["start"] - 0.05), .25)
        if e.get("levelChange"):
            put(level_up, e["start"] + 0.1, .25)
        for s in range(3):
            put(tick, e["cd"] + s, .35 if s < 2 else .45)
        put(ding, e["rev"], .3)
    put(ding, D - 2.6, .35)
    ad = E.get("ad")
    if ad:   # Gamebozor reklamasi: 8-bit musiqa va effektlar (kod bilan yasalgan)
        put(_ad_sound(ad, sr, quiet=bool(ad_wav)), ad["t"], 1.0)
    def load(path):
        with wave.open(path, "rb") as w:
            v = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
        return v / max(1e-9, np.abs(v).max())

    voiced = bool(voice_wav or outro_wav or (ad and ad_wav) or (answers and any(answers)))
    if voiced:  # effektlarni pasaytirib, ovozni ustiga qo'yamiz
        a /= max(1e-9, np.abs(a).max())
        a *= 0.5
        if voice_wav:
            v = load(voice_wav)
            for e in E["ev"]:
                put(v, e["start"] + 0.15, 0.9)
        for e, ans in zip(E["ev"], answers or []):
            if ans:
                put(load(ans), e["rev"] + 0.12, 0.95)
        if ad and ad_wav:
            put(load(ad_wav), ad["t"] + 0.25, 0.95)
        if outro_wav:
            put(load(outro_wav), D - 2.4, 0.95)
    a = a / max(1e-9, np.abs(a).max()) * .8
    with wave.open(out_path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((a * 32767).astype(np.int16).tobytes())
    return D

if __name__ == "__main__":
    print(build(sys.argv[1], sys.argv[2]))


def build_story(events_path: str, out_path: str) -> float:
    """Hikoya videolari uchun: har sahna boshida yumshoq 'whoosh', har yorliq (pill) chiqqanda 'pop'."""
    sr = 44100
    E = json.load(open(events_path, encoding="utf-8"))
    D = E["D"]
    a = np.zeros(int(sr * (D + 0.5)))

    def put(sig, t, g=1.0):
        i = int(t * sr)
        if i >= len(a):
            return
        n = min(len(sig), len(a) - i)
        a[i:i + n] += sig[:n] * g

    n = np.random.default_rng(3).normal(0, 1, int(.8 * sr))
    whoosh = np.convolve(n, np.ones(60) / 60, "same") * np.sin(np.linspace(0, np.pi, len(n))) ** 2
    t = np.arange(int(.18 * sr)) / sr
    pop = np.sin(2 * np.pi * (520 + 900 * np.exp(-t * 40)) * t) * np.exp(-t * 28)
    for k, e in enumerate(E["ev"]):
        if k:
            put(whoosh, max(0, e["start"] - 0.15), .35)
        for p in e.get("pills", []):
            put(pop, p, .3)
    a = a / max(1e-9, np.abs(a).max()) * .7
    with wave.open(out_path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((a * 32767).astype(np.int16).tobytes())
    return D
