"""Shorts yasash: 3D dvigatelning vertikal rejimi + egasining kirish ovozi.
  python uzun/navbat/shorts.py <epizod> <s1|s2|s3> [--kadrlar]     → uzun/navbat/out/<epizod>_<id>.mp4
--kadrlar: to'liq video o'rniga bir nechta sinov kadri (tez).
"""
import json, os, shutil, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
sys.path.insert(0, str(HERE))
from film_patch import patch  # noqa: E402

LEAD, KUT = 0.35, 0.35            # kirish ovozidan oldingi va keyingi jimlik


def run(*a, **k):
    subprocess.run([str(x) for x in a], check=True, **k)


def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                                capture_output=True, text=True, check=True).stdout)


def workdir(ep, cfg):
    """Epizodning vaqtinchalik nusxasi (og'ir papkalar — havola)."""
    src = REPO / "episodes" / ep
    w = Path(tempfile.mkdtemp(prefix="shorts_"))
    for n in ("js", "tools", "voice"):
        shutil.copytree(src / n, w / n)
    shutil.copy(src / "film.html", w)
    for n in ("assets", "node_modules"):
        os.symlink(src / n, w / n)
    f = w / "js" / "film.js"
    f.write_text(patch(f.read_text(encoding="utf-8"), cfg["matn"]), encoding="utf-8")
    return w


def mix(w, k, ev_path, hook, h_len, out):
    sys.path.insert(0, str(w / "tools"))
    import mix as X
    SR = X.SR
    E = json.loads(Path(ev_path).read_text(encoding="utf-8"))
    D = h_len + E["D"]; N = int(D * SR)
    voice, music, fx = (np.zeros((N, 2), np.float32) for _ in range(3))
    X.place(voice, X.load(str(hook), X.VOICE_FX), LEAD)
    X.place(voice, X.load(str(w / "voice" / f"{k:02d}.mp3"), X.VOICE_FX), h_len + E["sections"][k - 1]["t0"] - E["T0"])
    m = X.level(X.load(X.LD)); a = int(40 * SR); seg = m[a:a + N].copy()
    f = int(0.5 * SR); seg[:f] *= np.linspace(0, 1, f)[:, None]
    X.place(music, seg, 0)
    f = int(2.0 * SR); music[-f:] *= np.linspace(1, 0, f)[:, None]
    voice += X.room(voice) * X.db(-19)
    e = X.env_follow(voice); e = np.pad(e, (0, max(0, N - len(e))))[:N]
    music = X.carve(music, e) * (X.db(-8) * (1 - e) + X.db(-15.5) * e)[:, None]
    X.place(fx, X.sfx("hit"), 0.05, X.db(-12)); X.place(fx, X.sfx("whoosh"), max(0, h_len - 0.3), X.db(-14))
    for ev in E["ev"]:
        if ev["t"] >= 0:
            X.place(fx, X.sfx(ev["s"], ev.get("d", 0)), h_len + ev["t"], X.db(ev["g"] - 3))
    y = voice * X.db(-1) + music + fx * X.db(-2)
    y /= max(1.0, float(np.abs(y).max()) / 0.95)
    tmp = str(w / "premix.wav")
    with wave.open(tmp, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
    X.loudnorm(tmp, str(out))


def main():
    ep, sid = sys.argv[1], sys.argv[2]
    cfg = next(x for x in json.loads((HERE / "shorts.json").read_text(encoding="utf-8"))[ep] if x["id"] == sid)
    k = cfg["bolim"]; hook = HERE / "ovoz" / f"{ep}_{sid}.mp3"
    h_len = round((LEAD + dur(hook) + KUT) * 30) / 30
    out = HERE / "out"; out.mkdir(exist_ok=True)
    w = workdir(ep, cfg)
    q, qh = f"fmt=v&short={k}", f"fmt=v&short={k}&clean=1&hook=1"
    if "--kadrlar" in sys.argv:
        sec = json.loads((w / "voice" / "timing.json").read_text(encoding="utf-8"))["sections"][k - 1]["dur"]
        run("node", "tools/render.js", "stills", out / f"{ep}_{sid}_kirish", qh, cfg["kadr"], cfg["kadr"] + h_len, cwd=w)
        run("node", "tools/render.js", "stills", out / f"{ep}_{sid}_kadr", q, *[round(0.9 + sec * f, 1) for f in (.08, .25, .45, .65, .85)], round(sec + 3, 1), cwd=w)
        return
    env = dict(os.environ, CRF="17")
    run("node", "tools/render.js", "video", w / "a.mp4", qh, cfg["kadr"], cfg["kadr"] + h_len, cwd=w, env=env)
    run("node", "tools/render.js", "video", w / "b.mp4", q, cwd=w, env=env)
    (w / "l.txt").write_text("file 'a.mp4'\nfile 'b.mp4'\n")
    run("ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", "l.txt", "-c", "copy", "v.mp4", cwd=w)
    mix(w, k, w / "b.events.json", hook, h_len, w / "m.wav")
    dst = out / f"{ep}_{sid}.mp4"
    run("ffmpeg", "-y", "-v", "error", "-i", w / "v.mp4", "-i", w / "m.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy",
        "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", dst)
    print("tayyor:", dst, f"{dur(dst):.1f} s, {dst.stat().st_size / 1048576:.0f} MB")
    shutil.rmtree(w, ignore_errors=True)


if __name__ == "__main__":
    main()
