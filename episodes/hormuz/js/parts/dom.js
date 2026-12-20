
// Bob kartalari
const chapCards = CHAP.map((c, i) => el(`<div class="n">${String(i + 1).padStart(2, '0')} / ${NS}</div><div class="t shadow">${c}</div><div class="ln"></div>`, 'chapcard'));
function photo(src, cap, w, h) { return el(`<div class="im" style="width:${w}px;height:${h}px"><img src="${src}"></div><div class="cap">${cap}</div>`, 'photo'); }
function full(src) { return el(`<img src="${src}"><div class="shade"></div>`, 'full'); }
const lower = (k, t, style = '') => el(`${k ? `<div class="k">${k}</div>` : ''}<div class="t shadow">${t}</div>`, 'lower', style);
const card = (k, t, s) => el(`<div class="k">${k}</div><div class="t shadow">${t}</div>${s ? `<div class="s shadow">${s}</div>` : ''}`, 'card');
const yearEl = el('', 'year shadow');
const credit = el('', '', 'right:64px;top:48px;font:400 14px Inter;color:rgba(255,255,255,.6);letter-spacing:.04em;text-align:right');
const A = s => `<span style="color:var(--amber)">${s}</span>`;

// 1
const s1stat = el(`<div class="v shadow">1<small style="font-size:.6em;color:var(--ink);margin:0 .12em">/</small>5</div><div class="l">dunyo isteʼmol qiladigan neftning</div>`, 'stat');
const ocF = el('Fors koʻrfazi', 'ocean shadow'), ocU = el('Ummon koʻrfazi', 'ocean shadow'), ocH = el('Hind okeani', 'ocean shadow');
const m40 = el('≈ 40 km', 'measure shadow'), m3 = el('≈ 3 km', 'measure shadow');
const title = el(`<div class="k">GEOILM · HUJJATLI · 1-QISM</div><div class="m shadow">HORMUZ<br>BOʻGʻOZI</div><div class="s shadow">dunyo energetikasining tor eshigi</div>`, 'title');
const t1a = lower('', `Nomi — ${A('qadimgi xudodan')}`), t1b = lower('', `Tarixi — ${A('Iskandar Zulqarnayndan')}`), t1c = lower('', `Oroli — ${A('yeyiladigan qizil tuproq')}`);

// 2
const ety = el(`<div class="w">AHURA MAZDA<small>qadimgi fors · bosh xudo</small></div><div class="ar">→</div><div class="w">OHRMAZD<small>oʻrta fors tili</small></div><div class="ar">→</div><div class="w">HORMOZ<small>bugungi shakl</small></div>`, 'ety');
const sasan = lower('Sosoniy shohlari', `${A('Hormizd I – IV')} — xudo nomini olgan`);
const theory2 = card('2-nazariya', 'Xurmo daraxti', 'mahalliy soʻz — sohilning asosiy boyligi');
const pMinab2 = mkPin('MINOB', 'xurmo vohalari', '', '#E9A23B');
const noAns = card('javob', 'Aniq javob<br>hali yoʻq', 'olimlar bahslashmoqda');

// 3
const pIran = mkPin('ERON', '', 'big', '#E9A23B'), pMus = mkPin('MUSANDAM', 'Ummon', 'big', '#4FD18B'), pUAE = mkPin('BAA', '', '', '#5CC8EC');
const low3a = lower('eksklav', `Ummonning qolgan qismidan ${A('BAA hududi')} bilan ajralgan`);
const fullMus = full('assets/img/musandam.jpg');
const low3b = lower('Musandam', `«Arabistonning ${A('Norvegiyasi')}»`);
const pIn = mkPin('KIRISH', 'Fors koʻrfaziga', 'left', '#5CC8EC'), pOut = mkPin('CHIQISH', 'okeanga', '', '#E9A23B');
const m3b = el('xavfsizlik zonasi ≈ 3 km', 'measure shadow');

// 4
const s4 = el(`<div class="v shadow"><span class="n">0</span><small>mln</small></div><div class="l">barrel neft · har kuni · 2024</div><div class="src">Manba: AQSh Energetika axborot boshqarmasi (EIA)</div>`, 'stat');
const s4b = el(`<div class="v shadow" style="font-size:96px">≈ 1/5</div><div class="l">dunyo isteʼmolining</div>`, 'stat', V ? 'top:620px' : 'top:540px');
const s4c = el(`<div class="v shadow" style="color:#A6E6FF">1<small style="font-size:.6em;color:var(--ink);margin:0 .12em">/</small>5</div><div class="l">suyultirilgan gaz savdosining</div><div class="src">asosan Qatardan</div>`, 'stat');
const pSAU = mkPin('SAUDIYA ARABISTONI', '', '', '#E9A23B'), pIRQ = mkPin('IROQ', '', '', '#E9A23B'), pKWT = mkPin('QUVAYT', '', 'left', '#E9A23B'), pARE = mkPin('BAA', '', '', '#E9A23B'), pIRN = mkPin('ERON', '', '', '#E9A23B');
const pQAT = mkPin('QATAR', 'suyultirilgan gaz', 'left', '#5CC8EC');
const pCN = mkPin('XITOY', '', '', '#E9A23B'), pIN = mkPin('HINDISTON', '', 'left', '#E9A23B'), pJP = mkPin('YAPONIYA', '', '', '#E9A23B'), pKR = mkPin('JANUBIY KOREYA', '', 'left', '#E9A23B');
function donut(val, label, sub, color) {
  const r = 92, c = 2 * Math.PI * r;
  return el(`<svg width="230" height="230" viewBox="0 0 230 230"><circle cx="115" cy="115" r="${r}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="16"/>
    <circle class="arc" cx="115" cy="115" r="${r}" fill="none" stroke="${color}" stroke-width="16" stroke-linecap="round" stroke-dasharray="0 ${c}" transform="rotate(-90 115 115)" style="filter:drop-shadow(0 0 10px ${color})"/></svg>
    <div style="position:absolute;left:0;top:0;width:230px;height:230px;display:flex;align-items:center;justify-content:center;font:700 58px Lora" class="shadow">${val}</div>
    <div style="font:600 24px Inter;letter-spacing:.18em;margin-top:14px">${label}</div><div style="font:400 19px Inter;color:var(--dim);margin-top:6px;max-width:320px;line-height:1.35">${sub}</div>`, '', '');
}
const dAsia = donut('80%+', 'OSIYOGA', 'Hormuzdan oʻtadigan neft va gazning', '#E9A23B');
const low4 = lower('', `Hormuz — ${A('Osiyo energetikasining')} asosiy eshigi`);

// 5
const cNearx = card('eng qadimgi yozuv', 'Nearx', 'Iskandar Zulqarnaynning dengiz qoʻmondoni');
const pIndus = mkPin('HIND DARYOSI', '', '', '#F3E2BE'), pHarm = mkPin('HARMOZEYA', 'Nearx yozuvi', 'big', '#F3E2BE');
const pOld = mkPin('ESKI HORMUZ', 'quruqlikda · Minob yaqini', '', '#F3E2BE'), pIsl = mkPin('HORMUZ OROLI', 'yangi shahar', 'left big', '#F3E2BE');
const pTrI = mkPin('HIND', 'savdogarlari', 'left', '#F3E2BE'), pTrA = mkPin('ARAB', 'savdogarlari', 'left', '#F3E2BE'), pTrF = mkPin('FORS', 'savdogarlari', '', '#F3E2BE');
const pPolo = mkPin('MARKO POLO', '1272 · 1293', '', '#F3E2BE'), pZheng = mkPin('CHJEN XE FLOTI', 'Xitoy · 1414', '', '#F3E2BE');
const phOrmus = photo('assets/img/ormus.jpg', 'Ormus · Braun va Hogenberg gravyurasi, 1572', 620, 560);
const quote = el(`<div class="q shadow">«Agar dunyo uzuk boʻlsa,<br><em>Hormuz uning koʻzidir</em>»</div><div class="by">qadimiy maqol</div>`, 'quote');

// 6
const phAlb = photo('assets/img/albuquerque.jpg', 'Afonsu di Albukerki · portugal admirali', 420, 560);
const fullFort = full('assets/img/fort.jpg');
const low6a = lower('Hormuz oroli', `Portugal qalʼasi xarobalari — ${A('bugun ham turibdi')}`);
const low6b = lower('qariyb bir asr', `Boʻgʻozdagi savdo ${A('portugallar nazoratida')}`);
const pFort = mkPin('PORTUGAL QALʼASI', '1507–1622', 'left big', '#F3E2BE');
const phShah = photo('assets/img/shah_abbas.jpg', 'Shoh Abbos I · Bishandas, ~1617', 420, 560);
const pGam = mkPin('GAMRUN', 'port', '', '#F3E2BE');
const cBandar = card('nom tarixi', 'Bandar Abbos', '«bandar» — port · «Abbos» — shoh nomi');

// 7
const low7a = lower('Hormuz oroli', `${A('rang-barang')} tuprogʻi bilan mashhur`);
const low7b = lower('', `qadimiy ${A('tuz qatlami')} ustida`);
const chips = el(`<div class="c" style="background:#C8402F;color:#fff">QIZIL</div><div class="c" style="background:#E3B23C">SARIQ</div><div class="c" style="background:#EEEAE2">OQ</div><div class="c" style="background:#8E5BA8;color:#fff">BINAFSHA</div>`, 'chips');
const title7 = el(`<div class="k">HORMUZ OROLI</div><div class="m shadow">KAMALAK<br>OROLI</div>`, 'title');
const fullIsl = full('assets/img/hormuz_island.jpg');
const low7c = lower('qizil tuproq', `${A('ziravor')} sifatida ovqatga qoʻshiladi · undan ${A('boʻyoq')} tayyorlanadi`);
const low7d = lower('yomgʻirdan keyin', `qirgʻoqdagi suv ${A('qizil rangga')} boʻyaladi`);
const pQeshm = mkPin('QESHM OROLI', 'Fors koʻrfazidagi eng katta orol', 'big', '#E9A23B'), pBah = mkPin('BAHRAYN', '', 'left', '#5CC8EC');
const bars7 = el(`<div class="row"><div class="nm">QESHM OROLI <span>≈ 1 490 km²</span></div><div class="b"></div></div>
  <div class="row"><div class="nm">BAHRAYN DAVLATI <span>≈ 780 km²</span></div><div class="b" style="background:#5CC8EC;box-shadow:0 0 16px rgba(92,200,236,.6)"></div></div>`, 'bars shadow');

// 8
const q8 = el(`<div class="t shadow" style="font-size:66px">Hormuzni chetlab oʻtish mumkinmi?</div>`, 'lower');
const pEW = mkPin('SHARQ–GʻARB QUVURI', 'Saudiya Arabistoni', '', '#5CC8EC'), pYanbu = mkPin('YANBU', 'Qizil dengiz', 'left', '#5CC8EC');
const pFuj = mkPin('FUJAYRA', 'Hormuzdan tashqarida', '', '#4FD18B');
const bars8 = el(`<div class="row"><div class="nm">HORMUZ BOʻGʻOZI <span>≈ 20 mln barrel/kun</span></div><div class="b"></div></div>
  <div class="row"><div class="nm">QUVURLARDAGI BOʻSH QUVVAT <span>≈ 2,6 mln barrel/kun</span></div><div class="b" style="background:#5CC8EC;box-shadow:0 0 16px rgba(92,200,236,.6)"></div></div>
  <div style="font:400 15px Inter;color:rgba(244,236,223,.5);letter-spacing:.05em">Manba: EIA</div>`, 'bars shadow');
const stampQ = el('MUQOBIL YOʻL YOʻQ', 'stamp');
const pQAT8 = mkPin('QATAR GAZI', '', 'left', '#EF4B4B');

// 9
const low9a = lower('2026-yil', 'Boʻgʻoz orqali qatnov keskin kamaydi');
const low9b = lower('', `Kemalar ${A('kutishga')} yoki ${A('boshqa yoʻl')} izlashga majbur boʻldi`);
const low9c = lower('', `Neft va gaz narxi <span style="color:var(--red)">butun dunyoda oshdi ▲</span>`);
const low9d = lower('', `40 km'lik suv yoʻlagi — ${A('butun dunyo iqtisodiyotiga')} taʼsir qiladi`);
const CITIES = [[77.2, 28.6], [72.9, 19.1], [121.5, 31.2], [139.7, 35.7], [126.98, 37.57], [106.8, -6.2], [100.5, 13.75], [55.3, 25.2], [2.35, 48.85], [-0.1, 51.5], [13.4, 52.5], [69.24, 41.3]];
const priceEls = CITIES.map(() => el('<div style="font:800 30px Inter;color:#FF6B6B;text-shadow:0 0 14px rgba(255,80,80,.8)">▲</div>', 'pin'));

// 10
const low10a = lower('ming yillar davomida', `savdogarlar · ${A('shohlar')} · imperiyalar`);
const low10b = lower('', `nomi — ${A('Ahura Mazdadan')}`), low10c = lower('', `oroli — ${A('kamalak rangida')}`);
const low10d = lower('bugun ham', `dunyo energetikasining ${A('eng muhim nuqtasi')}`);
const next = el(`<div class="k">keyingi qismda</div><div class="t shadow">Malakka boʻgʻozi</div>`, 'cta');
const pMal = mkPin('MALAKKA', '', 'big', '#E9A23B');
const ctaEl = el(`<div class="t shadow" style="font-size:80px">Qaysi boʻgʻoz yoki kanal<br>haqida video koʻrmoqchisiz?</div><div class="q shadow">Fikringizni izohda yozing</div><div class="btn">OBUNA BOʻLING</div>`, 'cta');
const endCard = el(`<div style="font:800 96px Inter;letter-spacing:.4em;margin-left:.4em">GEO<span style="color:var(--amber)">ILM</span></div>
  <div style="font:400 italic 30px Lora;color:var(--dim);margin-top:14px">geografiya — dunyoni tushunish kaliti</div>
  <div style="font:400 14px/1.7 Inter;color:rgba(244,236,223,.45);margin:80px auto 0;max-width:1400px;letter-spacing:.03em">
  Sunʼiy yoʻldosh: Sentinel-2 cloudless 2016 © EOX IT Services (CC BY 4.0), Copernicus Sentinel maʼlumotlari · Yer teksturalari: Solar System Scope (CC BY 4.0)<br>
  Musiqa: «Lightless Dawn», «Desert City» — Kevin MacLeod, incompetech.com (CC BY 4.0)<br>
  Suratlar (Wikimedia Commons): Rijksmuseum (CC0) · GualdimG (CC BY-SA 4.0) · Bishandas (jamoat mulki) · ImanFakhri (CC BY-SA 4.0) · Eckhard Pecher (CC BY 2.5) · Davood Marzizadeh (CC BY 4.0)</div>`, 'cta');
const shortEnd = el(`<div class="k">toʻliq video</div><div class="t shadow" style="font-size:80px">GeoIlm kanalida</div><div class="btn">OBUNA BOʻLING</div>`, 'cta');

// Subtitrlar (Shorts) — bo'lim ichidagi vaqt
const CAPS = {
  1: [[0, 6.2, 'Dunyoda isteʼmol qilinadigan har besh barrel neftning bittasi bitta tor yoʻlakdan oʻtadi.'], [6.3, 9.5, 'Uning eng tor joyi 40 kilometrga ham yetmaydi,'],
    [10.1, 14.4, 'kemalar yuradigan yoʻl esa har bir yoʻnalishda bor-yoʻgʻi 3 kilometr.'], [15.1, 17.1, 'Bu — Hormuz boʻgʻozi.'], [17.5, 20.0, 'Uning nomi qadimgi xudo nomidan kelgan,'],
    [20.5, 23.3, 'tarixi Iskandar Zulqarnayndan boshlanadi,'], [23.8, 27.0, 'oroli esa yeyiladigan qizil tuprogʻi bilan mashhur.']],
  2: [[0, 2.5, '«Hormuz» nomi qayerdan kelgan?'], [2.8, 9.8, 'Eng keng tarqalgan nazariyaga koʻra, bu nom qadimgi forslarning bosh xudosi Ahura Mazda nomidan olingan.'],
    [10.3, 17.0, 'Oʻrta fors tilida u «Ohrmazd» deb talaffuz qilingan, keyinchalik «Hormoz» shakliga kirgan.'], [17.6, 21.0, 'Sosoniy shohlaridan bir nechtasi ham aynan shu nomni olgan.'],
    [21.7, 26.8, 'Boshqa nazariya nomni mahalliy soʻz bilan, xurmo daraxtining nomi bilan bogʻlaydi.'], [26.8, 31.3, 'Xurmo haqiqatan ham bu sohilning asosiy boyligi boʻlgan.'], [31.6, 34.4, 'Qaysi biri toʻgʻri — olimlar hali ham bahslashadi.']],
  5: [[0, 7.4, 'Bu sohil haqidagi eng qadimgi yozuvlardan biri Iskandar Zulqarnaynning dengiz qoʻmondoni Nearxga tegishli.'], [8.0, 17.2, 'Miloddan avvalgi 325-yilda u Hind daryosidan Fors koʻrfaziga suzib kelib, bu yerni «Harmozeya» deb yozib qoldirgan.'],
    [17.7, 23.7, 'Oʻrta asrlarda Hormuz shahri quruqlikda, hozirgi Minob shahri yaqinida joylashgan edi.'], [23.8, 31.3, 'Taxminan 1300-yilda shahar aholisi xavfsizroq joy izlab, yaqin atrofdagi kichik orolga koʻchib oʻtdi.'],
    [31.9, 34.2, 'Orol ham Hormuz deb atala boshladi.'], [34.8, 39.8, 'Tez orada u Hind okeanidagi eng boy savdo markazlaridan biriga aylandi.'], [40.1, 44.6, 'Bu yerga hind, fors, arab va xitoy savdogarlari kelardi.'],
    [45.2, 47.8, 'Marko Polo bu shaharga ikki marta kelgan,'], [48.3, 52.1, 'Xitoy admirali Chjen Xe kemalari ham shu yerga yetib kelgan.'], [52.6, 54.9, 'Oʻsha davrda shunday maqol paydo boʻlgan:'], [55.5, 59.3, '«Agar dunyo uzuk boʻlsa, Hormuz uning koʻzidir.»']],
  7: [[0, 5.2, 'Bugun Hormuz oroli boshqa narsasi bilan mashhur — rang-barang tuprogʻi bilan.'], [5.7, 8.5, 'Orol qadimiy tuz qatlami ustida joylashgan,'], [9.0, 14.6, 'shuning uchun uning qoyalari qizil, sariq, oq va binafsha rangda tovlanadi.'],
    [14.6, 17.4, 'Uni «Kamalak oroli» deb atashadi.'], [18.0, 23.9, 'Mahalliy aholi qizil tuproqni ziravor sifatida ovqatga qoʻshadi, undan boʻyoq ham tayyorlanadi.'],
    [24.5, 29.0, 'Yomgʻirdan keyin qirgʻoqqa oqib tushgan tuproq dengizni qizil rangga boʻyaydi.'], [29.7, 34.0, 'Yonidagi Qeshm oroli esa Fors koʻrfazidagi eng katta orol:'], [34.4, 37.6, 'u Bahrayn davlatidan qariyb ikki baravar katta.']],
};
