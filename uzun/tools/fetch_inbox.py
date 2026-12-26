"""Botga kelgan studiya ovozlarini yuklab olish → out/<seriya>_NN.<ext>"""
import json, os, time, requests
from pathlib import Path
def get(u, **k):
    for i in range(8):
        try:
            r = requests.get(u, timeout=120, **k); r.raise_for_status(); return r
        except Exception as e: print("qayta", type(e).__name__); time.sleep(3 * (i + 1))
    raise SystemExit("yuklab bo'lmadi")
T = os.environ["GEOILM_BOT_TOKEN"]; S = json.loads(Path("uzun/state/bot.json").read_text()); Path("out").mkdir(exist_ok=True)
for k, v in S["inbox"].items():
    for i, x in enumerate(v, 1):
        p = get(f"https://api.telegram.org/bot{T}/getFile", params={"file_id": x["file_id"]}).json()["result"]["file_path"]
        b = get(f"https://api.telegram.org/file/bot{T}/{p}")
        Path(f"out/{k}_{i:02d}{Path(p).suffix}").write_bytes(b.content)
    print(k, len(v))
