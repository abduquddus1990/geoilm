// Gamebozor reklamasi: oson bosqich tugab, keyingi daraja boshlanishidan oldin viktorinaga qo'shiladi.
// Sahifaning render(t) / DURATION / EVENTS ini o'raydi, shuning uchun index, globe, globe3d, player, path — hammasida bir xil ishlaydi.
// Sozlama: QUIZ.ad = {dur: soniya}. Matn va vaqtlar — pastdagi SCENES.
window.installAd = async function () {
  const Q = window.QUIZ, ev = window.EVENTS || [], cfg = Q.ad;
  if (!cfg) return false;
  const k = ev.findIndex((e, i) => i > 0 && ev[i - 1].level === 'oson' && e.level !== 'oson');
  if (k < 0) return false;                                  // oson bosqich yo'q (masalan, tuman) — reklama ham yo'q
  const T0 = ev[k].start, BASE = 7.8, AD = Math.max(BASE, cfg.dur || BASE), K = BASE / AD;  // ovoz uzunroq bo'lsa sahnalar cho'ziladi
  const next = String(ev[k].level).toUpperCase();
  const add = (w, u, r) => new FontFace('GB', `url(node_modules/@fontsource/montserrat/files/montserrat-${u}-${w}-normal.woff2)`, { weight: String(w), unicodeRange: r }).load().then(f => document.fonts.add(f));
  await Promise.all([700, 900].flatMap(w => [add(w, 'latin', 'U+0000-00FF,U+2000-206F,U+2122'), add(w, 'latin-ext', 'U+0100-02BA,U+02BD-02C5')]));
  const shot = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = 'ad/xazina.jpg'; });

  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99999;display:none'; document.body.appendChild(cv);
  const x = cv.getContext('2d');
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = v => { v = cl(v); return v * v * (3 - 2 * v); }, lerp = (a, b, q) => a + (b - a) * q;
  const back = v => { v = cl(v); const c = 1.9; return 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2); };
  const C = { coral: '#f26b5b', gold: '#ffc23d', cyan: '#22cdf0', green: '#4be08c', ink: '#121214', card: '#212128' };
  const rr = (X, Y, w, h, r, f, s, lw) => { x.beginPath(); x.roundRect(X, Y, w, h, r); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = lw || 3; x.stroke(); } };
  const txt = (s, X, Y, size, col, o = {}) => { x.font = `${o.w || 900} ${size}px GB`; x.textAlign = o.a || 'center'; x.textBaseline = 'alphabetic'; if (o.st) { x.lineJoin = 'round'; x.strokeStyle = o.st; x.lineWidth = o.lw || 14; x.strokeText(s, X, Y); } x.fillStyle = col; x.fillText(s, X, Y); };
  let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // [boshi, 1-qator, 2-qator (urg'u), rang] — foydalanuvchi bergan chorlov
  const SCENES = [[0, 'Gamebozorbotga', 'O‘TING!', C.gold], [1.75, 'Retro o‘yinlarni', 'O‘YNANG', C.coral], [4.0, 'O‘zingiz xohlagan o‘yinlarni', 'QURIB,', C.cyan], [6.05, 'bonuslarga', 'EGA BO‘LING!', C.gold]];

  // ---- telefon ekrani 500×940
  const PW = 500, PH = 900;
  // breakout: oldindan hisoblangan simulyatsiya (deterministik)
  const BW = 14, BH = 13, bw = PW / BW, SIM = [];
  { const br = []; for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) br.push(1);
    let balls = [{ x: 250, y: 560, a: -7, b: -17 }]; const cols = [];
    for (let f = 0; f < 60 * 2.6; f++) {
      if ([12, 30, 48].includes(f)) balls = balls.flatMap(b => [b, { ...b, a: b.a + 4 + rnd() * 3 }, { ...b, a: b.a - 4 - rnd() * 3 }]);
      for (const b of balls) { b.x += b.a; b.y += b.b; if (b.x < 10 || b.x > PW - 10) { b.a *= -1; b.x = cl(b.x, 10, PW - 10); } if (b.y < 88) { b.b = Math.abs(b.b); } if (b.y > 760) { b.b = -Math.abs(b.b); b.y = 760; }
        const i = Math.floor(b.x / bw), j = Math.floor((b.y - 110) / 26); if (j >= 0 && j < BH && i >= 0 && i < BW && br[j * BW + i]) { br[j * BW + i] = 0; b.h = (b.h || 0) + 1; if (b.h % 5 === 0) b.b *= -1; } }
      SIM.push({ b: balls.map(q => [q.x, q.y]), br: br.slice(), n: br.filter(q => !q).length }); } }
  const ROW = ['#f26b5b', '#ff8f4a', '#ffc23d', '#a7dd4b', '#4be08c', '#22cdf0', '#6f8cff', '#b06bff'];
  const icon = (n, X, Y) => { rr(X, Y, 84, 84, 20, ['#5b2a2a', '#5a2323', '#4b3a14', '#2c3138'][n]); x.save(); x.translate(X + 42, Y + 42);
    if (n === 0) { x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fill(); } if (n === 1) { x.fillStyle = C.coral; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(-8, -8, 6, 0, 7); x.fill(); }
    if (n === 2) { x.fillStyle = C.cyan; x.beginPath(); x.moveTo(-24, -8); x.lineTo(-12, -22); x.lineTo(12, -22); x.lineTo(24, -8); x.lineTo(0, 24); x.fill(); x.strokeStyle = '#fff8'; x.lineWidth = 3; x.beginPath(); x.moveTo(-24, -8); x.lineTo(24, -8); x.stroke(); }
    if (n === 3) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? '#e9e2d0' : '#6c5a45'; x.fillRect(-24 + a * 12, -24 + b * 12, 12, 12); } x.restore(); };
  function sCatalog(u) { x.fillStyle = C.ink; x.fillRect(0, 0, PW, PH); txt('O‘YINLAR', 32, 96, 30, '#9a9aa8', { a: 'left' });
    [['Ball ×3', 'G‘ishtlarni buzing', C.coral], ['Qizil To‘p', 'Retro platformer', C.coral], ['Samarqand Xazinasi', 'Toshlarni yig‘ing', C.gold], ['Shaxmat', 'Botga qarshi', C.cyan]].forEach(([a, b, c], i) => { const q = back((u - .35 - i * .1) / .35); if (q <= 0) return; const Y = 130 + i * 176, tap = i === 0 ? Math.max(0, 1 - Math.abs(u - 1.5) / .16) : 0;
      x.save(); x.translate((1 - q) * 300 + PW / 2, Y + 74); x.scale(1 - tap * .05, 1 - tap * .05); x.translate(-PW / 2, -74); rr(22, 0, PW - 44, 150, 28, tap > .2 ? '#3a2b2f' : C.card, '#34343e', 2); icon(i, 44, 33); txt(a, 150, 70, a.length > 12 ? 21 : 32, '#fff', { a: 'left' }); txt(b, 150, 108, 22, '#9a9aa8', { a: 'left', w: 700 }); x.fillStyle = c; x.beginPath(); x.arc(PW - 66, 75, 26, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(PW - 74, 62); x.lineTo(PW - 53, 75); x.lineTo(PW - 74, 88); x.fill(); x.restore(); });
    finger(PW - 70 + 120 * (1 - ss((u - .9) / .5)), 215 + 330 * (1 - ss((u - .9) / .5)), ss((u - .85) / .25), Math.max(0, 1 - Math.abs(u - 1.5) / .16)); }
  function finger(X, Y, o, tap) { if (o <= 0) return; x.save(); x.globalAlpha = o; if (tap > 0) { x.strokeStyle = '#fff'; x.lineWidth = 5; x.globalAlpha = o * tap; x.beginPath(); x.arc(X, Y, 30 + (1 - tap) * 40, 0, 7); x.stroke(); x.globalAlpha = o; } const s = 1 - tap * .12; x.translate(X, Y); x.scale(s, s); x.fillStyle = '#fff'; x.strokeStyle = '#121214'; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 74); x.lineTo(18, 58); x.lineTo(32, 88); x.lineTo(46, 81); x.lineTo(33, 52); x.lineTo(56, 50); x.closePath(); x.fill(); x.stroke(); x.restore(); }
  function sBreakout(u) { const f = SIM[Math.min(SIM.length - 1, Math.max(0, Math.floor(u * 60)))]; x.fillStyle = '#0d0d14'; x.fillRect(0, 0, PW, PH); txt(String(f.n * 120).replace(/\B(?=(\d{3})+$)/g, ' '), PW / 2, 74, 40, '#fff'); for (let i = 0; i < 3; i++) heart(PW - 100 + i * 30, 54);
    for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) if (f.br[j * BW + i]) { x.fillStyle = ROW[(j >> 1) % 8]; x.fillRect(i * bw + 1.5, 110 + j * 26 + 1.5, bw - 3, 23); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(i * bw + 1.5, 111.5 + j * 26, bw - 3, 5); }
    x.fillStyle = '#fff'; for (const [a, b] of f.b) x.fillRect(a - 8, b - 8, 16, 16); const px = f.b.reduce((m, q) => q[1] > m[1] ? q : m, [250, 0])[0]; rr(cl(px, 80, PW - 80) - 70, 776, 140, 18, 9, C.coral); if (f.b.length > 1) { const p = [[12, '×3'], [30, '×9'], [48, '×27']].filter(q => u * 60 >= q[0]).pop(), a = u * 60 - p[0]; if (a < 22) txt(p[1], PW / 2, 600 - a * 2, 100 + 30 * back(a / 8), C.gold, { st: '#0d0d14', lw: 18 }); } }
  const heart = (X, Y) => { x.fillStyle = C.coral; x.fillRect(X - 9, Y - 6, 8, 8); x.fillRect(X + 1, Y - 6, 8, 8); x.fillRect(X - 9, Y, 18, 6); x.fillRect(X - 5, Y + 6, 10, 5); };
  function sXazina(u) { const s = PH / 960 * 1.0, w = 540 * s; x.drawImage(shot, (PW - w) / 2 - 2, 0, w, PH); x.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { const a = i * 2.4, q = (u * 1.6 + i * .13) % 1; x.globalAlpha = (1 - q) * .9; const R = 20 + q * 230; x.fillRect(PW / 2 + Math.cos(a) * R - 5, 420 + Math.sin(a) * R - 5, 10, 10); } x.globalAlpha = 1; }
  // o'yin quruvchi: bloklar joyiga tushadi, keyin qahramon o'ynaydi
  const S = 50, LV = [[0, 13], [1, 13], [2, 13], [3, 13], [4, 13], [7, 13], [8, 13], [9, 13], [3, 12], [5, 10], [6, 10], [8, 8], [9, 8]];
  function sBuild(u) { x.fillStyle = '#182a4a'; x.fillRect(0, 0, PW, PH); x.fillStyle = '#21385f'; for (let i = 0; i < 6; i++) x.fillRect(i * 95 - 20, 520 - (i * 37 % 5) * 30, 70, 400);
    x.strokeStyle = 'rgba(255,255,255,.10)'; x.lineWidth = 2; if (u < 1.35) for (let i = 0; i <= 10; i++) { x.beginPath(); x.moveTo(i * S, 90); x.lineTo(i * S, 750); x.stroke(); x.beginPath(); x.moveTo(0, 100 + i * S * 1.3); x.lineTo(PW, 100 + i * S * 1.3); x.stroke(); }
    LV.forEach(([i, j], n) => { const q = cl((u - .12 - n * .065) / .2); if (q <= 0) return; const Y = j * S - (1 - q * q) * 260; x.fillStyle = j > 11 ? '#8a5a34' : '#c98a4b'; x.fillRect(i * S, Y, S, S); x.fillStyle = j > 11 ? '#4be08c' : '#f0b46c'; x.fillRect(i * S, Y, S, 13); x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 3; x.strokeRect(i * S + 1.5, Y + 1.5, S - 3, S - 3); });
    const go = u - 1.3, P = [[.6, 12], [2, 12], [3.3, 11], [5.5, 9], [8.5, 7]], hx = go <= 0 ? 0 : cl(go / .7) * 4, a = Math.min(3, Math.floor(hx)), fr = hx - a, X = lerp(P[a][0], P[a + 1][0], fr), Y = lerp(P[a][1], P[a + 1][1], fr) - Math.sin(fr * Math.PI) * 1.5;
    [[4.4, 10.4], [5.9, 8.7], [7.4, 7]].forEach(([i, j], n) => { if (cl((u - .6 - n * .08) / .15) <= 0 || (go > 0 && X > i)) return; const w = 15 * Math.abs(Math.cos(u * 6 + n)) + 4; x.fillStyle = C.gold; x.fillRect(i * S + 25 - w, j * S + 6, w * 2, 34); x.fillStyle = '#fff6'; x.fillRect(i * S + 25 - w * .4, j * S + 12, w * .5, 22); });
    if (u > .95) { const q = back((u - .95) / .25), hs = S * .92 * q; x.save(); x.translate(X * S + 25, Y * S + S); x.fillStyle = C.coral; x.fillRect(-hs / 2, -hs, hs, hs); x.fillStyle = '#fff'; x.fillRect(hs * .02, -hs * .75, hs * .15, hs * .25); x.fillRect(hs * .26, -hs * .75, hs * .15, hs * .25); x.restore(); }
    { x.fillStyle = '#e8ecef'; x.fillRect(9 * S + 22, 6 * S + 4, 6, S * 2 - 4); x.fillStyle = C.green; x.fillRect(9 * S - 14, 6 * S + 4, 36, 26); }
    rr(0, 0, PW, 90, 0, '#121214'); txt('Mening o‘yinim', 28, 58, 32, '#fff', { a: 'left' }); const pl = Math.max(0, 1 - Math.abs(u - 1.28) / .14); rr(PW - 132, 20 + pl * 3, 108, 52, 26, u > 1.28 ? C.green : C.coral); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(PW - 88, 32); x.lineTo(PW - 62, 46); x.lineTo(PW - 88, 60); x.fill();
    rr(0, 760, PW, 140, 0, '#121214'); [['#c98a4b', '#f0b46c'], ['#8a5a34', '#4be08c'], [C.gold, '#fff6'], [C.coral, '#fff']].forEach(([a, b], i) => { rr(28 + i * 114, 784, 100, 92, 18, '#26262e', Math.floor(u * 7) % 4 === i && u < 1.2 ? C.cyan : '#3a3a46', 4); x.fillStyle = a; x.fillRect(56 + i * 114, 808, 44, 44); x.fillStyle = b; x.fillRect(56 + i * 114, 808, 44, 11); });
    const m = LV[Math.min(LV.length - 1, Math.floor(cl((u - .12) / .85) * LV.length))], z = ss((u - 1.0) / .25); finger(lerp(m[0] * S + 25, PW - 78, z), lerp(m[1] * S + 20, 48, z), 1 - ss((u - 1.45) / .2), pl); }
  function sBonus(u) { const g = x.createRadialGradient(PW / 2, 470, 20, PW / 2, 470, 620); g.addColorStop(0, '#7a3cc0'); g.addColorStop(1, '#1b0f33'); x.fillStyle = g; x.fillRect(0, 0, PW, PH); x.save(); x.translate(PW / 2, 470); x.rotate(u * .5); x.fillStyle = 'rgba(255,214,110,.13)'; for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(-60, -700); x.lineTo(60, -700); x.fill(); } x.restore();
    const o = ss((u - .35) / .25), sh = u < .35 ? Math.sin(u * 60) * 7 : 0, p = back(u / .3); x.save(); x.translate(PW / 2 + sh, 560); x.scale(p, p); x.fillStyle = '#c8402f'; x.fillRect(-120, -60, 240, 180); x.fillStyle = C.gold; x.fillRect(-22, -60, 44, 180); x.save(); x.translate(0, -60 - o * 150); x.rotate(o * -.35); x.fillStyle = C.coral; x.fillRect(-138, -52, 276, 56); x.fillStyle = C.gold; x.fillRect(-22, -52, 44, 56); x.strokeStyle = C.gold; x.lineWidth = 16; x.beginPath(); x.ellipse(-36, -76, 34, 22, .5, 0, 7); x.stroke(); x.beginPath(); x.ellipse(36, -76, 34, 22, -.5, 0, 7); x.stroke(); x.restore(); x.restore();
    if (o > 0) { const q = back((u - .4) / .3); x.save(); x.translate(PW / 2, 470 - q * 150); x.scale(q, q); txt('BONUS', 0, 0, 104, C.gold, { st: '#3a1466', lw: 24 }); x.restore(); } }

  const conf = Array.from({ length: 70 }, () => [rnd() * 6.28, .5 + rnd(), rnd() * 8, [C.gold, C.coral, C.cyan, C.green, '#fff'][Math.floor(rnd() * 5)], 12 + rnd() * 14]);
  const stars = Array.from({ length: 60 }, () => [rnd() * 1080, rnd() * 1920, rnd() * 3 + 2, rnd()]);
  function draw(t) { // t: 0..BASE
    let n = 0; while (n < 3 && t >= SCENES[n + 1][0]) n++; const [a0, l1, l2, col] = SCENES[n], u = t - a0;
    x.save(); x.clearRect(0, 0, 1080, 1920);
    // piksel-parda bilan kirish va chiqish
    const inn = cl(t / .45), out = cl((t - (BASE - .4)) / .4); x.beginPath(); for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { const h = ((i * 7 + j * 13) % 9) / 9 * .45 + j / 16 * .5; if (inn > h && !(out > h)) x.rect(i * 120, j * 120, 121, 121); } x.clip();
    const g = x.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#2a1457'); g.addColorStop(.55, '#170b34'); g.addColorStop(1, '#0c0620'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
    for (const [X, Y, r, s] of stars) { x.fillStyle = `rgba(255,255,255,${.25 + .5 * Math.abs(Math.sin(t * 2 + s * 9))})`; x.fillRect(X, (Y + t * 60 * (s + .3)) % 1920, r * 2, r * 2); }
    // retro to'r (pol)
    x.strokeStyle = 'rgba(242,107,91,.5)'; x.lineWidth = 3; for (let i = -9; i <= 9; i++) { x.beginPath(); x.moveTo(540 + i * 60, 1230); x.lineTo(540 + i * 330, 1920); x.stroke(); } for (let i = 0; i < 9; i++) { const q = ((i + t * 1.6) % 9) / 9, Y = 1230 + 690 * q * q; x.beginPath(); x.moveTo(0, Y); x.lineTo(1080, Y); x.stroke(); }
    // telefon
    const p0 = 1 - Math.pow(1 - cl((t - .1) / .5), 3), pop = 1 + .035 * Math.max(0, 1 - u / .25), cy = 870 + (1 - p0) * 1300; x.save(); x.translate(540, cy); x.rotate(Math.sin(t * 1.4) * .022); x.scale(.95 * pop, .95 * pop); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 60; x.shadowOffsetY = 26; rr(-PW / 2 - 20, -PH / 2 - 20, PW + 40, PH + 40, 66, '#08080c'); x.shadowColor = 'transparent'; rr(-PW / 2 - 20, -PH / 2 - 20, PW + 40, PH + 40, 66, null, col, 6);
    x.beginPath(); x.roundRect(-PW / 2, -PH / 2, PW, PH, 48); x.clip(); x.translate(-PW / 2, -PH / 2); n === 0 ? sCatalog(u) : n === 1 ? (u < 1.45 ? sBreakout(u) : sXazina(u - 1.45)) : n === 2 ? sBuild(u) : sBonus(u);
    x.fillStyle = 'rgba(0,0,0,.10)'; for (let Y = 0; Y < PH; Y += 6) x.fillRect(0, Y, PW, 2); x.restore();
    if (n === 3 && u > .4) for (const [a, v, r, c, z] of conf) { const q = u - .4; x.save(); x.translate(540 + Math.cos(a) * v * 620 * q * (1.5 - q * .4), 870 + Math.sin(a) * v * 560 * q - 330 * q + 620 * q * q); x.rotate(r + q * 6); x.fillStyle = c; x.fillRect(-z / 2, -z / 2, z, z * .6); x.restore(); }
    // sarlavha
    const h = back(u / .3); x.save(); x.translate(540, 235); x.scale(.75 + .25 * h, .75 + .25 * h); x.globalAlpha = cl(u / .12); txt(l1, 0, -42, l1.length > 20 ? 60 : 78, '#fff', { st: '#12072b', lw: 18 }); x.fillStyle = '#12072b'; txt(l2, 7, 91, l2.length > 9 ? 120 : 136, C.coral === col ? '#7a2018' : '#5b3a00', { st: '#12072b', lw: 26 }); txt(l2, 0, 84, l2.length > 9 ? 120 : 136, col); x.restore();
    // bot manzili
    const b = back((t - .55) / .4), pu = 1 + .025 * Math.sin(t * 6); x.save(); x.translate(540, 1405 + (1 - b) * 600); x.scale(pu, pu); x.shadowColor = 'rgba(255,194,61,.45)'; x.shadowBlur = 40; rr(-400, -62, 800, 124, 62, C.gold); x.shadowColor = 'transparent'; txt('@gamebozorbot', 0, 25, 74, '#1a0d33'); x.restore();
    x.globalAlpha = cl((t - .75) / .25);txt('Telegram’da qidiring', 540, 1512, 38, '#fff', { w: 700, st: '#12072b', lw: 10 }); x.globalAlpha = 1;
    // keyingi daraja: tomoshabin ketib qolmasligi uchun
    const o = cl((t - .8) / .3); x.globalAlpha = o; rr(190, 1556, 700, 14, 7, 'rgba(255,255,255,.22)'); rr(190, 1556, Math.max(14, 700 * cl(t / BASE)), 14, 7, C.cyan); txt(`Keyingi daraja: ${next}`, 540, 1616, 34, C.cyan, { w: 700, st: '#12072b', lw: 10 }); x.globalAlpha = 1; x.restore(); }

  const orig = window.render; let held = '';
  window.render = function (t) {
    if (t < T0) { cv.style.display = 'none'; held = ''; return orig(t); }
    if (t < T0 + AD - 1e-6) { const s = (t - T0) * K, half = s < BASE / 2 ? 'a' : 'b'; if (held !== half) { orig(half === 'a' ? Math.max(0, T0 - 1 / 30) : T0); held = half; } cv.style.display = 'block'; return draw(s); }
    cv.style.display = 'none'; held = ''; return orig(t - AD); };
  window.EVENTS = ev.map((e, i) => i < k ? e : { ...e, start: e.start + AD, cd: e.cd + AD, rev: e.rev + AD });
  window.DURATION = window.DURATION + AD;
  window.AD = { t: T0, d: AD, cues: SCENES.map(s => s[0] / K), hits: [[1.5, 'tap'], [1.95, 'up'], [2.25, 'up'], [2.55, 'up'], [5.28, 'tap'], [6.42, 'win']].map(([a, b]) => [a / K, b]) };
  return true;
};
