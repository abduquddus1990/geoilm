"""@geoilmbot — uzun videolar uchun diktor yordamchisi.

Vazifalar:
  • uzun videodan 2 kun oldin 19:00 da diktor matnini yuboradi (ohang belgilari bilan)
  • ovoz (golosovoy, audio yoki fayl) kelsa — qaysi epizodga tegishliligini aniqlab, GitHub'da montajni boshlaydi
  • ovoz kelmasa — har 3 soatda eslatadi (08:00–23:00)
  • ssenariylar tugay boshlasa / oyning oxirgi kuni 10:00 dan — har 2 soatda "Claude chatida yangi ssenariylarni kelishing"
  • /holat — jadval, /matn — navbatdagi matnni qayta yuborish, /ovoz <seriya> — keyingi ovozni shu epizodga biriktirish

Ishga tushirish:
  python uzun/tools/bot.py --once [--minutes 8]   # GitHub Actions (cron) — bir necha daqiqa ishlaydi, holatni repoga yozadi
  python uzun/tools/bot.py --loop                 # Oracle server (systemd) — doimiy
ENV: GEOILM_BOT_TOKEN|TG_BOT_TOKEN, TG_ADMIN_CHAT_ID, GH_TOKEN (workflow dispatch), GITHUB_REPOSITORY
"""
import argparse, datetime as dt, html, json, os, subprocess, sys, time
from pathlib import Path
import requests
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))
from util import UZUN, TZ, now, env_tg_token        # noqa: E402
import schedule                                      # noqa: E402

REPO = os.environ.get("GITHUB_REPOSITORY", "abduquddus1990/geoilm")
SF = UZUN / "state" / ("bot.json" if os.environ.get("GITHUB_ACTIONS") else "bot.local.json")
QUIET = (23, 8)                 # 23:00–08:00 eslatma yo'q
# 2026-12-20: ovoz endi ElevenLabs'dan avtomatik — diktor matnini yuborish va "ovoz kelmadi" eslatmalari o'chirilgan
VOICE_BY_USER = os.environ.get("GEOILM_VOICE_BY_USER") == "1"
DAYS = ["dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba", "yakshanba"]


# ------------------------------------------------------------------ yordamchilar
def tg(method, **data):
    r = requests.post(f"https://api.telegram.org/bot{env_tg_token()}/{method}", data=data, timeout=70)
    j = r.json()
    if not j.get("ok"):
        raise RuntimeError(f"{method}: {j}")
    return j["result"]


def say(text, **kw):
    admin = os.environ["TG_ADMIN_CHAT_ID"]
    while text:
        part = text[:3900]
        if len(text) > 3900:
            cut = part.rfind("\n\n")
            part = text[:cut] if cut > 1200 else part
        tg("sendMessage", chat_id=admin, text=part, parse_mode="HTML", disable_web_page_preview=True, **kw)
        text = text[len(part):].lstrip()


def load():
    s = json.loads(SF.read_text(encoding="utf-8")) if SF.exists() else {}
    for k, v in (("offset", 0), ("ep", {}), ("monthly_last", None)):
        s.setdefault(k, v)
    return s


def save(s):
    SF.parent.mkdir(exist_ok=True)
    SF.write_text(json.dumps(s, indent=1, ensure_ascii=False), encoding="utf-8")


def dispatch(workflow, inputs):
    tok = os.environ.get("GH_TOKEN")
    r = requests.post(f"https://api.github.com/repos/{REPO}/actions/workflows/{workflow}/dispatches", timeout=30,
                      headers={"Authorization": f"Bearer {tok}", "Accept": "application/vnd.github+json"},
                      json={"ref": "main", "inputs": inputs})
    if r.status_code >= 300:
        raise RuntimeError(f"dispatch {workflow}: {r.status_code} {r.text[:200]}")


def quiet(t):
    return t.hour >= QUIET[0] or t.hour < QUIET[1]


def when(t):
    return f"{DAYS[t.weekday()]} {t:%d.%m} {t:%H:%M}"


def upcoming(s):
    """Hali chiqmagan epizodlar (vaqt bo'yicha)."""
    # chiqish vaqti o'tgan, lekin hali tayyorlanmagan epizodlar ham 4 kun davomida navbatda qoladi
    return [e for e in schedule.episodes() if e["long_at"] > now() - dt.timedelta(days=4) and not es(s, e["series"]).get("published")]


def es(s, series):
    return s["ep"].setdefault(series, {"text_sent": None, "voice": None, "last_remind": None, "dispatched": None})


# ------------------------------------------------------------------ diktor matni
def script_text(e):
    ep = e["ep"]
    words = sum(len(x["text"].split()) for x in ep["sections"])
    L = [f"🎙 <b>DIKTOR MATNI — {html.escape(ep['title'], quote=False)}</b>",
         f"Chiqadi: <b>{when(e['long_at'])}</b> · ~{words} so'z · ~{round(words / 110)}–{round(words / 95)} daqiqa",
         "",
         "<b>Qanday yozish kerak:</b>",
         "• Jim xona, telefon og'zingdan ~20 sm, bir xil masofa. Yumshoq narsalar (parda, ko'rpa) aks-sadoni kamaytiradi.",
         "• Hammasini bitta faylda o'qi. Bo'limlar orasida 1–2 soniya to'xta. Xato qilsang — gapni boshidan qayta o'qi, kesib tashlayman.",
         "• <i>[ohang]</i> — qanday kayfiyatda o'qish; <b>qalin</b> so'zga urg'u; ⏸ — qisqa pauza.",
         "• Golosovoy (≤ 20 MB, ~15 daqiqagacha) yoki audio fayl qilib shu chatga yubor.",
         ""]
    for i, x in enumerate(ep["sections"], 1):
        t = html.escape(x["text"], quote=False)
        for co in x.get("callouts", []):
            w = co.get("word")
            if w:
                t = t.replace(html.escape(w, quote=False), f"<b>{html.escape(w, quote=False)}</b>", 1)
        t = t.replace("? ", "? ⏸ ").replace(". Yo'q.", ". ⏸ Yo'q.")
        head = f"<b>— {html.escape(x['chapter'].upper(), quote=False)} —</b>\n" if x.get("chapter") else ""
        L.append(f"{head}<b>{i}.</b> <i>[{html.escape(x.get('tone', ''), quote=False)}]</i>\n{t}\n")
    for h in ep.get("short_hooks", []):
        L.append(f"<b>— SHORTS: {html.escape(h['for'], quote=False)} —</b>\n<i>[{html.escape(h['tone'], quote=False)}]</i>\n{html.escape(h['text'], quote=False)}\n")
    return "\n".join(L)


def send_text(s, e):
    say(script_text(e))
    st = es(s, e["series"])
    st["text_sent"] = now().isoformat(timespec="minutes")
    st["last_remind"] = st["text_sent"]


# ------------------------------------------------------------------ xabarlarni qabul qilish
def handle(s, m):
    admin = str(os.environ["TG_ADMIN_CHAT_ID"])
    kinds = [k for k in ("text", "voice", "audio", "document", "video", "video_note") if k in m]
    obj = next((m[k] for k in ("voice", "audio", "document", "video", "video_note") if k in m), {})
    s.setdefault("log", []).append({"at": now().isoformat(timespec="minutes"), "chat_ok": str(m.get("chat", {}).get("id")) == admin,
                                    "kinds": kinds, "mime": obj.get("mime_type"), "name": obj.get("file_name"), "size": obj.get("file_size"),
                                    "dur": obj.get("duration"), "file_id": obj.get("file_id")})
    s["log"] = s["log"][-30:]
    if str(m.get("chat", {}).get("id")) != admin:
        return
    text = (m.get("text") or m.get("caption") or "").strip()
    audio = m.get("voice") or m.get("audio") or m.get("video") or m.get("video_note")
    doc = m.get("document")
    if doc and not audio and not (doc.get("mime_type", "").startswith(("image", "text")) or
                                  doc.get("file_name", "").lower().endswith((".pdf", ".txt", ".doc", ".docx", ".jpg", ".png"))):
        audio = doc
    if COLLECT and collect(s, m, audio, text):
        return
    up = upcoming(s)
    if audio:
        if audio.get("file_size", 0) > 20 * 1024 * 1024:
            say("⚠️ Fayl 20 MB dan katta — Telegram botlari uni yuklab ololmaydi. Golosovoy qilib yoki mp3/m4a (128 kbit/s) qilib yubor.")
            return
        target = s.pop("next_voice_for", None)
        if not target:
            cands = [e for e in up if not es(s, e["series"])["voice"]] or up
            sent = [e for e in cands if es(s, e["series"])["text_sent"]]
            target = (sent or cands or [None])[0]
            target = target["series"] if target else None
        if not target:
            say("Navbatda epizod yo'q — avval Claude chatida ssenariyni kelishamiz.")
            return
        st = es(s, target)
        prev = st.get("voice") or {}
        nowt = now()
        parts = []
        if prev.get("at") and nowt - dt.datetime.fromisoformat(prev["at"]) < dt.timedelta(minutes=40) and (prev.get("dur") or 0) >= 60:
            parts = prev.get("parts") or [{"file_id": prev["file_id"], "dur": prev.get("dur")}]   # 40 daqiqa ichida — davomi
        parts.append({"file_id": audio["file_id"], "dur": audio.get("duration")})
        st["voice"] = {"file_id": audio["file_id"], "at": nowt.isoformat(timespec="minutes"), "parts": parts,
                       "dur": sum((x.get("dur") or 0) for x in parts)}
        audio = dict(audio, duration=st["voice"]["dur"])
        ep_t = next((x for x in up if x["series"] == target), None)
        auto = ep_t["ep"].get("auto_v2") if ep_t else None
        if auto and st["voice"]["dur"] >= auto.get("min_dur", 480):
            try:
                dispatch("uzun-v2.yml", {"series": target, "target": auto.get("target", "s1")})
                say(f"✅ Ovoz qabul qilindi ({st['voice']['dur'] // 60}:{st['voice']['dur'] % 60:02d}, {len(st['voice']['parts'])} qism). "
                    f"{auto.get('target', 's1').upper()} tayyorlanmoqda — taxminan 30–40 daqiqada shu yerga keladi. "
                    "Yana qism yuborsang, montaj qaytadan boshlanadi.")
            except Exception as ex:
                say(f"⛔ Montaj boshlanmadi: <code>{html.escape(str(ex)[:300], quote=False)}</code>")
            s["last_voice_series"] = target
            return
        if ep_t and ep_t["ep"].get("hold_build"):
            say(f"✅ Ovoz saqlandi: <b>{target}</b>. Montaj Claude kadrlarni tasdiqlatganidan keyin boshlanadi. "
                "Qayta yozsang — yangisini yubor, eskisini almashtiraman.")
            s["last_voice_series"] = target
            return
        try:
            dispatch("uzun-produce.yml", {"series": target, "file_id": audio["file_id"]})
            st["dispatched"] = now().isoformat(timespec="minutes")
            e = next((x for x in up if x["series"] == target), None)
            say(f"✅ Ovoz qabul qilindi: <b>{target}</b>"
                + (f" ({audio['duration'] // 60}:{audio['duration'] % 60:02d})" if audio.get("duration") else "")
                + f"\nMontaj boshlandi — taxminan 40–70 daqiqada tayyor videolar shu yerga keladi."
                + (f"\nChiqish: {when(e['long_at'])}" if e else "")
                + "\nQayta yozmoqchi bo'lsang — yangi ovozni yuborishing kifoya, eskisini almashtiraman.")
            s["next_voice_for"] = None
            s["last_voice_series"] = target
        except Exception as ex:
            say(f"⛔ Montajni boshlab bo'lmadi: <code>{html.escape(str(ex)[:300], quote=False)}</code>")
        return
    if text.startswith("/holat") or text.startswith("/start"):
        L = ["<b>📅 Jadval</b>"]
        for e in up[:6]:
            st = es(s, e["series"])
            mark = "🎬 montajda/tayyor" if st["voice"] else ("📝 matn yuborilgan, ovoz kutilmoqda" if st["text_sent"] else
                                                          f"⏳ matn {when(schedule.text_at(e['date']))} da keladi")
            L.append(f"• {when(e['long_at'])} — <b>{html.escape(e['ep']['title'], quote=False)}</b>\n   {mark}")
        if not up:
            L.append("Navbat bo'sh. Claude chatida yangi ssenariylarni kelishish kerak.")
        L.append("\n/matn — navbatdagi matn · /ovoz &lt;seriya&gt; — keyingi ovozni shu epizodga biriktirish")
        say("\n".join(L))
    elif text.startswith("/matn") and not VOICE_BY_USER:
        say("Diktor matni endi yuborilmaydi — ovoz ElevenLabs orqali avtomatik yasaladi.")
    elif text.startswith("/matn"):
        cands = [e for e in up if not es(s, e["series"])["voice"]] or up
        if cands:
            send_text(s, cands[0])
        else:
            say("Navbatda matn yo'q.")
    elif text.startswith("/ovoz"):
        parts = text.split()
        names = [e["series"] for e in up]
        if len(parts) > 1 and parts[1] in names:
            s["next_voice_for"] = parts[1]
            say(f"Keyingi ovoz <b>{parts[1]}</b> ga biriktiriladi.")
        else:
            say("Qaysi biri? " + ", ".join(f"<code>{n}</code>" for n in names))


# ------------------------------------------------------------------ studiya ovozlarini yig'ish (2026-12-26)
# Egasi ovozlarni ketma-ket yuboradi; "suvaysh" / "bob" degan matn keyingilari qaysi videoga tegishli ekanini bildiradi.
COLLECT = os.environ.get("GEOILM_COLLECT", "1") == "1"
BOX = {"suvaysh": "Suvaysh", "bob-al-mandab": "Bob al-Mandab", "panama": "Panama kanali"}


def box_of(text):
    t = (text or "").lower()
    if "panama" in t: return "panama"
    return "bob-al-mandab" if "bob" in t or "mandab" in t else ("suvaysh" if "suv" in t else None)


def mmss(x):
    return f"{int(x) // 60}:{int(x) % 60:02d}"


def collect(s, m, audio, text):
    """True — xabar shu yerda ishlandi."""
    inbox = s.setdefault("inbox", {})
    for k in BOX: inbox.setdefault(k, [])
    hit = box_of(text)
    if hit: s["box"] = hit
    cur = s.setdefault("box", "suvaysh")
    if audio:
        if (audio.get("file_size") or 0) > 20 * 1024 * 1024:
            say(f"⚠️ {len(inbox[cur]) + 1}-ovoz 20 MB dan katta, bot yuklab ololmaydi. mp3 yoki m4a qilib yubor, yoki Claude chatiga tashla.")
            return True
        inbox[cur].append({"mid": m["message_id"], "file_id": audio["file_id"], "dur": audio.get("duration") or 0,
                           "name": audio.get("file_name"), "mime": audio.get("mime_type"), "size": audio.get("file_size"), "cap": text[:80]})
        inbox[cur].sort(key=lambda x: x["mid"])
        s["box_dirty"] = time.time()
        return True
    if text.lower().startswith("/bekor"):
        if inbox[cur]: inbox[cur].pop(); s["box_dirty"] = time.time()
        say(f"↩️ {BOX[cur]}: oxirgi ovoz olib tashlandi, {len(inbox[cur])} ta qoldi.")
        return True
    if hit and not text.startswith("/"):
        say(f"🎙 Endi yuborgan ovozlaring <b>{BOX[cur]}</b> uchun yig'iladi (hozir {len(inbox[cur])} ta).")
        return True
    return False


def box_flush(s):
    """Ovozlar kelishi 60 soniya to'xtasa — hisobot va holatni repoga yozish."""
    if not s.get("box_dirty") or time.time() - s["box_dirty"] < 60:
        return
    s["box_dirty"] = None
    say("✅ <b>Qabul qilindi</b>\n" + "\n".join(
        f"• {BOX[k]}: {len(v)} ta ovoz, jami {mmss(sum(x['dur'] for x in v))}" for k, v in s["inbox"].items())
        + f"\n\nHozir <b>{BOX[s['box']]}</b> uchun yig'yapman. Boshqasiga o'tish uchun <code>suvaysh</code>, <code>bob</code> yoki <code>panama</code> deb yoz. "
          "Oxirgisini o'chirish: /bekor")
    save(s)
    if os.environ.get("GITHUB_ACTIONS"):
        g = lambda *a: subprocess.run(["git", "-C", str(UZUN.parent), *a], capture_output=True)
        g("config", "user.name", "geoilm-bot"); g("config", "user.email", "actions@users.noreply.github.com")
        g("add", "uzun/state/bot.json"); g("commit", "-qm", "ovozlar qabul qilindi"); g("pull", "-q", "--rebase", "origin", "main"); g("push", "-q", "origin", "HEAD:main")


# ------------------------------------------------------------------ jadval bo'yicha ishlar
def tick(s):
    if COLLECT:
        box_flush(s)
        return
    t = now()
    up = upcoming(s)
    for e in (up if VOICE_BY_USER else []):
        st = es(s, e["series"])
        if not st["text_sent"] and t >= schedule.text_at(e["date"]) and not quiet(t):
            send_text(s, e)
            continue
        if st["text_sent"] and not st["voice"]:
            last = dt.datetime.fromisoformat(st["last_remind"]) if st["last_remind"] else None
            if not quiet(t) and (last is None or t - last >= dt.timedelta(hours=3)):
                left = e["long_at"] - t
                hrs = int(left.total_seconds() // 3600)
                urg = "🔴" if left < dt.timedelta(hours=12) else "🔔"
                say(f"{urg} <b>{html.escape(e['ep']['title'], quote=False)}</b> uchun ovoz hali kelmadi. Chiqishiga {hrs} soat qoldi "
                    f"({when(e['long_at'])}). Montaj ~1 soat oladi.\nMatn kerak bo'lsa: /matn")
                st["last_remind"] = t.isoformat(timespec="minutes")
    # oylik: ssenariylar tugayapti
    future = len(up)
    last_day = (t + dt.timedelta(days=1)).month != t.month
    need = (last_day and t.hour >= 10 and future < 4) or future <= 1
    if need and not quiet(t) and t.hour >= 8:
        lm = dt.datetime.fromisoformat(s["monthly_last"]) if s["monthly_last"] else None
        if lm is None or t - lm >= dt.timedelta(hours=2):
            say("🗓 <b>Navbatdagi ssenariylarni kelishish vaqti.</b>\n"
                f"Navbatda {future} ta uzun video qoldi. Claude chatiga kirib, keyingi oy mavzularini kelishing — "
                "\"geoilm keyingi oy ssenariylari\" deb yozsang yetadi.")
            s["monthly_last"] = t.isoformat(timespec="minutes")


def poll(s, wait):
    if not os.environ.get("GEOILM_BOT_TOKEN"):
        # Qabul qilish faqat alohida token bilan: TG_BOT_TOKEN boshqa bot (masalan Zanjir) bo'lsa, uning xabarlarini o'g'irlamaylik.
        if not s.get("warned_token"):
            say("⚠️ Ovoz qabul qilish uchun GitHub'da <b>GEOILM_BOT_TOKEN</b> secret'i kerak (@geoilmbot tokeni). "
                "Hozircha bot faqat xabar yuboradi.")
            s["warned_token"] = True
        time.sleep(min(wait, 20))
        return 0
    try:
        upd = tg("getUpdates", offset=s["offset"], timeout=wait, allowed_updates=json.dumps(["message"]))
    except RuntimeError as ex:
        if "409" in str(ex) or "Conflict" in str(ex):
            if not s.get("warned_conflict"):
                say("⚠️ @geoilmbot tokeni boshqa dasturda ham ishlayapti (409 Conflict). Ovozni qabul qila olmayman — "
                    "o'sha dasturni to'xtat yoki BotFather'da yangi bot ochib, tokenini GEOILM_BOT_TOKEN ga qo'y.")
                s["warned_conflict"] = True
            time.sleep(20)
            return 0
        raise
    for u in upd:
        s["offset"] = u["update_id"] + 1
        if u.get("message"):
            try:
                handle(s, u["message"])
            except Exception as ex:
                print("xabar xatosi:", ex)
    return len(upd)


def git_pull():
    if not os.environ.get("GITHUB_ACTIONS"):
        subprocess.run(["git", "-C", str(UZUN.parent), "pull", "-q", "--ff-only"], capture_output=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--once", action="store_true"); ap.add_argument("--loop", action="store_true")
    ap.add_argument("--minutes", type=float, default=8)
    a = ap.parse_args()
    s = load()
    end = time.time() + a.minutes * 60
    last_pull = 0
    while True:
        if a.loop and time.time() - last_pull > 600:
            git_pull(); last_pull = time.time()
        try:
            tick(s)
            poll(s, 25 if a.loop or time.time() + 30 < end else 0)
        except Exception as ex:
            print("xato:", ex); time.sleep(10)
        save(s)
        if a.once and time.time() >= end and not s.get("box_dirty"):
            break


if __name__ == "__main__":
    main()
