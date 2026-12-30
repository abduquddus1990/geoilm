"""ElevenLabs ovozi: episodes/<nom>.matn.json -> audio/voice/<nom>.mp3 + .json (har qatorning va so'zning vaqti).
Hamma qator bitta so'rovda o'qiladi (ohang bir xil chiqadi). Matn o'zgarmagan bo'lsa qayta yasalmaydi.
  python audio/voice.py okean        (ELEVENLABS_API_KEY; ixtiyoriy EL_BUDGET)"""
import base64, hashlib, json, os, sys, requests

D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ep = sys.argv[1]; m = json.load(open(f"{D}/episodes/{ep}.matn.json", encoding="utf-8"))
text = "\n\n".join(m["lines"]); h = hashlib.sha1(json.dumps([m["voice_id"], m["model"], m["stability"], text]).encode()).hexdigest()
out = f"{D}/audio/voice/{ep}"; os.makedirs(os.path.dirname(out), exist_ok=True)
if os.path.exists(out + ".json") and json.load(open(out + ".json")).get("hash") == h and "--force" not in sys.argv:
    print("Ovoz tayyor, matn o'zgarmagan."); sys.exit()
H = {"xi-api-key": os.environ["ELEVENLABS_API_KEY"]}; A = "https://api.elevenlabs.io/v1"
s = requests.get(f"{A}/user/subscription", headers=H, timeout=60)
if s.ok:
    u, lim = s.json()["character_count"], s.json()["character_limit"]; print(f"Kredit: {u} / {lim}; bu matn: {len(text)}")
    if u + len(text) > min(lim, int(os.getenv("EL_BUDGET", "120000"))): sys.exit("Oylik chegara oshadi, ovoz yasalmadi")
v = requests.get(f"{A}/voices/{m['voice_id']}", headers=H, timeout=60)
print("Ovoz:", v.json().get("name") if v.ok else f"{v.status_code} {v.text[:200]}")
r = requests.post(f"{A}/text-to-speech/{m['voice_id']}/with-timestamps?output_format=mp3_44100_192", headers=H, timeout=300,
                  json={"text": text, "model_id": m["model"], **({"language_code": m["language"]} if m.get("language") else {}), "voice_settings": {"stability": m["stability"], "similarity_boost": .8}})
if not r.ok: sys.exit(f"ElevenLabs xatosi {r.status_code}: {r.text[:400]}")
j = r.json(); al = j["alignment"]; ch, a, b = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
lines, words, cur, tag = [], [], None, False   # [teglar] subtitrga kirmaydi
for c, x, y in list(zip(ch, a, b)) + [("\n", 0, 0)]:
    if c in "[]": tag = c == "["; continue
    if tag: continue
    if c.isspace():
        if cur: words.append(cur); cur = None
        if c == "\n" and words: lines.append({"a": words[0][1], "b": words[-1][2], "words": words}); words = []
    elif cur: cur[0] += c; cur[2] = round(y, 3)
    else: cur = [c, round(x, 3), round(y, 3)]
assert len(lines) == len(m["lines"]), (len(lines), len(m["lines"]))
open(out + ".mp3", "wb").write(base64.b64decode(j["audio_base64"]))
json.dump({"hash": h, "lines": lines}, open(out + ".json", "w"), ensure_ascii=False)
for l in lines: print(f"{l['a']:6.2f}-{l['b']:6.2f}", " ".join(w[0] for w in l["words"]))
