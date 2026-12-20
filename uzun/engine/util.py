"""Umumiy yordamchilar: yo'llar, ffmpeg, ffprobe, vaqt zonasi, shriftlar."""
import datetime, json, os, shutil, subprocess
from pathlib import Path

UZUN = Path(__file__).resolve().parents[1]          # geoilm/uzun
REPO = UZUN.parent
FONTS = UZUN / "assets" / "fonts"
CACHE = UZUN / "cache"
TZ = datetime.timezone(datetime.timedelta(hours=5))  # Toshkent
FPS = 30
ENC = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(FPS), "-g", "60", "-an"]


def now():
    return datetime.datetime.now(TZ)


def ff(*args, quiet=True):
    cmd = ["ffmpeg", "-y", "-hide_banner", "-nostdin"] + (["-loglevel", "error"] if quiet else []) + [str(a) for a in args]
    subprocess.run(cmd, check=True)


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=width,height,codec_type",
                          "-of", "json", str(path)], capture_output=True, text=True, check=True).stdout
    d = json.loads(out)
    v = next((s for s in d.get("streams", []) if s.get("codec_type") == "video"), {})
    return {"dur": float(d["format"].get("duration", 0) or 0), "w": v.get("width"), "h": v.get("height")}


def ensure_fonts():
    """Inter/Anton shriftlarini fontconfig'ga tanitadi (cairo va libass uchun)."""
    dst = Path.home() / ".local" / "share" / "fonts" / "geoilm"
    if not (dst / "Anton-Regular.ttf").exists():
        dst.mkdir(parents=True, exist_ok=True)
        for f in FONTS.glob("*.[ot]tf"):
            shutil.copy(f, dst / f.name)
        subprocess.run(["fc-cache", "-f", str(dst)], capture_output=True)


def load_ep(series):
    return json.loads((UZUN / "episodes" / series / "ep.json").read_text(encoding="utf-8"))


def tmp_then_rename(out):
    """Render yarim qolsa, buzuq fayl 'tayyor' bo'lib ko'rinmasin."""
    out = Path(out)
    return out.with_name(out.stem + ".part.mp4"), out


def env_tg_token():
    return os.environ.get("GEOILM_BOT_TOKEN") or os.environ.get("TG_BOT_TOKEN")
