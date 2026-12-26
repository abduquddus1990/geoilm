// GeoIlm · Suvaysh kanali — deterministik kadr-ma-kadr film dvigateli (Malakka dvigateli asosida).
// window.render(t) — t soniyadagi kadrni chizadi. window.EVENTS — tovush effektlari jadvali.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { P, ROUTES, LANE, NARROW, CANAL } from './geo.js';

const Q = new URLSearchParams(location.search);
const V = Q.get('fmt') === 'v';
const SHORT = +(Q.get('short') || 0);           // 1, 2, 5, 7 — Shorts rejimi
document.body.classList.add(V ? 'v' : 'h');
if (SHORT) { const st = document.createElement('style'); st.textContent = '.lower{display:none!important}'; document.head.appendChild(st); }
if (Q.get('clean')) { const st = document.createElement('style'); st.textContent = '#ov,#hud,#corner{display:none!important}'; document.head.appendChild(st); }
const W = V ? 1080 : 1920, H = V ? 1920 : 1080;
const DEG = Math.PI / 180;

// ───────────────────────── Vaqt jadvali ─────────────────────────
// Ovoz vaqtlari: voice/timing.json (ElevenLabs timestamps) — har bo'lim va har so'zning aniq vaqti
const TM = await (await fetch('voice/timing.json')).json();
const NS = TM.sections.length;
const VOICE = TM.sections.map(s => s.dur);
const GAP = [1.2, 1.0, 2.4, 2.4, 2.2, 2.6, 2.4, 2.2, 1.2, 2.6, 2.2, 2.4, 2.4, 2.6, 2.4, 2.6, 2.6, 2.4].slice(0, NS);
const SEC = []; { let a = 0; for (let i = 0; i < NS; i++) { a += GAP[i]; SEC.push({ t0: a, dur: VOICE[i] }); a += VOICE[i]; } }
const END = SEC[NS - 1].t0 + SEC[NS - 1].dur + 13.5;
const L = (k, x) => SEC[k - 1].t0 + x;
const CHAP = ['Kirish', 'Kirish', 'Geografiya', 'Ikki yoʻl', 'Raqamlar', 'Qurilish va Britaniya', 'Asvon toʻgʻoni', '1956 · Suvaysh inqirozi', '1956 · Suvaysh inqirozi',
  '1967 · Yolgʻon xabar', 'Olti kunlik urush', 'Sovet qalqoni', 'Vashington tomon', 'Ever Given', 'Husiylar zarbasi', 'Xitoy puli', '2026 · Hormuz yopildi', 'Xulosa'];
const CARD = [0, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1];   // qaysi bo'limda bob kartasi chiqadi
const SH_LEAD = 0.9, SH_TAIL = 3.6;
const T0 = SHORT ? SEC[SHORT - 1].t0 - SH_LEAD : 0;
const DURATION = SHORT ? SH_LEAD + SEC[SHORT - 1].dur + SH_TAIL : END;

// Kalit so'z → vaqt.  T(3, 'Port Said') — 3-bo'limda shu so'zlar boshlangan lahza
const MISSING = [];
const nrm = s => s.toLowerCase().replace(/[ʻʼ'‘’`]/g, '').replace(/[^0-9a-zа-яёқғҳў]+/g, '');
const NW = TM.sections.map(s => s.words.map(w => nrm(w[0])));
function T(k, ph, off = 0, nth = 1) {
  const toks = ph.split(/\s+/).map(nrm).filter(Boolean); const ws = NW[k - 1]; let hit = 0;
  for (let i = 0; i + toks.length <= ws.length; i++) {
    let ok = true; for (let j = 0; j < toks.length; j++) if (!ws[i + j].startsWith(toks[j])) { ok = false; break; }
    if (ok && ++hit === nth) return SEC[k - 1].t0 + TM.sections[k - 1].words[i][1] + off;
  }
  { const key = `${k}: ${ph}`; if (!MISSING.includes(key)) MISSING.push(key); } return SEC[k - 1].t0 + SEC[k - 1].dur * 0.5 + off;
}
const S0 = k => SEC[k - 1].t0, S1 = k => SEC[k - 1].t0 + SEC[k - 1].dur;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const ease = p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const eo = p => 1 - Math.pow(1 - p, 3);
const prog = (t, a, b) => clamp((t - a) / (b - a));
const win = (t, a, b, fi = .5, fo = .5) => Math.min(prog(t, a, a + fi), 1 - prog(t, b - fo, b));
const fmtN = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// Chiziqni yon tomonga siljitish (TSS yo'laklari uchun), d — gradusda
function offsetLine(cs, d) {
  return cs.map((p, i) => {
    const a = cs[Math.max(0, i - 1)], b = cs[Math.min(cs.length - 1, i + 1)];
    const k = Math.cos(p[1] * DEG); let dx = (b[0] - a[0]) * k, dy = b[1] - a[1]; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    return [p[0] - dy * d / k, p[1] + dx * d];
  });
}
const TSS_C = LANE.slice(1, 8);
const TSS_IN = offsetLine(TSS_C, -0.034);            // kirish: g'arbga yuradi, shimoliy yo'lak
const TSS_OUT = offsetLine(TSS_C, 0.034).reverse();   // chiqish: sharqqa yuradi, janubiy yo'lak

// ───────────────────────── Tovush effektlari ─────────────────────────
const EVENTS = [];
const cue = (t, s, g = -12, d = 0) => EVENTS.push({ t: +t.toFixed(3), s, g, d });
function ticks(a, b, step = .075, g = -24) { for (let t = a; t < b; t += step) cue(t, 'tick', g); }

// ───────────────────────── Three.js asoslari ─────────────────────────
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(V ? 44 : 32, W / H, 0.001, 100);
const MAXANI = renderer.capabilities.getMaxAnisotropy();

const ll2v = (lon, lat, r = 1) => new THREE.Vector3(r * Math.cos(lat * DEG) * Math.cos(lon * DEG), r * Math.sin(lat * DEG), -r * Math.cos(lat * DEG) * Math.sin(lon * DEG));
const loader = new THREE.TextureLoader();
const tex = (url, srgb = true) => new Promise(res => loader.load(url, t => {
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = MAXANI; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; res(t);
}));

// ───────────────────────── Davlat maskalari (yoritish uchun) ─────────────────────────
const HL = ['EGY', 'ISR', 'SAU', 'SYR', 'YEM', 'CHN', 'USA', 'RUS', 'GBR', 'FRA', 'IRN', 'JOR'];
const ISO = { EGY: 818, ISR: 376, SAU: 682, SYR: 760, YEM: 887, CHN: 156, USA: 840, RUS: 643, GBR: 826, FRA: 250, IRN: 364, JOR: 400 };
const hlColor = HL.map(() => new THREE.Color(0xE9A23B));
const hlAmt = HL.map(() => 0);
let topo, countries;

function maskTextures() {
  const out = [];
  const proj = d3.geoEquirectangular().scale(4096 / (2 * Math.PI)).translate([2048, 1024]);
  for (let k = 0; k < 4; k++) {
    const c = document.createElement('canvas'); c.width = 4096; c.height = 2048;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 4096, 2048);
    g.globalCompositeOperation = 'lighter';
    const path = d3.geoPath(proj, g);
    for (let ch = 0; ch < 3; ch++) {
      const code = HL[k * 3 + ch]; const f = countries.find(c => +c.id === ISO[code]); if (!f) continue;
      g.fillStyle = ['#ff0000', '#00ff00', '#0000ff'][ch]; g.beginPath(); path(f); g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = MAXANI; out.push(t);
  }
  return out;
}

// Quruqlik maskasi (Sentinel faqat quruqlikda — okeandagi dog'lar ko'rinmasin)
function landMask(land, b, w) {
  const h = Math.round(w * (b.w - b.z) / (b.y - b.x)); const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); const k = w / (b.y - b.x);
  const pr = d3.geoTransform({ point(x, y) { this.stream.point((x - b.x) * k, (b.w - y) * k); } });
  const path = d3.geoPath(pr, g); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineJoin = 'round';
  g.filter = `blur(${Math.max(1, w / 1400)}px)`; g.lineWidth = Math.max(2, w / 900);
  g.beginPath(); path(land); g.fill(); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

// ───────────────────────── Globus shaderi ─────────────────────────
const globeU = {
  tDay: { value: null }, tNight: { value: null }, tSpec: { value: null },
  tP0: { value: null }, tP1: { value: null }, tP2: { value: null }, tL0: { value: null }, tL1: { value: null },
  b0: { value: new THREE.Vector4(26, 42, 23, 34) }, b1: { value: new THREE.Vector4(31.8, 33.0, 29.45, 31.45) }, b2: { value: new THREE.Vector4(32.2, 32.62, 30.0, 30.65) },
  po: { value: new THREE.Vector3() }, lowK: { value: 0 },
  tM0: { value: null }, tM1: { value: null }, tM2: { value: null }, tM3: { value: null },
  hc: { value: hlColor }, ha: { value: hlAmt },
  sunDir: { value: new THREE.Vector3(1, 0, 0) }, camPos: { value: new THREE.Vector3() },
  nightK: { value: 1.6 }, specK: { value: 1.0 }, hazeK: { value: 1.0 }, dayK: { value: 1.0 },
  dimC: { value: new THREE.Vector3(1, 0, 0) }, dimA: { value: 0 }, dimR: { value: 0.5 },
};
const globeMat = new THREE.ShaderMaterial({
  uniforms: globeU,
  vertexShader: /* glsl */`
    varying vec2 vUv; varying vec3 vN; varying vec3 vW;
    void main(){ vUv = uv; vN = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDay, tNight, tSpec, tP0, tP1, tP2, tM0, tM1, tM2, tM3;
    uniform vec4 b0, b1, b2; uniform vec3 po; uniform vec3 hc[12]; uniform float ha[12];
    uniform vec3 sunDir, camPos, dimC; uniform float lowK, nightK, specK, hazeK, dayK, dimA, dimR;
    varying vec2 vUv; varying vec3 vN; varying vec3 vW;
    uniform sampler2D tL0, tL1;
    // cho'l: oq-sariq kuyib ketgan joylar iliq qum rangiga, suv chuqurroq ko'kka
    vec3 toneP(vec3 c){
      float l = dot(c, vec3(0.30, 0.59, 0.11));
      vec3 sand = vec3(0.50, 0.33, 0.185) * (0.26 + 0.34 * l + 0.62 * c.b) + (c - l) * 0.05;   // ko'k kanal kuymagan — relyef shundan
      c = mix(c * vec3(0.80, 0.78, 0.74), sand, smoothstep(0.22, 0.72, l));
      float w = smoothstep(0.0, 0.03, c.b - c.r) * (1.0 - smoothstep(0.10, 0.25, l));
      return mix(c, c * vec3(0.55, 0.88, 1.28), w);
    }
    vec2 puv(vec4 b, float lo, float la){ return vec2((lo - b.x) / (b.y - b.x), (la - b.z) / (b.w - b.z)); }
    vec4 patchC(sampler2D t, vec4 b, float lo, float la){
      vec2 uv = vec2((lo - b.x) / (b.y - b.x), (la - b.z) / (b.w - b.z));
      float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
      float f = smoothstep(0.0, 0.07, uv.x) * smoothstep(1.0, 0.93, uv.x) * smoothstep(0.0, 0.05, uv.y) * smoothstep(1.0, 0.95, uv.y);
      return vec4(texture2D(t, clamp(uv, 0.0, 1.0)).rgb, f * inside);
    }
    void main(){
      vec3 N = normalize(vN);
      float la = degrees(asin(clamp(N.y, -1.0, 1.0))); float lo = degrees(atan(-N.z, N.x));
      vec3 day = texture2D(tDay, vUv).rgb;
      float water = texture2D(tSpec, vUv).r;
      day *= mix(vec3(1.0), vec3(0.62, 0.70, 0.42), water);   // okean: chuqur to'q-moviy (Sentinel'ga mos)
      { float l0 = dot(day, vec3(0.30, 0.59, 0.11)); float dz = (1.0 - water) * smoothstep(0.015, 0.07, day.r - day.b) * smoothstep(0.10, 0.34, l0);
        day = mix(day, vec3(0.47, 0.315, 0.175) * (0.42 + 0.62 * l0) + (day - l0) * 0.25, dz * 0.85); }
      vec4 p;
      p = patchC(tP0, b0, lo, la); p.a *= mix(texture2D(tL0, clamp(puv(b0, lo, la), 0.0, 1.0)).r, 1.0, lowK); day = mix(day, toneP(p.rgb), p.a * po.x);
      p = patchC(tP1, b1, lo, la); p.a *= mix(texture2D(tL1, clamp(puv(b1, lo, la), 0.0, 1.0)).r, 1.0, lowK); day = mix(day, toneP(p.rgb), p.a * po.y);
      p = patchC(tP2, b2, lo, la); day = mix(day, toneP(p.rgb), p.a * po.z);
      float d = dot(N, sunDir);
      float dm = smoothstep(-0.10, 0.22, d);
      vec3 col = day * (0.018 + 1.35 * max(d, 0.0) * vec3(1.0, 0.97, 0.92)) * dayK;
      float tw = smoothstep(-0.14, 0.02, d) * (1.0 - smoothstep(0.02, 0.26, d));
      col += day * tw * vec3(0.95, 0.38, 0.12) * 0.55;
      // shahar chiroqlari
      vec3 nl = texture2D(tNight, vUv).rgb;
      float dimF = 1.0 - dimA * (1.0 - smoothstep(dimR * 0.55, dimR, distance(N, dimC)));
      col += pow(nl, vec3(1.25)) * vec3(1.0, 0.76, 0.46) * (1.0 - dm) * nightK * dimF;
      // okean yaltirashi
      vec3 Vv = normalize(camPos - vW);
      vec3 R = reflect(-sunDir, N);
      float rv = max(dot(R, Vv), 0.0);
      col += water * (pow(rv, 260.0) * 0.9 + pow(rv, 24.0) * 0.07) * dm * vec3(1.0, 0.88, 0.72) * specK;
      // davlatlarni yoritish
      vec3 m0 = texture2D(tM0, vUv).rgb, m1 = texture2D(tM1, vUv).rgb, m2 = texture2D(tM2, vUv).rgb, m3 = texture2D(tM3, vUv).rgb;
      float m[12]; m[0]=m0.r; m[1]=m0.g; m[2]=m0.b; m[3]=m1.r; m[4]=m1.g; m[5]=m1.b; m[6]=m2.r; m[7]=m2.g; m[8]=m2.b; m[9]=m3.r; m[10]=m3.g; m[11]=m3.b;
      vec3 add = vec3(0.0); float a = 0.0;
      for (int i = 0; i < 12; i++) { float w = m[i] * ha[i]; add += hc[i] * w; a += w; }
      a = clamp(a, 0.0, 1.0);
      vec3 hcol = a > 0.001 ? add / a : vec3(0.0);
      col = mix(col, col * (0.55 + 1.6 * hcol) + hcol * 0.02, a * 0.75) + hcol * a * (0.015 + 0.05 * (1.0 - dm));
      // atmosfera tumanligi
      float fr = pow(1.0 - max(dot(N, Vv), 0.0), 2.6);
      col = mix(col, vec3(0.22, 0.45, 0.95) * (0.04 + 0.55 * dm), fr * 0.42 * hazeK);
      gl_FragColor = vec4(col, 1.0);
    }`,
});
const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 720, 360), globeMat);
scene.add(globe);

// Bulutlar
const cloudU = { tC: { value: null }, sunDir: globeU.sunDir, k: { value: 0.8 } };
const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.0035, 360, 180), new THREE.ShaderMaterial({
  uniforms: cloudU, transparent: true, depthWrite: false,
  vertexShader: `varying vec2 vUv; varying vec3 vN; void main(){ vUv=uv; vN=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
  fragmentShader: `uniform sampler2D tC; uniform vec3 sunDir; uniform float k; varying vec2 vUv; varying vec3 vN;
    void main(){ float c = texture2D(tC, vUv).r; float d = dot(normalize(vN), sunDir);
      float tw = smoothstep(-0.14,0.02,d)*(1.0-smoothstep(0.02,0.3,d));
      vec3 col = vec3(1.0) * (0.01 + 0.95*max(d,0.0)) + vec3(1.0,0.45,0.2)*tw*0.5;
      gl_FragColor = vec4(col, smoothstep(0.08, 0.9, c) * k * (0.25 + 0.75*smoothstep(-0.2,0.1,d))); }`,
}));
scene.add(clouds);

// Atmosfera gardishi
const atmoU = { sunDir: globeU.sunDir, k: { value: 1 } };
const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.045, 128, 64), new THREE.ShaderMaterial({
  uniforms: atmoU, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  vertexShader: `varying vec3 vNv; varying vec3 vNw; void main(){ vNv = normalize(normalMatrix*normal); vNw = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
  fragmentShader: `uniform vec3 sunDir; uniform float k; varying vec3 vNv; varying vec3 vNw;
    void main(){ float i = pow(clamp(0.78 - dot(vNv, vec3(0,0,1.0)), 0.0, 1.0), 4.5);
      float s = smoothstep(-0.35, 0.4, dot(vNw, sunDir));
      vec3 c = mix(vec3(0.05,0.10,0.3), vec3(0.32,0.62,1.0), s) + vec3(1.0,0.45,0.15)*0.35*(s*(1.0-s))*2.0;
      gl_FragColor = vec4(c * i * 1.5 * k, 1.0); }`,
}));
scene.add(atmo);

// Yulduzlar
const starsMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: 0x666a74, depthWrite: false });
const stars = new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), starsMat);
stars.rotation.set(0.4, 0, 0.2); scene.add(stars);

// Quyosh
function radial(size = 128, stops = [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,240,220,.6)'], [1, 'rgba(255,200,150,0)']]) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); stops.forEach(s => gr.addColorStop(...s));
  g.fillStyle = gr; g.fillRect(0, 0, size, size); const t = new THREE.CanvasTexture(c); return t;
}
const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(256), color: 0xfff1dc, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
sun.scale.set(5, 5, 1); scene.add(sun);

// ───────────────────────── Chiziqlar va oqimlar ─────────────────────────
function slerpPath(coords, r = 1.0012, stepDeg = 0.25) {
  const pts = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const a = ll2v(...coords[i]).normalize(), b = ll2v(...coords[i + 1]).normalize();
    const ang = a.angleTo(b), n = Math.max(1, Math.ceil(ang / DEG / stepDeg));
    for (let k = 0; k < n; k++) {
      const s = k / n; const v = new THREE.Vector3().copy(a).multiplyScalar(Math.sin((1 - s) * ang)).addScaledVector(b, Math.sin(s * ang)).divideScalar(Math.sin(ang) || 1);
      pts.push(v.normalize().multiplyScalar(r));
    }
  }
  pts.push(ll2v(...coords[coords.length - 1]).normalize().multiplyScalar(r));
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
function at(path, s, out = new THREE.Vector3()) {
  const d = clamp(s) * path.len; let lo = 0, hi = path.cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path.cum[m] < d) lo = m; else hi = m; }
  const f = (d - path.cum[lo]) / ((path.cum[hi] - path.cum[lo]) || 1);
  return out.copy(path.pts[lo]).lerp(path.pts[hi], f);
}
const lines = [];
function makeLine(coords, color, width = 3, opts = {}) {
  const path = slerpPath(coords, opts.r || 1.0012, opts.step || 0.25);
  const g = new LineGeometry(); g.setPositions(path.pts.flatMap(p => [p.x, p.y, p.z]));
  const m = new LineMaterial({ color, linewidth: width, transparent: true, opacity: 0, depthTest: true, depthWrite: false,
    dashed: !!opts.dashed, dashSize: opts.dash || 0.004, gapSize: opts.gap || 0.003, blending: THREE.AdditiveBlending });
  m.resolution.set(W, H);
  const l = new Line2(g, m); if (opts.dashed) l.computeLineDistances(); l.frustumCulled = false; l.renderOrder = 5;
  l.userData = { path, n: path.pts.length - 1 }; scene.add(l); lines.push(l);
  return l;
}
function setLine(l, opacity, drawP = 1) {
  if (opacity <= 0.001 || drawP <= 0) return;
  l.visible = opacity > 0.001 && drawP > 0; l.material.opacity = opacity;
  l.geometry.instanceCount = Math.max(1, Math.floor(drawP * l.userData.n));
}

// Nuqtali oqim (kemalar, kometalar)
const ptsVS = `attribute float alpha; attribute float size; varying float vA; uniform float sizeK;
  void main(){ vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * sizeK; gl_Position = projectionMatrix * mv; }`;
const ptsFS = `uniform vec3 color; uniform float op; varying float vA;
  void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c); float a = smoothstep(0.5, 0.0, r); a = a*a; gl_FragColor = vec4(color * (1.0 + 1.5*smoothstep(0.2,0.0,r)), a * vA * op); }`;
class Flow {
  constructor(paths, { n = 60, color = 0xffffff, size = 6, speed = 0.02, trail = 6, trailGap = 0.0018, spread = 0, seed = 1, bidir = false, jitterSpeed = 0.35 } = {}) {
    this.paths = paths; this.n = n; this.trail = trail; this.trailGap = trailGap; this.spread = spread;
    let s = seed * 9301 + 49297; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    this.ph = []; this.sp = []; this.pi = []; this.off = []; this.dir = [];
    for (let i = 0; i < n; i++) { this.ph.push(r()); this.sp.push(speed * (1 - jitterSpeed / 2 + r() * jitterSpeed)); this.pi.push(Math.floor(r() * paths.length)); this.off.push(r() * 2 - 1); this.dir.push(bidir && r() < 0.5 ? -1 : 1); }
    const N = n * trail; this.pos = new Float32Array(N * 3); this.al = new Float32Array(N); const sz = new Float32Array(N);
    for (let i = 0; i < n; i++) for (let k = 0; k < trail; k++) { sz[i * trail + k] = size * (1 - k / trail * 0.65); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('alpha', new THREE.BufferAttribute(this.al, 1)); g.setAttribute('size', new THREE.BufferAttribute(sz, 1));
    this.mat = new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color(color) }, op: { value: 0 }, sizeK: { value: 1 } }, vertexShader: ptsVS, fragmentShader: ptsFS,
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending });
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false; this.obj.renderOrder = 6; scene.add(this.obj);
  }
  update(ft, opacity, { from = 0, to = 1, sizeK = 1, spreadFn = null } = {}) {
    if (opacity <= 0.001) return;
    this.obj.visible = opacity > 0.001; this.mat.uniforms.op.value = opacity; this.mat.uniforms.sizeK.value = sizeK;
    if (!this.obj.visible) return;
    const tmp = new THREE.Vector3(), nx = new THREE.Vector3(), side = new THREE.Vector3();
    for (let i = 0; i < this.n; i++) {
      const path = this.paths[this.pi[i]]; const gap = this.trailGap / path.len * 2.5;
      for (let k = 0; k < this.trail; k++) {
        let s = ((this.ph[i] + ft * this.sp[i]) % 1 + 1) % 1; if (this.dir[i] < 0) s = 1 - s;
        s -= k * gap * this.dir[i];
        const inR = s >= from && s <= to; const j = (i * this.trail + k);
        at(path, s, tmp);
        if (this.spread) {
          at(path, Math.min(1, s + 0.002), nx); nx.sub(tmp); side.crossVectors(nx, tmp).normalize();
          const lon = Math.atan2(-tmp.z, tmp.x) / DEG; const sp = spreadFn ? spreadFn(lon) : 1;
          tmp.addScaledVector(side, (this.off[i] * 0.6 + 0.4 * this.dir[i]) * this.spread * sp);
        }
        this.pos[j * 3] = tmp.x; this.pos[j * 3 + 1] = tmp.y; this.pos[j * 3 + 2] = tmp.z;
        const edge = Math.min(1, s / 0.02, (1 - s) / 0.02);
        this.al[j] = inR ? (1 - k / this.trail) ** 1.6 * clamp(edge) : 0;
      }
    }
    this.obj.geometry.attributes.position.needsUpdate = true; this.obj.geometry.attributes.alpha.needsUpdate = true;
  }
}

// ───────────────────────── 3D ustunlar ─────────────────────────
function column(lonlat, color) {
  const grp = new THREE.Group();
  const geo = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true); geo.translate(0, 0.5, 0);
  const mat = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) }, op: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying float vy; void main(){ vy = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `uniform vec3 c; uniform float op; varying float vy; void main(){ gl_FragColor = vec4(c*(0.6+1.4*vy), (0.25+0.75*vy)*op); }` });
  const cyl = new THREE.Mesh(geo, mat); grp.add(cyl);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  cap.rotation.x = -Math.PI / 2; cap.position.y = 1; grp.add(cap);
  const n = ll2v(...lonlat).normalize(); grp.position.copy(n);
  grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); scene.add(grp);
  grp.userData = { mat, cap, n };
  return grp;
}
function setColumn(c, h, op, r = 0.012) {
  c.visible = op > 0.001 && h > 0.0001; c.scale.set(r, Math.max(h, 0.0001), r);
  c.userData.mat.uniforms.op.value = op; c.userData.cap.material.opacity = op * 0.9;
}

// ───────────────────────── DOM overlay ─────────────────────────
const OV = document.getElementById('ov');
function el(html, cls = '', style = '') { const d = document.createElement('div'); d.className = 'el ' + cls; d.innerHTML = html; d.style.cssText = style; OV.appendChild(d); return d; }
function show(e, o, tf = '') { if (o <= 0.002) return; e.style.opacity = o.toFixed(3); e.style.display = o > 0.002 ? 'block' : 'none'; if (tf !== null) e.dataset.tf = tf; if (tf) e.style.transform = tf; }
const proj = new THREE.Vector3();
function screenOf(lonlat, r = 1.00002) {
  const v = ll2v(lonlat[0], lonlat[1], r); const n = v.clone().normalize();
  const vis = n.dot(camera.position.clone().sub(v).normalize());
  proj.copy(v).project(camera);
  return { x: (proj.x + 1) / 2 * W, y: (1 - proj.y) / 2 * H, vis };
}
function pin(e, lonlat, o, r = 1.00002) {
  const s = screenOf(lonlat, r); const f = clamp((s.vis - 0.02) / 0.12);
  show(e, o * f, null); e.style.left = s.x + 'px'; e.style.top = s.y + 'px';
}
function mkPin(name, sub = '', cls = '', color = null) {
  return el(`<div class="dot"></div><div class="ring"></div><div class="lab shadow">${name}${sub ? `<small>${sub}</small>` : ''}</div>`, 'pin ' + cls, color ? `--c:${color}` : '');
}
function ringPulse(e, t, a, period = 1.6) {
  const r = e.querySelector('.ring'); if (!r) return; const p = ((t - a) / period % 1 + 1) % 1;
  r.style.transform = `scale(${1 + p * 3.2})`; r.style.opacity = (1 - p).toFixed(3);
}

const hud = document.getElementById('hud'), corner = document.getElementById('corner');
const hudChap = hud.querySelector('.chap'), hudBar = hud.querySelector('.bar div');
{ const tk = hud.querySelector('.ticks'); if (!SHORT) SEC.forEach(s => { const sp = document.createElement('span'); sp.style.left = (s.t0 / END * 100) + '%'; tk.appendChild(sp); }); }


// Bob kartalari
function photo(src, cap, w, h) { return el(`<div class="im" style="width:${w}px;height:${h}px"><img src="${src}"></div><div class="cap">${cap}</div>`, 'photo'); }
function full(src) { return el(`<img src="${src}"><div class="shade"></div>`, 'full'); }
const lower = (k, t, style = '') => el(`${k ? `<div class="k">${k}</div>` : ''}<div class="t shadow">${t}</div>`, 'lower', style);
const card = (k, t, s) => el(`<div class="k">${k}</div><div class="t shadow">${t}</div>${s ? `<div class="s shadow">${s}</div>` : ''}`, 'card');
const yearEl = el('', 'year shadow');
const credit = el('', '', 'right:64px;top:48px;font:400 14px Inter;color:rgba(255,255,255,.6);letter-spacing:.04em;text-align:right');
const A = s => `<span style="color:var(--amber)">${s}</span>`;

// ───────── Suvaysh: yordamchilar ─────────
let NOW = 0, CAMH = 1;
const W_ = (a, b, fi = .5, fo = .5) => win(NOW, a, b, fi, fo);
function up(e, a, b, base = '', fi = .5, fo = .5) { const o = W_(a, b, fi, fo); if (o > 0) show(e, o, `${base} translateY(${(1 - eo(prog(NOW, a, a + 0.8))) * 22}px)`); return o; }
function pinA(e, ll, a, b, fi = .4, fo = .5) { const o = W_(a, b, fi, fo); if (o > 0) { pin(e, ll, o); ringPulse(e, NOW, a); } return o; }
const fmtD = (x, d = 0) => { const s = x.toFixed(d).split('.'); return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (d ? ',' + s[1] : ''); };
function stat(v, l, c = '', style = '') { return el(`<div class="v shadow"${c ? ` style="color:${c}"` : ''}>${v}</div><div class="l">${l}</div>`, 'stat', style); }
function count(e, a, val, d = 0, dur = 1.4) { const n = e.querySelector('.n'); if (n) n.textContent = fmtD(val * eo(prog(NOW, a, a + dur)), d); }
function bars(rows) { // [[nom, izoh, rang]]
  return el(rows.map(r => `<div class="row"><div class="nm">${r[0]} <span>${r[1]}</span></div><div class="b" style="background:${r[2] || 'var(--amber)'}"></div></div>`).join(''), 'bars');
}
function barsA(e, a, b, ws) { if (up(e, a, b) <= 0) return; e.querySelectorAll('.b').forEach((x, i) => { x.style.width = (ws[i] * eo(prog(NOW, a + 0.3 + i * 0.6, a + 1.6 + i * 0.6))) + 'px'; }); }
function kbA(e, a, b, x, y, s0 = 1.0, s1 = 1.1, rot = -1.5) { if (W_(a, b, .6, .6) > 0) kb(e, NOW, a, b, x, y, s0, s1, rot); }
const photoR = (src, cap, w = 640, h = 470) => photo(src, cap, w, h);
const stamp = (txt, ok = false) => el(txt, 'stamp' + (ok ? ' ok' : ''));
const tag = (txt, color = 'var(--amber)') => el(`<div style="font:700 30px var(--sans);letter-spacing:.12em;color:${color};text-transform:uppercase">${txt}</div>`, 'pin shadow');

// ───────── 1. Kirish ─────────
const s1stat = el(`<div class="v shadow"><span class="n">0</span></div><div class="l">kema · 2023-yil</div>`, 'stat');
const s1stat2 = el(`<div class="v shadow" style="color:#EF6B5B">12 758</div><div class="l">kema · 2025-yil · <span style="color:var(--amber)">ikki barobar kam</span></div>`, 'stat');
const ocF = el('Oʻrta yer dengizi', 'ocean shadow'), ocH = el('Suvaysh koʻrfazi', 'ocean shadow'), ocR = el('Qizil dengiz', 'ocean shadow');
const m40 = el('≈ 193 km', 'measure shadow');
const pPS = mkPin('PORT SAID', '', 'left', '#E9A23B'), pSZ = mkPin('SUVAYSH', '', '', '#E9A23B');
const t1a = lower('', `Misr bu farq uchun — ${A('milliardlab dollar')} toʻladi`);
const q1 = el(`<div class="t shadow" style="font-size:64px">Kim yutdi, kim yutqazdi?</div>`, 'lower');
const trio = lower('kanal uchun kurashganlar', `<span style="color:#5CC8EC">Amerika</span> · <span style="color:#EF4B4B">Xitoy</span> · <span style="color:var(--amber)">Sovet Ittifoqi</span>`);
const chapCards = CHAP.map((c, i) => { const n = CARD.slice(0, i + 1).reduce((x, y) => x + y, 0); return el(`<div class="n">${String(n).padStart(2, '0')} / ${CARD.reduce((x, y) => x + y, 0)}</div><div class="t shadow">${c}</div><div class="ln"></div>`, 'chapcard'); });

// ───────── 2. Salom ─────────
const series = el(`<div class="k">«Dunyo savdo yoʻllari» · seriya</div><div class="row" style="display:flex;gap:22px;margin-top:16px">
  <div class="c" style="padding:12px 24px;border-radius:40px;font:700 26px var(--sans);background:rgba(244,236,223,.14);color:var(--dim)">1 · HORMUZ ✓</div>
  <div class="c" style="padding:12px 24px;border-radius:40px;font:700 26px var(--sans);background:rgba(244,236,223,.14);color:var(--dim)">2 · MALAKKA ✓</div>
  <div class="c" style="padding:12px 24px;border-radius:40px;font:700 26px var(--sans);background:var(--amber);color:#111">3 · SUVAYSH</div></div>`, 'lower');
const pHor = mkPin('HORMUZ', '1-qism', '', '#9aa'), pMal = mkPin('MALAKKA', '2-qism', '', '#9aa'), pSuez2 = mkPin('SUVAYSH', '3-qism', 'big', '#E9A23B');
const title = el(`<div class="k">GEOILM · HUJJATLI · 3-QISM</div><div class="m shadow">SUVAYSH<br>KANALI</div><div class="s shadow">dunyoning eng qimmat 193 kilometri</div>`, 'title');

// ───────── 3. Geografiya ─────────
const pPS3 = mkPin('PORT SAID', 'shimoliy darvoza', 'left big', '#E9A23B'), pSZ3 = mkPin('SUVAYSH', 'janubiy darvoza', 'big', '#E9A23B'), pIsm = mkPin('ISMOILIYA', '', 'left', '#F3E2BE');
const s3a = stat('193 <small>km</small>', 'uzunligi'), s3b = stat('24 <small>m</small>', 'chuqurligi'), s3c = stat('0', 'shlyuz · ikki dengiz sathi deyarli teng', '#4FD18B');
const afr = tag('AFRIKA', '#F3E2BE'), asia = tag('OSIYO', '#F3E2BE');
const fQan = full('assets/img/f_qantara.jpg'), fPS = full('assets/img/f_portsaid.jpg'), f67 = full('assets/img/f_1967.jpg'), fUSS = full('assets/img/f_uss.jpg'), fEG = full('assets/img/f_evergiven.jpg'), fKo = full('assets/img/f_koprik.jpg');
const phCr = el('', 'shadow', 'right:64px;top:84px;font:400 16px Inter;color:rgba(255,255,255,.75);letter-spacing:.03em;text-align:right');
function FULL(e, t, a, b, s0, s1, dx, cr) { const o = fullKB(e, t, a, b, s0, s1, dx); if (o > 0) { phCr.innerHTML = cr; show(phCr, o); } return o; }
const s3d = stat('70<small>+</small>', 'kema · har kuni · 2023');
const low3 = lower('ular bilan birga', `${A('milliardlab dollarlik')} yuk`);

// ───────── 4. Ikki yo'l ─────────
const s4a = stat('<span class="n">0</span> <small>km</small>', 'Xitoy → Yevropa · Suvaysh orqali');
const s4b = stat('<span class="n">0</span> <small>km</small>', 'Afrikani aylanib', '#EF6B5B', 'top:470px');
const stamp4 = stamp('+6 500 KM'), low4a = lower('', `+ ${A('1–2 hafta')} kechikish`);
const low4b = lower('yoqilgʻi · sugʻurta · ish haqi', `hammasi — ${A('doʻkondagi narxga')} qoʻshiladi`);
const pSha = mkPin('SHANXAY', '', '', '#E9A23B'), pRot = mkPin('ROTTERDAM', '', 'left', '#E9A23B'), pCape = mkPin('YAXSHI UMID BURNI', '', '', '#EF6B5B');

// ───────── 5. Raqamlar ─────────
const s5a = stat('<span class="n">0</span><small>%</small>', 'dunyo savdosining'), s5b = stat('<span class="n">0</span><small>%</small>', 'dengizdagi neftning', '#A6E6FF', 'top:470px');
const s5c = stat('$<span class="n">0</span><small>mlrd</small>', 'Misrga daromad · 2023 · rekord', '#4FD18B');
const s5d = stat('$<span class="n">0</span><small>mlrd</small>', 'jami · 2019–2024', '', 'top:470px');
const low5 = lower('Misr uchun', `eng katta ${A('valyuta manbalaridan')} biri`);

// ───────── 6. Qurilish va Britaniya ─────────
const yearEl6 = el('', 'year shadow');
const ph6a = photoR('assets/img/lesseps.jpg', 'Ferdinand de Lesseps · Nadar surati', 430, 560);
const ph6b = photoR('assets/img/qurilish.jpg', 'Kanal qurilishi · El-Gisr, 1860-yillar', 680, 470);
const full6 = full('assets/img/ochilish.jpg');
const cap6 = lower('17-noyabr, 1869', `Port Saidda ${A('kanalning ochilishi')} · E. Riu gravyurasi`);
const s6a = stat('100 000<small>+</small>', 'misrlik dehqon · majburiy mehnat');
const low6a = lower('', `minglab odam uyiga ${A('qaytib kelmadi')}`);
const low6b = lower('1875', `qarzga botgan Misr ulushini ${A('Britaniyaga')} sotdi`);
const card6 = card('80 yil', 'Britaniya imperiyasining<br>hayot tomiri', 'London → Suvaysh → Hindiston');
const pLon = mkPin('LONDON', '', 'left', '#E9A23B'), pBom = mkPin('BOMBAY', 'Britaniya Hindistoni', '', '#E9A23B');

// ───────── 7. Asvon ─────────
const pAsw = mkPin('ASVON', 'Nil daryosi', 'big', '#5CC8EC'), pNile = el('Nil', 'ocean shadow');
const s7a = stat('$270 <small>mln</small>', 'vaʼda · AQSh, Britaniya, Jahon banki', '#5CC8EC');
const s7b = stat('$83 <small>mln</small>', 'sovet quroli · 1955', '#EF6B5B');
const pMos = mkPin('MOSKVA', '', '', '#EF4B4B'), pPra = mkPin('CHEXOSLOVAKIYA', '', 'left', '#EF4B4B'), pCai = mkPin('QOHIRA', '', 'left', '#F3E2BE');
const stamp7 = stamp('VOZ KECHILDI'), yearEl7 = el('', 'year shadow');
const ph7 = photoR('assets/img/nosir.jpg', 'Jamol Abdunosir · 1962', 440, 560);
const quote7 = el(`<div class="q shadow">«Toʻgʻonni <em>kanal daromadi</em><br>bilan quramiz»</div><div class="by">Jamol Abdunosir · 26-iyul, 1956</div>`, 'quote');
const stamp7b = stamp('MILLIYLASHTIRILDI', true);

// ───────── 8. 1956 ─────────
const pIsr = mkPin('ISROIL', '', '', '#EF4B4B'), pCyp = mkPin('KIPR', 'Britaniya bazalari', 'left', '#EF4B4B');
const legend8 = el(`<div class="it" style="opacity:1"><i style="background:#EF4B4B"></i>Isroil</div><div class="it" style="opacity:1"><i style="background:#FF8A5B"></i>Britaniya va Frantsiya</div>`, 'legend');
const ph8 = photoR('assets/img/portsaid1956.jpg', 'Port Said, 5-noyabr 1956 · neft omborlari yonmoqda', 680, 470);
const low8a = lower('Amerika', `ittifoqchilarini ${A('qoʻllamadi')}`), low8b = lower('Sovet Ittifoqi', `<span style="color:var(--red)">ochiq tahdid</span> qildi`);
const card8 = card('1956', 'Britaniya davri<br>tugadi', 'Yaqin Sharqqa yangi kuch kirdi — Sovet Ittifoqi');
const ph8b = photoR('assets/img/asvon.jpg', 'Asvon toʻgʻoni · Sovet–Misr doʻstlik monumenti', 680, 400);
const s8 = stat('$316 <small>mln</small>', 'sovet krediti · 2 bosqich', '#EF6B5B');

// ───────── 9. Obuna ─────────
const cta9 = el(`<div class="k">dunyo savdo yoʻllari</div><div class="t shadow" style="font-size:84px">Tarix qiziqmi?</div><div class="btn">OBUNA BOʻLING</div>`, 'cta');

// ───────── 10. 1967 ─────────
const pJor = mkPin('IORDAN DARYOSI', 'suv uchun toʻqnashuvlar', '', '#5CC8EC'), pSyr = mkPin('SURIYA', '', '', '#E9A23B');
const yearEl10 = el('', 'year shadow');
const stamp10 = stamp('YOLGʻON XABAR'), stamp10b = stamp('YOPILDI');
const pTir = mkPin('TIRAN BOʻGʻOZI', '', 'big', '#EF4B4B'), pSin = el('SINAY', 'ocean shadow');
const s10 = stat('90<small>%</small>', 'Isroil nefti · Tiran orqali', '#EF6B5B');
const low10 = lower('BMT', `tinchlikparvarlari ${A('chiqarib yuborildi')}`);
const q10 = el(`<div class="t shadow" style="font-size:62px">Bitta yolgʻon xabar urushni boshlab berdimi?</div>`, 'lower');

// ───────── 11. Olti kunlik urush ─────────
const yearEl11 = el('', 'year shadow');
const s11a = stat('6 <small>kun</small>', 'butun Sinay egallandi', '#EF6B5B');
const low11 = lower('', `Suvaysh — ${A('front chizigʻi')} · 8 yilga yopildi`);
const s11b = stat('15', 'kema kanalda qamalib qoldi'), s11c = stat('14', 'tasi Katta Achchiq koʻlda', '#FFD166', 'top:470px');
const pBit = el('Katta Achchiq koʻl', 'ocean shadow');
const q11 = el(`<div class="t shadow" style="font-size:66px">Ular qancha kutgan?</div>`, 'lower');
const big11 = stat('8 <small>YIL</small>', '1967 – 1975', '#FFD166');
const title11 = lower('1967 – 1975', `<span style="color:#FFD166">«Sariq flot»</span> — kemalarni choʻl qumi qopladi`);
const SHIPS = [[32.355, 30.375], [32.37, 30.368], [32.385, 30.36], [32.40, 30.352], [32.36, 30.356], [32.375, 30.348], [32.39, 30.34], [32.405, 30.333],
  [32.415, 30.345], [32.42, 30.325], [32.43, 30.335], [32.395, 30.322], [32.41, 30.31], [32.44, 30.318]];
const shipEls = SHIPS.map(() => el('<div class="dot"></div>', 'pin', '--c:#FFD166'));

// ───────── 12. Sovet qalqoni ─────────
const s12a = stat('$<span class="n">0</span><small>mlrd</small>', 'harbiy yordam · faqat 1970-yil', '#EF6B5B');
const s12b = el(`<div class="v shadow" style="font-size:96px">150 <small>MiG</small></div><div class="l">samolyot · 200 uchuvchi</div>`, 'stat', 'top:470px');
const s12c = stat('<span class="n">0</span>', 'gacha sovet harbiysi Misrda', '#EF6B5B');
const bars12 = bars([['1955', 'eksportning 20% — Sharqiy blokka', '#EF6B5B'], ['1970', 'eksportning 60% — Sharqiy blokka', '#EF4B4B']]);
const card12 = card('Misr', 'Moskvaning Yaqin Sharqdagi<br>eng katta tayanchi', '');

// ───────── 13. Vashington tomon ─────────
const yearEl13 = el('', 'year shadow');
const stamp13 = stamp('15 000 MASLAHATCHI CHIQARILDI');
const ph13a = photoR('assets/img/kesib1973.jpg', 'Misr qoʻshinlari kanalni kesib oʻtmoqda · 7-oktabr, 1973', 680, 470);
const stamp13b = stamp('QAYTA OCHILDI', true);
const ph13b = photoR('assets/img/kempdevid.jpg', 'Begin, Karter va Sadat · Kemp-Devid, 1978', 680, 460);
const s13 = stat('$1,3 <small>mlrd</small>', 'har yili · AQSh harbiy yordami', '#5CC8EC');
const pWas = mkPin('VASHINGTON', '', '', '#5CC8EC'), pCai13 = mkPin('QOHIRA', '', 'left', '#F3E2BE');
const low13 = lower('kanal', `Amerika harbiy flotining ${A('eng qisqa yoʻli')}`);

// ───────── 14. Ever Given ─────────
const yearEl14 = el('', 'year shadow');
const pEG = mkPin('EVER GIVEN', '400 m · koʻndalang', 'big', '#EF4B4B');
const ph14 = photoR('assets/img/evergiven.jpg', 'Ever Given · Sentinel-2, 24-mart 2021', 680, 450);
const s14a = stat('6 <small>kun</small>', 'kanal yopiq'), s14b = stat('$9,6 <small>mlrd</small>', 'yuk · har kuni toʻxtab turdi', '#EF6B5B', 'top:470px');
const low14 = lower('', `bitta kema — dunyo savdosi ${A('qanchalik nozik')}`);
const QN = [], QS = []; for (let i = 0; i < 22; i++) { QN.push([32.25 + (i % 6) * 0.05 + (i * 0.013 % 0.03), 31.38 + Math.floor(i / 6) * 0.045]); QS.push([32.45 + (i % 6) * 0.05 - (i * 0.017 % 0.03), 29.86 - Math.floor(i / 6) * 0.05]); }
const qEls = [...QN, ...QS].map(() => el('<div class="dot"></div>', 'pin', '--c:#FFE7C2'));

// ───────── 15. Husiylar ─────────
const pYem = mkPin('YAMAN', 'husiylar', 'big', '#EF4B4B'), pBab = mkPin('BOB AL-MANDAB', '', '', '#EF4B4B');
const HITS = [[41.6, 14.6], [42.4, 13.9], [40.8, 16.1], [43.2, 12.9], [39.9, 17.3], [42.9, 13.3], [41.2, 15.2], [44.6, 12.4]];
const hitEls = HITS.map(() => mkPin('', '', '', '#EF4B4B'));
const bars15 = bars([['2023', '26 434 kema', '#E9A23B'], ['2024', '13 213 kema', '#EF4B4B']]);
const s15 = stat('$<span class="n">0</span><small>mlrd</small>', 'daromad · 2024 · avval $10,3 mlrd', '#EF6B5B');
const low15 = lower('aprel, 2025 · Donald Tramp', `«Amerika kemalari ${A('bepul')} oʻtsin»`);
const stamp15 = stamp('MISR: RAD ETILDI');

// ───────── 16. Xitoy ─────────
const card16 = card('SSSR → Xitoy', 'Qurol oʻrniga — pul', '');
const s16a = stat('≈60<small>%</small>', 'Xitoy → Yevropa eksporti · Suvaysh orqali', '#EF4B4B');
const pTeda = mkPin('TEDA', 'Xitoy sanoat zonasi · Ayn Soxna', 'big', '#EF4B4B');
const s16b = stat('$4,7 <small>mlrd+</small>', 'investitsiya', '#EF4B4B'), s16c = stat('200<small>+</small>', 'kompaniya · $350 mln soliq', '', 'top:470px');
const s16d = stat('$1,15 <small>mlrd</small>', '3 ta yangi zavod · dekabr 2025', '#EF4B4B');
const pEPS = mkPin('SHARQIY PORT SAID', 'COSCO · 20%', 'big', '#EF4B4B'), pSok = mkPin('AYN SOXNA', 'COSCO · 25%', 'big', '#EF4B4B');
const vs16 = el(`<div class="row" style="display:flex;gap:80px;justify-content:center"><div style="text-align:center"><div style="font:700 84px var(--serif);color:#5CC8EC">AQSh</div><div style="font:600 24px var(--sans);letter-spacing:.2em;color:var(--dim);margin-top:10px">HARBIY YOʻL</div></div>
  <div style="font:700 84px var(--serif);color:var(--dim)">vs</div><div style="text-align:center"><div style="font:700 84px var(--serif);color:#EF4B4B">XITOY</div><div style="font:600 24px var(--sans);letter-spacing:.2em;color:var(--dim);margin-top:10px">SANOAT BAZASI</div></div></div>`, 'cta');

// ───────── 17. 2026 ─────────
const pHor17 = mkPin('HORMUZ', 'Eron mojarosi', 'big', '#EF4B4B'), stamp17 = stamp('DEYARLI YOPILDI');
const s17a = stat('1 358', 'kema · avgust 2026'), s17b = stat('+57<small>%</small>', 'oylik daromad', '#4FD18B', 'top:470px');
const pYan = mkPin('YANBU', 'Saudiya · Qizil dengiz', '', '#4FD18B'), pJed = mkPin('JIDDA', '', 'left', '#4FD18B');
const pDur = mkPin('DURBAN', '', '', '#E9A23B'), pCT = mkPin('KEYPTAUN', '', 'left', '#E9A23B');
const low17a = lower('kanal jonlansa', `${A('Misr va Saudiya')} portlari yutadi`), low17b = lower('yopilsa', `Afrika portlari yutadi · Yaman — <span style="color:var(--red)">eng xavfli nuqta</span>`);

// ───────── 18. Xulosa ─────────
const low18a = lower('', `Bir boʻgʻoz yopilsa — ${A('boshqasi boyiydi')}`);
const cta18 = el(`<div class="k">izohda yozing</div><div class="t shadow" style="font-size:72px">Suvayshni kim nazorat qilishi kerak?</div><div class="q shadow">Misrmi — yoki xalqaro hamjamiyatmi?</div>`, 'cta');
const next18 = card('keyingi qismda', 'Bob al-Mandab', '«koʻz yoshlar darvozasi» — nega?');
const pBab18 = mkPin('BOB AL-MANDAB', '4-qism', 'big', '#E9A23B');
const endCard = el(`<div style="font:800 96px Inter;letter-spacing:.4em;margin-left:.4em">GEO<span style="color:var(--amber)">ILM</span></div>
  <div class="btn" style="margin-top:34px">OBUNA BOʻLING</div>
  <div style="font:400 14px/1.7 Inter;color:rgba(244,236,223,.45);margin:70px auto 0;max-width:1500px;letter-spacing:.03em">
  Sunʼiy yoʻldosh: Sentinel-2 cloudless 2016 © EOX IT Services (CC BY 4.0), Copernicus Sentinel maʼlumotlari · Yer teksturalari: Solar System Scope (CC BY 4.0)<br>
  Musiqa: «Lightless Dawn», «Desert City» — Kevin MacLeod, incompetech.com (CC BY 4.0)<br>
  Suratlar (Wikimedia Commons): <span id="credits"></span></div>`, 'cta');
const flash = el('', '', 'inset:0;background:#fff');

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

const subs = el('', ''); subs.id = 'subs';
let subsKey = '';
function updateSubs(t) {
  if (!SHORT) return; const lt = t - SEC[SHORT - 1].t0; const list = CAPS[SHORT];
  const seg = list.find(s => lt >= s[0] - 0.05 && lt <= s[1] + 0.35);
  if (!seg) { show(subs, 0); return; }
  // uzun gapni ikkiga bo'lamiz (har biri ~6 so'z)
  const words = seg[2].split(' '); const chunks = []; for (let i = 0; i < words.length; i += 6) chunks.push(words.slice(i, i + 6));
  const tot = seg[2].length; let acc = 0; const times = chunks.map(c => { const a = acc; acc += c.join(' ').length + 1; return seg[0] + (seg[1] - seg[0]) * a / tot; });
  let ci = 0; for (let i = 0; i < chunks.length; i++) if (lt >= times[i] - 0.02) ci = i;
  const key = seg[0] + ':' + ci;
  if (key !== subsKey) { subs.innerHTML = chunks[ci].map(w => `<span class="w">${w}</span>`).join(' '); subsKey = key; }
  const ws = subs.querySelectorAll('.w'); const c0 = times[ci], c1 = ci + 1 < times.length ? times[ci + 1] : seg[1];
  const n = chunks[ci].length; const cur = Math.floor(clamp((lt - c0) / Math.max(0.1, c1 - c0)) * n);
  ws.forEach((w, i) => { w.classList.toggle('on', i <= cur); w.classList.toggle('hot', i === cur); });
  show(subs, 1);
}

// ───────────────────────── Effekt qatlami (donador plyonka) ─────────────────────────
const fx = document.getElementById('fx'); fx.width = W; fx.height = H; const fg = fx.getContext('2d');
const grainC = document.createElement('canvas'); grainC.width = W / 3; grainC.height = H / 3; const gg = grainC.getContext('2d');
const grainImg = gg.createImageData(grainC.width, grainC.height);
function drawFx(frameNo, grain, sepia, black) {
  fg.clearRect(0, 0, W, H);
  let s = (frameNo * 2654435761) >>> 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const d = grainImg.data;
  for (let i = 0; i < d.length; i += 4) { const v = r() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  gg.putImageData(grainImg, 0, 0);
  fg.globalAlpha = grain; fg.globalCompositeOperation = 'overlay'; fg.imageSmoothingEnabled = true; fg.drawImage(grainC, 0, 0, W, H);
  fg.globalCompositeOperation = 'source-over';
  if (sepia > 0.01) { // eski plyonka tirnalishlari
    fg.globalAlpha = sepia * 0.5; fg.strokeStyle = 'rgba(240,225,190,.55)'; fg.lineWidth = 1.2;
    for (let k = 0; k < 3; k++) { if (r() < 0.55) { const x = r() * W; fg.beginPath(); fg.moveTo(x, 0); fg.lineTo(x + (r() - .5) * 20, H); fg.stroke(); } }
    for (let k = 0; k < 6; k++) { fg.fillStyle = 'rgba(30,20,10,.5)'; fg.beginPath(); fg.arc(r() * W, r() * H, r() * 2.5, 0, 7); fg.fill(); }
  }
  fg.globalAlpha = 1;
  if (black > 0.001) { fg.fillStyle = `rgba(0,0,0,${black})`; fg.fillRect(0, 0, W, H); }
}

// ───────────────────────── Post-protsess ─────────────────────────
const composer = new EffectComposer(renderer);
composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.38, 0.5, 0.9); // NaN/Inf piksellarni tozalash — aks holda bloom ularni butun kadrga yoyadi (qora kadr)
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv);
    if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
    gl_FragColor = vec4(clamp(c.rgb, 0.0, 24.0), clamp(c.a, 0.0, 1.0)); }` }));
if (!Q.get('nobloom')) composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, sepia: { value: 0 }, sat: { value: 1.06 }, con: { value: 1.04 }, vig: { value: 0.42 }, expo: { value: 1 }, tint: { value: new THREE.Vector3(1, 1, 1) }, aspect: { value: W / H } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sepia, sat, con, vig, expo, aspect; uniform vec3 tint; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb * expo;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, sat);
      c = (c - 0.5) * con + 0.5;
      vec3 sp = vec3(l*1.07 + 0.05, l*0.92 + 0.03, l*0.70 + 0.0);
      c = mix(c, sp, sepia);
      c *= tint;
      vec2 q = (vUv - 0.5) * vec2(aspect, 1.0) / max(aspect, 1.0/aspect) * 1.0;
      c *= 1.0 - vig * smoothstep(0.35, 0.95, length(q) * 1.25);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`,
});
composer.addPass(grade);


// ───────────────────────── Kamera ─────────────────────────
// ───────────────────────── Kamera (kalit so'zlarga bog'langan) ─────────────────────────
const K = (t, lon, lat, alt, o = {}) => ({ t, lon, lat, alt, ...o });
const CAM = [
  K(0, 18, 8, 6.0, { ox: .12 }),
  K(T(1, 'Ikki yil', -0.6), 33, 27, 2.4, { ox: .12 }),
  K(T(1, 'Misr'), 32.45, 30.3, 0.30, { tilt: 12 }),
  K(T(1, 'Kim yutdi', -0.6), 32.36, 30.55, 0.16, { tilt: 24, hd: -4 }),
  K(T(1, 'Kim yutdi', 0.9), 32.336, 30.70, 0.020, { tilt: 48, hd: -4 }),
  K(T(1, 'Va nega', 0.1), 32.330, 30.775, 0.018, { tilt: 50, hd: -6 }),
  K(T(1, 'Amerika', 0.5), 38, 36, 4.6),
  K(S1(1), 42, 34, 4.8),
  K(T(2, 'Hormuz', -0.6), 66, 18, 5.0),
  K(T(2, 'Dunyoning', -0.4), 33, 29, 1.7),
  K(S1(2) + 1.2, 32.6, 30.0, 1.1),
  K(T(3, 'Shimolda', -0.2), 32.33, 31.20, 0.030, { tilt: 40, hd: 4 }),
  K(T(3, 'janubda', -0.5), 32.33, 31.235, 0.022, { tilt: 44, hd: 6 }),
  K(T(3, 'janubda', 0.15), 32.45, 30.55, 0.10, { tilt: 34, hd: 0 }),
  K(T(3, 'janubda', 0.9), 32.56, 29.98, 0.030, { tilt: 40, hd: -4 }),
  K(T(3, 'Uzunligi', -0.1), 32.57, 29.95, 0.026, { tilt: 42, hd: -6 }),
  K(T(3, 'Uzunligi', 1.3), 32.4, 30.55, 0.115, { tilt: 14, ox: .14 }),
  K(T(3, 'chuqurligi', 0.2), 32.4, 30.55, 0.11, { tilt: 14, ox: .14 }),
  K(T(3, 'shlyuzi', 0.2), 32.33, 30.62, 0.024, { tilt: 48, hd: 8, ox: .1 }),
  K(T(3, 'Bir tomoni', -0.5), 32.335, 30.72, 0.022, { tilt: 50, hd: 4, ox: .1 }),
  K(T(3, 'Bir tomoni', 1.0), 32.5, 30.4, 0.40, { tilt: 8 }),
  K(T(3, 'Har kuni'), 32.40, 30.31, 0.026, { tilt: 50, hd: -30 }),
  K(T(3, 'Ular bilan', 0.4), 32.37, 30.37, 0.022, { tilt: 52, hd: -22 }),
  K(S0(4) - 0.6, 62, 16, 4.8, { ox: .12 }),
  K(T(4, 'Kanal yopilsa'), 52, -1, 5.1, { ox: .12 }),
  K(T(4, 'Yoqilgi'), 42, 4, 5.1, { ox: .12 }),
  K(S1(4), 38, 8, 4.9, { ox: .12 }),
  K(S0(5) - 0.6, 31, 27, 1.6, { ox: .15 }),
  K(T(5, 'Ikki ming yigirma', -0.6), 31.4, 27.6, 1.3, { ox: .15 }),
  K(T(5, 'Ikki ming yigirma', 1.8), 32.33, 31.17, 0.034, { tilt: 44, hd: 8, ox: .12 }),
  K(T(5, 'Bu Misr', -0.4), 32.318, 30.93, 0.030, { tilt: 48, hd: 4, ox: .12 }),
  K(S1(5), 31.6, 28.4, 0.95, { ox: .15 }),
  K(S0(6) - 0.6, 32.33, 31.22, 0.034, { tilt: 42, hd: 4, ox: -.14 }),
  K(T(6, 'Bir ming sakkiz yuz oltmish'), 32.32, 30.80, 0.030, { tilt: 48, hd: 2, ox: -.1 }),
  K(T(6, 'Qarzga', -0.3), 28, 34, 5.0, { ox: .1 }),
  K(S1(6), 32, 32, 5.2, { ox: .1 }),
  K(S0(7) - 0.6, 32.2, 26.0, 0.9, { ox: .12 }),
  K(T(7, 'Asvon', -0.4), 32.75, 24.3, 0.17, { tilt: 22, ox: .12 }),
  K(T(7, 'Lekin', -0.8), 32.85, 24.05, 0.125, { tilt: 30, ox: .12 }),
  K(T(7, 'Lekin', 0.6), 30, 28, 1.8, { ox: .12 }),
  K(T(7, 'Chexoslovakiya', -0.5), 25, 43, 3.4, { ox: .1 }),
  K(T(7, 'Vashington'), 31.6, 30.5, 1.6, { ox: -.15 }),
  K(T(7, 'Bir ming toqqiz yuz ellik oltinchi', 1), 32.0, 28.0, 0.62, { ox: -.12 }),
  K(T(7, 'Bir hafta', 0.4), 32.35, 30.6, 0.16, { tilt: 20, ox: -.15 }),
  K(S1(7), 32.34, 30.62, 0.10, { tilt: 26, ox: -.15 }),
  K(S0(8) - 0.2, 33.2, 31.3, 0.36, { tilt: 18, ox: -.08 }),
  K(T(8, 'Lekin Amerika', -0.5), 33.0, 31.0, 0.25, { tilt: 26, hd: -6, ox: -.08 }),
  K(T(8, 'Lekin Amerika', 1.3), 28, 40, 4.0, { ox: .1 }),
  K(T(8, 'Oshanda'), 33, 31, 2.4, { ox: .1 }),
  K(T(8, 'Togonni ham'), 32.6, 26, 2.0, { ox: -.15 }),
  K(S1(8), 32.8, 25, 2.0, { ox: -.15 }),
  K(S0(9), 40, 25, 4.6),
  K(S1(9) + 1.0, 52, 25, 4.6),
  K(S0(10) - 0.2, 35.3, 32.4, 0.42, { tilt: 15, ox: .1 }),
  K(T(10, 'Bir ming', -1.0), 35.55, 32.35, 0.17, { tilt: 30, ox: .1 }),
  K(T(10, 'Bir ming', 1.4), 36, 42, 3.4, { ox: .1 }),
  K(T(10, 'Xabar yolgon', 0.2), 36, 41, 3.1, { ox: .1 }),
  K(T(10, 'Shunga', 1.2), 33.6, 29.9, 0.30, { tilt: 18, ox: .1 }),
  K(T(10, 'BMT', 1.0), 33.8, 29.5, 0.27, { tilt: 20, ox: .1 }),
  K(T(10, 'Tiran', 0.8), 34.5, 28.0, 0.115, { tilt: 34, hd: 8, ox: .08 }),
  K(T(10, 'Bitta', -0.4), 34.55, 28.1, 0.095, { tilt: 38, hd: 14, ox: .08 }),
  K(S1(10), 34.2, 29.0, 0.34, { tilt: 15, ox: .1 }),
  K(S0(11) - 0.4, 33.7, 30.2, 0.36, { tilt: 18, ox: .1 }),
  K(T(11, 'Olti kun', 1.0), 33.6, 30.1, 0.27, { tilt: 26, hd: -8, ox: .1 }),
  K(T(11, 'Suvaysh front'), 32.6, 30.5, 0.17, { tilt: 26, ox: .1 }),
  K(T(11, 'Kanal ichida'), 32.385, 30.335, 0.040, { tilt: 38, hd: -8, ox: .1 }),
  K(T(11, 'Ular qancha'), 32.40, 30.332, 0.017, { tilt: 48, hd: -14, ox: .06 }),
  K(T(11, 'Sakkiz yil', 0, 2), 32.40, 30.335, 0.0135, { tilt: 50, hd: -20, ox: .06 }),
  K(S1(11), 32.40, 30.336, 0.0115, { tilt: 56, hd: -48, ox: .04 }),
  K(S0(12) - 0.4, 36, 42, 3.5, { ox: .15 }),
  K(T(12, 'Misrda', -1.0), 34, 40, 3.2, { ox: .15 }),
  K(T(12, 'Misrda', 1.4), 31.8, 29.6, 0.42, { tilt: 18, ox: .15 }),
  K(T(12, 'Bir ming toqqiz yuz ellik beshinchi', -0.8), 31.6, 29.9, 0.30, { tilt: 24, hd: 6, ox: .15 }),
  K(T(12, 'Bir ming toqqiz yuz ellik beshinchi', 1.4), 34, 36, 2.3, { ox: .22 }),
  K(S1(12), 34, 41, 3.0, { ox: .15 }),
  K(S0(13) - 0.4, 32.0, 30.2, 0.40, { tilt: 15, ox: -.15 }),
  K(T(13, 'Bir ming toqqiz yuz yetmish uchinchi', 0.4), 32.40, 30.55, 0.20, { tilt: 22, ox: -.15 }),
  K(T(13, 'Bir ming toqqiz yuz yetmish sakkizinchi', -1.2), 32.45, 30.6, 0.30, { tilt: 18, ox: -.15 }),
  K(T(13, 'Amerika Misrga', -0.6), -24, 36, 5.6),
  K(S1(13), -18, 36, 5.6),
  K(S0(14) - 0.4, 32.5, 30.2, 0.45, { tilt: 15, ox: .12 }),
  K(T(14, 'kuchli'), 32.5805, 30.0177, 0.0085, { tilt: 46, hd: -10, ox: .06 }),
  K(T(14, 'Olti kun'), 32.45, 30.6, 0.066, { ox: .14 }),
  K(T(14, 'Bitta kema'), 32.45, 30.6, 0.070, { ox: .14 }),
  K(S1(14), 32.42, 30.4, 0.6, { ox: .12 }),
  K(S0(15) - 0.4, 40, 18, 1.6, { ox: .12 }),
  K(T(15, 'Ikki ming yigirma uchinchi', 0.6), 42, 15.5, 0.85, { tilt: 14, ox: .12 }),
  K(T(15, 'Yirik', -0.9), 42.3, 14.6, 0.72, { tilt: 18, ox: .12 }),
  K(T(15, 'Yirik', 1.2), 30, -6, 6.0, { ox: .12 }),
  K(T(15, 'Daromad'), 34, 4, 5.8, { ox: .12 }),
  K(T(15, 'Ikki ming yigirma beshinchi', -0.3), 32.4, 30.5, 0.26, { tilt: 14, ox: .12 }),
  K(S1(15), 32.4, 30.5, 0.18, { tilt: 24, ox: .12 }),
  K(S0(16) - 0.4, 76, 28, 5.3, { ox: .12 }),
  K(T(16, 'Kanal boyidagi', -1.6), 64, 27, 4.4, { ox: .12 }),
  K(T(16, 'Kanal boyidagi', 0.7), 32.36, 29.62, 0.045, { tilt: 38, hd: 10, ox: .12 }),
  K(T(16, 'Ikki ming', -0.4), 32.37, 29.62, 0.022, { tilt: 46, hd: 16, ox: .10 }),
  K(T(16, 'Xitoyning Kosko', -1.0), 32.38, 29.66, 0.040, { tilt: 40, hd: 12, ox: .12 }),
  K(T(16, 'Xitoyning Kosko', 1.0), 32.4, 30.45, 0.14, { tilt: 8, ox: .12 }),
  K(T(16, 'Sharqiy', -0.2), 32.4, 30.5, 0.135, { tilt: 8, ox: .12 }),
  K(T(16, 'Sharqiy', 1.4), 32.35, 31.19, 0.026, { tilt: 40, hd: 6, ox: .1 }),
  K(T(16, 'Ayn', -0.5), 32.35, 31.20, 0.023, { tilt: 42, hd: 8, ox: .1 }),
  K(T(16, 'Ayn', 0.3), 32.45, 30.4, 0.12, { tilt: 24, ox: .1 }),
  K(T(16, 'Ayn', 1.3), 32.36, 29.61, 0.032, { tilt: 40, hd: 8, ox: .1 }),
  K(T(16, 'Amerika kanaldan', -0.5), 32.365, 29.62, 0.030, { tilt: 42, hd: 10, ox: .1 }),
  K(T(16, 'Amerika kanaldan', 1.6), 32.4, 30.4, 0.40),
  K(S1(16), 32.4, 30.4, 0.55),
  K(S0(17) - 0.4, 56.3, 26.6, 0.85, { tilt: 15, ox: .12 }),
  K(T(17, 'Neft yangi', -0.8), 56.6, 26.0, 0.95, { tilt: 12, ox: .12 }),
  K(T(17, 'Neft yangi', 1.0), 45, 25, 2.7, { ox: .12 }),
  K(T(17, 'Avgustda', -1.4), 40, 24, 2.3, { ox: .12 }),
  K(T(17, 'Avgustda', 0.6), 32.45, 30.27, 0.030, { tilt: 48, hd: -30, ox: .1 }),
  K(T(17, 'Kanal jonlansa', -0.5), 32.37, 30.385, 0.024, { tilt: 52, hd: -16, ox: .1 }),
  K(T(17, 'Kanal jonlansa', 1.4), 38, 22, 2.3, { ox: .1 }),
  K(T(17, 'Yopilsa', -0.3), 25, -10, 5.7, { ox: .1 }),
  K(T(17, 'Yaman'), 44, 14, 1.5, { ox: .1 }),
  K(S1(17), 44, 14.5, 1.6, { ox: .1 }),
  K(S0(18) - 0.4, 33, 28, 3.6),
  K(T(18, 'Sizningcha', -0.4), 32.6, 29.8, 1.3),
  K(T(18, 'Fikringizni', 0), 32.4, 30.4, 0.5, { tilt: 10 }),
  K(T(18, 'Keyingi', -0.3), 43.3, 12.8, 1.1, { tilt: 15, ox: .15 }),
  K(T(18, 'Videoga'), 40, 20, 5.0),
  K(END, 25, 20, 6.6),
].sort((a, b) => a.t - b.t);

CAM.forEach(k => { if (k.alt < 0.05) k.alt *= 0.5; k.tilt ??= 0; k.hd ??= 0; k.ox ??= 0; k.oy ??= 0; });
function camAt(t) {
  let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1].t) i++;
  const a = CAM[i], b = CAM[i + 1]; const p = ease(prog(t, a.t, b.t));
  let dl = b.lon - a.lon; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
  // log-masshtabda balandlik — sho'ng'ish silliq bo'ladi
  return { lon: a.lon + dl * p, lat: lerp(a.lat, b.lat, p), alt: Math.exp(lerp(Math.log(a.alt), Math.log(b.alt), p)),
    tilt: lerp(a.tilt, b.tilt, p), hd: lerp(a.hd, b.hd, p), ox: lerp(a.ox, b.ox, p), oy: lerp(a.oy, b.oy, p) };
}
function applyCam(c) {
  let alt = c.alt;
  if (V) alt *= alt > 0.8 ? 1.5 : 1.4;
  const tgt = ll2v(c.lon, c.lat, 1), n = tgt.clone().normalize();
  const north = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
  const east = new THREE.Vector3().crossVectors(north, n);
  const fwd = north.clone().multiplyScalar(Math.cos(c.hd * DEG)).addScaledVector(east, Math.sin(c.hd * DEG));
  const tl = c.tilt * DEG;
  const dir = n.clone().multiplyScalar(Math.cos(tl)).addScaledVector(fwd, -Math.sin(tl));
  camera.position.copy(tgt).addScaledVector(dir, alt);
  camera.up.copy(fwd).multiplyScalar(Math.cos(tl)).addScaledVector(n, Math.sin(tl));
  camera.lookAt(tgt);
  const h = camera.position.length() - 1;
  camera.near = Math.max(0.0003, h * 0.35); camera.far = camera.position.length() + 55;
  const ox = V ? 0 : c.ox, oy = V ? c.oy - 0.02 : c.oy;
  camera.setViewOffset(W, H, -ox * W, -oy * H, W, H);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  return h;
}

// Quyosh: kamera qaragan joy doim kunduz, uzoq rejalarda terminator ko'rinadi
function sunAt(t) {
  const c = camAt(t); const far = prog(c.alt, 1.2, 4.5);
  return ll2v(c.lon - lerp(12, 42, far), lerp(c.lat * 0.4, 4, far), 1).normalize();
}
const SPEED = t => 1;
const FT = [0]; const FT_DT = 1 / 60; for (let k = 1; k * FT_DT < END + 2; k++) FT.push(FT[k - 1] + SPEED(k * FT_DT) * FT_DT);
const flowT = t => FT[Math.min(FT.length - 1, Math.max(0, Math.round(t / FT_DT)))];

// ───────────────────────── Obyektlar ─────────────────────────
let LN = {}, FL = {}, COL = {}, outlines = {};
function arcPath(a, b, h = 0.06, n = 120) {
  const va = ll2v(...a).normalize(), vb = ll2v(...b).normalize(); const ang = va.angleTo(vb); const pts = [];
  for (let i = 0; i <= n; i++) { const s = i / n; const v = new THREE.Vector3().copy(va).multiplyScalar(Math.sin((1 - s) * ang)).addScaledVector(vb, Math.sin(s * ang)).divideScalar(Math.sin(ang) || 1);
    pts.push(v.normalize().multiplyScalar(1.0015 + h * Math.sin(Math.PI * s))); }
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
function lineFromPath(path, color, width = 3) {
  const g = new LineGeometry(); g.setPositions(path.pts.flatMap(p => [p.x, p.y, p.z]));
  const m = new LineMaterial({ color, linewidth: width, transparent: true, opacity: 0, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending });
  m.resolution.set(W, H); const l = new Line2(g, m); l.frustumCulled = false; l.renderOrder = 5;
  l.userData = { path, n: path.pts.length - 1 }; scene.add(l); lines.push(l); return l;
}
function arc(key, a, b, color, h = 0.06, width = 3, fl = {}) {
  LN[key] = lineFromPath(arcPath(a, b, h), color, width);
  FL[key] = new Flow([LN[key].userData.path], { n: 18, color, size: 9, speed: 0.06, trail: 10, trailGap: 0.006, seed: key.length * 7, ...fl });
}
function route(key, coords, color, width = 3, fl = {}, opts = {}) {
  LN[key] = makeLine(coords, color, width, opts);
  FL[key] = new Flow([LN[key].userData.path], { n: 40, color, size: 7, speed: 0.03, trail: 8, trailGap: 0.003, seed: key.length * 13, ...fl });
}
// chiziq + oqim birga: a..b oralig'ida chiziladi, ko'rinadi
function drawR(key, a, b, op = 0.9, fop = 1, drawDur = 1.6) {
  const o = W_(a, b, 0.6, 0.8); if (o <= 0) return; setLine(LN[key], o * op, eo(prog(NOW, a, a + drawDur)));
  if (FL[key]) FL[key].update(flowT(NOW), o * fop * prog(NOW, a + drawDur * 0.6, a + drawDur + 0.4));
}
const MOS = [37.62, 55.75], PRA = [14.42, 50.08], CAI = [31.24, 30.04], WAS = [-77.04, 38.9], LON = [-0.12, 51.5], BOM = [72.88, 19.07];
const CYP = [32.98, 34.6], MAL = [14.5, 35.9], PS = [32.3, 31.27];
function buildObjects() {
  egShip = mkShip(5);
  shipPath = slerpPath(LANE.slice(2, -4), 1.0, 0.004);
  for (let i = 0; i < 34; i++) laneShips.push(mkShip(i + 1)); for (let i = 0; i < 14; i++) lakeShips.push(mkShip(i + 60));
  const lanePath = slerpPath(LANE, 1.00005, 0.01);
  FL.lane = new Flow([lanePath], { n: 160, color: 0xFFE7C2, size: 5.5, speed: 0.006, trail: 7, trailGap: 0.0004, spread: 0.0016, seed: 3, bidir: true });
  LN.canal = makeLine(CANAL, 0xE9A23B, 5, { r: 1.00004, step: 0.004 });
  LN.front = makeLine(CANAL, 0xEF4B4B, 8, { r: 1.00004, step: 0.004 });
  route('suezR', ROUTES.suez_route, 0xE9A23B, 3, { n: 60, size: 7, speed: 0.02, trail: 10, trailGap: 0.004 }, { step: 0.2 });
  route('capeR', ROUTES.cape_route, 0xEF6B5B, 3, { n: 70, size: 7, speed: 0.016, trail: 10, trailGap: 0.004 }, { step: 0.2 });
  route('brit', [LON, [-9.5, 43], [-9.8, 37.5], [-5.6, 35.95], MAL, PS, [32.56, 29.9], [34.5, 26.5], [38, 21], [43.4, 12.6], [45.0, 12.7], [60, 15], BOM], 0xE9A23B, 3, { n: 40 }, { step: 0.2 });
  arc('mosPra', MOS, PRA, 0xEF4B4B, 0.05); arc('praCai', PRA, CAI, 0xEF4B4B, 0.07); arc('mosCai', MOS, CAI, 0xEF4B4B, 0.07);
  arc('mosCai2', MOS, CAI, 0xEF4B4B, 0.09, 4, { n: 40, size: 11 });
  arc('wasCai', WAS, CAI, 0x5CC8EC, 0.16, 4, { n: 30, size: 11, speed: 0.04 });
  arc('shaSuez', [121.5, 31.2], [32.4, 30.3], 0xEF4B4B, 0.12, 4, { n: 40, size: 11, speed: 0.04 });
  // 1956
  route('isr56a', [[34.4, 31.3], [33.6, 30.95], [32.65, 30.75]], 0xEF4B4B, 9, { n: 18, size: 10, speed: 0.25 });
  route('isr56b', [[34.6, 30.5], [33.6, 30.25], [32.7, 30.3]], 0xEF4B4B, 9, { n: 18, size: 10, speed: 0.25 });
  route('isr56c', [[34.9, 29.55], [34.0, 29.35], [32.75, 29.95]], 0xEF4B4B, 9, { n: 18, size: 10, speed: 0.25 });
  arc('cypPS', CYP, PS, 0xFF8A5B, 0.02, 7, { n: 24, size: 10, speed: 0.2 });
  arc('malPS', MAL, PS, 0xFF8A5B, 0.04, 5, { n: 30, size: 9, speed: 0.08 });
  // 1967
  route('egy67', [[31.3, 30.1], [32.3, 30.45], [33.4, 30.55], [34.1, 30.8]], 0xE9A23B, 9, { n: 18, size: 10, speed: 0.25 });
  route('isr67a', [[34.3, 31.35], [33.3, 31.05], [32.4, 31.0]], 0xEF4B4B, 10, { n: 18, size: 11, speed: 0.3 });
  route('isr67b', [[34.6, 30.6], [33.6, 30.45], [32.6, 30.4]], 0xEF4B4B, 10, { n: 18, size: 11, speed: 0.3 });
  route('isr67c', [[34.85, 29.7], [33.9, 29.55], [32.7, 30.0]], 0xEF4B4B, 10, { n: 18, size: 11, speed: 0.3 });
  route('isr67d', [[34.9, 29.5], [34.5, 28.6], [34.3, 27.9]], 0xEF4B4B, 8, { n: 14, size: 10, speed: 0.3 });
  // 1973: kanalni sharqqa kesib o'tish
  [31.05, 30.85, 30.6, 30.02].forEach((la, i) => route('x73' + i, [[32.18, la], [32.52, la + 0.02]], 0x4FD18B, 9, { n: 10, size: 10, speed: 0.6 }, { step: 0.02 }));
  // 2026: Sharq–G'arb quvuri va Qizil dengiz orqali Suvayshga
  route('pipe', [[50.1, 26.3], [47, 25.2], [42, 24.6], [38.06, 24.09]], 0x4FD18B, 5, { n: 30, size: 9, speed: 0.05 });
  route('yanSuez', [[38.06, 24.09], [36.2, 26.2], [34.2, 27.9], [32.75, 29.25], [32.60, 29.5], [32.56, 29.85], ...[...CANAL].reverse(), [32.0, 31.8], [30, 33]], 0x4FD18B, 4, { n: 40, size: 8, speed: 0.04 });
  const meshFor = code => topojson.mesh(topo, topo.objects.countries, (a, b) => (+a.id === ISO[code]) !== (b && +b.id === ISO[code]) || (a === b && +a.id === ISO[code]));
  for (const code of HL) {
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

// ───────── 3D konteyner kemalari (past parvozlarda) ─────────
const SHIPM = [];
function mkShip(seed) {
  const g = new THREE.Group(); let s = seed * 7919 + 13; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const face = (c) => [0.78, 0.62, 1.0, 0.4, 0.9, 0.55].map(k => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));   // x: uzunlik, y: balandlik, z: en
  const add = (w, hh, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), face(c)); m.position.set(x, y, z); g.add(m); };
  const hull = [0x1d3557, 0x7a1f1f, 0x20443a, 0x23272e][Math.floor(rnd() * 4)];
  add(0.90, 0.055, 0.15, -0.03, 0.028, 0, hull); add(0.09, 0.055, 0.085, 0.46, 0.028, 0, hull);
  add(0.045, 0.17, 0.13, -0.33, 0.13, 0, 0xe9e6df);
  const col = [0xb5402f, 0x2f6fa8, 0xd9a441, 0x3f7f5f, 0xc9c9c4, 0x8a4b2a];
  for (let i = 0; i < 11; i++) { const x = -0.42 + i * 0.077; if (Math.abs(x + 0.33) < 0.05) continue; for (let k = 0; k < 3; k++) add(0.066, 0.05 + rnd() * 0.045, 0.042, x, 0.09, (k - 1) * 0.046, col[Math.floor(rnd() * 6)]); }
  const wk = new THREE.BufferGeometry(); wk.setAttribute('position', new THREE.Float32BufferAttribute([-0.4, 0.003, 0.05, -0.4, 0.003, -0.05, -1.9, 0.003, 0.0, 0.42, 0.003, 0.06, -1.3, 0.003, 0.26, -0.4, 0.003, 0.07, 0.42, 0.003, -0.06, -0.4, 0.003, -0.07, -1.3, 0.003, -0.26], 3));
  const wm = new THREE.Mesh(wk, new THREE.MeshBasicMaterial({ color: 0xcfe6ee, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })); g.add(wm);
  g.userData.wake = wm; g.visible = false; g.traverse(o => { o.frustumCulled = false; }); scene.add(g); SHIPM.push(g); return g;
}
function putShip(g, p, q, len, wake = true) { // p — joy, q — oldinga nuqta (birlik sferada)
  const up = p.clone().normalize(); const f = q.clone().sub(p); f.addScaledVector(up, -f.dot(up)).normalize(); const z = new THREE.Vector3().crossVectors(f, up);
  g.matrixAutoUpdate = false; g.matrix.makeBasis(f.clone().multiplyScalar(len), up.clone().multiplyScalar(len), z.multiplyScalar(len)).setPosition(up.multiplyScalar(1.00003));
  g.userData.wake.visible = wake; g.visible = true;
}
let egShip; const laneShips = [], lakeShips = []; let shipPath = null;
function shipsOnLane(h, op) {
  if (h > 0.16 || op < 0.05) return; const len = clamp(h * 0.042, 0.00016, 0.0011); const n = laneShips.length;
  for (let i = 0; i < n; i++) {
    // ikki karvon: janubga va shimolga
    const dir = i % 2 ? 1 : -1; let s = ((i / n + NOW * 0.0011 * dir) % 1 + 1) % 1; const a = at(shipPath, s), b = at(shipPath, clamp(s + 0.0015 * dir));
    if (a.distanceTo(b) < 1e-7) continue; putShip(laneShips[i], a, b, len);
  }
}

function setHL(code, amt, color) { if (amt <= 0.001) return; const i = HL.indexOf(code); hlAmt[i] = Math.max(hlAmt[i], amt); if (color) hlColor[i].set(color); if (outlines[code]) outlines[code].material.opacity = Math.max(outlines[code].material.opacity, amt * 0.85 * prog(CAMH, 0.05, 0.18)); }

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
  const t = tt + T0; NOW = t; let flashO = 0;
  frameNo = Math.round(tt * 30);
  const c = camAt(t); const h = applyCam(c);
  const h_ = h; CAMH = h; const sd = sunAt(t); globeU.sunDir.value.copy(sd); globeU.camPos.value.copy(camera.position);
  sun.position.copy(sd).multiplyScalar(45);
  globeU.po.value.set(1 - prog(h, 0.75, 1.25), 1 - prog(h, 0.30, 0.5), 1 - prog(h, 0.05, 0.085));
  globeU.lowK.value = 1 - prog(h, 0.14, 0.30);
  cloudU.k.value = 0.55 * prog(h, 0.6, 1.6);
  atmoU.k.value = prog(h, 0.25, 0.9);
  globeU.hazeK.value = 0.35 + 0.65 * prog(h, 0.05, 0.6);
  starsMat.color.setScalar(0.42 * prog(h, 0.3, 1.2));
  globeU.dimA.value = 0; globeU.nightK.value = 1.7; globeU.dayK.value = 0.8; globeU.specK.value = 0.08 + 0.32 * prog(h, 0.8, 3.0);
  for (let i = 0; i < 12; i++) hlAmt[i] = 0;
  for (const k in outlines) if (k !== 'all') outlines[k].material.opacity = 0;
  outlines.all.material.opacity = 0.10 * prog(h, 0.04, 0.12);
  SHIPM.forEach(g => { g.visible = false; });
  lines.forEach(l => { l.visible = false; l.material.opacity = 0; });
  for (const k in FL) { FL[k].obj.visible = false; FL[k].mat.uniforms.op.value = 0; }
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
  corner.style.opacity = (win(t, S0(3), END - 8, 1, 1) * 0.85).toFixed(3);

  // Bob kartalari
  for (let i = 0; i < NS; i++) {
    if (!CARD[i]) continue;
    const a = SEC[i].t0 - GAP[i] - 0.1, b = SEC[i].t0 + 1.6, o = win(t, a, b, 0.45, 0.5);
    if (o > 0) { show(chapCards[i], o, `translateY(-50%) translateX(${(1 - eo(prog(t, a, a + 0.8))) * -40}px)`); chapCards[i].querySelector('.ln').style.width = (eo(prog(t, a + 0.2, a + 1.2)) * 260) + 'px'; }
  }
  const HIST = (k0, k1, amt) => { const o = win(t, S0(k0) - 1.2, S1(k1) + 0.6, 1.2, 1.2); sepia = Math.max(sepia, amt * o); };
  HIST(6, 8, 0.6); HIST(10, 13, 0.38);

  // ═════════ 1. KIRISH ═════════
  if (t < S1(1) + 3) {
    const a1 = T(1, 'Ikki ming'), a2 = T(1, 'Ikki yil'), a3 = T(1, 'Misr'), a4 = T(1, 'Kim yutdi'), a5 = T(1, 'Va nega');
    up(s1stat, a1 + 0.2, a2); count(s1stat, a1 + 0.2, 26434, 0, 2.6);
    up(s1stat2, a2, a3 + 0.4);
    drawR('suezR', a1 + 0.6, a3 + 0.6, 0.5, 0.9, 3.0);
    setHL('EGY', 0.42 * W_(a2 - 0.2, a4 + 1, 1, 1), 0xE9A23B);
    pinA(ocF, [31.2, 32.4], a3 + 0.6, a5, .5, .5); pinA(ocH, [32.75, 29.55], a3 + 0.6, a5, .5, .5);
    measure(LN.canal, m40, NOW, a3 + 0.8, a4 + 0.2, [32.48, 30.6], p => `≈ ${Math.round(p * 193)} km`); m40.style.marginLeft = '110px';
    pinA(pPS, P.portSaid, a3 + 1.2, a5); pinA(pSZ, P.suez, a3 + 1.4, a5);
    laneOp.push(0.7 * W_(a3, a5 + 1.5, 1.2, 1.0));
    up(t1a, a3, a4 - 0.1);
    up(q1, a4, a5 + 0.3);
    up(trio, a5 + 0.4, S1(1) + 1.0);
    setHL('USA', 0.5 * W_(T(1, 'Amerika'), S1(1) + 1, .6, .8), 0x5CC8EC); setHL('CHN', 0.5 * W_(T(1, 'Xitoy'), S1(1) + 1, .6, .8), 0xEF4B4B); setHL('RUS', 0.5 * W_(T(1, 'Sovet'), S1(1) + 1, .6, .8), 0xE9A23B);
  }
  // ═════════ 2. SALOM ═════════
  if (t > S0(2) - 1 && t < S1(2) + 4) {
    const a = T(2, 'seriyasining'), b = T(2, 'Hormuz'), c = T(2, 'Dunyoning');
    up(series, a - 0.3, c - 0.2);
    pinA(pHor, P.hormuz, b, c); pinA(pMal, P.malacca, b + 0.3, c); pinA(pSuez2, [32.4, 30.3], T(2, 'Suvaysh'), c + 0.4);
    const tp = prog(t, c, c + 1.2);
    if (show(title, W_(c, S1(2) + 1.6, .5, .6), `translateY(-50%) scale(${lerp(1.08, 1.0, eo(tp)) + prog(t, c + 1.2, c + 4) * 0.02})`) !== false) title.querySelector('.m').style.letterSpacing = lerp(0.24, 0.06, eo(tp)) + 'em';
    setHL('EGY', 0.3 * W_(c, S1(2) + 1.5), 0xE9A23B);
  }
  // ═════════ 3. GEOGRAFIYA ═════════
  if (t > S0(3) - 2 && t < S1(3) + 2) {
    const a = T(3, 'Kanal'), b = T(3, 'Shimolda'), c = T(3, 'Uzunligi'), d = T(3, 'chuqurligi'), e = T(3, 'shlyuzi'), f = T(3, 'Bir tomoni'), g = T(3, 'Har kuni'), h = T(3, 'Ular bilan');
    setLine(LN.canal, 0.85 * W_(a, f + 1, .6, .8), eo(prog(t, a, a + 2)));
    pinA(ocF, [32.0, 31.65], a + 0.3, c); pinA(ocH, [32.62, 29.75], a + 0.8, c);
    pinA(pPS3, P.portSaid, b, f); pinA(pSZ3, P.suez, T(3, 'janubda'), f); pinA(pIsm, P.ismailia, b + 1.2, f);
    up(s3a, c, d); up(s3b, d, e); up(s3c, e, f);
    pin(afr, [31.4, 30.25], W_(f, g + 0.4)); pin(asia, [33.4, 30.4], W_(T(3, 'Osiyo'), g + 0.4));
    setHL('EGY', 0.25 * W_(f, g + 0.4), 0xF3E2BE);
    laneOp.push(0.9 * W_(g - 0.8, S1(3) + 2.2, 1.0, 1.0));
    up(s3d, g, h); FULL(fQan, t, h + 0.3, S1(3) + 1.5, 1.04, 1.16, 30, 'El-Qantara koʻprigi, Suvaysh kanali · 2008 · Wikimedia Commons (CC BY 2.0)'); up(low3, h, S1(3) + 1.0);
  }
  // ═════════ 4. IKKI YO'L ═════════
  if (t > S0(4) - 1.5 && t < S1(4) + 2) {
    const a = T(4, 'Xitoydan'), b = T(4, 'Kanal yopilsa'), c = T(4, 'Bu olti'), d = T(4, 'Yoqilgi');
    drawR('suezR', a, S1(4) + 1, 0.8, 1, 2.6); up(s4a, a + 0.3, S1(4) + 0.8); count(s4a, a + 0.3, 19300, 0, 2.2);
    drawR('capeR', b, S1(4) + 1, 0.8, 1, 3.0); up(s4b, b + 0.4, S1(4) + 0.8, '', .5, .6); count(s4b, b + 0.4, 25900, 0, 2.6);
    pinA(pSha, [121.5, 31.2], a, S1(4) + 1); pinA(pRot, [4.4, 51.9], a + 0.6, S1(4) + 1); pinA(pCape, [18.47, -34.36], b + 0.8, S1(4) + 1);
    const so = W_(c, d, .3, .5); if (so > 0) { show(stamp4, so, `translate(-50%,-50%) rotate(-8deg) scale(${lerp(1.6, 1, eo(prog(t, c, c + 0.4)))})`); stamp4.style.left = '1300px'; stamp4.style.top = '360px'; }
    up(low4a, T(4, 'bir-ikki', -0.1), d - 0.1); up(low4b, d, S1(4) + 0.8);
  }
  // ═════════ 5. RAQAMLAR ═════════
  if (t > S0(5) - 1.5 && t < S1(5) + 2) {
    const a = T(5, 'Oddiy'), b = T(5, 'dengiz'), c = T(5, 'Ikki ming yigirma'), d = T(5, 'Ikki ming on'), e = T(5, 'Bu Misr');
    setHL('EGY', 0.5 * W_(S0(5) - 1, S1(5) + 1.5), 0xE9A23B);
    FULL(fPS, t, b + 0.6, c - 0.5, 1.14, 1.03, -30, 'Kanaldagi konteyner kemasi · 2007 · Wikimedia Commons (CC BY 2.0)');
    up(s5a, a, c - 0.2); count(s5a, a, 12, 0, 1.2); up(s5b, b, c - 0.2); count(s5b, b, 9, 0, 1.2);
    up(s5c, c, e); count(s5c, c + 0.4, 10.3, 1, 1.6); up(s5d, d, e); count(s5d, d, 40, 0, 1.4);
    up(low5, e, S1(5) + 0.8);
    laneOp.push(0.9 * W_(S0(5) - 1, S1(5) + 1));
  }
  // ═════════ 6. QURILISH VA BRITANIYA ═════════
  if (t > S0(6) - 2 && t < S1(6) + 2) {
    const a = T(6, 'Kanalni'), y = T(6, 'bir ming sakkiz yuz ellik'), b = T(6, 'On yil'), c = T(6, 'Minglab odam'), d = T(6, 'Bir ming sakkiz yuz oltmish'), e = T(6, 'Qarzga'), f = T(6, 'Shundan');
    kbA(ph6a, a, b + 0.3, 1290, 190, 1.0, 1.08, 2);
    if (up(yearEl6, y, b) > 0) yearEl6.innerHTML = '1859<small>qazish boshlandi</small>';
    kbA(ph6b, b, d - 0.2, 1120, 220, 1.02, 1.12, -1.5); up(s6a, b + 0.4, c + 0.2); up(low6a, c, d - 0.3);
    const fo = fullKB(full6, t, d - 0.3, e + 0.2, 1.04, 1.14, 30); if (fo > 0) up(cap6, d + 0.3, e);
    pinA(pPS, P.portSaid, a, b);
    up(low6b, e, f - 0.2); setHL('GBR', 0.6 * W_(e, S1(6) + 1.5), 0xE9A23B); setHL('EGY', 0.3 * W_(e, S1(6) + 1.5), 0xF3E2BE);
    drawR('brit', f - 0.4, S1(6) + 1.2, 0.85, 1, 2.6); up(card6, f + 0.3, S1(6) + 1.0, 'translateY(-50%)');
    pinA(pLon, LON, f, S1(6) + 1.2); pinA(pBom, BOM, f + 1.4, S1(6) + 1.2);
  }
  // ═════════ 7. ASVON ═════════
  if (t > S0(7) - 2 && t < S1(7) + 2) {
    const a = T(7, 'Bir ming'), b = T(7, 'Amerika'), c = T(7, 'Lekin'), d = T(7, 'Chexoslovakiya'), e = T(7, 'Vashington'), f = T(7, 'Bir ming toqqiz yuz ellik oltinchi'), g = T(7, 'Bir hafta'), h = T(7, 'Togonni');
    pinA(pAsw, [32.88, 23.97], a, c + 0.4); pin(pNile, [31.1, 26.2], W_(a, c));
    up(s7a, b, c); setHL('USA', 0.5 * W_(b, c), 0x5CC8EC); setHL('GBR', 0.5 * W_(b, c), 0x5CC8EC);
    drawR('mosPra', c + 0.4, e, 0.9, 1, 1.2); drawR('praCai', d - 0.2, e, 0.9, 1, 1.4);
    pinA(pMos, MOS, c + 0.4, e); pinA(pPra, PRA, c + 0.8, e); pinA(pCai, CAI, d, e);
    up(s7b, d, e); setHL('RUS', 0.45 * W_(c, e), 0xEF4B4B);
    if (up(yearEl7, f, g) > 0) yearEl7.innerHTML = '19-iyul, 1956<small>Vashington kreditdan voz kechdi</small>';
    const so = W_(f + 0.8, g, .3, .5); if (so > 0) { show(stamp7, so, `translate(-50%,-50%) rotate(-8deg) scale(${lerp(1.6, 1, eo(prog(t, f + 0.8, f + 1.2)))})`); stamp7.style.left = '560px'; stamp7.style.top = '560px'; }
    kbA(ph7, g - 0.2, h, 1300, 170, 1.0, 1.08, 2);
    setLine(LN.canal, 0.9 * W_(g, S1(7) + 1), eo(prog(t, g, g + 1.2)));
    const s2 = W_(g + 1.4, h - 0.2, .3, .5); if (s2 > 0) { show(stamp7b, s2, `translate(-50%,-50%) rotate(-6deg) scale(${lerp(1.6, 1, eo(prog(t, g + 1.4, g + 1.8)))})`); stamp7b.style.left = '560px'; stamp7b.style.top = '640px'; }
    up(quote7, h, S1(7) + 1.2);
  }
  // ═════════ 8. 1956 ═════════
  if (t > S0(8) - 2 && t < S1(8) + 2) {
    const a = T(8, 'Britaniya'), b = T(8, 'Lekin Amerika'), c = T(8, 'Sovet'), d = T(8, 'Ular orqaga'), e = T(8, 'Oshanda'), f = T(8, 'Togonni ham');
    setHL('EGY', 0.3 * W_(a - 1, e), 0xF3E2BE); setHL('ISR', 0.5 * W_(a - 1, b), 0xEF4B4B);
    drawR('isr56a', a, b, 1, 1, 1.4); drawR('isr56b', a + 0.3, b, 1, 1, 1.4); drawR('isr56c', a + 0.6, b, 1, 1, 1.4);
    drawR('cypPS', T(8, 'Frantsiya'), b, 1, 1, 1.2); pinA(pCyp, CYP, T(8, 'Frantsiya'), b); pinA(pIsr, [34.85, 31.9], T(8, 'Isroil'), b);
    up(legend8, a + 0.4, b); kbA(ph8, T(8, 'urush'), b, 1130, 200, 1.0, 1.1, -1.5);
    setHL('GBR', 0.5 * W_(a, d), 0xFF8A5B); setHL('FRA', 0.5 * W_(a, d), 0xFF8A5B);
    up(low8a, b, c - 0.1); setHL('USA', 0.4 * W_(b, d), 0x5CC8EC);
    up(low8b, c, d); drawR('mosCai', c, e, 0.9, 1, 1.2); setHL('RUS', 0.55 * W_(c, f), 0xEF4B4B);
    up(card8, e, f - 0.2, 'translateY(-50%)');
    kbA(ph8b, f, S1(8) + 0.8, 1120, 230, 1.0, 1.08, 1.5); up(s8, T(8, 'ikki bosqich'), S1(8) + 0.8); pinA(pAsw, [32.88, 23.97], f, S1(8) + 1);
  }
  // ═════════ 9. OBUNA ═════════
  if (t > S0(9) - 1 && t < S1(9) + 1.5) {
    const o = W_(S0(9) - 0.2, S1(9) + 0.8, .5, .6); if (o > 0) { show(cta9, o, `translateY(-50%) scale(${lerp(0.96, 1, eo(prog(t, S0(9), S0(9) + 0.8)))})`); expo = Math.min(expo, 1 - 0.35 * o); }
  }
  // ═════════ 10. 1967 ═════════
  if (t > S0(10) - 2 && t < S1(10) + 2) {
    const a = T(10, 'Avval'), b = T(10, 'Bir ming'), c = T(10, 'Xabar yolgon'), d = T(10, 'Shunga'), e = T(10, 'BMT'), f = T(10, 'Tiran'), g = T(10, 'Isroil neftining'), h = T(10, 'Bitta');
    pinA(pJor, [35.6, 32.4], a, b); setHL('SYR', 0.5 * W_(a, b + 2), 0xE9A23B); setHL('ISR', 0.5 * W_(a, b + 2), 0x5CC8EC);
    if (up(yearEl10, b, c) > 0) yearEl10.innerHTML = '13-may, 1967<small>Moskva → Qohira</small>';
    drawR('mosCai', b + 0.5, d, 1, 1, 1.4); pinA(pMos, MOS, b + 0.4, d); pinA(pCai, CAI, b + 1, d);
    const so = W_(c, d + 0.2, .3, .5); if (so > 0) { show(stamp10, so, `translate(-50%,-50%) rotate(-8deg) scale(${lerp(1.6, 1, eo(prog(t, c, c + 0.4)))})`); stamp10.style.left = '1250px'; stamp10.style.top = '420px'; }
    drawR('egy67', d, h + 1, 1, 1, 1.6); pin(pSin, [33.8, 29.3], W_(d, h)); setHL('EGY', 0.35 * W_(d, h + 1), 0xE9A23B);
    up(low10, e, f - 0.1);
    pinA(pTir, [34.46, 27.98], f, S1(10) + 1); const s2 = W_(f + 0.6, g + 0.6, .3, .5); if (s2 > 0) stampAt(stamp10b, [34.35, 27.35], s2, t, f + 0.6);
    up(s10, g, h); up(q10, h, S1(10) + 0.8);
  }
  // ═════════ 11. OLTI KUNLIK URUSH ═════════
  if (t > S0(11) - 2 && t < S1(11) + 2.5) {
    const a = T(11, 'Beshinchi'), b = T(11, 'Olti kun'), c = T(11, 'Suvaysh front'), d = T(11, 'Kanal ichida'), e = T(11, 'ulardan'), f = T(11, 'Ular qancha'), g = T(11, 'Sakkiz yil', 0, 2), h = T(11, 'Kemalarni');
    if (up(yearEl11, a, b - 0.1) > 0) yearEl11.innerHTML = '5-iyun, 1967<small>Olti kunlik urush</small>';
    flashO = Math.max(flashO, 0.5 * (1 - prog(t, a, a + 0.5)) * (t >= a ? 1 : 0));
    ['isr67a', 'isr67b', 'isr67c', 'isr67d'].forEach((k, i) => drawR(k, a + 0.4 + i * 0.3, c + 1, 1, 1, 1.6));
    setHL('ISR', 0.5 * W_(a - 1, c + 1), 0xEF4B4B); setHL('EGY', 0.3 * W_(a - 1, c + 1), 0xF3E2BE);
    up(s11a, b, c);
    setLine(LN.front, W_(c - 0.3, d + 0.6, .5, .8), eo(prog(t, c - 0.3, c + 1.2))); FULL(f67, t, c + 0.5, d + 0.2, 1.04, 1.14, 25, 'Kanalning sharqiy qirgʻogʻi, Ismoiliya roʻparasi · 22-iyun, 1967 · Wikimedia Commons (CC BY-SA 4.0)'); up(low11, c, d - 0.1);
    up(s11b, d, f - 0.2); up(s11c, e, f - 0.2); pin(pBit, [32.4, 30.4], W_(e, f + 2));
    const so = W_(e, S1(11) + 2.2, .6, .6); shipEls.forEach((s, i) => pin(s, SHIPS[i], so * clamp((t - e - i * 0.08) / 0.3) * prog(h_, 0.024, 0.034)));
    if (so > 0.02) lakeShips.forEach((s, i) => { const p = ll2v(...SHIPS[i]), q = ll2v(SHIPS[i][0] + 0.02 * Math.cos(i * 1.9), SHIPS[i][1] + 0.02 * Math.sin(i * 1.9)); putShip(s, p, q, clamp(h_ * 0.034, 0.0002, 0.0012) * eo(clamp((t - e - i * 0.08) / 0.5)) + 1e-6, false); });
    up(q11, f, g - 0.1);
    up(big11, g, h - 0.1); up(title11, h, S1(11) + 2.2);
    if (t > h - 0.5) { sepia = Math.max(sepia, 0.5 * W_(h - 0.5, S1(11) + 2.2, 1, 1)); tint = [1.06, 1.0, 0.82]; }
  }
  // ═════════ 12. SOVET QALQONI ═════════
  if (t > S0(12) - 2 && t < S1(12) + 2) {
    const a = T(12, 'Urushdan'), b = T(12, 'ikki milliard'), c = T(12, 'bir yuz ellikta'), d = T(12, 'Misrda'), e = T(12, 'Bir ming toqqiz yuz ellik beshinchi'), f = T(12, 'Misr Moskvaning');
    setHL('RUS', 0.55 * W_(a - 1, S1(12) + 1), 0xEF4B4B); setHL('EGY', 0.45 * W_(a - 1, S1(12) + 1), 0xEF6B5B);
    drawR('mosCai2', a, S1(12) + 1, 1, 1, 1.6); pinA(pMos, MOS, a, S1(12) + 1); pinA(pCai, CAI, a + 0.5, S1(12) + 1);
    up(s12a, b - 0.3, d - 0.1); count(s12a, b - 0.3, 2.5, 1, 1.3); up(s12b, c, d - 0.1);
    up(s12c, d, e - 0.1); count(s12c, d, 15000, 0, 1.4);
    barsA(bars12, e, f - 0.1, [380, 860]); up(card12, f, S1(12) + 1, 'translateY(-50%)');
  }
  // ═════════ 13. VASHINGTON TOMON ═════════
  if (t > S0(13) - 2 && t < S1(13) + 2) {
    const a = T(13, 'Lekin'), b = T(13, 'Bir ming toqqiz yuz yetmish uchinchi'), c = T(13, 'bir ming toqqiz yuz yetmish beshinchi'), d = T(13, 'Bir ming toqqiz yuz yetmish sakkizinchi'), e = T(13, 'Amerika Misrga'), f = T(13, 'Misr Moskvadan');
    if (up(yearEl13, a, b) > 0) yearEl13.innerHTML = '1972<small>Anvar Sadat</small>';
    const so = W_(a + 1.2, b, .3, .5); if (so > 0) { show(stamp13, so, `translate(-50%,-50%) rotate(-6deg) scale(${lerp(1.5, 1, eo(prog(t, a + 1.2, a + 1.6)))})`); stamp13.style.left = '560px'; stamp13.style.top = '560px'; stamp13.style.fontSize = '40px'; }
    setLine(LN.canal, 0.7 * W_(S0(13) - 1, d), 1);
    [0, 1, 2, 3].forEach(i => drawR('x73' + i, b + i * 0.25, c + 0.6, 1, 1, 0.8)); kbA(ph13a, b, c + 0.4, 1150, 200, 1.0, 1.1, -1.5);
    const s2 = W_(c, d - 0.2, .3, .5); if (s2 > 0) stampAt(stamp13b, [32.9, 30.6], s2, t, c);
    kbA(ph13b, d - 0.2, e + 0.4, 1150, 210, 1.0, 1.08, 1.5);
    drawR('wasCai', e - 0.4, S1(13) + 1, 1, 1, 1.8); pinA(pWas, WAS, e - 0.4, S1(13) + 1); pinA(pCai13, CAI, e, S1(13) + 1);
    setHL('USA', 0.55 * W_(e - 0.4, S1(13) + 1), 0x5CC8EC); setHL('EGY', 0.45 * W_(e - 0.4, S1(13) + 1), 0x5CC8EC);
    up(s13, e + 0.2, f); FULL(fUSS, t, T(13, 'kanal esa', -0.2), S1(13) + 1.2, 1.04, 1.13, 25, 'USS «Oscar Austin» Suvaysh kanalidan oʻtmoqda · AQSh harbiy-dengiz kuchlari (jamoat mulki)'); up(low13, f, S1(13) + 0.9);
  }
  // ═════════ 14. EVER GIVEN ═════════
  if (t > S0(14) - 2 && t < S1(14) + 2) {
    const a = T(14, 'Ikki ming'), b = T(14, 'Tort yuz'), c = T(14, 'kuchli'), d = T(14, 'Olti kun'), e = T(14, 'Bitta kema');
    if (up(yearEl14, a, b + 1) > 0) yearEl14.innerHTML = 'mart, 2021<small>Ever Given</small>';
    setLine(LN.canal, 0.6 * W_(S0(14) - 1, S1(14) + 1) * prog(h_, 0.012, 0.03), 1);
    if (t > a && t < e) { const p = ll2v(32.5803, 30.0177), q = ll2v(32.5803 + 0.02 * Math.cos(35 * DEG), 30.0177 + 0.017 * Math.sin(35 * DEG)); putShip(egShip, p, q, clamp(h_ * 0.075, 0.00010, 0.0009), false); }
    pinA(pEG, [32.58, 30.018], b, d); FULL(fEG, t, T(14, 'kanalga', -0.2), d + 0.3, 1.02, 1.3, 0, '«Ever Given» · sunʼiy yoʻldosh surati, 24-mart 2021 · Wikimedia Commons (CC BY 2.0)');
    const qo = W_(d - 0.4, S1(14) + 1.2, .6, .6); qEls.forEach((q, i) => pin(q, [...QN, ...QS][i], qo * clamp((t - d + 0.4 - (i % 22) * 0.05) / 0.3)));
    up(s14a, d, e); up(s14b, T(14, 'har kuni'), e); up(low14, e, S1(14) + 0.9);
  }
  // ═════════ 15. HUSIYLAR ═════════
  if (t > S0(15) - 2 && t < S1(15) + 2) {
    const a = T(15, 'Ammo'), b = T(15, 'Ikki ming yigirma uchinchi'), c = T(15, 'Yirik'), d = T(15, 'Natija'), e = T(15, 'Daromad'), f = T(15, 'Ikki ming yigirma beshinchi'), g = T(15, 'Misr bu');
    setHL('YEM', 0.6 * W_(b - 0.3, c + 1), 0xEF4B4B); pinA(pYem, [44.2, 15.4], b, c + 0.5); pinA(pBab, [43.4, 12.6], b + 0.6, c + 0.5);
    hitEls.forEach((h, i) => pinA(h, HITS[i], b + 0.8 + i * 0.35, c + 0.5, .15, .4));
    drawR('capeR', c, f, 0.9, 1, 2.6); drawR('suezR', c, f, 0.25, 0.15, 0.6);
    barsA(bars15, d, e, [880, 440]); up(s15, e, f - 0.2); count(s15, e + 0.6, 4, 0, 1.0);
    up(low15, f, g - 0.1); setLine(LN.canal, 0.8 * W_(f, S1(15) + 1), 1); setHL('EGY', 0.3 * W_(f, S1(15) + 1), 0xF3E2BE);
    const so = W_(g, S1(15) + 1, .3, .5); if (so > 0) { show(stamp15, so, `translate(-50%,-50%) rotate(-8deg) scale(${lerp(1.6, 1, eo(prog(t, g, g + 0.4)))})`); stamp15.style.left = '1300px'; stamp15.style.top = '420px'; }
  }
  // ═════════ 16. XITOY ═════════
  if (t > S0(16) - 2 && t < S1(16) + 2) {
    const a = T(16, 'Sovet'), b = T(16, 'Xitoyning Yevropaga'), c = T(16, 'Kanal boyidagi'), d = T(16, 'U yerda'), e = T(16, 'Ikki ming'), f = T(16, 'Xitoyning Kosko'), g = T(16, 'Amerika kanaldan');
    up(card16, a, b - 0.1, 'translateY(-50%)'); setHL('CHN', 0.6 * W_(a, c), 0xEF4B4B);
    drawR('shaSuez', T(16, 'Xitoy esa'), c, 1, 1, 1.8); up(s16a, b, c - 0.1);
    pinA(pTeda, [32.33, 29.62], c, f); up(s16b, T(16, 'tort milliard', -0.3), e - 0.1); up(s16c, d, e - 0.1); up(s16d, e, f - 0.1);
    pinA(pEPS, [32.36, 31.2], f, g); pinA(pSok, [32.35, 29.6], T(16, 'Ayn'), g); setLine(LN.canal, 0.8 * W_(f, S1(16) + 1), 1);
    const vo = up(vs16, g, S1(16) + 0.1, 'translateY(-50%)'); if (vo > 0) expo = Math.min(expo, 1 - 0.3 * vo);
  }
  // ═════════ 17. 2026 ═════════
  if (t > S0(17) - 2 && t < S1(17) + 2) {
    const a = T(17, 'Ikki ming'), b = T(17, 'Hormuz'), c = T(17, 'Neft yangi'), d = T(17, 'Avgustda'), e = T(17, 'Kanal jonlansa'), f = T(17, 'Yopilsa'), g = T(17, 'Yaman');
    pinA(pHor17, P.hormuz, b, c + 1); setHL('IRN', 0.5 * W_(b, c + 1), 0xEF4B4B); const so = W_(b + 1.2, c + 0.6, .3, .5); if (so > 0) stampAt(stamp17, [59.0, 23.4], so, t, b + 1.2);
    drawR('pipe', c, e + 0.6, 1, 1, 1.6); drawR('yanSuez', c + 1, e + 0.6, prog(h_, 0.04, 0.2), prog(h_, 0.04, 0.2), 2.0); laneOp.push(W_(c + 1, e + 1));
    up(s17a, d, e - 0.1); up(s17b, T(17, 'oylik'), e - 0.1);
    setHL('EGY', 0.5 * W_(e, f), 0x4FD18B); setHL('SAU', 0.5 * W_(e, f), 0x4FD18B); pinA(pYan, [38.06, 24.09], e, f); pinA(pJed, [39.17, 21.5], e + 0.3, f); up(low17a, e, f - 0.1);
    drawR('capeR', f, g + 0.4, 0.8, 1, 1.6); pinA(pDur, [31.03, -29.87], f + 0.4, g); pinA(pCT, [18.42, -33.92], f + 0.6, g);
    up(low17b, f, S1(17) + 1); setHL('YEM', 0.65 * W_(g, S1(17) + 1.2), 0xEF4B4B);
  }
  // ═════════ 18. XULOSA ═════════
  if (t > S0(18) - 2) {
    const a = T(18, 'Bir bogoz'), b = T(18, 'Sizningcha'), c = T(18, 'Keyingi'), d = T(18, 'Nega'), e = T(18, 'Videoga');
    FULL(fKo, t, T(18, 'Dunyo', 0), b - 0.3, 1.03, 1.14, 0, 'Suvaysh kanali · 2009 · Wikimedia Commons (jamoat mulki)'); up(low18a, a, T(18, 'Dunyo', -0.1)); laneOp.push(0.5 * W_(a - 1, b));
    const co = up(cta18, b, c - 0.1, 'translateY(-50%)'); if (co > 0) expo = Math.min(expo, 1 - 0.35 * co);
    pinA(pBab18, [43.4, 12.6], c, e); up(next18, c + 0.4, e - 0.1, 'translateY(-50%)');
    const eo2 = W_(e, END + 1, .8, .01); if (eo2 > 0) { show(endCard, eo2, 'translateY(-50%)'); expo = Math.min(expo, 1 - 0.55 * eo2); }
  }

  const lo_ = Math.max(0, ...laneOp); FL.lane.update(ft, lo_ * (0.25 + 0.75 * prog(h, 0.05, 0.16))); shipsOnLane(h, lo_);
  show(flash, flashO);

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
  // kamera katta siljishlarida — shovqin
  for (let i = 1; i < CAM.length; i++) { const r = CAM[i].alt / CAM[i - 1].alt; if ((r > 2.2 || r < 0.45) && CAM[i].t - CAM[i - 1].t > 0.8) cue(Math.max(0, CAM[i - 1].t + 0.1), 'whoosh', -15); }
  for (let i = 0; i < NS; i++) if (CARD[i]) cue(SEC[i].t0 - GAP[i] + 0.05, 'riser', -20);
  cue(T(1, 'Ikki ming', 0.2), 'hit', -10); cue(T(1, 'Ikki yil'), 'hit', -12); cue(T(1, 'Misr', 0.6), 'waves', -20);
  cue(T(2, 'Dunyoning'), 'boom', -5);
  cue(T(3, 'Har kuni'), 'horn', -16); ticks(T(3, 'Uzunligi'), T(3, 'Uzunligi', 1.2), 0.08, -25);
  ticks(T(4, 'Xitoydan', 0.3), T(4, 'Xitoydan', 2.4), 0.08, -26); ticks(T(4, 'Kanal yopilsa', 0.4), T(4, 'Kanal yopilsa', 2.9), 0.08, -26); cue(T(4, 'Bu olti'), 'hit', -9);
  cue(T(5, 'Oddiy'), 'hit', -13); cue(T(5, 'on milliard', -0.4), 'hit', -10); ticks(T(5, 'on milliard', -0.4), T(5, 'on milliard', 1.0), 0.07, -26);
  cue(S0(6) - 1.0, 'projector', -22, 30); cue(T(6, 'Bir ming sakkiz yuz oltmish'), 'boom', -10);
  cue(T(7, 'Chexoslovakiya'), 'alarm', -22, 2.5); cue(T(7, 'Bir ming toqqiz yuz ellik oltinchi', 0.8), 'hit', -8); cue(T(7, 'Bir hafta', 1.4), 'boom', -7);
  cue(T(8, 'Britaniya'), 'boom', -6); cue(T(8, 'Sovet'), 'alarm', -20, 2.5); cue(T(8, 'Oshanda'), 'hit', -10);
  cue(S0(10) - 1.0, 'projector', -24, 20); cue(T(10, 'Xabar yolgon'), 'hit', -8); cue(T(10, 'Tiran', 0.6), 'hit', -10);
  cue(T(11, 'Beshinchi'), 'boom', -3); cue(T(11, 'Kanal ichida'), 'horn', -15); cue(T(11, 'Sakkiz yil', 0, 2), 'boom', -6);
  cue(T(12, 'ikki milliard', -0.3), 'hit', -11); ticks(T(12, 'Misrda'), T(12, 'Misrda', 1.4), 0.07, -26);
  cue(T(13, 'Lekin', 1.2), 'hit', -9); cue(T(13, 'Bir ming toqqiz yuz yetmish uchinchi'), 'boom', -8); cue(T(13, 'Amerika Misrga'), 'whoosh', -14);
  cue(T(14, 'kuchli'), 'horn', -12); cue(T(14, 'Olti kun'), 'alarm', -22, 2);
  for (let i = 0; i < 8; i++) cue(T(15, 'Ikki ming yigirma uchinchi', 0.8 + i * 0.35), 'blip', -18); cue(T(15, 'Natija'), 'hit', -10); cue(T(15, 'Misr bu'), 'hit', -8);
  cue(T(16, 'Xitoy esa'), 'whoosh', -14); cue(T(16, 'Kanal boyidagi'), 'ping', -16); cue(T(16, 'Xitoyning Kosko'), 'ping', -16);
  cue(T(17, 'Hormuz', 1.2), 'hit', -8); cue(T(17, 'Avgustda'), 'hit', -12); cue(T(17, 'Yaman'), 'alarm', -22, 2);
  cue(T(18, 'Keyingi'), 'whoosh', -14); cue(T(18, 'Videoga'), 'boom', -8);
  EVENTS.sort((a, b) => a.t - b.t);
}


// ───────────────────────── Yuklash ─────────────────────────
(async () => {
  topo = await (await fetch('node_modules/world-atlas/countries-50m.json')).json();
  countries = topojson.feature(topo, topo.objects.countries).features;
  const [day, night, spec, cl, st, p0, p1, p2] = await Promise.all([
    tex('assets/tex/day.jpg'), tex('assets/tex/night.jpg'), tex('assets/tex/spec.jpg', false), tex('assets/tex/clouds.jpg', false), tex('assets/tex/stars.jpg'),
    tex('assets/tex/region_z9.jpg'), tex('assets/tex/strait_z12.jpg'), tex('assets/tex/island_z14.jpg')]);
  globeU.tDay.value = day; globeU.tNight.value = night; globeU.tSpec.value = spec;
  globeU.tP0.value = p0; globeU.tP1.value = p1; globeU.tP2.value = p2; cloudU.tC.value = cl; starsMat.map = st; starsMat.needsUpdate = true;
  for (const t of [p0, p1, p2]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
  const t10 = await (await fetch('node_modules/world-atlas/countries-10m.json')).json(); const land10 = topojson.merge(t10, t10.objects.countries.geometries);
  globeU.tL0.value = landMask(land10, globeU.b0.value, 4096); globeU.tL1.value = landMask(land10, globeU.b1.value, 4096);
  const m = maskTextures(); globeU.tM0.value = m[0]; globeU.tM1.value = m[1]; globeU.tM2.value = m[2]; globeU.tM3.value = m[3];
  try { const cr = await (await fetch('assets/img/credits.json')).json(); document.getElementById('credits').textContent = cr.map(c => `${c.author} (${c.license})`).join(' · '); } catch (e) { }
  try { const cp = await (await fetch('assets/img/captions.json')).json(); OV.querySelectorAll('.photo').forEach(p => { const f = p.querySelector('img').getAttribute('src').split('/').pop(); if (cp[f]) p.querySelector('.cap').textContent = cp[f]; }); } catch (e) { }
  buildObjects(); buildCues();
  window.MISSING = MISSING; if (MISSING.length) console.error('Topilmagan kalit so\'zlar: ' + MISSING.join(' | '));
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })));
  window.render = render; window.DURATION = DURATION; window.EVENTS = SHORT ? EVENTS.filter(e => e.t >= T0 - 0.5 && e.t < T0 + DURATION).map(e => ({ ...e, t: +(e.t - T0).toFixed(3) })) : EVENTS;
  window.__dbg = () => { const bad = []; for (const k in FL) { const P = FL[k].pos; if (FL[k].obj.visible) for (let i = 0; i < P.length; i++) if (!isFinite(P[i])) { bad.push(k); break; } } return bad; };
  window.SECTIONS = SEC; window.T0 = T0; window.END = END;
  render(0); renderer.compile(scene, camera);
  window.READY = true;
})();
