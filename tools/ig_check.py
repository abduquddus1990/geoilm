"""Instagram ulanishini video joylamasdan tekshiradi: token qaysi akkauntga tegishli, ID mosmi, ruxsatlar.
  IG_TOKEN=... IG_USER_ID=... python tools/ig_check.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import requests
from publishers import instagram

tok = os.environ.get("IG_TOKEN", "")
if not tok:
    sys.exit("IG_TOKEN bo'sh — secret workflow'ga yetib kelmagan")
print("Token turi:", "Facebook Login (EAA...)" if tok.startswith("EAA") else
      "Instagram Login (IGAA...)" if tok.startswith("IG") else f"noma'lum ({tok[:3]}...)")
print("IG_USER_ID secret:", os.getenv("IG_USER_ID") or "(bo'sh)")
try:
    acc = instagram.account()
    print("✅ Token ishlaydi:", acc)
except Exception as e:
    print("❌ Akkauntni o'qib bo'lmadi:", e)
if tok.startswith("EAA"):   # Facebook tokeni: ruxsatlar ro'yxati
    r = requests.get("https://graph.facebook.com/v23.0/me/permissions", params={"access_token": tok}, timeout=30).json()
    print("Ruxsatlar:", [p["permission"] for p in r.get("data", []) if p.get("status") == "granted"] or r)
    print("Kerak: instagram_basic, instagram_content_publish, pages_show_list, pages_read_engagement")
else:
    print("Kerak (Instagram Login): instagram_business_basic, instagram_business_content_publish")
