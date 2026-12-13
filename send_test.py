"""Sinov videosi: python send_test.py <format> — botga yuboradi, used.json / sent.json ga yozmaydi."""
import os, sys
from pathlib import Path
from dotenv import load_dotenv
load_dotenv(Path(__file__).parent / ".env")
import generate as g
from publishers import telegram
mode = sys.argv[1]
items = g.pick_questions(mode)
print("Savollar:", ", ".join(i["name"] for i in items), flush=True)
video = g.build_video(mode, items)
chats = [c.strip() for c in os.environ["TG_MANUAL_CHAT_IDS"].split(",") if c.strip()]
telegram.send_manual(str(video), g.captions(mode, items), chats)
print("Botga yuborildi (sinov):", video)
