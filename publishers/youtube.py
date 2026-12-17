"""YouTube: Shorts yuklash va ilk komment yozish (OAuth refresh token orqali, brauzersiz)."""
import os, time
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaFileUpload

SCOPES = ["https://www.googleapis.com/auth/youtube.force-ssl"]


def _client():
    creds = Credentials(
        token=None,
        refresh_token=os.environ["YT_REFRESH_TOKEN"],
        client_id=os.environ["YT_CLIENT_ID"],
        client_secret=os.environ["YT_CLIENT_SECRET"],
        token_uri="https://oauth2.googleapis.com/token",
        scopes=SCOPES,
    )
    return build("youtube", "v3", credentials=creds, cache_discovery=False)


def upload(path: str, title: str, description: str, tags=None) -> str:
    body = {
        "snippet": {"title": title[:100], "description": description[:5000], "categoryId": "27",  # 27 = Education
                    "tags": tags or ["geografiya", "viktorina", "bu qaysi davlat", "quiz", "geoilm"],
                    "defaultLanguage": "uz"},
        "status": {"privacyStatus": os.getenv("YT_PRIVACY") or "public", "selfDeclaredMadeForKids": False},
    }
    req = _client().videos().insert(part="snippet,status", body=body,
                                    media_body=MediaFileUpload(path, mimetype="video/mp4", chunksize=-1, resumable=True))
    resp = None
    while resp is None:
        _, resp = req.next_chunk()
    return f"https://youtube.com/shorts/{resp['id']}"


def post_comment(video_id_or_url: str, text: str) -> str:
    """Video ostiga birinchi (top-level) izoh yozadi."""
    vid = video_id_or_url.rstrip("/").split("/")[-1].split("?")[0]
    body = {"snippet": {"videoId": vid, "topLevelComment": {"snippet": {"textOriginal": text}}}}
    client = _client()
    for k in range(3):
        try:
            resp = client.commentThreads().insert(part="snippet", body=body).execute()
            return resp["id"]
        except HttpError:
            if k == 2:
                raise
            time.sleep(5 * (k + 1))


def publish(path: str, title: str, description: str, tags=None, comment: str | None = None) -> tuple[str, str | None]:
    """Videoni yuklaydi va ilk kommentni qo'yadi. Qaytaradi: (link, comment_xato_yoki_None)."""
    link = upload(path, title, description, tags=tags)
    if not comment:
        return link, None
    time.sleep(3)
    try:
        post_comment(link, comment)
        return link, None
    except Exception as e:
        return link, f"{type(e).__name__}: {e}"
