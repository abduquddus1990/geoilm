"""film.js'ni Shorts uchun moslaydi. Asl fayl o'zgarmaydi: ish vaqtinchalik nusxada bajariladi."""
import json

END_CARD = """const shortEnd = el(`<div class="k">toʻliq video</div><div class="t shadow" style="font-size:80px">GeoIlm kanalida</div><div class="btn">OBUNA BOʻLING</div>`, 'cta');
"""
AUTOCAPS = """const AUTOCAPS = (() => { if (!SHORT) return []; const out = []; let g = [];
  const push = () => { if (g.length) out.push([g[0][1], g[g.length - 1][2], g.map(w => w[0]).join(' ')]); g = []; };
  for (const w of TM.sections[SHORT - 1].words) { g.push(w); if (/[.,!?:;»]$/.test(w[0]) || g.length >= 6) push(); } push(); return out; })();
"""


def patch(js, hook_text):
    def once(a, b):
        nonlocal js
        if js.count(a) != 1:
            raise SystemExit(f"film.js kutilganidek emas ({js.count(a)} marta): {a}")
        js = js.replace(a, b)
    subs = "const subs = el('', '');"
    once("const list = CAPS[SHORT];", "const list = AUTOCAPS;")
    once(subs, ("" if "const shortEnd" in js else END_CARD) + AUTOCAPS + subs)
    # kirish kadri: ?clean=1&hook=1 — faqat globus va katta sarlavha
    js += f"""
if (Q.get('hook')) {{ const h = document.createElement('div'); h.innerHTML = {json.dumps(hook_text, ensure_ascii=False)};
  h.style.cssText = 'position:fixed;z-index:99;left:70px;right:70px;top:520px;text-align:center;color:#fff;font:700 104px/1.12 var(--serif);text-shadow:0 6px 40px rgba(0,0,0,.95),0 0 8px #000';
  document.body.appendChild(h); }}
"""
    return js
