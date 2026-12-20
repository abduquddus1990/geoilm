import json, sys, glob, os
from faster_whisper import WhisperModel
W = sys.argv[1]
m = WhisperModel(sys.argv[2] if len(sys.argv) > 2 else "medium", device="cpu", compute_type="int8")
out = {}
for f in sorted(glob.glob(os.path.join(W, "voice", "[0-9][0-9].mp3"))):
    segs, _ = m.transcribe(f, language="uz", word_timestamps=True, vad_filter=False, beam_size=5)
    k = os.path.basename(f)[:2]
    out[k] = [{"s": s.start, "e": s.end, "t": s.text.strip(),
               "w": [[w.start, w.end, w.word] for w in s.words]} for s in segs]
    print(k, " ".join(x["t"] for x in out[k]), flush=True)
json.dump(out, open(os.path.join(W, "transcript.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
