"""Bulut (GitHub Actions): bitta slot videosini oldindan yasaydi va aniq vaqtda (Toshkent) botga yuboradi.
  python cloud_slot.py 0|1|2          # 0 = 07:00, 1 = 12:00, 2 = 19:00
  python cloud_slot.py 1 --now        # kutmasdan darrov yuborish
Bugun shu format allaqachon yuborilgan bo'lsa — hech narsa qilmaydi (zaxira ishlar uchun)."""
import os, sys, time, datetime as dt
from pathlib import Path
try:
    from dotenv import load_dotenv; load_dotenv()
except ImportError:
    pass
import generate, sent_log
from publishers import telegram

TZ = dt.timezone(dt.timedelta(hours=5))


def main():
    slot = int(sys.argv[1])
    mode = generate.slot_mode(slot)
    if sent_log.was_sent(mode):
        print(f"Bugungi {mode} videosi allaqachon yuborilgan — o'tkazildi."); return 0
    print("Slot:", slot, "Format:", mode, flush=True)
    items = generate.pick_questions(mode)
    print("Savollar:", ", ".join(f"{i['name']} ({i['level']})" for i in items), flush=True)
    video = generate.build_video(mode, items)
    cap = generate.captions(mode, items)

    target = dt.datetime.now(TZ).replace(hour=generate.SLOT_HOURS_TASHKENT[slot], minute=0, second=0, microsecond=0)
    wait = (target - dt.datetime.now(TZ)).total_seconds()
    if wait > 0 and "--now" not in sys.argv:
        print(f"Video tayyor. {target:%H:%M} gacha kutilmoqda ({wait/60:.0f} daqiqa)", flush=True)
        time.sleep(wait)

    chats = [c.strip() for c in os.environ["TG_MANUAL_CHAT_IDS"].split(",") if c.strip()]
    telegram.send_manual(str(video), cap, chats)
    if os.getenv("YT_AUTO") == "1" and os.getenv("YT_REFRESH_TOKEN"):   # YouTube'ga avtomatik yuklash
        try:
            from publishers import youtube
            link = youtube.upload(str(video), cap["yt_title"], cap["yt_desc"])
            print("YouTube:", link, flush=True)
        except Exception as e:
            print("YouTube yuklashda xato:", e, flush=True)
    generate.mark_used(mode, items)
    sent_log.record(mode)
    print("Botga yuborildi:", dt.datetime.now(TZ).strftime("%H:%M"), flush=True)
    Path(video).unlink(missing_ok=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
