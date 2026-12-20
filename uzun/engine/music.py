"""O'zimizning protsedurali saundtrek (Content ID xavfi nol) + sahnaga bog'langan SFX + ducking + loudness.

Epizodda "music": "studio/assets/music/xxx.mp3" berilsa — o'sha trek ishlatiladi (masalan ESO Music Archive, CC BY;
kreditini meta.credits ga yoz). "mood": "awe" | "tension" | "wonder" — akkordlar palitrasi.
"""
import wave
import numpy as np
from util import ff

SR = 44100
PALETTES = {
    "awe": [[45, 52, 57, 60, 64, 71], [41, 48, 53, 57, 64, 69], [48, 55, 60, 64, 67, 74], [43, 50, 55, 59, 62, 69]],
    "tension": [[40, 47, 52, 55, 58, 62], [41, 48, 51, 56, 60, 63], [38, 45, 50, 53, 57, 60], [40, 46, 52, 55, 59, 64]],
    "wonder": [[48, 55, 60, 64, 67, 71], [45, 52, 57, 60, 64, 69], [41, 48, 53, 57, 60, 65], [43, 50, 55, 59, 62, 67]],
}


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def _lpf(x, c):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X /= np.sqrt(1 + (f / c) ** 4)
    return np.fft.irfft(X, len(x))


def score(tl, short, mood, path, tail):
    rng = np.random.default_rng(11)
    S = tl["sections"]
    dur = tl["duration"] + tail
    N = int(dur * SR)
    t = np.arange(N) / SR
    buf = np.zeros(N)

    def add(x, at, b=buf):
        i = int(at * SR)
        if i < 0:
            x, i = x[-i:], 0
        if i >= len(b):
            return
        j = min(len(b), i + len(x))
        b[i:j] += x[:j - i]

    ch = PALETTES.get(mood, PALETTES["awe"])
    L = 4.0 if short else 6.0
    for k in range(int(dur / L) + 1):
        m = int((L + 1.5) * SR)
        tt = np.arange(m) / SR
        x = sum(np.sin(2 * np.pi * hz(n) * tt + rng.random() * 6) + .45 * np.sin(2 * np.pi * hz(n) * 1.004 * tt) for n in ch[k % 4])
        add(x * np.minimum(1, tt / 1.2) * np.minimum(1, (L + 1.5 - tt) / 1.5) * .03, k * L)
    buf[:] = _lpf(buf, 1600)
    buf += np.sin(2 * np.pi * hz(33) * t) * (.6 + .4 * np.sin(2 * np.pi * t / 12)) * .05      # sub-drone
    # puls (energiya) — hookdan keyin boshlanadi
    b8 = .25
    start = S[0]["end"] if short else min(12, S[min(1, len(S) - 1)]["start"])
    for i in range(int(dur / b8)):
        at = i * b8
        if at < start or at > tl["duration"]:
            continue
        n = ch[int(at / L) % 4][1 + i % 4] + 12
        m = int(.14 * SR)
        tt = np.arange(m) / SR
        add(np.sin(2 * np.pi * hz(n) * tt) * np.exp(-tt * 20) * (.035 if short else .02), at)
    sfx = np.zeros(N)

    def sweep(at, d, f0, f1, g):
        m = int(d * SR)
        x = rng.standard_normal(m)
        y = np.zeros(m)
        seg = max(1, m // 20)
        for s in range(20):
            c = f0 + (f1 - f0) * s / 19
            xs = x[s * seg:(s + 1) * seg]
            if not len(xs):
                break
            y[s * seg:s * seg + len(xs)] = _lpf(xs, c)
        add(y * np.sin(np.linspace(0, np.pi, m)) ** 2 * g, at, sfx)

    def impact(at, g=.7):
        m = int(2.4 * SR)
        tt = np.arange(m) / SR
        add(np.sin(2 * np.pi * np.cumsum(28 + 80 * np.exp(-tt * 5)) / SR) * np.exp(-tt * 1.9) * g, at, sfx)
        sweep(at, .5, 6000, 300, .2)

    impact(0.0, .9)                                       # birinchi kadr — zarba (hook)
    for s in S[1:]:
        sweep(s["start"] - .8, 1.0, 300, 6000, .14)      # sahna almashuvi oldidan "whoosh"
    mix = buf * 0.9 + sfx
    tail_f = np.minimum(1, (dur - t) / 2.5)
    mix *= tail_f
    mix /= max(1e-6, np.abs(mix).max()) / 0.8
    with wave.open(str(path), "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())


def mix(ep, tl, narration, out_wav, workdir, tail=None):
    short = ep["format"] == "short"
    tail = tail if tail is not None else (1.6 if short else 6.0)
    if ep.get("music"):
        from util import REPO
        bed = REPO / ep["music"]
    else:
        bed = workdir / "score.wav"
        score(ep.get("score_tl", tl), short, ep.get("mood", "awe"), bed, tail)
    lufs = -13 if short else -14
    dur = tl["duration"] + tail
    ff("-i", narration, "-stream_loop", -1, "-i", bed, "-filter_complex",
       f"[0:a]aresample={SR},apad,asplit=2[v][sc];"
       f"[1:a]aresample={SR},volume=0.55[m];"
       f"[m][sc]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=350[duck];"
       f"[v][duck]amix=inputs=2:normalize=0:duration=longest,atrim=0:{dur:.2f},"
       f"loudnorm=I={lufs}:TP=-1.0:LRA=9[a]",
       "-map", "[a]", "-ar", SR, "-ac", 2, out_wav)
    return out_wav
