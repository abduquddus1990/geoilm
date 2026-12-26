"""Shubhali joylar: ikki variantdan qaysi biri aytilganini Whisper ehtimoli bilan solishtirish."""
import glob, json, subprocess, numpy as np
from faster_whisper import WhisperModel
from faster_whisper.tokenizer import Tokenizer
m = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8", cpu_threads=4)
tk = Tokenizer(m.hf_tokenizer, True, task="transcribe", language="uz")
TR = json.load(open("uzun/tools/check_reads.json"))
def au(f): return np.frombuffer(subprocess.check_output(["ffmpeg","-v","error","-i",f,"-ac","1","-ar","16000","-f","f32le","-"]), np.float32)
for c in TR:
    x = au(f"out/{c['f']}.oga")[int(c['a']*16000):int(c['b']*16000)]
    feat = m.feature_extractor(x, padding=True); n = feat.shape[-1]
    from faster_whisper.audio import pad_or_trim
    enc = m.encode(pad_or_trim(feat)); r = []
    for t in c["v"]:
        ids = tk.encode(t); al = m.model.align(enc, tk.sot_sequence, [ids], min(n, 3000), median_filter_width=7)[0]
        r.append((round(float(np.sum(np.log(np.array(al.text_token_probs) + 1e-9))), 1), t))
    print("CHK", c["f"], sorted(r, reverse=True), flush=True)
