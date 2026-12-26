"""Tayyor videoni botga: muqova, nom, tavsif, qadaladigan izoh, yuklab olish havolasi, Telegram ko'rik nusxasi.
Ishlatish: python tools/tg_send.py <thumb.jpg> <chapters.json> <preview.mp4> <yuklab_olish_url>"""
import json, os, sys, requests
ROOT = os.path.join(os.path.dirname(__file__), "..")
tok = os.environ.get("GEOILM_BOT_TOKEN") or os.environ.get("TG_BOT_TOKEN"); chat = os.environ["TG_ADMIN_CHAT_ID"]
API = f"https://api.telegram.org/bot{tok}"
thumb, chp, prev, url = sys.argv[1:5]
M = json.load(open(os.path.join(ROOT, "meta.json"), encoding="utf-8"))
ch = json.load(open(chp, encoding="utf-8"))
cred = json.load(open(os.path.join(ROOT, "assets", "img", "credits.json"), encoding="utf-8"))
desc = M["description"].replace("{chapters}", "\n".join(f"{int(t // 60):02d}:{int(t % 60):02d} {n}" for t, n in ch if t > 0))
desc += "\n\nManbalar:\n" + "\n".join(M["sources"])
desc += ("\n\nMualliflik:\nSun'iy yo'ldosh: Sentinel-2 cloudless 2016 © EOX IT Services (CC BY 4.0), Copernicus Sentinel ma'lumotlari\n"
         "Yer teksturalari: Solar System Scope (CC BY 4.0)\nMusiqa: \"Lightless Dawn\", \"Desert City\" — Kevin MacLeod (incompetech.com), CC BY 4.0\n"
         "Suratlar (Wikimedia Commons):\n" + "\n".join(f"• {c['title']} — {c['author']}, {c['license']}" for c in cred))
def post(m, **kw):
    r = requests.post(f"{API}/{m}", timeout=600, **kw); print(m, r.status_code, r.text[:200]); return r
with open(thumb, "rb") as f:
    post("sendPhoto", data={"chat_id": chat, "caption": "🖼 Muqova (thumbnail) — Suvaysh kanali"}, files={"photo": f})
if os.path.getsize(prev) < 49 * 1024 * 1024:
    with open(prev, "rb") as f:
        post("sendVideo", data={"chat_id": chat, "caption": "👀 Ko'rish uchun (siqilgan nusxa). YouTube uchun 1080p fayl — pastdagi havolada.", "supports_streaming": "true"}, files={"video": f})
post("sendMessage", data={"chat_id": chat, "parse_mode": "HTML", "disable_web_page_preview": "true",
     "text": f"🎬 <b>Suvaysh kanali — tayyor</b>\n\n⬇️ YouTube uchun 1080p fayl:\n{url}\n\n<b>Nomi:</b>\n<code>{M['title']}</code>\n\n<b>Qadab qo'yiladigan izoh:</b>\n<code>{M['pinned_comment']}</code>\n\n<b>Teglar:</b>\n<code>{', '.join(M['tags'])}</code>"})
post("sendMessage", data={"chat_id": chat, "text": "📝 Tavsif (nusxa olib qo'ying):\n\n" + desc[:4000]})
