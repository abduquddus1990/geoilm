"""Bulut (GitHub Actions): bitta slot videosini oldindan yasaydi va aniq vaqtda (Toshkent) botga yuboradi.
  python cloud_slot.py 0|1|2          # 0 = 06:00, 1 = 12:00, 2 = 19:00
  python cloud_slot.py 1 --now        # kutmasdan darrov yuborish
Bugun shu format allaqachon yuborilgan bo'lsa — hech narsa qilmaydi (zaxira ishlar uchun)."""
import os, sys, time, traceback, datetime as dt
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
    yt_enabled = bool(
        os.getenv("YT_REFRESH_TOKEN")
        and os.getenv("YT_CLIENT_ID")
        and os.getenv("YT_CLIENT_SECRET")
        and os.getenv("YT_AUTO") != "0"
    )
    telegram.send_manual(str(video), cap, chats, include_youtube=not yt_enabled)

    if yt_enabled:
        try:
            from publishers import youtube
            link, comment_err = youtube.publish(
                str(video),
                cap["yt_title"],
                cap["yt_desc"],
                tags=cap.get("yt_tags"),
                comment=cap.get("yt_comment"),
            )
            print("YouTube:", link, flush=True)
            msg = f"▶️ YouTube'ga yuklandi: {link}"
            if comment_err:
                print("YouTube komment xatosi:", comment_err, flush=True)
                msg += f"\n⚠️ Ilk kommentda xato: {comment_err}"
            telegram.send_text(chats, msg)
        except Exception as e:
            traceback.print_exc()
            err = f"❌ YouTube yuklashda xato: {type(e).__name__}: {e}"
            print(err, flush=True)
            telegram.send_text(chats, err)
            for label, text in (("▶️ YouTube sarlavha", cap["yt_title"]), ("▶️ YouTube tavsif", cap["yt_desc"])):
                telegram.send_copyable(chats, label, text)

    ig_enabled = bool(os.getenv("IG_TOKEN") and os.getenv("IG_USER_ID") and os.getenv("IG_AUTO") != "0")
    if ig_enabled:
        try:
            from publishers import instagram
            link = instagram.upload_reel(str(video), cap["instagram"])
            print("Instagram:", link, flush=True)
            telegram.send_text(chats, f"📸 Instagram'ga joylandi: {link}")
        except Exception as e:
            traceback.print_exc()
            err = f"❌ Instagram'ga joylashda xato: {type(e).__name__}: {e}"
            print(err, flush=True)
            telegram.send_text(chats, err[:3500])

    generate.mark_used(mode, items)
    sent_log.record(mode)
    print("Botga yuborildi:", dt.datetime.now(TZ).strftime("%H:%M"), flush=True)
    Path(video).unlink(missing_ok=True)
    Path(str(video)[:-4] + "_tg.mp4").unlink(missing_ok=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
