"""Stadionlar bazasi: Vikipediya'dan koordinata va surat (Wikimedia Commons, muallif + litsenziya).
  python tools/fetch_stadiums.py      -> data/stadiums.json + quiz_generator/tex/stadium/<id>.jpg
"""
import json, re, time, html
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "stadiums.json"
IMG = ROOT / "quiz_generator" / "tex" / "stadium"
UA = {"User-Agent": "GeoIlmQuiz/1.0 (educational quiz video generator)"}
WP = "https://en.wikipedia.org/w/api.php"
CM = "https://commons.wikimedia.org/w/api.php"

# id, Vikipediya maqolasi, klub (o'zbekcha), stadion nomi (o'zbekcha), klub davlati (bayroq), daraja
LIST = [
    ("anfield", "Anfield", "Liverpool", "Anfild", "ENG", "oson"),
    ("oldtrafford", "Old Trafford", "Manchester United", "Old Trafford", "ENG", "oson"),
    ("campnou", "Camp Nou", "Barcelona", "Kamp Nou", "ES", "oson"),
    ("bernabeu", "Santiago Bernabéu Stadium", "Real Madrid", "Santyago Bernabeu", "ES", "oson"),
    ("allianz", "Allianz Arena", "Bayern München", "Allianz Arena", "DE", "oson"),
    ("westfalen", "Westfalenstadion", "Borussia Dortmund", "Signal Iduna Park", "DE", "oson"),
    ("etihad", "City of Manchester Stadium", "Manchester City", "Etihad", "ENG", "o‘rtacha"),
    ("emirates", "Emirates Stadium", "Arsenal", "Emirates", "ENG", "o‘rtacha"),
    ("stamford", "Stamford Bridge (stadium)", "Chelsea", "Stamford Brij", "ENG", "o‘rtacha"),
    ("metropolitano", "Metropolitano Stadium", "Atlético Madrid", "Metropolitano", "ES", "o‘rtacha"),
    ("parcdesprinces", "Parc des Princes", "Paris Saint-Germain", "Park de Prens", "FR", "o‘rtacha"),
    ("juventusstadium", "Juventus Stadium", "Juventus", "Allianz Stadium", "IT", "o‘rtacha"),
    ("maradona", "Stadio Diego Armando Maradona", "Napoli", "Diyego Armando Maradona", "IT", "o‘rtacha"),
    ("cruyffarena", "Johan Cruyff Arena", "Ajax", "Yoxan Kroyf Arena", "NL", "o‘rtacha"),
    ("bombonera", "La Bombonera", "Boca Juniors", "La Bombonera", "AR", "o‘rtacha"),
    ("pakhtakor", "Pakhtakor Central Stadium", "Paxtakor", "Paxtakor markaziy stadioni", "UZ", "o‘rtacha"),
    ("tottenham", "Tottenham Hotspur Stadium", "Tottenham", "Tottenham Hotspur Stadium", "ENG", "qiyin"),
    ("mestalla", "Mestalla Stadium", "Valencia", "Mestalya", "ES", "qiyin"),
    ("pizjuan", "Ramón Sánchez Pizjuán Stadium", "Sevilla", "Ramon Sanches Pisxuan", "ES", "qiyin"),
    ("sanmames", "San Mamés Stadium (2013)", "Athletic Bilbao", "San Mames", "ES", "qiyin"),
    ("veltins", "Arena AufSchalke", "Schalke 04", "Veltins-Arena", "DE", "qiyin"),
    ("velodrome", "Stade Vélodrome", "Marseille", "Velodrom", "FR", "qiyin"),
    ("philips", "Philips Stadion", "PSV", "Filips Stadion", "NL", "qiyin"),
    ("luz", "Estádio da Luz", "Benfica", "Estadiu da Lush", "PT", "qiyin"),
    ("dragao", "Estádio do Dragão", "Porto", "Estadiu du Dragau", "PT", "qiyin"),
    ("celticpark", "Celtic Park", "Celtic", "Seltik Park", "SCT", "qiyin"),
    ("ibrox", "Ibrox Stadium", "Rangers", "Aybroks", "SCT", "qiyin"),
    ("monumental", "Estadio Monumental (Buenos Aires)", "River Plate", "Monumental", "AR", "qiyin"),
    ("ramspark", "Rams Park", "Galatasaray", "Rams Park", "TR", "qiyin"),
    ("saracoglu", "Şükrü Saracoğlu Stadium", "Fenerbahçe", "Shukru Sarajo‘g‘lu", "TR", "qiyin"),
    ("signalvelt", "Signal Iduna Park", None, None, None, None),   # dublikat ehtimoli uchun o'tkaziladi
]


def get(url, **p):
    time.sleep(3)
    for k in range(5):
        try:
            r = requests.get(url, params=dict(p, format="json", formatversion=2), headers=UA, timeout=30)
            r.raise_for_status(); return r.json()
        except Exception as e:
            print("  qayta urinish:", e); time.sleep(15 + 20 * k)
    raise RuntimeError(url)


def clean(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def main():
    IMG.mkdir(parents=True, exist_ok=True)
    out = {"oson": [], "o‘rtacha": [], "qiyin": []}
    for sid, title, club, stad, a2, lvl in LIST:
        if not club:
            continue
        pg = get(WP, action="query", prop="pageimages|coordinates", piprop="name", titles=title, redirects=1)["query"]["pages"][0]
        co, fname = (pg.get("coordinates") or [{}])[0], pg.get("pageimage")
        if not co:   # Vikipediya'da yo'q bo'lsa — Wikidata (P625)
            q = get(WP, action="query", prop="pageprops", ppprop="wikibase_item", titles=title, redirects=1)["query"]["pages"][0].get("pageprops", {}).get("wikibase_item")
            cl = get("https://www.wikidata.org/w/api.php", action="wbgetclaims", entity=q, property="P625").get("claims", {}).get("P625") if q else None
            if cl:
                v = cl[0]["mainsnak"]["datavalue"]["value"]; co = {"lat": v["latitude"], "lon": v["longitude"]}
        if not co or not fname or fname.lower().endswith((".svg", ".png")):
            print("OTKAZILDI (koordinata/surat yo'q):", title, fname); continue
        ii = get(CM, action="query", prop="imageinfo", titles="File:" + fname, iiprop="url|extmetadata", iiurlwidth=1280)["query"]["pages"][0].get("imageinfo")
        if not ii:
            print("OTKAZILDI (surat Commons'da emas):", title); continue
        ii = ii[0]
        md = ii["extmetadata"]
        lic = clean(md.get("LicenseShortName", {}).get("value"))
        if not re.search(r"CC|Public domain|PD", lic, re.I):
            print("OTKAZILDI (litsenziya):", title, lic); continue
        f = IMG / f"{sid}.jpg"
        if not f.exists():
            r = requests.get(ii["thumburl"], headers=UA, timeout=60); r.raise_for_status(); f.write_bytes(r.content); time.sleep(1)
        out[lvl].append({"id": sid, "name": club, "club": club, "stadium": stad, "a2": a2, "lat": co["lat"], "lon": co["lon"],
                         "photo": f"tex/stadium/{f.name}", "author": clean(md.get("Artist", {}).get("value"))[:80], "license": lic})
        print("ok", club, co["lat"], co["lon"], lic)
    out["_izoh"] = "Suratlar: Wikimedia Commons (muallif va litsenziya har yozuvda). tools/fetch_stadiums.py yaratadi."
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print({k: len(v) for k, v in out.items() if not k.startswith("_")})


if __name__ == "__main__":
    main()
