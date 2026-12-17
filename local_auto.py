"""Noutbukda avtomat: bugungi 3 ta slot (06:00 / 12:00 / 19:00 Toshkent) videolarini yasab, botga yuboradi.
Vazifalar rejalashtiruvchisi (Task Scheduler) har soatda va kompyuter yoqilganda ishga tushiradi.
Har format kuniga bir marta (data/sent.json). Joylashni o'zing qo'lda qilasan.
  python local_auto.py            # kerakli videolarni yasash va yuborish
  python local_auto.py --dry      # nima qilinishini ko'rsatish
"""
import os, sys, json, subprocess, time, datetime as dt
from pathlib import Path
ROOT = Path(__file__).parent
os.chdir(ROOT)
try:
    from dotenv import load_dotenv; load_dotenv(ROOT / ".env")
except ImportError:
    pass
import generate, sent_log
from publishers import telegram

LOCK = ROOT / "out" / "local_auto.lock"
RUNS = ROOT / "data" / "local_runs.json"   # {sana: bugungi urinishlar soni}
MAX_TRIES = 4                              # 3 ta video + 1 ta xato uchun qayta urinish
REV = {v: k for k, v in generate.ALIASES.items()}   # globus -> davlat (eski yozuvlar uchun)


def done(mode):
    return sent_log.was_sent(mode) or (mode in REV and sent_log.was_sent(REV[mode]))


def main():
    dry = "--dry" in sys.argv
    (ROOT / "out").mkdir(exist_ok=True)
    if LOCK.exists() and time.time() - LOCK.stat().st_mtime < 3 * 3600:
        print("Boshqa nusxa ishlayapti, chiqildi."); return
    plan = []
    for slot in range(len(generate.SLOT_HOURS_TASHKENT)):
        m = generate.mode_for_now(slot); m = generate.ALIASES.get(m, m)
        if m == "futbolchi":
            if any(sent_log.was_sent(x) for x in generate.FOOTBALL_SEQ + ["stadion"]):
                continue   # bugungi futbol videosi allaqachon chiqqan
            m = generate.football_mode()
            if m not in generate.MODES:
                print(f"{m} formati hali tayyor emas — o'tkazildi"); continue
        if not done(m) and m not in plan:
            plan.append(m)
    now = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=5)).strftime("%Y-%m-%d %H:%M")
    print(f"[{now}] kerak: {plan or 'hech narsa'}", flush=True)
    if dry or not plan:
        return
    # Qat'iy kunlik chek: kuniga ko'pi bilan MAX_TRIES ta urinish (xato bo'lsa ham soatma-soat aylanib qolmaydi)
    runs = json.loads(RUNS.read_text(encoding="utf-8")) if RUNS.exists() else {}
    day = sent_log.today()
    if runs.get(day, 0) >= MAX_TRIES:
        print(f"Bugungi limit tugagan ({MAX_TRIES} urinish), ertaga davom etadi."); return
    LOCK.write_text(str(os.getpid()))
    if os.name == "nt":   # video yasalayotganda noutbuk uxlab qolmasin (ES_CONTINUOUS | ES_SYSTEM_REQUIRED)
        import ctypes; ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)
    try:
        for m in plan:
            if runs.get(day, 0) >= MAX_TRIES:
                break
            runs = {day: runs.get(day, 0) + 1}
            RUNS.write_text(json.dumps(runs), encoding="utf-8")
            r = subprocess.run([sys.executable, "run_quiz.py", "--manual", "--mode", m])
            if r.returncode:
                telegram.notify(f"GeoIlm (noutbuk): {m} videosini yasashda xato. Log: out/local_auto.log")
    finally:
        LOCK.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
