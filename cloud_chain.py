"""GitHub Actions zanjiri (faqat standart kutubxona).
  python3 cloud_chain.py plan              # slot/sanani aniqlaydi, video vaqtigacha kutadi (estafeta)
  python3 cloud_chain.py next <slot> <sana> # keyingi slot ishini ishga tushiradi
"""
import os, sys, json, time, datetime as dt, urllib.request

TZ = dt.timezone(dt.timedelta(hours=5))
HOURS = [6, 12, 19]                 # generate.SLOT_HOURS_TASHKENT bilan bir xil
LEAD = dt.timedelta(minutes=120)    # video shuncha oldin yasala boshlaydi (bulutda GPU yo'q)
RELAY = 5.5 * 3600                  # bitta ish ko'pi bilan shuncha kutadi (GitHub chegarasi 6 soat)
SHORT = 20 * 60                     # bundan uzoq kutilsa, video yangi ishda yasaladi: kutish + yasash chegaradan oshmasin
CRON_SLOT = {"27 23 * * *": 0, "7 0 * * *": 0, "27 5 * * *": 1, "7 6 * * *": 1, "27 12 * * *": 2, "7 13 * * *": 2}


def out(**kw):
    with open(os.environ.get("GITHUB_OUTPUT", os.devnull), "a") as f:
        for k, v in kw.items():
            f.write(f"{k}={v}\n")
    print(kw, flush=True)


def dispatch(slot, date):
    url = f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/actions/workflows/geoilm.yml/dispatches"
    body = json.dumps({"ref": "main", "inputs": {"slot": str(slot), "date": date}}).encode()
    req = urllib.request.Request(url, data=body, method="POST", headers={
        "Authorization": f"Bearer {os.environ['GH_TOKEN']}", "Accept": "application/vnd.github+json"})
    for k in range(5):
        try:
            urllib.request.urlopen(req, timeout=30); print(f"Zanjir: {date} slot {slot} ishga tushirildi"); return
        except Exception as e:
            print("qayta urinish:", e); time.sleep(20 * (k + 1))
    raise SystemExit("Zanjirni davom ettirib bo'lmadi")


def plan():
    now = dt.datetime.now(TZ)
    ev = os.environ.get("EVENT")
    if ev == "schedule":
        slot, date = CRON_SLOT[os.environ["CRON"]], now.date().isoformat()
    else:
        slot, date = int(os.environ.get("IN_SLOT") or 0), os.environ.get("IN_DATE") or now.date().isoformat()
    target = dt.datetime.combine(dt.date.fromisoformat(date), dt.time(HOURS[slot]), TZ)
    if ev == "schedule" and now > target + dt.timedelta(hours=3):
        print(f"Cron juda kech keldi ({now:%H:%M}) — o'tkazildi"); out(relay="true", slot=slot, date=date); return
    flag = "--now" if os.environ.get("IN_NOW") == "true" else ""
    wait = (target - LEAD - now).total_seconds()
    if flag or wait <= 0:
        out(relay="false", slot=slot, date=date, now=flag); return
    if wait > SHORT:
        nap = min(RELAY, wait)
        print(f"{date} {HOURS[slot]:02d}:00 videosi: {nap/60:.0f} daqiqa kutib, estafetani yangi ishga uzatadi", flush=True)
        time.sleep(nap); dispatch(slot, date); out(relay="true", slot=slot, date=date); return
    print(f"Video yasashgacha {wait/60:.0f} daqiqa kutiladi", flush=True)
    time.sleep(wait)
    out(relay="false", slot=slot, date=date, now="")


def nxt(slot, date):
    d = dt.date.fromisoformat(date)
    if slot == 2:
        d += dt.timedelta(days=1)
    dispatch((slot + 1) % 3, d.isoformat())


if __name__ == "__main__":
    if sys.argv[1] == "plan":
        plan()
    else:
        nxt(int(sys.argv[2]), sys.argv[3])
