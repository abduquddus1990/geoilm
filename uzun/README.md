# Geoilm — uzun videolar zavodi (haftada 2 ta + har kuni Shorts)

```
Claude chati (oyiga 1 marta)  → uzun/episodes/<YYYY-MM-DD>-<nom>/ep.json   (sana = uzun video chiqadigan kun)
@geoilmbot (uzun-bot.yml yoki Oracle) → 2 kun oldin 19:00 da diktor matni → sen ovoz yuborasan
                                      → ovoz kelmasa har 3 soatda eslatma; ssenariy tugasa har 2 soatda "Claude bilan kelishing"
uzun-produce.yml  → ovozni tozalash → Whisper bilan sinxron → stok kadrlar + sun'iy yo'ldosh xaritalari → grafika, musiqa
                  → long.mp4 + 3 ta Shorts + muqova + meta → GitHub Release → YouTube (publishAt) + bot
uzun-publish.yml  → har soat: chiqdimi? yuklanmay qolganini qayta yuklash
```

| Jadval (Toshkent) | |
|---|---|
| Uzun video | chorshanba 21:00, shanba 21:00 |
| Shorts (chorshanba epizodidan) | payshanba 21:00, juma 21:00, shanba 15:00 |
| Shorts (shanba epizodidan) | yakshanba 21:00, dushanba 21:00, seshanba 21:00 |
| Diktor matni | dushanba 19:00 (chorshanba uchun), payshanba 19:00 (shanba uchun) |

## Bir martalik sozlash (GitHub → Settings → Secrets and variables → Actions)
| Secret | Nima |
|---|---|
| `GEOILM_BOT_TOKEN` | @geoilmbot tokeni (BotFather). Bu token boshqa dasturda polling qilmasligi shart |
| `PEXELS_API_KEY` | pexels.com/api — bepul, 1 daqiqada olinadi (asosiy stok video manbasi) |
| `PIXABAY_API_KEY` | pixabay.com/api/docs — bepul (zaxira manba) |
| `TG_ADMIN_CHAT_ID`, `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN` | allaqachon bor (viktorina tizimidan) |
| `YT_CHANNEL_ID` (ixtiyoriy) | boshqa kanalga yuklab yubormaslik uchun tekshiruv |

Variables: `UZUN_YT=0` — YouTube'ga yuklamaslik (faqat bot). `UZUN_BOT_ON_ORACLE=1` — bot Oracle'da ishlasa, Actions'dagi bot to'xtaydi.

## Bot Oracle serverda (tavsiya: ovoz darhol qabul qilinadi)
```bash
git clone https://github.com/abduquddus1990/geoilm ~/geoilm && pip install requests
sudo tee /etc/systemd/system/geoilm-uzun-bot.service <<'S'
[Unit]
Description=Geoilm uzun video boti
After=network-online.target
[Service]
User=ubuntu
WorkingDirectory=/home/ubuntu/geoilm
Environment=GEOILM_BOT_TOKEN=... TG_ADMIN_CHAT_ID=... GH_TOKEN=github_pat_... GITHUB_REPOSITORY=abduquddus1990/geoilm
ExecStart=/usr/bin/python3 uzun/tools/bot.py --loop
Restart=always
[Install]
WantedBy=multi-user.target
S
sudo systemctl enable --now geoilm-uzun-bot
```
`GH_TOKEN` — fine-grained PAT, faqat geoilm repo, **Actions: Read and write**. Keyin repo Variables'da `UZUN_BOT_ON_ORACLE=1`.

## Qo'lda
- Sinov (Edge TTS ovozi bilan, YouTube'siz): Actions → *Uzun video — montaj* → series, mode=`test`
- Lokal: `python uzun/engine/build.py <seriya> ovoz.m4a` · jadval: `python uzun/engine/schedule.py`
- Bitta xarita kadri: `python uzun/engine/mapviz.py '{"mode":"routes"}' 6 1920 1080 out.mp4`

## ep.json qisqacha
`sections[]`: `text` (diktor matni), `tone` (ohang — botdagi matnda ko'rinadi), `chapter`, `question` (ekranda katta savol),
`callouts[]` (`text`, `word` — shu so'z aytilganda chiqadi, `sub`), `cta` (subscribe/comment/end), `star` (Shorts uchun mustaqil bo'lim),
`shots[]`: `{"t":"stock","q":"inglizcha qidiruv"}` · `{"t":"map","mode":"zoom|canal|routes",...}` · `{"t":"chart",...}` · `{"t":"end"}`.
`shorts[]`: `sections` (uzun videodagi bo'limlar), `hook`, `title`. `next` — keyingi qism nomi (yakuniy kartochka).

## Egasi bilan kelishilgan qoidalar (2026-12-20)
- Ovoz (2026-12-26): egasi studiyada O'ZI o'qiydi, bo'limma-bo'lim WAV. ElevenLabs geoilm uchun ishlatilmaydi. Matnlar: `episodes/*/diktor.txt` → PDF: `uzun/tools/diktor_pdf.py`.
- Diktor matni botga yuborilmaydi (`GEOILM_VOICE_BY_USER=1` bo'lsagina qaytadi).
- Har bir ssenariy ishlab chiqarishdan OLDIN Claude chatida egasi bilan maslahatlashib tasdiqlanadi.
- Tayyor video avval @geoilmbot ga yuboriladi (1080p havola + ko'rik nusxa + nom, tavsif, izoh); egasi ko'rib, YouTube'ga qo'lda yuklaydi (2026-12-21).
