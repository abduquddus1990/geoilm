"""Instagram tokenini tekshirish. Hech narsa JOYLAMAYDI va tokenni chiqarmaydi."""
import os, requests

T, U = os.environ["IG_TOKEN"], os.environ["IG_USER_ID"]
VER = os.getenv("IG_API_VERSION", "v23.0")
safe = lambda s: str(s).replace(T.strip(), "<TOKEN>") if T.strip() else str(s)
mask = lambda i: f"{str(i)[:4]}...{str(i)[-4:]} ({len(str(i))} belgi)"
print("Token turi:", T.strip()[:3], "| uzunligi:", len(T), "| chetida bo'sh joy:", T != T.strip())
print("Secretdagi ID:", mask(U), "| chetida bo'sh joy:", U != U.strip(), "| faqat raqam:", U.strip().isdigit())


def get(host, path, **p):
    r = requests.get(f"https://{host}/{VER}/{path}", params={**p, "access_token": T.strip()}, timeout=30)
    return r.ok, r.json()


def err(j): return safe({k: j.get("error", {}).get(k) for k in ("message", "type", "code", "error_subcode")})


IG, FB = "graph.instagram.com", "graph.facebook.com"
ids = []
ok, j = get(IG, "me", fields="id,user_id,username,account_type")
print("\n[Instagram Login] /me:", {"username": j.get("username"), "turi": j.get("account_type"), "id": mask(j.get("id")), "user_id": mask(j.get("user_id"))} if ok else err(j))
if ok:
    ids = [(IG, "user_id", j.get("user_id")), (IG, "id", j.get("id"))]
    print("  Secretdagi ID mos:", "user_id" if U.strip() == str(j.get("user_id")) else "id" if U.strip() == str(j.get("id")) else "MOS EMAS")
ok, j = get(FB, "me", fields="id,name")
print("\n[Facebook Login] /me:", j.get("name") if ok else err(j))
if ok:
    ok2, p = get(FB, "me/permissions")
    print("  Ruxsatlar:", [x["permission"] for x in p.get("data", []) if x["status"] == "granted"] if ok2 else err(p))
    ok2, a = get(FB, "me/accounts", fields="name,instagram_business_account{id,username}")
    print("  Sahifalar:", [(x["name"], (x.get("instagram_business_account") or {}).get("username")) for x in a.get("data", [])] if ok2 else err(a))
    ids += [(FB, "sahifa", x["instagram_business_account"]["id"]) for x in a.get("data", []) if ok2 and x.get("instagram_business_account")]
ids.append((IG if T.strip().startswith("IG") else FB, "secret", U.strip()))
print("\nHar ID bo'yicha:")
for host, name, i in ids:
    if not i: continue
    ok, j = get(host, str(i), fields="username")
    print(f"  {name} {mask(i)} @ {host}: o'qish ->", j.get("username") if ok else err(j))
    ok, j = get(host, f"{i}/content_publishing_limit", fields="quota_usage,config")
    print("    joylash limiti ->", j.get("data") if ok else err(j))
    # Bo'sh yuklash seansi: video yuborilmaydi va e'lon qilinmaydi, 24 soatda o'zi o'chadi
    r = requests.post(f"https://{host}/{VER}/{i}/media", data={"media_type": "REELS", "upload_type": "resumable", "access_token": T.strip()}, timeout=30)
    print("    yuklash seansi (resumable) ->", "ochildi" if r.ok else err(r.json()))
