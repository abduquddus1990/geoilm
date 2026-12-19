"""Foydalanuvchi ovozini tozalash va ssenariy bilan sinxronlash.

  clean(src, dst)            — shovqin pasaytirish, past chastota filtri, kompressor, −16 LUFS, uzun jimliklarni qisqartirish
  timeline(ep, wav, out)     — har bo'lim va har so'zning vaqti (faster-whisper so'z vaqtlari + difflib moslash)
Whisper ishlamasa: jimlik (silencedetect) + matn uzunligiga proporsional taqsimlash.
"""
import difflib, json, re, subprocess
from pathlib import Path
from util import ff, probe

APOS = str.maketrans({"ʻ": "'", "ʼ": "'", "’": "'", "‘": "'", "`": "'", "´": "'"})


def norm(w):
    w = w.lower().translate(APOS)
    w = re.sub(r"[^\w']", "", w).replace("'", "")
    return w.replace("ŏ", "o").replace("ğ", "g")


def clean(src, dst):
    """Ovozni tiniq qiladi. Xona aks-sadosi ko'p bo'lsa ham nutq oldinga chiqadi."""
    ff("-i", src, "-af",
       "highpass=f=75,lowpass=f=15000,"
       "afftdn=nr=12:nf=-50:tn=1,"                      # fon shovqini
       "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.25:"
       "stop_periods=-1:stop_threshold=-45dB:stop_duration=1.1:stop_silence=0.7,"   # 1,1 s dan uzun jimlik → 0,7 s
       "equalizer=f=180:t=q:w=1.2:g=1.5,equalizer=f=3200:t=q:w=1.5:g=2,"           # iliqlik + aniqlik
       "deesser=i=0.35,"
       "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3,"
       "loudnorm=I=-16:TP=-1.5:LRA=8",
       "-ar", 44100, "-ac", 1, dst)
    return dst


def script_words(ep):
    out = []
    for si, s in enumerate(ep["sections"]):
        for w in s["text"].split():
            out.append((si, w, norm(w)))
    return out


def whisper_words(wav, ep):
    from faster_whisper import WhisperModel
    import os
    size = os.environ.get("WHISPER_MODEL", "medium")
    model = WhisperModel(size, device="cpu", compute_type="int8")
    prompt = " ".join(s["text"] for s in ep["sections"][:2])[:600]
    segs, _ = model.transcribe(str(wav), language="uz", word_timestamps=True, initial_prompt=prompt,
                               vad_filter=True, beam_size=5, condition_on_previous_text=False)
    words = []
    for sg in segs:
        for w in sg.words or []:
            n = norm(w.word)
            if n:
                words.append((n, float(w.start), float(w.end)))
    print(f"  whisper ({size}): {len(words)} so'z")
    return words


def _silences(wav):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-i", str(wav), "-af", "silencedetect=n=-38dB:d=0.45", "-f", "null", "-"],
                       capture_output=True, text=True)
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    return list(zip(st, en))


def _proportional(sw, dur, wav):
    """Zaxira: so'zlarni belgilar soniga proporsional joylash, jimliklarni hisobga olib."""
    sil = _silences(wav)
    speech = []
    t = 0.0
    for a, b in sil:
        if a > t:
            speech.append((t, a))
        t = b
    if t < dur:
        speech.append((t, dur))
    total = sum(b - a for a, b in speech) or dur
    lens = [len(w[1]) + 1 for w in sw]
    tot_c = sum(lens)
    times, acc = [], 0.0

    def at(x):   # nutq vaqti -> real vaqt
        for a, b in speech:
            if x <= b - a:
                return a + x
            x -= b - a
        return dur
    for L in lens:
        s = acc / tot_c * total
        acc += L
        e = acc / tot_c * total
        times.append((at(s), at(e)))
    return times


def timeline(ep, wav, out_json):
    sw = script_words(ep)
    dur = probe(wav)["dur"]
    times = None
    try:
        cache = Path(str(wav) + ".words.json")
        hw = [tuple(x) for x in json.loads(cache.read_text())] if cache.exists() else whisper_words(wav, ep)
        if len(hw) > len(sw) * 0.4:
            a = [w[2] for w in sw]
            b = [w[0] for w in hw]
            sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
            anchors = {}
            for blk in sm.get_matching_blocks():
                for k in range(blk.size):
                    anchors[blk.a + k] = (hw[blk.b + k][1], hw[blk.b + k][2])
            # qisman o'xshash so'zlar (masalan, raqam/so'z farqi) — opcode 'replace' bo'laklarida chiziqli
            known = sorted(anchors)
            print(f"  moslik: {len(known)}/{len(sw)} so'z ({100 * len(known) // max(1, len(sw))}%)")
            if len(known) >= max(8, len(sw) * 0.25):
                times = [None] * len(sw)
                for i in known:
                    times[i] = anchors[i]
                # boshidan/oxiridan to'ldirish va oraliqlarni interpolyatsiya
                pts = [(-1, (max(0.0, anchors[known[0]][0] - 0.3),) * 2)] + [(i, anchors[i]) for i in known] + [(len(sw), (dur, dur))]
                for (i0, t0), (i1, t1) in zip(pts, pts[1:]):
                    gap = i1 - i0 - 1
                    if gap <= 0:
                        continue
                    a0, a1 = t0[1], t1[0]
                    span = max(0.05, a1 - a0)
                    L = [len(sw[k][1]) + 1 for k in range(i0 + 1, i1)]
                    T, acc = sum(L), 0
                    for j, k in enumerate(range(i0 + 1, i1)):
                        s = a0 + span * acc / T
                        acc += L[j]
                        times[k] = (s, a0 + span * acc / T)
    except Exception as ex:
        print("  whisper ishlamadi, zaxira usul:", str(ex)[:200])
    if times is None:
        times = _proportional(sw, dur, wav)
    secs = []
    for si, s in enumerate(ep["sections"]):
        ws = [{"w": w, "s": round(times[k][0], 3), "e": round(times[k][1], 3)} for k, (sj, w, _) in enumerate(sw) if sj == si]
        secs.append({"id": s["id"], "start": ws[0]["s"], "end": ws[-1]["e"], "words": ws})
    # monoton bo'lsin
    for a, b in zip(secs, secs[1:]):
        if b["start"] < a["end"]:
            m = (a["end"] + b["start"]) / 2
            a["end"], b["start"] = m, m
    tl = {"duration": dur, "sections": secs}
    Path(out_json).write_text(json.dumps(tl, ensure_ascii=False, indent=0), encoding="utf-8")
    return tl


def srt(tl, path):
    """YouTube subtitri (.srt) — 7–9 so'zlik qatorlar."""
    def ts(x):
        h, r = divmod(x, 3600); m, s = divmod(r, 60)
        return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int((s % 1) * 1000):03d}"
    L, n = [], 1
    for sec in tl["sections"]:
        ws = sec["words"]
        i = 0
        while i < len(ws):
            j = i
            while j < len(ws) and j - i < 9 and not (j > i + 4 and re.search(r"[.!?,:]$", ws[j - 1]["w"])):
                j += 1
            chunk = ws[i:j]
            L.append(f"{n}\n{ts(chunk[0]['s'])} --> {ts(chunk[-1]['e'] + 0.15)}\n{' '.join(w['w'] for w in chunk)}\n")
            n += 1
            i = j
    Path(path).write_text("\n".join(L), encoding="utf-8")
