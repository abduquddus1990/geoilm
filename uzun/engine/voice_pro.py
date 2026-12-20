"""Ovoz rejissurasi: qismlarni birlashtirish, tozalash, qayta o'qilgan (xato) joylarni kesish, pauzalarni tekislash.

  python voice_pro.py <ep_seriya> <chiqish.wav> part1 part2 ...
Zanjir: 80 Hz past filtr → RNNoise (shovqin) → klik tozalash → EQ (loyqalikni kamaytirish, aniqlik, havo) → de-esser
        → kompressor → −16 LUFS; jimlik > 0,9 s → 0,45 s. Keyin Whisper bilan: ssenariyda yo'q, lekin keyingi gapni takrorlagan
        bo'lak (qayta o'qish) — kesiladi.
"""
import difflib, json, re, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from util import ff, probe, CACHE, load_ep   # noqa: E402
import align                                  # noqa: E402

RNN = CACHE / "rnnoise" / "cb.rnnn"


def rnn_model():
    if RNN.exists():
        return RNN
    RNN.parent.mkdir(parents=True, exist_ok=True)
    try:
        import requests
        r = requests.get("https://raw.githubusercontent.com/GregorR/rnnoise-models/master/conjoined-burgers-2018-08-28/cb.rnnn", timeout=60)
        if r.ok and len(r.content) > 10000:
            RNN.write_bytes(r.content); return RNN
    except Exception:
        pass
    return None


def concat(parts, out):
    lst = Path(out).with_suffix(".txt")
    tmp = []
    for i, p in enumerate(parts):
        t = Path(out).with_name(f"part{i}.wav")
        ff("-i", p, "-ar", 48000, "-ac", 1, t)
        tmp.append(t)
    lst.write_text("".join(f"file '{Path(t).resolve()}'\n" for t in tmp))
    ff("-f", "concat", "-safe", 0, "-i", lst, out)
    return out


def master(src, dst):
    m = rnn_model()
    den = f"arnndn=m={m}:mix=0.85," if m else "afftdn=nr=14:nf=-48:tn=1,"
    ff("-i", src, "-af",
       "highpass=f=80," + den +
       "adeclick=w=55:o=75,"
       "equalizer=f=250:t=q:w=1.0:g=-2.5,"          # loyqalik
       "equalizer=f=120:t=q:w=0.8:g=1.5,"           # ko'krak ovozi, iliqlik
       "equalizer=f=3500:t=q:w=1.2:g=2.5,"          # aniqlik
       "highshelf=f=10000:g=1.5,"                   # havo
       "deesser=i=0.45:m=0.5:f=0.5,"
       "acompressor=threshold=-21dB:ratio=3.2:attack=6:release=110:makeup=3,"
       "silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.15:"
       "stop_periods=-1:stop_threshold=-46dB:stop_duration=0.9:stop_silence=0.45,"
       "alimiter=limit=0.89:attack=3:release=60,"
       "loudnorm=I=-16:TP=-1.5:LRA=7",
       "-ar", 44100, "-ac", 1, dst)
    return dst


def remove_retakes(ep, wav, out):
    """Whisper so'zlari bilan ssenariyni solishtiradi. Ssenariyga mos kelmagan, lekin undan keyingi ssenariy matnini
    takrorlaydigan bo'lak — xato qilib qayta o'qilgan joy: kesiladi (oxirgi, to'g'ri o'qilgani qoladi)."""
    hw = align.whisper_words(wav, ep)
    sw = align.script_words(ep)
    a = [w[2] for w in sw]; b = [w[0] for w in hw]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    cuts = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag not in ("insert", "replace") or j2 - j1 < 3:
            continue
        extra = " ".join(b[j1:j2])
        nxt = " ".join(a[i1:i1 + (j2 - j1) + 3]) if tag == "insert" else " ".join(a[i2:i2 + (j2 - j1) + 3])
        here = " ".join(a[i1:i2])
        r_next = difflib.SequenceMatcher(None, extra, nxt).ratio()
        r_here = difflib.SequenceMatcher(None, extra, here).ratio() if here else 0
        if r_next > 0.55 and r_next > r_here + 0.15:
            cuts.append((hw[j1][1] - 0.06, hw[j2 - 1][2] + 0.04, extra[:60]))
    def save_words(keep):
        """Whisper so'zlarini kesilgan ovoz vaqtiga o'tkazib saqlaydi — timeline uchun ikkinchi marta tanimaslik."""
        res, off = [], 0.0
        for s0, e0 in keep:
            for w, ws, we in hw:
                if ws >= s0 and we <= e0:
                    res.append((w, ws - s0 + off, we - s0 + off))
            off += e0 - s0
        Path(str(out) + ".words.json").write_text(json.dumps(res))
    if not cuts:
        ff("-i", wav, "-c", "copy", out)
        save_words([(0.0, probe(wav)["dur"] + 1)])
        return out, []
    dur = probe(wav)["dur"]
    keep, t = [], 0.0
    for s, e, _ in sorted(cuts):
        if s > t:
            keep.append((t, s))
        t = max(t, e)
    keep.append((t, dur))
    expr = "+".join(f"between(t,{s:.3f},{e:.3f})" for s, e in keep)
    ff("-i", wav, "-af", f"aselect='{expr}',asetpts=N/SR/TB,afade=t=in:d=0.01", out)
    save_words(keep)
    print(f"  qayta o'qilgan {len(cuts)} joy kesildi:", [c[2] for c in cuts])
    return out, cuts


def ep_with_hooks(ep):
    e = dict(ep)
    e["sections"] = list(ep["sections"]) + [{"id": h["id"], "text": h["text"]} for h in ep.get("short_hooks", [])]
    return e


if __name__ == "__main__":
    series, out, parts = sys.argv[1], Path(sys.argv[2]), sys.argv[3:]
    ep = ep_with_hooks(load_ep(series))
    raw = concat(parts, out.with_name("raw.wav"))
    m = master(raw, out.with_name("master.wav"))
    remove_retakes(ep, m, out)
    print("ovoz:", out, probe(out))
