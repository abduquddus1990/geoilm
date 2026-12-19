"""Botda saqlangan ovoz qismlarini (uzun/state/bot.json) yuklab oladi va professional ishlov beradi.
  python uzun/tools/voice_parts.py <seriya> <chiqish.wav>
"""
import hashlib, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))
from util import UZUN, load_ep   # noqa: E402
import tg, voice_pro             # noqa: E402

series, out = sys.argv[1], Path(sys.argv[2])
st = json.loads((UZUN / "state" / "bot.json").read_text())["ep"][series]["voice"]
parts = st.get("parts") or [{"file_id": st["file_id"], "dur": st.get("dur")}]
print("qismlar:", [(p.get("dur")) for p in parts])
out.parent.mkdir(parents=True, exist_ok=True)
files = []
for i, p in enumerate(parts):
    f = out.with_name(f"src{i}.ogg")
    tg.download(p["file_id"], f)
    files.append(str(f))
ep = voice_pro.ep_with_hooks(load_ep(series))
raw = voice_pro.concat(files, out.with_name("raw.wav"))
m = voice_pro.master(raw, out.with_name("master.wav"))
voice_pro.remove_retakes(ep, m, out)
Path(str(out) + ".key").write_text(hashlib.md5("".join(p["file_id"] for p in parts).encode()).hexdigest())
