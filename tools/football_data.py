"""Futbol viktorinalari uchun qo'lda yozilgan bazalar (data/terma.json).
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

if __name__ == "__main__":
    save("terma.json", TERMA, "Turnir + 5 asosiy futbolchi (o'sha turnirdagi klubi). Javob: terma jamoa.")
