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
