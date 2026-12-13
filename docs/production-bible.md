# GeoIlm — video ishlab chiqarish qo'llanmasi (Claude uchun)
Har bir yangi epizoddan oldin shu faylni o'qi. Har bir epizoddan keyin "O'rganilganlar" bo'limini yangila.

## Standart (minimal sifat darajasi)
- Globus: Three.js + haqiqiy sun'iy yo'ldosh teksturalari (NASA Blue Marble, tungi chiroqlar, bulutlar — `three-globe` npm paketidagi example/img). Kun/tun chegarasi, atmosfera nuri, okean quyosh aksi, yulduzlar, bloom.
- Tekis d3 xarita — faqat diagramma/sxema uchun, asosiy kadr sifatida EMAS.
- Uslub: kinematografik, serif sarlavhalar (Lora), sans yozuvlar (Inter), pastki HUD: bob nomi + progress chizig'i + GEOILM.
- Formatlar: YouTube 16:9 1920×1080 (uzun video) + har bir ★ bo'limdan 9:16 1080×1920 qayta render (Shorts/Reels). Kesib olish emas — qayta render.
- Ovoz: ElevenLabs, har bir bo'lim alohida fayl. Sahnalar ovozdagi gap boshlanishiga moslanadi (pauza bo'yicha), −14 LUFS.

## Ish tartibi
1. Faktlarni tekshir (EIA, IEA, IMF PortWatch, rasmiy idoralar). Faol mojarolarda raqamlarni joylash kuni qayta tekshir; AIS-ko'rinadigan va jami o'tishlar farqini ayt.
2. Ssenariy: bo'limlarga bo'lingan, ★ bo'limlar mustaqil tushunarli.
3. Storyboard: 6–8 kadr skrinshot, foydalanuvchi bilan kelishiladi.
4. Ovoz kelgach — render, QA (kontakt varaq), yetkazish + tavsif/teglar/bo'limlar.

## Kadr kutubxonasi (qayta ishlatiladi)
kosmosdan globus · bo'g'ozga sho'ng'ish + o'lcham kallaut · kema oqimi zarrachalari · 3D tanker (stilizatsiya) · globus ustida 3D ustunlar · sepiya tarix + vaqt chizig'i · yaqinlashuvchi yo'llar + davlat konturi · tungi globus (shahar chiroqlari)

## O'rganilganlar
- 2026-11-20: Sandboxda Blender ishlaydi (`pip install bpy==5.3.0`, venv /home/claude/bpyenv). Cycles CPU: 960×540, 32 sample ≈ 25 s/kadr → 1080p ≈ 1,5–2 daq/kadr. Faqat qisqa 3–5 s "hero" kadrlar yoki harakatsiz kadr + kamera siljishi uchun. Fotorealizm uchun tayyor 3D model kerak (foydalanuvchi Sketchfab'dan CC litsenziyali modelni yuklab beradi; sandbox Sketchfab/Blender saytiga ulanolmaydi). Primitivlardan yasalgan kema o'yinchoqqa o'xshaydi.
- Ovoz dizayni: SFX'ni ElevenLabs Sound Effects'da aniq promptlar bilan yaratish + YouTube Audio Library musiqasi; men miks qilaman (ducking, EQ, −14 LUFS).
- 2026-11: Foydalanuvchi eng kuchli formatni birinchi bo'lib taklif qilishni kutadi — har doim maksimal variantni boshidan taklif qil, soddarog'ini muqobil sifatida.
- Hormuz: 1–2 kema/kun (faqat AIS) raqami chalg'itdi — har doim manba nimani sanashini yoz.
- Teksturalar file:// dan WebGL'ga yuklanmaydi — lokal http.server kerak.
- Bloom kuchli bo'lsa kichik nuqtalar bitta dog'ga qo'shilib ketadi — zarrachalarni kichik va xira qil.
- 3D tanker fotorealistik emas (Blender darajasi yo'q) — uzoqdan, kechqurun, qisqa ko'rsat.
- 2026-11-20 (Claude Code, lokal): Foydalanuvchi kompyuteri — Surface, i5-1035G1, Intel UHD (diskret GPU yo'q), 16 GB RAM. Blender'ni bu yerga o'rnatish/Blender MCP render tezligini oshirmaydi (Cycles CPU, sandboxdan ham sekinroq bo'lishi mumkin) — og'ir render sandboxda qolsin. Lokal Claude Code'ning ustunligi — internet bor: NASA/Wikimedia/Pexels/Poly Haven (CC0 HDRI, teksturalar) to'g'ridan-to'g'ri yuklanadi, `three-globe` teksturalari npm orqali olinadi.
- Ommaviy kanal uchun model litsenziyasi: CC0 yoki CC-BY (muallifni tavsifda ko'rsatish). CC-BY-NC/ND modellar ishlatilmaydi (monetizatsiya = tijorat). Poly Haven modellar/HDRI — CC0, birinchi navbatda shu yerdan.
- Hormuz epizodi: 9:16, 106 s (`Downloads/hormuz_uz.mp4`, ovoz `Hormuz.m4a`). Uzun 16:9 versiya hali yo'q.
- 2026-11-20 Malakka epizodi (Claude Code, lokal) — ish quvuri `episodes/malakka/`:
  - Headless Chromium'da GPU ishlaydi: `--use-angle=d3d11 --use-gl=angle` (Intel UHD). 1080p + bloom ≈ 5 kadr/s → 3,6 daqiqalik video ≈ 22 daqiqa.
  - Teksturalar: Solar System Scope 8K (day/night/clouds/specular, CC BY 4.0). Yaqin kadrlar: EOX Sentinel-2 cloudless **2016** plitkalari (`s2cloudless_3857`, CC BY 4.0; 2018+ versiyalari NC — ishlatma). `tools/tiles.py` bilan ekvidistant mozaika (z8 hudud, z10 bo'g'oz, z13 port).
  - Sentinel'ning past zoom'idagi okeanida dumaloq dog'lar bor → patch faqat quruqlikda (Natural Earth 10m maskasi), okean NASA teksturasidan, rangi Sentinel'ga moslangan (×0.62,0.70,0.42 linear).
  - Yorliqlar (DOM) uchun `camera.updateMatrixWorld()` ni proyeksiyadan oldin chaqir, aks holda 1 kadr kechikadi. Yorliq radiusi yer sathida (1.00002) bo'lsin — qiya kamerada 1.001 sezilarli siljiydi.
  - Davlatni yoritish rangini faqat amt>0 bo'lganda o'zgartir (aks holda keyingi bo'lim rangni bosib ketadi). Yoritishda qoraytirma — mayda orollar atrofida qora halqa paydo bo'ladi.
  - Wikimedia upload serveri ko'p so'rovda 429 beradi — fayllar orasida 60 s kut.
  - Pexels/Pixabay avtomatik yuklashni bloklaydi (403). NASA images API va Commons ishlaydi.
  - Musiqa: Kevin MacLeod (incompetech, CC BY 4.0) to'g'ridan-to'g'ri yuklanadi. Treklarni RMS konverti bo'yicha tahlil qilib, kulminatsiyani xulosaga splays qil.
  - SFX: `tools/sfx.py` (numpy sintez, 13 ta) — ElevenLabs'siz ham yetarli. Miks: `tools/mix.py` (ducking −7/−19 dB, loudnorm −14 LUFS).
  - Ssenariy matnini Whisper (faster-whisper medium, uz) so'z vaqtlari bilan moslash — sahnalar gap boshiga aniq tushadi.
  - MUHIM: UnrealBloomPass oldidan NaN/Inf tozalovchi pass bo'lishi shart — aks holda ketma-ket renderda ba'zi kadrlar qora chiqadi (alohida still'da ko'rinmaydi!). Har bir renderdan keyin `tools/glitch.py` bilan qo'shni kadrlardan keskin farq qiluvchi kadrlarni tekshir. `tools/blankcheck.js` — brauzer ichida gl kanvas yorqinligi bo'yicha tez tekshiruv.
  - Render paytida GPU'ni boshqa ish bilan band qilma (ikkinchi brauzer, still'lar).

## Doimiy qoida (2026-11-20 dan)
- Har bir epizodda alohida bo'lim: **joy nomi qayerdan kelgan** (etimologiya). Bir nechta nazariya bo'lsa — "eng keng tarqalgan" va "boshqa nazariya" deb ajrat, afsonani fakt sifatida berma. Odatda ★ (Shorts) bo'lim bo'ladi.
- Faol mojaro epizodlari: raqamlarni joylash kuni qayta tekshir; AIS-ko'rinadigan va jami (eskortli, AIS'siz) o'tishlarni ajratib ayt; manba nomini ekranda ko'rsat.
