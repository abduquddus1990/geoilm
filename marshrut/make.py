"""Bitta buyruq bilan tayyor video:  python make.py okean [--out video.mp4] [--jobs 2] [--fps 30]"""
import argparse, json, os, subprocess, sys

D = os.path.dirname(os.path.abspath(__file__)); os.chdir(D)
a = argparse.ArgumentParser(); a.add_argument("ep"); a.add_argument("--out"); a.add_argument("--jobs", type=int, default=os.cpu_count() or 2); a.add_argument("--fps", type=int, default=30)
a.add_argument("--part", help="faqat bitta bo'lak: 0/8 (bulutda parallel render)"); a.add_argument("--join", type=int, help="tayyor N bo'lakni yig'ish")
a = a.parse_args()
out = os.path.abspath(a.out or f"build/{a.ep}.mp4"); os.makedirs("build", exist_ok=True); os.makedirs(os.path.dirname(out), exist_ok=True)
if a.part:
    k, n = a.part.split("/")
    sys.exit(subprocess.run([sys.executable, "render.py", "video", a.ep, f"build/{a.ep}_{int(k)}.mp4", str(a.fps), a.part]).returncode)
cfg = json.load(open(f"episodes/{a.ep}.audio.json"))
subprocess.run([sys.executable, os.path.join(D, cfg["music"]), os.path.join(D, f"episodes/{a.ep}.audio.json")], cwd="build", check=True)
subprocess.run([sys.executable, "audio/sfx.py", f"episodes/{a.ep}.audio.json", "build/music.wav", "build/mix.wav"], check=True)
parts = [f"build/{a.ep}_{k}.mp4" for k in range(a.join or a.jobs)]
ps = [] if a.join else [subprocess.Popen([sys.executable, "render.py", "video", a.ep, p, str(a.fps), f"{k}/{a.jobs}"]) for k, p in enumerate(parts)]
if any([p.wait() for p in ps]): sys.exit("render xatosi")
open("build/list.txt", "w").write("".join(f"file '{os.path.basename(p)}'\n" for p in parts))
dur = sum(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p])) for p in parts)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-i", "build/list.txt", "-i", "build/mix.wav", "-vf", f"fade=t=out:st={dur - 1}:d=1", "-c:v", "libx264", "-preset", "medium",
                "-crf", "18", "-maxrate", "12000k", "-bufsize", "18000k", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-t", f"{dur}", "-movflags", "+faststart", out], check=True)
print("TAYYOR:", out)
