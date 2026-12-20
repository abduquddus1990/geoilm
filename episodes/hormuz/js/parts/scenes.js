
// Quyosh holati
const SUN = [
  { t: 0, lon: 95, lat: -6 }, { t: L(1, 6), lon: 62, lat: -12 }, { t: L(5, 30), lon: 64, lat: -12 },
  { t: L(6, 0), lon: 28, lat: -6 }, { t: L(6, 8), lon: 62, lat: -10 }, { t: L(9, 13), lon: 60, lat: -8 }, { t: L(9, 15.5), lon: 50, lat: 0 },
  { t: L(10, 0), lon: 62, lat: -10 }, { t: L(10, 20), lon: 82, lat: -8 }, { t: END, lon: 60, lat: 0 },
];
function sunAt(t) { let i = 0; while (i < SUN.length - 2 && t > SUN[i + 1].t) i++; const a = SUN[i], b = SUN[i + 1]; const p = ease(prog(t, a.t, b.t)); return ll2v(lerp(a.lon, b.lon, p), lerp(a.lat, b.lat, p)).normalize(); }

// Oqim vaqti (2026: qatnov sekinlashadi)
const SPEED = t => { if (t > L(9, 0) && t < L(9, 23)) return lerp(1, 0.07, prog(t, L(9, 0.5), L(9, 6.5))); return 1; };
const FT = [0]; const FT_DT = 1 / 60; for (let k = 1; k * FT_DT < END + 2; k++) FT.push(FT[k - 1] + SPEED(k * FT_DT) * FT_DT);
const flowT = t => FT[Math.min(FT.length - 1, Math.max(0, Math.round(t / FT_DT)))];

// ───────────────────────── Obyektlar ─────────────────────────
let LN = {}, FL = {}, COL = {}, outlines = {};
function buildObjects() {
  const lanePath = slerpPath(LANE, 1.00025, 0.02);
  FL.lane = new Flow([lanePath], { n: 220, color: 0xFFE7C2, size: 5.5, speed: 0.01, trail: 7, trailGap: 0.0005, spread: 0.0045, seed: 3, bidir: true });
  LN.narrow = makeLine([NARROW.a, NARROW.b], 0xE9A23B, 5, { r: 1.0003, step: 0.005 });
  LN.tssIn = makeLine(TSS_IN, 0x5CC8EC, 26, { r: 1.0002, step: 0.01 }); LN.tssOut = makeLine(TSS_OUT, 0xE9A23B, 26, { r: 1.0002, step: 0.01 });
  LN.tssC = makeLine(TSS_C, 0xffffff, 3, { r: 1.00022, step: 0.01, dashed: true, dash: 0.0012, gap: 0.0009 });
  FL.tssIn = new Flow([slerpPath(TSS_IN, 1.00026, 0.01)], { n: 26, color: 0xD8F4FF, size: 9, speed: 0.022, trail: 9, trailGap: 0.0005, seed: 21 });
  FL.tssOut = new Flow([slerpPath(TSS_OUT, 1.00026, 0.01)], { n: 26, color: 0xFFE2B0, size: 9, speed: 0.022, trail: 9, trailGap: 0.0005, seed: 23 });
  const ex = ['ex_basra', 'ex_kuwait', 'ex_kharg', 'ex_tanura', 'ex_uae'];
  for (const k of ex) LN[k] = makeLine(ROUTES[k], 0xE9A23B, 2.5, { step: 0.1 });
  FL.ex = new Flow(ex.map(k => LN[k].userData.path), { n: 60, color: 0xFFC46B, size: 7, speed: 0.06, trail: 9, trailGap: 0.0025, seed: 25 });
  LN.ex_laffan = makeLine(ROUTES.ex_laffan, 0x5CC8EC, 3, { step: 0.1 });
  FL.lng = new Flow([LN.ex_laffan.userData.path], { n: 18, color: 0xA6E6FF, size: 8, speed: 0.07, trail: 9, trailGap: 0.0025, seed: 27 });
  const asia = ['to_india', 'to_china', 'to_japan', 'to_korea'];
  for (const k of asia) LN[k] = makeLine(ROUTES[k], 0xE9A23B, 2.5);
  FL.asia = new Flow(asia.map(k => LN[k].userData.path), { n: 70, color: 0xFFC46B, size: 7, speed: 0.03, trail: 10, trailGap: 0.004, seed: 29 });
  LN.nearchus = makeLine(ROUTES.nearchus, 0xF3E2BE, 4, { step: 0.1 });
  FL.nearchus = new Flow([LN.nearchus.userData.path], { n: 5, color: 0xFFF1D0, size: 11, speed: 0.08, trail: 10, trailGap: 0.004, seed: 31 });
  LN.move1300 = makeLine(ROUTES.move1300, 0xF3E2BE, 5, { r: 1.0004, step: 0.005, dashed: true, dash: 0.0015, gap: 0.001 });
  for (const k of ['tr_india', 'tr_arab', 'tr_basra']) LN[k] = makeLine(ROUTES[k], 0xF3E2BE, 3, { step: 0.1 });
  FL.trade = new Flow(['tr_india', 'tr_arab', 'tr_basra'].map(k => LN[k].userData.path), { n: 24, color: 0xFFF1D0, size: 8, speed: 0.05, trail: 8, trailGap: 0.004, seed: 33 });
  LN.zhenghe = makeLine(ROUTES.zhenghe, 0xF3E2BE, 3.5);
  FL.zhenghe = new Flow([LN.zhenghe.userData.path], { n: 8, color: 0xFFF1D0, size: 10, speed: 0.04, trail: 10, trailGap: 0.004, seed: 35 });
  LN.portugal = makeLine(ROUTES.portugal, 0xF3E2BE, 3.5);
  FL.portugal = new Flow([LN.portugal.userData.path], { n: 6, color: 0xFFF1D0, size: 10, speed: 0.035, trail: 10, trailGap: 0.004, seed: 37 });
  LN.move1622 = makeLine(ROUTES.move1622, 0xF3E2BE, 5, { r: 1.0004, step: 0.005, dashed: true, dash: 0.0015, gap: 0.001 });
  LN.eastwest = makeLine(ROUTES.eastwest, 0x5CC8EC, 5, { step: 0.1 }); LN.adcop = makeLine(ROUTES.adcop, 0x4FD18B, 5, { step: 0.05 });
  FL.pipe = new Flow([LN.eastwest.userData.path, LN.adcop.userData.path], { n: 14, color: 0xE0F6FF, size: 8, speed: 0.1, trail: 8, trailGap: 0.003, seed: 39 });
  LN.toMal = makeLine(ROUTES.to_malacca, 0xE9A23B, 3.5);
  FL.toMal = new Flow([LN.toMal.userData.path], { n: 18, color: 0xFFC46B, size: 8, speed: 0.05, trail: 10, trailGap: 0.004, seed: 41 });
  // kutayotgan kemalar (Ummon ko'rfazi)
  FL.wait = new Flow([slerpPath([[57.4, 25.7], [57.9, 25.2], [58.4, 24.9]], 1.00025, 0.02)], { n: 60, color: 0xFFE7C2, size: 6, speed: 0.0004, trail: 2, trailGap: 0.00001, spread: 0.012, seed: 43, jitterSpeed: 1 });
  COL.h = column(P.strait, 0xE9A23B);
  const meshFor = code => topojson.mesh(topo, topo.objects.countries, (a, b) => (+a.id === ISO[code]) !== (b && +b.id === ISO[code]) || (a === b && +a.id === ISO[code]));
  for (const code of ['IRN', 'OMN', 'ARE', 'SAU', 'QAT', 'BHR']) {
    const ml = meshFor(code); const pos = [];
    for (const line of ml.coordinates) for (let i = 0; i < line.length - 1; i++) { const a = ll2v(...line[i], 1.0006), b = ll2v(...line[i + 1], 1.0006); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    outlines[code] = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(outlines[code]);
  }
  const all = topojson.mesh(topo, topo.objects.countries, (a, b) => a !== b); const pos = [];
  for (const line of all.coordinates) for (let i = 0; i < line.length - 1; i++) { const a = ll2v(...line[i], 1.0005), b = ll2v(...line[i + 1], 1.0005); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  outlines.all = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false }));
  scene.add(outlines.all);
}
function setHL(code, amt, color) { if (amt <= 0.001) return; const i = HL.indexOf(code); hlAmt[i] = Math.max(hlAmt[i], amt); if (color) hlColor[i].set(color); if (outlines[code]) outlines[code].material.opacity = Math.max(outlines[code].material.opacity, amt * 0.85); }

// Rasm effektlari (Ken Burns)
function kb(e, lt, a, b, x, y, fromS = 1.0, toS = 1.12, rot = -2) {
  const o = win(lt, a, b, 0.6, 0.6); if (o <= 0) return;
  e.style.display = 'block';
  show(e, o, `translate(${x}px, ${y + (1 - eo(prog(lt, a, a + 0.8))) * 30}px) rotate(${rot}deg)`);
  e.style.left = '0px'; e.style.top = '0px';
  const im = e.querySelector('img'); const s = lerp(fromS, toS, prog(lt, a, b));
  const box = e.querySelector('.im'); const bw = box.clientWidth, bh = box.clientHeight;
  const k = Math.max(bw / (im.naturalWidth || 1), bh / (im.naturalHeight || 1));
  im.style.width = (im.naturalWidth * k) + 'px'; im.style.transform = `translate(-50%,-50%) scale(${s})`;
}
function fullKB(e, lt, a, b, s0, s1, dx) {
  const o = win(lt, a, b, 0.9, 0.9); if (o <= 0) return 0; show(e, o, null);
  const im = e.querySelector('img'); const k = Math.max(W / (im.naturalWidth || 1), H / (im.naturalHeight || 1));
  im.style.width = (im.naturalWidth * k) + 'px'; const p = prog(lt, a, b);
  im.style.transform = `translate(calc(-50% + ${lerp(-dx, dx, p)}px), -50%) scale(${lerp(s0, s1, p)})`;
  return o;
}
const rise = (e, lt, a, b, fi = 0.5, fo = 0.5) => show(e, win(lt, a, b, fi, fo), `translateY(${(1 - eo(prog(lt, a, a + 0.8))) * 20}px)`);
function stampAt(e, ll, o, lt, a) { pin(e, ll, o); e.style.transform = `translate(-50%,-50%) rotate(-8deg) scale(${lerp(1.6, 1, eo(prog(lt, a, a + 0.4)))})`; }
function year(lt, list) { // [[a, b, matn, izoh]]
  for (const [a, b, y, s] of list) { const o = win(lt, a, b, 0.4, 0.5); if (o > 0) { yearEl.innerHTML = `${y}<small>${s}</small>`; show(yearEl, o, `translateY(${(1 - eo(prog(lt, a, a + 0.6))) * 18}px)`); return; } }
}
function measure(line, lab, lt, a, b, ll, txt) {
  if (lt < a || lt > b) return;
  const p = eo(prog(lt, a + 0.1, a + 1.4)); setLine(line, win(lt, a, b, 0.2, 0.7), p);
  pin(lab, ll, win(lt, a + 0.2, b, 0.3, 0.7)); lab.textContent = txt(p);
}

// ───────────────────────── Bitta kadr ─────────────────────────
let frameNo = 0;
function render(tt) {
  const t = tt + T0;
  frameNo = Math.round(tt * 30);
  const c = camAt(t); const h = applyCam(c);
  const sd = sunAt(t); globeU.sunDir.value.copy(sd); globeU.camPos.value.copy(camera.position);
  sun.position.copy(sd).multiplyScalar(45);
  globeU.po.value.set(1 - prog(h, 0.75, 1.25), 1 - prog(h, 0.30, 0.5), 1 - prog(h, 0.05, 0.085));
  cloudU.k.value = 0.55 * prog(h, 0.6, 1.6);
  atmoU.k.value = prog(h, 0.25, 0.9);
  globeU.hazeK.value = 0.35 + 0.65 * prog(h, 0.05, 0.6);
  starsMat.color.setScalar(0.42 * prog(h, 0.3, 1.2));
  globeU.dimA.value = 0; globeU.nightK.value = 1.7; globeU.dayK.value = 1; globeU.specK.value = 0.08 + 0.32 * prog(h, 0.8, 3.0);
  for (let i = 0; i < 12; i++) hlAmt[i] = 0;
  for (const k in outlines) if (k !== 'all') outlines[k].material.opacity = 0;
  outlines.all.material.opacity = 0.10 * prog(h, 0.04, 0.12);
  lines.forEach(l => { l.visible = false; l.material.opacity = 0; });
  for (const k in FL) { FL[k].obj.visible = false; FL[k].mat.uniforms.op.value = 0; }
  setColumn(COL.h, 0, 0);
  OV.querySelectorAll('.el').forEach(e => { e.style.opacity = 0; e.style.display = 'none'; });
  let sepia = 0, black = 0, expo = 1, sat = 1.06, tint = [1, 1, 1];
  const ft = flowT(t);
  const laneOp = [];   // bir nechta bo'limdan kelgan qiymatlarning eng kattasi

  // HUD
  let ci = 0; for (let i = 0; i < NS; i++) if (t >= SEC[i].t0 - 1.0) ci = i;
  if (SHORT) ci = SHORT - 1;
  hudChap.innerHTML = `<b>${String(ci + 1).padStart(2, '0')}</b>${CHAP[ci]}`;
  hud.style.opacity = (SHORT ? 0.9 : win(t, 1.2, END - 3.5, 1.0, 1.0)).toFixed(3);
  hudBar.style.width = (SHORT ? prog(tt, 0, DURATION) * 100 : prog(t, 0, END) * 100) + '%';
  corner.style.opacity = (SHORT ? 0.9 * (1 - win(t, L(1, 15.0), L(1, 17.8), .4, .6)) : win(t, L(1, 17.8), END - 6, 1, 1) * 0.85).toFixed(3);

  // Bob kartalari
  for (let i = 1; i < NS; i++) {
    const a = SEC[i].t0 - GAP[i] - 0.1, b = SEC[i].t0 + (i === 1 ? 2.6 : [7, 8].includes(i) ? 0.9 : 1.7), o = win(t, a, b, 0.45, 0.5);
    if (o > 0) { show(chapCards[i], o, `translateY(-50%) translateX(${(1 - eo(prog(t, a, a + 0.8))) * -40}px)`); chapCards[i].querySelector('.ln').style.width = (eo(prog(t, a + 0.2, a + 1.2)) * 260) + 'px'; }
  }

  // ═════════ 1. KIRISH ═════════
  {
    const lt = t - SEC[0].t0;
    show(s1stat, win(lt, 0.3, 6.6, 0.8, 0.6), `translateY(${(1 - eo(prog(lt, 0.3, 1.3))) * 20}px)`);
    laneOp.push(0.55 * win(lt, 4.5, 17.5, 1.5, 1.0));
    const ex = win(lt, 1.0, 6.8, 1.0, 1.0);
    for (const k of ['ex_basra', 'ex_kuwait', 'ex_kharg', 'ex_tanura', 'ex_uae']) setLine(LN[k], ex * 0.3, 1);
    FL.ex.update(ft, ex * 0.8);
    pin(ocF, [51.6, 27.4], win(lt, 5.4, 9.6, 0.5, 0.5)); pin(ocU, [58.9, 24.4], win(lt, 5.4, 9.6, 0.5, 0.5));
    measure(LN.narrow, m40, lt, 6.4, 10.2, [(NARROW.a[0] + NARROW.b[0]) / 2 + 0.05, (NARROW.a[1] + NARROW.b[1]) / 2], p => `≈ ${Math.round(p * 40)} km`);
    m40.style.marginLeft = '120px';
    const ts = win(lt, 10.0, 15.2, 0.6, 0.8), tp = eo(prog(lt, 10.1, 11.6));
    setLine(LN.tssIn, ts * 0.28, tp); setLine(LN.tssOut, ts * 0.28, tp); setLine(LN.tssC, ts * 0.8, tp);
    FL.tssIn.update(ft, ts); FL.tssOut.update(ft, ts);
    pin(m3, [56.17, 26.755], win(lt, 11.4, 15.0, 0.4, 0.6));
    const tpp = prog(lt, 15.1, 16.3);
    show(title, win(lt, 15.1, 17.6, 0.5, 0.5), `translateY(-50%) scale(${lerp(1.08, 1.0, eo(tpp)) + prog(lt, 16.3, 17.6) * 0.02})`);
    title.querySelector('.m').style.letterSpacing = lerp(0.24, 0.06, eo(tpp)) + 'em';
    rise(t1a, lt, 17.5, 20.3); rise(t1b, lt, 20.5, 23.5); rise(t1c, lt, 23.8, 27.6);
    setHL('IRN', 0.45 * win(lt, 17.6, 20.6, 0.6, 0.6), 0xE9A23B);
  }

  // ═════════ 2. NOMI ═════════
  {
    const lt = t - SEC[1].t0;
    sepia = Math.max(sepia, 0.5 * win(lt, -1.5, 33.5, 1.4, 1.4));
    const eo2 = win(lt, 2.7, 21.3, 0.6, 0.6);
    if (eo2 > 0) {
      show(ety, eo2, 'translateY(-50%)');
      const on = [5.4, 10.3, 14.6]; const ws = ety.querySelectorAll('.w'), ar = ety.querySelectorAll('.ar'); let last = -1;
      ws.forEach((w, i) => { const p = eo(prog(lt, on[i], on[i] + 0.6)); w.style.opacity = (0.12 + 0.88 * p).toFixed(3); if (lt >= on[i]) last = i; w.style.transform = `translateY(${(1 - p) * 14}px)`; });
      ws.forEach((w, i) => w.classList.toggle('hot', i === last));
      ar.forEach((a, i) => a.style.opacity = (0.12 + 0.88 * eo(prog(lt, on[i + 1] - 0.4, on[i + 1]))).toFixed(3));
      globeU.dayK.value = 1 - 0.45 * eo2;
    }
    rise(sasan, lt, 17.6, 21.3);
    setHL('IRN', 0.5 * win(lt, 0.5, 21.2, 1, 1), 0xE9A23B);
    show(theory2, win(lt, 21.7, 31.4, 0.6, 0.6), `translateY(-50%) translateX(${(1 - eo(prog(lt, 21.7, 22.5))) * -30}px)`);
    pin(pMinab2, P.minab, win(lt, 23.6, 31.4, 0.5, 0.6)); ringPulse(pMinab2, lt, 23.6, 1.8);
    show(noAns, win(lt, 31.6, 35.2, 0.4, 0.5), `translateY(-50%)`);
  }

  // ═════════ 3. GEOGRAFIYA ═════════
  {
    const lt = t - SEC[2].t0;
    pin(ocF, [51.6, 27.4], win(lt, 0.2, 7.0, 0.5, 0.5)); pin(ocU, [58.9, 24.4], win(lt, 1.8, 7.0, 0.5, 0.5)); pin(ocH, [62, 19.5], win(lt, 3.9, 7.0, 0.5, 0.5));
    const ir = win(lt, 7.2, 20.4, 0.6, 0.8);
    setHL('IRN', 0.7 * ir, 0xE9A23B); pin(pIran, [57.2, 28.4], ir);
    const mu = win(lt, 9.5, 20.4, 0.6, 0.8);
    setHL('OMN', 0.8 * mu, 0x4FD18B); pin(pMus, [56.25, 26.05], mu); ringPulse(pMus, lt, 9.5, 1.6);
    const ua = win(lt, 15.0, 20.4, 0.6, 0.8); setHL('ARE', 0.8 * ua, 0x5CC8EC); pin(pUAE, [55.4, 24.6], ua);
    rise(low3a, lt, 15.0, 20.3);
    const fo = fullKB(fullMus, lt, 20.6, 27.8, 1.04, 1.16, 30);
    rise(low3b, lt, 23.8, 27.5);
    if (fo > 0) { credit.textContent = 'Surat: Eckhard Pecher / Wikimedia Commons (CC BY 2.5)'; show(credit, fo); }
    measure(LN.narrow, m40, lt, 27.8, 32.0, [(NARROW.a[0] + NARROW.b[0]) / 2 + 0.05, (NARROW.a[1] + NARROW.b[1]) / 2], p => `≈ ${Math.round(p * 40)} km`);
    m40.style.marginLeft = '120px';
    const ts = win(lt, 31.8, 44.5, 0.6, 1.0), tp = eo(prog(lt, 31.9, 34.0));
    setLine(LN.tssIn, ts * 0.3, tp); setLine(LN.tssOut, ts * 0.3, tp);
    FL.tssIn.update(ft, ts * prog(lt, 33, 34)); FL.tssOut.update(ft, ts * prog(lt, 33, 34));
    pin(pIn, [56.12, 26.73], win(lt, 36.2, 44.3, 0.4, 1.0)); pin(pOut, [56.62, 26.5], win(lt, 37.2, 44.3, 0.4, 1.0));
    pin(m3, [56.95, 26.27], win(lt, 38.6, 44.3, 0.4, 1.0));
    setLine(LN.tssC, win(lt, 40.4, 44.3, 0.3, 1.0), eo(prog(lt, 40.5, 41.6)));
    pin(m3b, [56.3, 26.58], win(lt, 40.8, 44.3, 0.4, 1.0)); m3b.style.marginTop = '70px';
  }

  // ═════════ 4. RAQAMLAR ═════════
  {
    const lt = t - SEC[3].t0;
    const cp = eo(prog(lt, 0.4, 3.2));
    show(s4, win(lt, 0.3, 9.9, 0.5, 0.6)); s4.querySelector('.n').textContent = Math.round(cp * 20);
    show(s4b, win(lt, 6.7, 9.9, 0.5, 0.6), `translateY(${(1 - eo(prog(lt, 6.7, 7.4))) * 16}px)`);
    const co = win(lt, 0.4, 10.2, 0.5, 1.0); setColumn(COL.h, 0.2 * cp, co, 0.012);
    laneOp.push(0.7 * win(lt, -0.5, 26, 1, 1));
    const ex = [['ex_tanura', 'SAU', pSAU, [45, 24], 10.3], ['ex_basra', 'IRQ', pIRQ, [44, 32.5], 12.0], ['ex_kuwait', 'KWT', pKWT, [47.6, 29.4], 12.9], ['ex_uae', 'ARE', pARE, [54.3, 23.6], 13.6], ['ex_kharg', 'IRN', pIRN, [53, 31.5], 15.4]];
    const eo4 = win(lt, 10.0, 26.0, 0.6, 1.0);
    for (const [k, code, p, ll, a] of ex) { const pp = eo(prog(lt, a, a + 1.4)); setLine(LN[k], eo4 * 0.7 * (pp > 0 ? 1 : 0), pp); setHL(code, 0.6 * eo4 * prog(lt, a, a + 0.6), 0xE9A23B); pin(p, ll, eo4 * prog(lt, a, a + 0.5)); }
    FL.ex.update(ft, eo4 * prog(lt, 11, 12.5));
    const lg = win(lt, 19.4, 26.2, 0.5, 0.8);
    show(s4c, lg); setHL('QAT', 0.9 * lg, 0x5CC8EC); pin(pQAT, [51.2, 25.3], lg);
    setLine(LN.ex_laffan, lg, eo(prog(lt, 19.6, 21.2))); FL.lng.update(ft, lg * prog(lt, 20.5, 21.5));
    const as = win(lt, 26.1, 39.2, 0.6, 1.0), ap = eo(prog(lt, 26.2, 29.6));
    for (const k of ['to_india', 'to_china', 'to_japan', 'to_korea']) setLine(LN[k], as * 0.55 * (ap > 0 ? 1 : 0), ap);
    FL.asia.update(ft, as * prog(lt, 27.5, 29));
    const ac = win(lt, 29.6, 39.0, 0.6, 1.0);
    for (const [code, p, ll, d] of [['CHN', pCN, [108, 33], 0], ['IND', pIN, [78, 22], 0.4], ['JPN', pJP, [138.5, 37.2], 0.9], ['KOR', pKR, [127.8, 36.4], 1.4]]) { const o = ac * prog(lt, 29.6 + d, 30.1 + d); setHL(code, 0.7 * o, 0xE9A23B); pin(p, ll, o); }
    const dn = win(lt, 26.3, 34.4, 0.6, 0.6);
    show(dAsia, dn, `translate(${V ? 70 : 120}px, ${V ? 300 : 280}px)`); dAsia.style.left = '0'; dAsia.style.top = '0';
    const C = 2 * Math.PI * 92; dAsia.querySelector('.arc').setAttribute('stroke-dasharray', `${C * 0.84 * eo(prog(lt, 26.5, 28.4))} ${C}`);
    rise(low4, lt, 34.6, 39.0);
  }

  // ═════════ 5. QADIMGI HORMUZ ═════════
  {
    const lt = t - SEC[4].t0;
    sepia = Math.max(sepia, 0.9 * win(lt, -2.0, 60.2, 1.6, 1.2));
    show(cNearx, win(lt, 0.3, 7.7, 0.6, 0.6), `translateY(-50%) translateX(${(1 - eo(prog(lt, 0.3, 1.1))) * -30}px)`);
    year(lt, [[8.0, 17.4, 'mil. avv. 325', 'Nearx sayohati'], [23.8, 34.4, '≈ 1300', 'shahar orolga koʻchadi'], [45.2, 48.1, '1272 · 1293', 'Marko Polo'], [48.3, 52.4, '1414', 'Chjen Xe floti']]);
    const nr = win(lt, 10.4, 18.0, 0.5, 0.8);
    setLine(LN.nearchus, nr, eo(prog(lt, 10.9, 14.2))); FL.nearchus.update(ft, nr * prog(lt, 11.5, 12.5));
    pin(pIndus, P.indus, nr); pin(pHarm, [57.0, 26.95], win(lt, 14.1, 18.0, 0.5, 0.8)); ringPulse(pHarm, lt, 14.1, 1.8);
    pin(pOld, P.minab, win(lt, 17.8, 31.5, 0.6, 0.8)); ringPulse(pOld, lt, 17.8, 2.0);
    setLine(LN.move1300, win(lt, 26.0, 34.3, 0.3, 0.8), eo(prog(lt, 26.1, 28.7)));
    pin(pIsl, P.hormuzIsland, win(lt, 28.7, 36.4, 0.5, 0.8)); ringPulse(pIsl, lt, 28.7, 1.6);
    const tr = win(lt, 34.8, 45.4, 0.5, 1.0), tp = eo(prog(lt, 35.0, 37.5));
    for (const k of ['tr_india', 'tr_arab', 'tr_basra']) setLine(LN[k], tr * 0.85, tp);
    FL.trade.update(ft, tr * prog(lt, 36, 37));
    pin(pTrI, [73.5, 15.5], tr * prog(lt, 40.1, 40.6)); pin(pTrF, [50, 30.2], tr * prog(lt, 40.9, 41.4)); pin(pTrA, [47, 14.5], tr * prog(lt, 41.6, 42.1));
    pin(pPolo, P.hormuzIsland, win(lt, 45.2, 48.2, 0.4, 0.6));
    const zh = win(lt, 48.3, 52.8, 0.4, 0.8); setLine(LN.zhenghe, zh, eo(prog(lt, 48.4, 51.0))); FL.zhenghe.update(ft, zh * prog(lt, 49.5, 50.5));
    pin(pZheng, [113.5, 20], zh);
    const qo = win(lt, 52.6, 60.0, 0.6, 0.8);
    if (qo > 0) { if (V) kb(phOrmus, lt, 52.6, 60.0, 230, 300, 1, 1.12, -2); else kb(phOrmus, lt, 52.6, 60.0, 150, 200, 1, 1.12, -2); globeU.dayK.value = 1 - 0.5 * qo; }
    show(quote, win(lt, 55.3, 60.0, 0.6, 0.8), `translateX(${(1 - eo(prog(lt, 55.3, 56.3))) * 30}px)`);
  }

  // ═════════ 6. PORTUGALLAR VA SHOH ABBOS ═════════
  {
    const lt = t - SEC[5].t0;
    sepia = Math.max(sepia, 0.75 * win(lt, -1.0, 43.4, 1.0, 1.4));
    year(lt, [[0.2, 6.6, '1507', 'Afonsu di Albukerki'], [6.6, 17.4, '1515', 'portugallar orolni egallaydi'], [17.6, 22.8, '≈ 100 yil', 'portugal nazorati'], [23.5, 29.6, '1622', 'Shoh Abbos I']]);
    const pr = win(lt, 0.0, 7.4, 0.5, 0.8); setLine(LN.portugal, pr, eo(prog(lt, 0.2, 5.6))); FL.portugal.update(ft, pr * prog(lt, 2, 3));
    kb(phAlb, lt, 1.4, 7.0, V ? 330 : 1340, V ? 900 : 180, 1, 1.12, 2);
    const ff = fullKB(fullFort, lt, 11.2, 17.6, 1.04, 1.16, -30); rise(low6a, lt, 11.6, 17.3);
    if (ff > 0) { credit.textContent = 'Surat: ImanFakhri / Wikimedia Commons (CC BY-SA 4.0)'; show(credit, ff); }
    pin(pFort, [56.463, 27.093], win(lt, 7.2, 23.0, 0.6, 0.8) * (1 - ff));
    rise(low6b, lt, 17.6, 22.8);
    kb(phShah, lt, 23.5, 29.7, V ? 330 : 140, V ? 900 : 160, 1, 1.12, -2);
    setLine(LN.move1622, win(lt, 29.3, 43.3, 0.3, 0.8), eo(prog(lt, 29.4, 31.2)));
    const gam = win(lt, 30.0, 43.3, 0.5, 0.8); pin(pGam, P.bandarAbbas, gam); ringPulse(pGam, lt, 30, 1.8);
    if (lt > 35.2) { pGam.querySelector('.lab').innerHTML = 'BANDAR ABBOS<small>avval — Gamrun</small>'; pGam.classList.add('big'); } else { pGam.querySelector('.lab').innerHTML = 'GAMRUN<small>port</small>'; pGam.classList.remove('big'); }
    show(cBandar, win(lt, 35.6, 43.3, 0.6, 0.8), `translateY(-50%) translateX(${(1 - eo(prog(lt, 35.6, 36.4))) * -30}px)`);
  }

  // ═════════ 7. KAMALAK OROLI ═════════
  {
    const lt = t - SEC[6].t0;
    rise(low7a, lt, 0.3, 5.5); rise(low7b, lt, 5.7, 8.7);
    const ch = win(lt, 8.9, 14.8, 0.3, 0.5);
    if (ch > 0) { show(chips, ch); const on = [9.0, 11.2, 12.2, 12.7]; chips.querySelectorAll('.c').forEach((c, i) => { const p = eo(prog(lt, on[i], on[i] + 0.35)); c.style.opacity = p; c.style.transform = `translateY(${(1 - p) * 18}px) scale(${lerp(0.9, 1, p)})`; }); }
    if (lt > 8.5 && lt < 15) sat = lerp(1.06, 1.35, win(lt, 8.8, 14.8, 0.8, 0.6));
    const tp = prog(lt, 14.6, 15.8);
    show(title7, win(lt, 14.6, 17.7, 0.5, 0.5), `translateY(-50%) scale(${lerp(1.08, 1.0, eo(tp))})`);
    const fi = fullKB(fullIsl, lt, 17.7, 29.5, 1.03, 1.14, 25);
    rise(low7c, lt, 18.0, 24.2); rise(low7d, lt, 24.5, 29.3);
    if (fi > 0) { credit.textContent = 'Surat: Davood Marzizadeh / Wikimedia Commons (CC BY 4.0)'; show(credit, fi); }
    const qe = win(lt, 29.7, 38.3, 0.6, 0.8);
    pin(pQeshm, [55.85, 26.82], qe); ringPulse(pQeshm, lt, 29.7, 1.8);
    const bh = win(lt, 34.2, 38.3, 0.5, 0.8); setHL('BHR', bh, 0x5CC8EC); pin(pBah, [50.55, 26.05], bh);
    show(bars7, win(lt, 33.8, 38.4, 0.5, 0.8));
    const bw = V ? 900 : 860, b = bars7.querySelectorAll('.b');
    b[0].style.width = (bw * eo(prog(lt, 34.0, 35.2))) + 'px'; b[1].style.width = (bw * 780 / 1490 * eo(prog(lt, 34.8, 35.8))) + 'px';
  }

  // ═════════ 8. AYLANIB O'TISH ═════════
  {
    const lt = t - SEC[7].t0;
    show(q8, win(lt, 0.0, 2.6, 0.3, 0.4));
    laneOp.push(0.5 * win(lt, -0.5, 16, 1, 1));
    const ew = win(lt, 2.6, 29.4, 0.5, 1.0); setLine(LN.eastwest, ew, eo(prog(lt, 2.8, 7.0)));
    setHL('SAU', 0.5 * ew, 0x5CC8EC); pin(pEW, [45.5, 25.6], ew * prog(lt, 3.0, 3.6)); pin(pYanbu, P.yanbu, ew * prog(lt, 6.6, 7.2));
    const ad = win(lt, 10.4, 29.4, 0.5, 1.0); setLine(LN.adcop, ad, eo(prog(lt, 10.6, 13.6)));
    setHL('ARE', 0.6 * ad, 0x4FD18B); pin(pFuj, P.fujairah, ad * prog(lt, 13.2, 13.8));
    FL.pipe.update(ft, Math.max(ew * prog(lt, 4, 5), ad * prog(lt, 12, 13)));
    show(bars8, win(lt, 16.5, 29.3, 0.5, 0.8));
    const bw = V ? 960 : 900, b = bars8.querySelectorAll('.b');
    b[0].style.width = (bw * eo(prog(lt, 16.8, 18.0))) + 'px'; b[1].style.width = Math.max(4, bw * 2.6 / 20 * eo(prog(lt, 21.0, 22.0))) + 'px';
    const qa = win(lt, 29.2, 33.0, 0.3, 0.6); setHL('QAT', qa, 0xEF4B4B); pin(pQAT8, [51.2, 25.3], qa);
    stampAt(stampQ, [52.4, 24.6], qa, lt, 29.3);
    if (qa > 0) tint = [1, lerp(1, 0.88, qa), lerp(1, 0.88, qa)];
  }

  // ═════════ 9. BUGUN ═════════
  {
    const lt = t - SEC[8].t0;
    const mu = win(lt, -0.5, 22.8, 1.0, 1.2); sat = lerp(sat, 0.72, mu);
    laneOp.push(0.75 * win(lt, -0.5, 12, 1, 1));
    rise(low9a, lt, 0.3, 6.9); rise(low9b, lt, 7.2, 11.2);
    FL.wait.update(ft, win(lt, 7.0, 12.0, 0.8, 0.8));
    rise(low9c, lt, 11.6, 15.2);
    CITIES.forEach((cc, i) => { const a = 11.8 + i * 0.12; pin(priceEls[i], cc, win(lt, a, 15.2, 0.2, 0.4)); priceEls[i].style.transform = `translate(-50%,-50%) translateY(${-eo(prog(lt, a, a + 0.6)) * 18}px)`; });
    measure(LN.narrow, m40, lt, 17.6, 23.0, [(NARROW.a[0] + NARROW.b[0]) / 2 + 0.05, (NARROW.a[1] + NARROW.b[1]) / 2], p => `≈ ${Math.round(p * 40)} km`);
    rise(low9d, lt, 17.8, 22.6);
  }

  // ═════════ 10. XULOSA ═════════
  {
    const lt = t - SEC[9].t0;
    laneOp.push(0.6 * win(lt, -0.5, 14, 1, 1));
    rise(low10a, lt, 0.2, 6.6); rise(low10b, lt, 6.7, 9.1); rise(low10c, lt, 9.4, 12.2); rise(low10d, lt, 12.5, 17.5);
    const nx = win(lt, 17.6, 27.0, 0.5, 0.6);
    show(next, win(lt, 17.6, 21.0, 0.4, 0.5), 'translateY(-50%)');
    setLine(LN.toMal, nx, eo(prog(lt, 18.8, 23.5))); FL.toMal.update(ft, nx * prog(lt, 20, 21));
    pin(pMal, P.malacca, win(lt, 19.0, 27.0, 0.5, 0.6)); ringPulse(pMal, lt, 19.0, 1.5);
    show(ctaEl, win(lt, 27.2, 32.9, 0.5, 0.5), `translateY(-50%) scale(${lerp(0.97, 1, eo(prog(lt, 27.2, 28)))})`);
    if (!SHORT) { show(endCard, win(lt, 33.2, 40, 0.8, 0.01), 'translateY(-50%)'); expo = 1 - 0.55 * prog(lt, 32.8, 33.6); black = Math.max(black, prog(t, END - 1.6, END - 0.05)); }
  }

  FL.lane.update(ft, Math.max(0, ...laneOp));

  // Shorts: oxirgi karta va subtitrlar
  if (SHORT) {
    updateSubs(t);
    const e = SEC[SHORT - 1].t0 + SEC[SHORT - 1].dur;
    const so = win(t, e + 0.4, e + SH_TAIL + 1, 0.5, 0.01);
    if (t > e + 0.3) OV.querySelectorAll('.el').forEach(x => { if (x !== shortEnd && x !== subs) { x.style.opacity = 0; x.style.display = 'none'; } });
    show(shortEnd, so, 'translateY(-50%)'); if (so > 0) expo = Math.min(expo, 1 - 0.6 * so);
    black = Math.max(black, 1 - prog(tt, 0, 0.35));
  } else {
    black = Math.max(black, 1 - prog(t, 0, 1.2));
  }

  grade.uniforms.sepia.value = sepia; grade.uniforms.sat.value = sat * (1 - 0.2 * sepia); grade.uniforms.expo.value = expo;
  grade.uniforms.tint.value.set(...tint);
  OV.style.filter = sepia > 0.02 ? `sepia(${sepia * 0.6})` : '';
  composer.render();
  drawFx(frameNo, 0.06 + 0.12 * sepia, sepia, black);
  renderer.getContext().finish();
}

// ───────────────────────── Tovush effektlari jadvali ─────────────────────────
function buildCues() {
  cue(0.05, 'drone', -15);
  cue(L(1, 0.3), 'hit', -10); cue(L(1, 4.8), 'whoosh', -13);
  ticks(L(1, 6.5), L(1, 7.8), 0.08, -25); cue(L(1, 10.0), 'whoosh', -15); cue(L(1, 10.4), 'waves', -20); cue(L(1, 12.0), 'horn', -15);
  cue(L(1, 15.1), 'boom', -3);
  for (const x of [17.5, 20.5, 23.8]) cue(L(1, x), 'blip', -17);
  for (let i = 1; i < NS; i++) cue(SEC[i].t0 - GAP[i] - 0.05, 'whoosh', -13);
  // 2
  cue(L(2, -1.5), 'projector', -21, 36);
  for (const x of [5.4, 10.3, 14.6]) cue(L(2, x), 'hit', -13);
  cue(L(2, 17.6), 'blip', -16); cue(L(2, 21.7), 'whoosh', -14); cue(L(2, 23.6), 'blip', -16); cue(L(2, 31.6), 'hit', -12);
  // 3
  for (const x of [0.2, 1.8, 3.9]) cue(L(3, x), 'blip', -18);
  cue(L(3, 7.2), 'blip', -15); cue(L(3, 9.5), 'ping', -16); cue(L(3, 15.0), 'blip', -16);
  cue(L(3, 20.4), 'whoosh', -12); cue(L(3, 20.8), 'waves', -17, 7);
  ticks(L(3, 27.9), L(3, 29.2), 0.08, -25); cue(L(3, 31.8), 'whoosh', -14); cue(L(3, 33.0), 'horn', -14);
  cue(L(3, 36.2), 'blip', -15); cue(L(3, 37.2), 'blip', -15); cue(L(3, 38.6), 'ping', -18); cue(L(3, 40.5), 'ping', -18);
  // 4
  ticks(L(4, 0.4), L(4, 3.2), 0.07, -25); cue(L(4, 0.4), 'hit', -11); cue(L(4, 6.7), 'blip', -15);
  for (const x of [10.3, 12.0, 12.9, 13.6, 15.4]) cue(L(4, x), 'blip', -17);
  cue(L(4, 19.4), 'hit', -12); cue(L(4, 26.1), 'whoosh', -13); cue(L(4, 26.5), 'riser', -20);
  for (const x of [29.6, 30.0, 30.5, 31.0]) cue(L(4, x), 'blip', -17);
  cue(L(4, 34.6), 'hit', -12);
  // 5
  cue(L(5, -2.0), 'projector', -18); cue(L(5, 20), 'projector', -19, 20); cue(L(5, 40), 'projector', -19, 20);
  cue(L(5, 0.3), 'hit', -10); cue(L(5, 8.0), 'hit', -13); cue(L(5, 10.9), 'waves', -20, 6); cue(L(5, 14.1), 'blip', -15);
  cue(L(5, 17.8), 'blip', -15); cue(L(5, 23.8), 'hit', -13); cue(L(5, 26.1), 'whoosh', -15); cue(L(5, 28.7), 'ping', -16);
  cue(L(5, 34.8), 'whoosh', -13); for (const x of [40.1, 40.9, 41.6]) cue(L(5, x), 'blip', -17);
  cue(L(5, 45.2), 'hit', -13); cue(L(5, 48.3), 'whoosh', -13); cue(L(5, 48.6), 'horn', -17);
  cue(L(5, 52.6), 'hit', -10); cue(L(5, 55.3), 'riser', -21);
  // 6
  cue(L(6, -1.0), 'projector', -19, 44);
  cue(L(6, 0.2), 'hit', -10); cue(L(6, 0.6), 'waves', -20, 5); cue(L(6, 6.6), 'hit', -12); cue(L(6, 11.2), 'whoosh', -13);
  cue(L(6, 17.6), 'blip', -15); cue(L(6, 23.5), 'hit', -10); cue(L(6, 29.4), 'whoosh', -15); cue(L(6, 30.0), 'ping', -16); cue(L(6, 35.2), 'hit', -12);
  // 7
  cue(L(7, 0.2), 'whoosh', -13); for (const x of [9.0, 11.2, 12.2, 12.7]) cue(L(7, x), 'blip', -15);
  cue(L(7, 14.6), 'boom', -6); cue(L(7, 17.7), 'waves', -17, 11); cue(L(7, 29.7), 'whoosh', -13); cue(L(7, 34.0), 'hit', -12);
  // 8
  cue(L(8, 2.8), 'riser', -20); cue(L(8, 6.6), 'blip', -15); cue(L(8, 10.6), 'riser', -20); cue(L(8, 13.2), 'blip', -15);
  cue(L(8, 16.8), 'hit', -12); cue(L(8, 21.0), 'blip', -14); cue(L(8, 29.3), 'boom', -7);
  // 9
  cue(L(9, 0.3), 'drone', -16); cue(L(9, 7.2), 'horn', -17); cue(L(9, 11.6), 'whoosh', -13);
  for (let i = 0; i < CITIES.length; i++) cue(L(9, 11.8 + i * 0.12), 'tick', -21);
  cue(L(9, 17.6), 'hit', -12);
  // 10
  cue(L(10, 0.2), 'drone', -16); cue(L(10, 12.5), 'hit', -12); cue(L(10, 17.6), 'whoosh', -11); cue(L(10, 19.0), 'ping', -15);
  cue(L(10, 27.2), 'hit', -12); cue(L(10, 33.2), 'boom', -9);
  EVENTS.sort((a, b) => a.t - b.t);
}

// ───────────────────────── Yuklash ─────────────────────────
(async () => {
  topo = await (await fetch('node_modules/world-atlas/countries-50m.json')).json();
  countries = topojson.feature(topo, topo.objects.countries).features;
  const [day, night, spec, cl, st, p0, p1, p2] = await Promise.all([
    tex('assets/tex/day.jpg'), tex('assets/tex/night.jpg'), tex('assets/tex/spec.jpg', false), tex('assets/tex/clouds.jpg', false), tex('assets/tex/stars.jpg'),
    tex('assets/tex/region_z8.jpg'), tex('assets/tex/strait_z10.jpg'), tex('assets/tex/hormuz_island_z13.jpg')]);
  globeU.tDay.value = day; globeU.tNight.value = night; globeU.tSpec.value = spec;
  globeU.tP0.value = p0; globeU.tP1.value = p1; globeU.tP2.value = p2; cloudU.tC.value = cl; starsMat.map = st; starsMat.needsUpdate = true;
  for (const t of [p0, p1, p2]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
  const t10 = await (await fetch('node_modules/world-atlas/countries-10m.json')).json(); const land10 = topojson.merge(t10, t10.objects.countries.geometries);
  globeU.tL0.value = landMask(land10, globeU.b0.value, 4096); globeU.tL1.value = landMask(land10, globeU.b1.value, 4096);
  const m = maskTextures(); globeU.tM0.value = m[0]; globeU.tM1.value = m[1]; globeU.tM2.value = m[2]; globeU.tM3.value = m[3];
  buildObjects(); buildCues();
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })));
  window.render = render; window.DURATION = DURATION; window.EVENTS = SHORT ? EVENTS.filter(e => e.t >= T0 - 0.5 && e.t < T0 + DURATION).map(e => ({ ...e, t: +(e.t - T0).toFixed(3) })) : EVENTS;
  window.__dbg = () => { const bad = []; for (const k in FL) { const P = FL[k].pos; if (FL[k].obj.visible) for (let i = 0; i < P.length; i++) if (!isFinite(P[i])) { bad.push(k); break; } } return bad; };
  window.SECTIONS = SEC; window.T0 = T0; window.END = END;
  render(0); renderer.compile(scene, camera);
  window.READY = true;
})();
