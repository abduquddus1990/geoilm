# Marshrut videolari (kod bilan, tokensiz render)

`python make.py okean` — bitta buyruq bilan tayyor MP4 (1080×1920, 30 fps, musiqa va tovushlar bilan). GPU kerak emas.

| Joy | Nima |
|---|---|
| `episodes/<nom>.js` | video ma'lumoti: matn, marshrut, yorliqlar, kamera, 3D sahnalar vaqti |
| `episodes/<nom>.audio.json` | qaysi tovush qaysi soniyada |
| `scenes/*.js` | tayyor 3D sahnalar: `sergeli`, `saraxs`, `port` |
| `lib/globe.js` | globus + yorqin xarita, marshrut chizig'i, kamera |
| `lib/kit3d.js` | konteyner, vagon, lokomotiv, kranlar, richtraktor, kema, dengiz, tog', bino |
| `lib/hud.js` | subtitr, km/kun/chegara hisoblagichi, bannerlar |
| `audio/` | musiqa va tovushlar (hammasi kod bilan yasalgan) |
| `tools/` | xarita teksturalarini qayta yasash |

Sinov kadrlari: `python render.py stills okean 1,25,41,60` → `st/`.
Bitta sahna: `python render.py stills "_sahna&s=port" 2,5 st`.

GitHub Actions: **Marshrut video** workflow'i (epizod nomi bilan qo'lda ishga tushadi). Natija artifact bo'lib chiqadi, `botga` belgilansa admin chatiga ham boradi. YouTube'ga avtomatik yuklanmaydi.

Qoidalar: ssenariy ishlab chiqarishdan oldin egasi bilan kelishiladi · faktlar ikki manbada tekshiriladi · taqqoslanayotgan masofalar bir xil narsani o'lchashi yoki farqi ekranda yozilishi shart.

Manbalar: three.js (MIT), NASA Blue Marble va Natural Earth (public domain), Montserrat (OFL).

## v4: ovoz va kino effektlari
- Ovoz: `episodes/<nom>.matn.json` (ovoz ID va matn) push qilinsa, `marshrut-ovoz.yml` ElevenLabs'da o'qitib `audio/voice/` ga saqlaydi. Matn o'zgarmasa kredit ketmaydi.
- `python audio/tez.py <nom> --saqla`: ovozni tayyorlaydi (--saqla: tabiiy pauzalar kesilmaydi). Keyin `python audio/warp.py <nom>`: tasvir vaqtini ovozga bog'laydi (`audio.json` dagi `anchors`).
- `lib/fx.js`: kun vaqti (`day`, `morning`, `dusk`, `night`), bloom, kino rang, nur konusi, yomg'ir, ho'l yer aksi, tezlik xiraligi. Sahnada: `makeWorld({tod:'night'})`.
- Bulutda sinov renderi: `marshrut/RENDER` faylini o'zgartirib push qiling yoki Actions'dan qo'lda ishga tushiring.
