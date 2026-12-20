"""Futbol viktorinalari uchun qo'lda yozilgan bazalar (data/terma.json — "Qaysi klub?").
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


# ── 1. Qaysi klub? (Chempionlar ligasi finalidagi asosiy tarkib: maydonda futbolchilarning terma bayroqlari) ──
# Tarkiblar en.wikipedia "<yil> UEFA Champions League final" sahifalaridagi jadvallar bo'yicha tekshirilgan (2026-12-17).
# lines: himoyadan hujumga; har qatorda chapdan o'ngga (chap himoyachi birinchi). "Ism:DAVLAT" — bayroq (ISO-2, ENG/SCT/WLS).
def T(lvl, tid, club, cflag, year, lines, xi):
    xi = [dict(zip(("n", "f"), (p.strip().rsplit(":", 1)[0], p.strip().rsplit(":", 1)[1]))) for p in xi.split(",")]
    assert len(xi) == 11 and sum(lines) == 10, tid
    return lvl, {"id": tid, "name": club, "nat": cflag, "q": f"Chempionlar ligasi finali · {year}", "lines": lines, "xi": xi}

TERMA = [
    T("o", "barca2011", "Barselona", "ES", 2011, [4, 3, 3], "Valdes:ES, Abidal:FR, Pike:ES, Maskerano:AR, Alves:BR, Inyesta:ES, Buskets:ES, Xavi:ES, Pedro:ES, Messi:AR, Vilya:ES"),
    T("o", "barca2009", "Barselona", "ES", 2009, [4, 3, 3], "Valdes:ES, Silvinyo:BR, Pike:ES, Ture:CI, Puyol:ES, Inyesta:ES, Buskets:ES, Xavi:ES, Anri:FR, Eto'o:CM, Messi:AR"),
    T("o", "bayern2013", "Bavariya", "DE", 2013, [4, 2, 3, 1], "Noyer:DE, Alaba:AT, Dante:BR, Boateng:DE, Lam:DE, Shvaynshtayger:DE, X. Martines:ES, Riberi:FR, Myuller:DE, Robben:NL, Manjukich:HR"),
    T("o", "porto2004", "Porto", "PT", 2004, [4, 3, 1, 2], "Vitor Baya:PT, N. Valenti:PT, R. Karvalyu:PT, J. Kosta:PT, P. Ferreyra:PT, Manishe:PT, Kostinya:PT, P. Mendesh:PT, Deku:PT, Derley:BR, K. Alberto:BR"),
    T("o", "milan2007", "Milan", "IT", 2007, [4, 4, 2], "Dida:BR, Yankulovski:CZ, Maldini:IT, Nesta:IT, Oddo:IT, Sedorf:NL, Ambrozini:IT, Pirlo:IT, Gattuzo:IT, Kaka:BR, Indzagi:IT"),
    T("o", "barca2015", "Barselona", "ES", 2015, [4, 3, 3], "Ter Shtegen:DE, Alba:ES, Maskerano:AR, Pike:ES, Alves:BR, Inyesta:ES, Buskets:ES, Rakitich:HR, Neymar:BR, Suares:UY, Messi:AR"),
    T("o", "real2017", "Real Madrid", "ES", 2017, [4, 3, 3], "Navas:CR, Marselo:BR, Ramos:ES, Varan:FR, Karvaxal:ES, Kroos:DE, Kazemiro:BR, Modrich:HR, Ronaldu:PT, Benzema:FR, Isko:ES"),
    T("m", "bayern2020", "Bavariya", "DE", 2020, [4, 2, 3, 1], "Noyer:DE, Deyvis:CA, Alaba:AT, Boateng:DE, Kimmix:DE, Goretska:DE, Tiago:ES, Koman:FR, Myuller:DE, Gnabri:DE, Levandovski:PL"),
    T("m", "real2014", "Real Madrid", "ES", 2014, [4, 3, 3], "Kasilyas:ES, Koentrau:PT, Ramos:ES, Varan:FR, Karvaxal:ES, Di Mariya:AR, Xedira:DE, Modrich:HR, Ronaldu:PT, Benzema:FR, Beyl:WLS"),
    T("m", "liverpool2019", "Liverpul", "ENG", 2019, [4, 3, 3], "Alisson:BR, Robertson:SCT, Van Deyk:NL, Matip:CM, Arnold:ENG, Veynaldum:NL, Fabinyo:BR, Xenderson:ENG, Mane:SN, Firmino:BR, Salah:EG"),
    T("m", "real2024", "Real Madrid", "ES", 2024, [4, 3, 1, 2], "Kurtua:BE, Mendi:FR, Nacho:ES, Ryudiger:DE, Karvaxal:ES, Kamavinga:FR, Kroos:DE, Valverde:UY, Bellingem:ENG, Vinisius:BR, Rodrigo:BR"),
    T("m", "city2023", "Manchester Siti", "ENG", 2023, [3, 2, 4, 1], "Ederson:BR, Ake:NL, Dias:PT, Akanji:CH, Stouns:ENG, Rodri:ES, Grilish:ENG, Gyundogan:DE, De Brüyne:BE, B. Silva:PT, Xoland:NO"),
    T("m", "juve2015", "Yuventus", "IT", 2015, [4, 3, 1, 2], "Buffon:IT, Evra:FR, Bardzalli:IT, Bonuchchi:IT, Lixtshtayner:CH, Pogba:FR, Pirlo:IT, Markizio:IT, Vidal:CL, Tevez:AR, Morata:ES"),
    T("m", "real2002", "Real Madrid", "ES", 2002, [4, 3, 1, 2], "Sezar:ES, R. Karlos:BR, Elgera:ES, Yerro:ES, Salgado:ES, Solari:AR, Makelele:FR, Figu:PT, Zidan:FR, Raul:ES, Moryentes:ES"),
    T("m", "psg2020", "PSJ", "FR", 2020, [4, 3, 3], "Navas:CR, Bernat:ES, Kimpembe:FR, T. Silva:BR, Kerer:DE, Paredes:AR, Markinyos:BR, Errera:ES, Neymar:BR, Mbappe:FR, Di Mariya:AR"),
    T("q", "inter2010", "Inter", "IT", 2010, [4, 2, 3, 1], "Julio Sezar:BR, Kivu:RO, Samuel:AR, Lusio:BR, Maykon:BR, Kambyasso:AR, Sanetti:AR, Pandev:MK, Sneyder:NL, Eto'o:CM, Milito:AR"),
    T("q", "chelsea2012", "Chelsi", "ENG", 2012, [4, 2, 3, 1], "Chex:CZ, Koul:ENG, Keyhill:ENG, D. Luis:BR, Bozingva:PT, Mikel:NG, Lempard:ENG, Bertran:ENG, Mata:ES, Kalu:CI, Drogba:CI"),
    T("q", "liverpool2005", "Liverpul", "ENG", 2005, [4, 4, 2], "Dudek:PL, Traore:ML, Hyupya:FI, Karrager:ENG, Finnan:IE, Riise:NO, Alonso:ES, Jerrard:ENG, L. Garsiya:ES, Kyuell:AU, Barosh:CZ"),
    T("q", "arsenal2006", "Arsenal", "ENG", 2006, [4, 4, 2], "Leman:DE, Koul:ENG, Kempbell:ENG, Ture:CI, Eboue:CI, Xleb:BY, Jilberto:BR, Fabregas:ES, Pires:FR, Lyungberg:SE, Anri:FR"),
    T("q", "barca2006", "Barselona", "ES", 2006, [4, 3, 3], "Valdes:ES, V. Bronkxorst:NL, Puyol:ES, Markes:MX, Oleger:ES, Van Bommel:NL, Edmilson:BR, Deku:PT, Ronaldinyo:BR, Eto'o:CM, Jyuli:FR"),
    T("q", "manutd1999", "Manchester Yunayted", "ENG", 1999, [4, 4, 2], "Shmeykel:DK, Irvin:IE, Yonsen:NO, Stam:NL, G. Nevill:ENG, Blomqvist:SE, Batt:ENG, Bekxem:ENG, Giggz:WLS, Koul:ENG, York:TT"),
    T("q", "atletico2014", "Atletiko Madrid", "ES", 2014, [4, 4, 2], "Kurtua:BE, F. Luis:BR, Miranda:BR, Godin:UY, Xuanfran:ES, Koke:ES, Tiago:PT, Gabi:ES, R. Garsiya:ES, Vilya:ES, D. Kosta:ES"),
]

if __name__ == "__main__":
    save("terma.json", TERMA, "Chempionlar ligasi finali tarkibi: futbolchilar bayrog'i -> klub. Manba: en.wikipedia final sahifalari.")
