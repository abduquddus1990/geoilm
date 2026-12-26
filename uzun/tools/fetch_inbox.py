"""Botga kelgan studiya ovozlarini yuklab olish → out/<seriya>_NN.<ext>"""
import json, os, requests
from pathlib import Path
T = os.environ["GEOILM_BOT_TOKEN"]; S = json.loads(Path("uzun/state/bot.json").read_text()); Path("out").mkdir(exist_ok=True)
for k, v in S["inbox"].items():
    for i, x in enumerate(v, 1):
        p = requests.get(f"https://api.telegram.org/bot{T}/getFile", params={"file_id": x["file_id"]}, timeout=60).json()["result"]["file_path"]
        b = requests.get(f"https://api.telegram.org/file/bot{T}/{p}", timeout=120); b.raise_for_status()
        Path(f"out/{k}_{i:02d}{Path(p).suffix}").write_bytes(b.content)
    print(k, len(v))
