"""Diktor matnini botga matn ko'rinishida yuborish: har bo'lim — alohida xabar (qalin = urg'u, / // = pauza).
Ishlatish: python uzun/tools/diktor_tg.py episodes/suvaysh/diktor.txt [...]    (--dry — faqat tekshirish)"""
import html, os, re, sys, time, requests


def fmt(s):
    s = re.sub(r"([oOgG])'", r"\1ʻ", s).replace("'", "ʼ")
    s = html.escape(s, quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    s = re.sub(r"\{(.+?)\}", r"<i>[\1]</i>", s)
    return s


def messages(path):
    out, cur = [], []
    for l in open(path, encoding="utf-8").read().split("\n"):
        l = l.strip()
        if not l: continue
        if l[0] == "#":
            out.append(cur); n, t, o = [x.strip() for x in l[1:].split("|")]
            cur = [f"🎙 <b>{fmt(n)} · {fmt(t)}</b>", f"<blockquote>Ohang: {fmt(o)}</blockquote>"]
        elif l[0] == "=": cur.append(f"📄 <b>{fmt(l[1:].strip()).upper()}</b>")
        elif l[0] == "~": cur.append(fmt(l[1:].strip()))
        else: cur.append(fmt(l) + "\n")
    out.append(cur)
    return ["\n".join(c).strip() for c in out if c]


def main():
    dry = "--dry" in sys.argv; files = [a for a in sys.argv[1:] if a != "--dry"]
    for f in files:
        ms = messages(f); ok = 0
        assert max(map(len, ms)) < 4096
        if dry: print(f, len(ms), max(map(len, ms))); print("\n-----\n".join(ms[:3])); continue
        for m in ms:
            for _ in range(5):
                r = requests.post(f"https://api.telegram.org/bot{os.environ['GEOILM_BOT_TOKEN']}/sendMessage",
                                  data={"chat_id": os.environ["TG_ADMIN_CHAT_ID"], "text": m, "parse_mode": "HTML", "disable_notification": "true"}, timeout=60)
                if r.ok: ok += 1; break
                print("xato", r.status_code, r.text[:200])
                time.sleep(r.json().get("parameters", {}).get("retry_after", 3) if r.status_code == 429 else 3)
            else: sys.exit(f"{f}: xabar yuborilmadi")
            time.sleep(1.1)
        print(f"{f}: {ok}/{len(ms)} xabar yuborildi")


if __name__ == "__main__":
    main()
