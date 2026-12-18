"""Jadval (Toshkent vaqti). Bitta joyda — bot ham, nashr ham shundan foydalanadi.

  Uzun video:  chorshanba 21:00, shanba 21:00   (seriya papkasi sanasi = uzun video kuni)
  Shorts:      chorshanba epizodi → payshanba 21:00, juma 21:00, shanba 15:00
               shanba epizodi     → yakshanba 21:00, dushanba 21:00, seshanba 21:00
  Ovoz matni:  uzun videodan 2 kun oldin 19:00 (dushanba / payshanba)
  Eslatma:     ovoz kelmasa — har 3 soatda (08:00–23:00)
  Oylik:       oyning oxirgi kuni 10:00 dan, yoki navbatda ≤ 1 epizod qolsa — har 2 soatda "yangi ssenariylarni kelishing"
"""
import datetime as dt, json
from util import UZUN, TZ

LONG_TIME = dt.time(21, 0)
SHORT_TIME = dt.time(21, 0)
SAT_SHORT_TIME = dt.time(15, 0)     # shanba 12:00 o'rniga 15:00 — 12:00 dagi viktorina bilan to'qnashmasin
TEXT_TIME = dt.time(19, 0)
TEXT_DAYS_BEFORE = 2


def at(d, t):
    return dt.datetime.combine(d, t, TZ)


def episodes():
    out = []
    for p in sorted((UZUN / "episodes").glob("*/ep.json")):
        s = p.parent.name
        if s.endswith("-sinov"):
            continue
        try:
            d = dt.date.fromisoformat(s[:10])
        except ValueError:
            continue
        data = json.loads(p.read_text(encoding="utf-8"))
        if data.get("hold"):            # ssenariy hali kelishilmagan — bot matn yubormaydi
            continue
        out.append({"series": s, "date": d, "long_at": at(d, LONG_TIME), "ep": json.loads(p.read_text(encoding="utf-8"))})
    return out


def short_slots(d, n=3):
    """Uzun video kunidan keyingi short vaqtlari."""
    res, k = [], 1
    while len(res) < n:
        x = d + dt.timedelta(days=k)
        if x.weekday() in (2,):           # chorshanba — uzun video kuni, short qo'yilmaydi
            k += 1; continue
        res.append(at(x, SAT_SHORT_TIME if x.weekday() == 5 else SHORT_TIME))
        k += 1
    return res


def text_at(d):
    return at(d - dt.timedelta(days=TEXT_DAYS_BEFORE), TEXT_TIME)


def plan(series):
    """{part: datetime} — long, s1, s2, s3."""
    e = next(x for x in episodes() if x["series"] == series) if not series.endswith("-sinov") else None
    d = dt.date.fromisoformat(series[:10])
    res = {"long": at(d, LONG_TIME)}
    shorts = (e["ep"] if e else json.loads((UZUN / "episodes" / series / "ep.json").read_text())).get("shorts", [])
    for sh, t in zip(shorts, short_slots(d, len(shorts))):
        res[sh["id"]] = t
    return res


if __name__ == "__main__":
    for e in episodes():
        print(e["series"], "matn:", text_at(e["date"]).strftime("%a %d.%m %H:%M"))
        for k, v in plan(e["series"]).items():
            print("   ", k, v.strftime("%a %d.%m %H:%M"))
