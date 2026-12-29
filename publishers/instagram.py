"""Instagram: Reels joylash (Graph API, resumable upload — videoni tashqi hostingga qo'yish shart emas)."""
import os, time, subprocess, requests

VER = os.getenv("IG_API_VERSION", "v23.0")


def _host():
    # Instagram Login tokeni (IGAA...) -> graph.instagram.com, Facebook Login tokeni (EAA...) -> graph.facebook.com
    if os.getenv("IG_GRAPH_HOST"):
        return os.environ["IG_GRAPH_HOST"]
    return "graph.facebook.com" if os.environ.get("IG_TOKEN", "").startswith("EAA") else "graph.instagram.com"


def _api(path):
    return f"https://{_host()}/{VER}/{path}"


def _check(r):
    if not r.ok:   # Graph API xato matnini ko'rsatish (raise_for_status faqat "400" deydi)
        raise RuntimeError(f"Instagram API {r.status_code}: {r.text[:500]}")
    return r


def account() -> dict:
    """Token qaysi akkauntga tegishli: {'user_id', 'username', 'host'}. ID tokenning o'zidan olinadi."""
    token, host = os.environ["IG_TOKEN"], _host()
    info = {"host": host, "user_id": os.getenv("IG_USER_ID", ""), "username": "?"}
    if host == "graph.instagram.com":
        r = _check(requests.get(_api("me"), params={"fields": "user_id,username,account_type",
                                                     "access_token": token}, timeout=30))
        j = r.json()
        info.update(user_id=str(j.get("user_id") or j.get("id")), username=j.get("username", "?"),
                    account_type=j.get("account_type", "?"))
    else:
        uid = info["user_id"]
        r = _check(requests.get(_api(uid), params={"fields": "username", "access_token": token}, timeout=30))
        info["username"] = r.json().get("username", "?")
    secret_id = os.getenv("IG_USER_ID", "")
    if secret_id and secret_id != info["user_id"]:
        print(f"⚠️ IG_USER_ID secret ({secret_id}) tokendagi akkauntga ({info['user_id']}) mos emas — tokendagisi ishlatiladi", flush=True)
    print(f"Instagram akkaunt: @{info['username']} ({info['user_id']}, {host})", flush=True)
    return info


def ig_ready(path: str) -> str:
    """Instagram rupload bizning asl faylni (yuvj420p, mono 44.1 kHz) "ProcessingFailedError" bilan rad etadi.
    Qat'iy Reels formatiga qayta kodlaymiz: H.264 High yuv420p (tv range), 30 fps, AAC 48 kHz stereo, faststart."""
    out = path[:-4] + "_ig.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path,
                    "-c:v", "libx264", "-preset", "veryfast", "-profile:v", "high", "-pix_fmt", "yuv420p",
                    "-color_range", "tv", "-r", "30", "-g", "60", "-b:v", "4M", "-maxrate", "5M", "-bufsize", "10M",
                    "-c:a", "aac", "-ar", "48000", "-ac", "2", "-b:a", "128k", "-movflags", "+faststart", out],
                   check=True)
    return out


REL = os.getenv("IG_TMP_RELEASE", "ig-tmp")


def _gh(*a):
    return subprocess.run(["gh", *a, "-R", os.environ["GITHUB_REPOSITORY"]], capture_output=True, text=True)


def _public_url(path: str):
    """Videoni ochiq repo relizi (ig-tmp) ga qo'yadi: Meta uni video_url orqali o'zi yuklab oladi.
    rupload (to'g'ridan-to'g'ri yuklash) bu akkauntda tasodifiy ProcessingFailedError beradi, video_url esa barqaror.
    GitHub Actions'dan tashqarida (gh/GH_TOKEN yo'q) None qaytaradi."""
    repo = os.getenv("GITHUB_REPOSITORY")
    if not (repo and os.getenv("GH_TOKEN")):
        return None
    if _gh("release", "view", REL).returncode != 0:
        _gh("release", "create", REL, "--title", "Instagram vaqtinchalik", "--notes",
            "Instagram'ga joylash uchun vaqtinchalik videolar. Joylangach o'chiriladi.")
    up = _gh("release", "upload", REL, path, "--clobber")
    if up.returncode != 0:
        print("ig-tmp relizga yuklanmadi:", up.stderr[-300:], flush=True)
        return None
    return f"https://github.com/{repo}/releases/download/{REL}/{os.path.basename(path)}"


def upload_reel(path: str, caption: str) -> str:
    ig_path = ig_ready(path)
    url = None
    try:
        url = _public_url(ig_path)
        if url:
            try:
                return _upload(ig_path, caption, video_url=url)
            except Exception as e:   # zaxira: to'g'ridan-to'g'ri yuklash
                print("video_url usuli o'tmadi, rupload sinaladi:", e, flush=True)
        return _upload(ig_path, caption)
    finally:
        if url:
            _gh("release", "delete-asset", REL, os.path.basename(ig_path), "-y")
        if ig_path != path:
            os.remove(ig_path)


def _wait(cid, token):
    for _ in range(60):  # ~10 daqiqagacha
        s = requests.get(_api(cid), params={"fields": "status_code,status", "access_token": token}, timeout=30).json()
        code = s.get("status_code")
        if code == "FINISHED":
            return
        if code in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram qayta ishlash xatosi: {s}")
        time.sleep(10)
    raise TimeoutError("Instagram videoni 10 daqiqada tayyorlamadi")


def _upload(path: str, caption: str, video_url: str | None = None) -> str:
    token = os.environ["IG_TOKEN"]
    acc = account()
    user = acc["user_id"]
    expect = os.getenv("IG_EXPECT_USERNAME", "").lstrip("@").lower()
    if expect and acc["username"].lower() != expect:
        raise RuntimeError(f"Token @{acc['username']} akkauntiga tegishli, @{expect} emas — secretlar almashib qolgan")

    # 1) konteyner yaratish
    data = {"media_type": "REELS", "caption": caption, "share_to_feed": "true", "access_token": token}
    data.update({"video_url": video_url} if video_url else {"upload_type": "resumable"})
    r = _check(requests.post(_api(f"{user}/media"), data=data, timeout=60))
    cid = r.json()["id"]

    # 2) rupload bo'lsa — faylni to'g'ridan-to'g'ri yuklash
    if not video_url:
        upload_uri = r.json().get("uri") or f"https://rupload.facebook.com/ig-api-upload/{VER}/{cid}"
        with open(path, "rb") as f:
            _check(requests.post(upload_uri, data=f.read(), timeout=600, headers={
                "Authorization": f"OAuth {token}", "offset": "0", "file_size": str(os.path.getsize(path))}))

    # 3) Instagram videoni qayta ishlashini kutish
    _wait(cid, token)

    # 4) e'lon qilish
    p = _check(requests.post(_api(f"{user}/media_publish"), data={"creation_id": cid, "access_token": token}, timeout=60))
    media_id = p.json()["id"]
    link = requests.get(_api(media_id), params={"fields": "permalink", "access_token": token}, timeout=30).json()
    return f"{link.get('permalink', media_id)} (@{acc['username']})"
