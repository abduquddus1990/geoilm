"""Futbol viktorinalari uchun qo'lda yozilgan bazalar (data/terma.json, kimkop.json, raqam.json, uzclubs.json).
Faqat o'zgarmaydigan (tarixiy) faktlar: tugagan turnirlar, yakunlangan karyeralar.
  python tools/football_data.py
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
L = {"o": "oson", "m": "o‘rtacha", "q": "qiyin"}


def save(name, rows, izoh):
    out = {v: [] for v in L.values()}
    for lvl, item in rows:
        out[L[lvl]].append(item)
    out["_izoh"] = izoh
    (DATA / name).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(name, {k: len(v) for k, v in out.items() if not k.startswith("_")})


# ── 1. Qaysi terma jamoa? (final o'yinidagi asosiy tarkib, sxema bo'yicha maydonda) ──
def T(lvl, tid, name, nat, q, lines, xi):
    xi = [x.strip() for x in xi.split(",")]
    assert len(xi) == 11 and sum(lines) == 10, tid
    return lvl, {"id": tid, "name": name, "nat": nat, "q": q, "lines": lines, "xi": xi}

TERMA = [
    T("o", "es2010", "Ispaniya", "ES", "Jahon chempionati-2010 finali · 1:0", [4, 2, 3, 1],
      "Kasilyas, Kapdevila, Puyol, Pike, Ramos, Shabi Alonso, Buskets, Iniesta, Xavi, Pedro, Vilya"),
    T("o", "de2014", "Germaniya", "DE", "Jahon chempionati-2014 finali · 1:0", [4, 2, 3, 1],
      "Noyer, Xyovedes, Hummels, Boateng, Lam, Kramer, Shvaynshtayger, Ozil, Kroos, Myuller, Kloze"),
    T("o", "fr2018", "Fransiya", "FR", "Jahon chempionati-2018 finali · 4:2", [4, 2, 3, 1],
      "Lloris, Ernandes, Umtiti, Varan, Pavar, Kante, Pogba, Matyuidi, Grizman, Mbappe, Jiru"),
    T("o", "ar2022", "Argentina", "AR", "Jahon chempionati-2022 finali · 3:3 (pen. 4:2)", [4, 3, 3],
      "E. Martines, Talyafiko, Otamendi, Romero, Molina, Mak Allister, Fernandes, De Pol, Di Mariya, Alvares, Messi"),
    T("o", "br2002", "Braziliya", "BR", "Jahon chempionati-2002 finali · 2:0", [3, 4, 2, 1],
      "Markos, Roke Junior, Edmilson, Lusio, Roberto Karlos, Kleberson, Gilberto Silva, Kafu, Rivaldu, Ronaldinyo, Ronaldu"),
    T("m", "it2006", "Italiya", "IT", "Jahon chempionati-2006 finali · 1:1 (pen. 5:3)", [4, 4, 1, 1],
      "Buffon, Grosso, Materatstsi, Kannavaro, Dzambrotta, Perrotta, Pirlo, Gattuzo, Kamoranezi, Totti, Toni"),
    T("m", "nl2010", "Niderlandiya", "NL", "Jahon chempionati-2010 finali · 0:1", [4, 2, 3, 1],
      "Stekelenburg, Van Bronkhorst, Matheysen, Xeytinga, Van der Vil, De Yong, Van Bommel, Kaut, Sneydeyr, Robben, Van Persi"),
    T("m", "hr2018", "Xorvatiya", "HR", "Jahon chempionati-2018 finali · 2:4", [4, 2, 3, 1],
      "Subashich, Strinich, Vida, Lovren, Vrsalko, Rakitich, Brozovich, Perishich, Modrich, Rebich, Mandjukich"),
    T("m", "pt2016", "Portugaliya", "PT", "Yevropa chempionati-2016 finali · 1:0 (q.v.)", [4, 4, 2],
      "Rui Patrisiu, Gerreyru, Fonte, Pepe, Sedrik, Joau Mariu, Adrien Silva, Uilyam Karvalyu, Renatu Sanches, Nani, Ronaldu"),
    T("m", "es2024", "Ispaniya", "ES", "Yevropa chempionati-2024 finali · 2:1", [4, 2, 3, 1],
      "Unai Simon, Kukurelya, Laporte, Le Normand, Karvaxal, Fabian Ruis, Rodri, Niko Uilyams, Olmo, Yamal, Morata"),
    T("m", "it2020", "Italiya", "IT", "Yevropa chempionati-2020 finali · 1:1 (pen. 3:2)", [4, 3, 3],
      "Donnarumma, Emerson, Kyellini, Bonuchchi, Di Lorentso, Verratti, Jorjinyo, Barella, Insinye, Immobile, Kyeza"),
    T("m", "eng2020", "Angliya", "ENG", "Yevropa chempionati-2020 finali · 1:1 (pen. 2:3)", [3, 4, 2, 1],
      "Pikford, Maguayr, Stouns, Uoker, Shou, Fillips, Rays, Tripper, Sterling, Maunt, Keyn"),
    T("m", "es2012", "Ispaniya", "ES", "Yevropa chempionati-2012 finali · 4:0", [4, 3, 3],
      "Kasilyas, Jordi Alba, Ramos, Pike, Arbeloa, Shabi Alonso, Buskets, Xavi, Iniesta, Fabregas, Silva"),
    T("q", "ar1986", "Argentina", "AR", "Jahon chempionati-1986 finali · 3:2", [3, 5, 2],
      "Pumpido, Rudjeri, Braun, Kuchuffo, Olartikoechea, Enrike, Batista, Djusti, Burruchaga, Maradona, Valdano"),
    T("q", "fr1998", "Fransiya", "FR", "Jahon chempionati-1998 finali · 3:0", [4, 3, 2, 1],
      "Bartez, Lizarazyu, Desayi, Lebyof, Tyuram, Peti, Deshan, Karembyo, Zidan, Jorkaeff, Givarsh"),
    T("q", "br1994", "Braziliya", "BR", "Jahon chempionati-1994 finali · 0:0 (pen. 3:2)", [4, 4, 2],
      "Taffarel, Branku, Marsiu Santus, Aldair, Jorjinyo, Zinyo, Dunga, Mauru Silva, Mazinyo, Romariu, Bebetu"),
    T("q", "de2002", "Germaniya", "DE", "Jahon chempionati-2002 finali · 0:2", [3, 5, 2],
      "Kan, Metsselder, Ramelov, Linke, Bode, Yeremis, Hamann, Frings, Shnayder, Kloze, Noyvil"),
    T("q", "es2008", "Ispaniya", "ES", "Yevropa chempionati-2008 finali · 1:0", [4, 1, 4, 1],
      "Kasilyas, Kapdevila, Puyol, Marchena, Ramos, Senna, Silva, Fabregas, Xavi, Iniesta, Torres"),
    T("q", "nl1988", "Niderlandiya", "NL", "Yevropa chempionati-1988 finali · 2:0", [4, 4, 2],
      "Van Breykelen, Van Tiggelen, R. Kuman, Rayxard, Van Arle, E. Kuman, Myuren, Vouters, Vanenburg, Gullit, Van Basten"),
]

# ── 2. Kim ko'proq? (ikki futbolchi/murabbiy, o'zgarmaydigan ko'rsatkich) ──
def K(lvl, kid, q, a, b, win, txt):
    return lvl, {"id": kid, "q": q, "name": txt, "nat": win, "clubs": [[a[0], a[1], ""], [b[0], b[1], ""]]}

KIMKOP = [
    K("o", "bdor_messi_ronaldo", "Kim ko‘proq Oltin to‘p yutgan?", ("AR", "Lionel Messi"), ("PT", "Krishtianu Ronaldu"), "AR", "Messi — 8 ta (Ronaldu — 5)"),
    K("o", "wc_pele_maradona", "Kim ko‘proq jahon chempioni bo‘lgan?", ("BR", "Pele"), ("AR", "Diyego Maradona"), "BR", "Pele — 3 marta (Maradona — 1)"),
    K("o", "ucl_ronaldo_messi", "Kim ko‘proq Chempionlar ligasini yutgan?", ("AR", "Lionel Messi"), ("PT", "Krishtianu Ronaldu"), "PT", "Ronaldu — 5 ta (Messi — 4)"),
    K("o", "wcgoals_klose_ronaldo", "Kim jahon chempionatlarida ko‘proq gol urgan?", ("BR", "Ronaldu Nazariu"), ("DE", "Miroslav Kloze"), "DE", "Kloze — 16 gol (Ronaldu — 15)"),
    K("m", "bdor_platini_zidane", "Kim ko‘proq Oltin to‘p yutgan?", ("FR", "Zinedin Zidan"), ("FR", "Mishel Platini"), "FR", "Platini — 3 ta (Zidan — 1)"),
    K("m", "bdor_cruyff_beckenbauer", "Kim ko‘proq Oltin to‘p yutgan?", ("DE", "Frans Bekkenbauer"), ("NL", "Yoxan Kroyf"), "NL", "Kroyf — 3 ta (Bekkenbauer — 2)"),
    K("m", "ucl_modric_messi", "Kim ko‘proq Chempionlar ligasini yutgan?", ("AR", "Lionel Messi"), ("HR", "Luka Modrich"), "HR", "Modrich — 6 ta (Messi — 4)"),
    K("m", "pl_henry_drogba", "Kim Angliya Premer-ligasida ko‘proq gol urgan?", ("CI", "Didye Drogba"), ("FR", "Tyerri Anri"), "FR", "Anri — 175 gol (Drogba — 104)"),
    K("m", "wc_cafu_zidane", "Kim ko‘proq jahon chempioni bo‘lgan?", ("FR", "Zinedin Zidan"), ("BR", "Kafu"), "BR", "Kafu — 2 marta (Zidan — 1)"),
    K("q", "pl_shearer_rooney", "Kim Angliya Premer-ligasida ko‘proq gol urgan?", ("ENG", "Ueyn Runi"), ("ENG", "Alan Shirer"), "ENG", "Shirer — 260 gol (Runi — 208)"),
    K("q", "bl_muller_lewa", "Kim Bundesligada ko‘proq gol urgan?", ("PL", "Robert Levandovski"), ("DE", "Gerd Myuller"), "DE", "G. Myuller — 365 gol (Levandovski — 312)"),
    K("q", "ucl_maldini_xavi", "Kim ko‘proq Chempionlar ligasini yutgan?", ("ES", "Xavi"), ("IT", "Paolo Maldini"), "IT", "Maldini — 5 ta (Xavi — 4)"),
    K("q", "bdor_vanbasten_r9", "Kim ko‘proq Oltin to‘p yutgan?", ("BR", "Ronaldu Nazariu"), ("NL", "Marko van Basten"), "NL", "Van Basten — 3 ta (Ronaldu — 2)"),
    K("q", "pl_giggs_rooney", "Kim ko‘proq Premer-liga chempioni bo‘lgan?", ("ENG", "Ueyn Runi"), ("WLS", "Rayan Giggz"), "WLS", "Giggz — 13 marta (Runi — 5)"),
    K("q", "ucl_coach_ancelotti_zidane", "Qaysi murabbiy ko‘proq Chempionlar ligasini yutgan?", ("FR", "Zinedin Zidan"), ("IT", "Karlo Anchelotti"), "IT", "Anchelotti — 5 ta (Zidan — 3)"),
]

# ── 3. Shimoldagi raqam (klub, yillar, raqam → futbolchi) ──
def R(lvl, rid, name, nat, a2, club, yrs, num, c1, c2=None, nc="#ffffff", stripes=False, ns="#000000"):
    return lvl, {"id": rid, "name": name, "nat": nat, "q": "Bu raqamda kim o‘ynagan?",
                 "shirt": {"num": num, "c1": c1, "c2": c2, "nc": nc, "ns": ns, "stripes": stripes}, "clubs": [[a2, club, yrs]]}

RAQAM = [
    R("o", "messi10", "Lionel Messi", "AR", "ES", "Barcelona", "2008–2021", "10", "#a50044", "#004d98", "#fcd116", True),
    R("o", "cr7mu", "Krishtianu Ronaldu", "PT", "ENG", "Manchester United", "2003–2009", "7", "#da291c", None),
    R("o", "beckham7", "Devid Bekxem", "ENG", "ENG", "Manchester United", "1997–2003", "7", "#da291c", None),
    R("o", "gerrard8", "Stiven Jerrard", "ENG", "ENG", "Liverpool", "2004–2015", "8", "#c8102e", None),
    R("o", "salah11", "Muhammad Salah", "EG", "ENG", "Liverpool", "2017–", "11", "#c8102e", None),
    R("o", "maradona10", "Diyego Maradona", "AR", "IT", "Napoli", "1984–1991", "10", "#12a0d7", None),
    R("m", "henry14", "Tyerri Anri", "FR", "ENG", "Arsenal", "1999–2007", "14", "#ef0107", "#ffffff"),
    R("m", "maldini3", "Paolo Maldini", "IT", "IT", "Milan", "1985–2009", "3", "#fb090b", "#000000", "#ffffff", True),
    R("m", "lampard8", "Frank Lempard", "ENG", "ENG", "Chelsea", "2001–2014", "8", "#034694", None),
    R("m", "drogba11", "Didye Drogba", "CI", "ENG", "Chelsea", "2004–2012", "11", "#034694", None),
    R("m", "raul7", "Raul Gonsales", "ES", "ES", "Real Madrid", "1996–2010", "7", "#ffffff", None, "#1b2a4a", False, "#c9a227"),
    R("m", "ramos4", "Serxio Ramos", "ES", "ES", "Real Madrid", "2005–2021", "4", "#ffffff", None, "#1b2a4a", False, "#c9a227"),
    R("m", "neymar10", "Neymar", "BR", "FR", "Paris Saint-Germain", "2017–2023", "10", "#004170", "#da291c"),
    R("m", "kdb17", "Kevin de Brüyne", "BE", "ENG", "Manchester City", "2015–2025", "17", "#6cabdd", None, "#1c2c5b", False, "#ffffff"),
    R("q", "totti10", "Franchesko Totti", "IT", "IT", "Roma", "1992–2017", "10", "#8e1f2f", None, "#f0bc42"),
    R("q", "delpiero10", "Alessandro Del Pyero", "IT", "IT", "Juventus", "1995–2012", "10", "#ffffff", "#000000", "#e8c547", True),
    R("q", "kaka22", "Kaka", "BR", "IT", "Milan", "2003–2009", "22", "#fb090b", "#000000", "#ffffff", True),
    R("q", "bergkamp10", "Denis Berkamp", "NL", "ENG", "Arsenal", "1995–2006", "10", "#ef0107", "#ffffff"),
    R("q", "suarez9", "Luis Suares", "UY", "ES", "Barcelona", "2014–2020", "9", "#a50044", "#004d98", "#fcd116", True),
    R("q", "muller25", "Tomas Myuller", "DE", "DE", "Bayern München", "2008–2025", "25", "#dc052d", None),
    R("q", "torres9", "Fernando Torres", "ES", "ENG", "Liverpool", "2007–2011", "9", "#c8102e", None),
    R("q", "haaland9", "Erling Xoland", "NO", "DE", "Borussia Dortmund", "2020–2022", "9", "#fde100", None, "#000000", False, "#fde100"),
]

# ── 4. O'zbek futboli: bu klub qaysi shahardan? (3D globus, poytaxt rejimi) ──
def U(lvl, uid, club, city, lat, lon):
    return lvl, {"id": uid, "a2": "UZ", "name": club, "cap": city, "lat": lat, "lon": lon}

UZ = [
    U("o", "paxtakor", "Paxtakor", "Toshkent", 41.311, 69.240), U("o", "navbahor", "Navbahor", "Namangan", 40.998, 71.672),
    U("o", "neftchi", "Neftchi", "Farg‘ona", 40.384, 71.787), U("o", "andijon", "Andijon", "Andijon", 40.783, 72.344),
    U("o", "buxoro", "Buxoro", "Buxoro", 39.768, 64.421), U("o", "qoqon", "Qo‘qon 1912", "Qo‘qon", 40.529, 70.943),
    U("m", "nasaf", "Nasaf", "Qarshi", 38.861, 65.789), U("m", "sogdiyona", "So‘g‘diyona", "Jizzax", 40.116, 67.842),
    U("m", "surxon", "Surxon", "Termiz", 37.224, 67.278), U("m", "dinamo", "Dinamo", "Samarqand", 39.654, 66.959),
    U("m", "xorazm", "Xorazm", "Urganch", 41.550, 60.631), U("m", "bunyodkor", "Bunyodkor", "Toshkent", 41.311, 69.240),
    U("m", "lokomotiv", "Lokomotiv", "Toshkent", 41.311, 69.240),
    U("q", "qizilqum", "Qizilqum", "Zarafshon", 41.574, 64.204), U("q", "metallurg", "Metallurg", "Bekobod", 40.221, 69.269),
    U("q", "mashal", "Mash’al", "Muborak", 39.255, 65.153), U("q", "agmk", "AGMK", "Olmaliq", 40.844, 69.598),
    U("q", "turon", "Turon", "Yaypan", 40.375, 70.815), U("q", "shortan", "Sho‘rtan", "G‘uzor", 38.621, 66.248),
]

if __name__ == "__main__":
    save("terma.json", TERMA, "Turnir + 5 asosiy futbolchi (o'sha turnirdagi klubi). Javob: terma jamoa.")
    save("kimkop.json", KIMKOP, "Faqat o'zgarmaydigan ko'rsatkichlar (yakunlangan karyeralar/turnirlar).")
    save("raqam.json", RAQAM, "Klub + yillar + futbolka raqami -> futbolchi.")
    save("uzclubs.json", UZ, "O'zbekiston klublari va shaharlari (3D globus, poytaxt rejimi).")
