"""out/*.oga → tr.json (faster-whisper turbo, so'z vaqtlari) — bo'limni tanish va tekislash uchun"""
import glob, json, re, subprocess
import numpy as np
from faster_whisper import WhisperModel
m = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8", cpu_threads=4); R = {}
def secs(p):
    out = []; cur = None
    for l in open(p, encoding="utf-8"):
        l = l.strip()
        if l.startswith("#"): cur = []; out.append(cur)
        elif cur is not None and l: cur.append(re.sub(r"\\{.*?\\}|\\*\\*|/", "", l))
    return [" ".join(x) for x in out]
TX = {k: secs(f"episodes/{k}/diktor.txt") for k in ("suvaysh", "bob-al-mandab", "panama")}
for f in sorted(x for e in ("oga", "ogg", "wav", "mp3", "m4a") for x in glob.glob(f"out/*.{e}")):
    b = f.split("/")[1].rsplit(".", 1)[0]; k, n = b.rsplit("_", 1)
    sg, _ = m.transcribe(np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-']), np.float32), language="uz", beam_size=5, word_timestamps=True, vad_filter=False, condition_on_previous_text=False)
    R[b] = [[w.word.strip(), round(w.start, 2), round(w.end, 2), round(w.probability, 2)] for s in sg for w in (s.words or [])]
    print(b, " ".join(w[0] for w in R[b])[:160], flush=True)
json.dump(R, open("tr.json", "w"), ensure_ascii=False)
