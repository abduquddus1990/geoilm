// GeoIlm · Bob al-Mandab — deterministik kadr-ma-kadr film dvigateli (Malakka dvigateli asosida).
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
import { P, ROUTES, LANE, NARROW, EASTCH, WESTCH, CABLE, RIFT } from './geo.js';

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
const GAP = [1.2, 1.0, 2.4, 2.4, 2.4, 2.6, 2.4, 2.4, 1.2, 2.6, 2.4, 2.6, 2.4, 2.6, 2.4, 2.4].slice(0, NS);
const SEC = []; { let a = 0; for (let i = 0; i < NS; i++) { a += GAP[i]; SEC.push({ t0: a, dur: VOICE[i] }); a += VOICE[i]; } }
const END = SEC[NS - 1].t0 + SEC[NS - 1].dur + 13.5;
const L = (k, x) => SEC[k - 1].t0 + x;
const CHAP = ['Kirish', 'Kirish', 'Nega «koʻz yoshlar»?', 'Geografiya', 'Raqamlar', 'Britaniya va koʻmir', 'Sovet Ittifoqi keladi', '1973 · Birinchi qulf', '1973 · Birinchi qulf',
  'Jibuti: ijaradagi davlat', 'Efiopiya: qulflangan gigant', 'Husiylar', 'Suv ostidagi boʻgʻoz', '2026 · Kalit qoʻldan qoʻlga', 'Kimga ochiq, kimga yopiq?', 'Xulosa'];
const CARD = [0, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1];   // qaysi bo'limda bob kartasi chiqadi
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
const TSS_IN = offsetLine(WESTCH, -0.016), TSS_OUT = offsetLine(WESTCH, 0.016).reverse();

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
const HL = ['YEM', 'DJI', 'ERI', 'ETH', 'SAU', 'EGY', 'UZB', 'CHN', 'USA', 'RUS', 'GBR', 'OMN'];
const ISO = { YEM: 887, DJI: 262, ERI: 232, ETH: 231, SAU: 682, EGY: 818, UZB: 860, CHN: 156, USA: 840, RUS: 643, GBR: 826, OMN: 512 };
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
  b0: { value: new THREE.Vector4(36, 50, 9, 20) }, b1: { value: new THREE.Vector4(42.4, 43.7, 11.4, 13.0) }, b2: { value: new THREE.Vector4(43.18, 43.58, 12.45, 12.85) },
  b3: { value: new THREE.Vector4(42.98, 43.24, 11.46, 11.68) }, b4: { value: new THREE.Vector4(44.75, 45.25, 12.62, 13.0) }, b5: { value: new THREE.Vector4(26, 42, 23, 34) },
  b6: { value: new THREE.Vector4(28, 60, 2, 26) }, tP6: { value: null }, tP3: { value: null }, tP4: { value: null }, tP5: { value: null },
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
    uniform sampler2D tL0, tL1, tP3, tP4, tP5, tP6; uniform vec4 b3, b4, b5, b6;
    // cho'l: oq-sariq kuyib ketgan joylar iliq qum rangiga, suv chuqurroq ko'kka
    vec3 toneP(vec3 c){
      float l = dot(c, vec3(0.30, 0.59, 0.11));
      vec3 sand = vec3(0.50, 0.33, 0.185) * (0.26 + 0.34 * l + 0.62 * c.b) + (c - l) * 0.05;   // ko'k kanal kuymagan — relyef shundan
      float rd = smoothstep(0.03, 0.14, c.r - c.g * 1.35); sand = mix(sand, vec3(0.36, 0.235, 0.14) * (0.35 + 1.5 * l), rd);
      c = mix(c * vec3(0.80, 0.78, 0.74), sand, max(smoothstep(0.22, 0.72, l), rd * 0.85));
      float w = smoothstep(0.0, 0.03, c.b - c.r) * (1.0 - smoothstep(0.10, 0.25, l));
      c = mix(c, c * vec3(0.55, 0.88, 1.28), w);
      float deep = w * (1.0 - smoothstep(0.06, 0.105, l));   // ma'lumotsiz to'q dog'lar yo'qolsin: chuqur dengiz bir tekis
      return mix(c, vec3(0.009, 0.036, 0.088), deep * 0.94);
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
      p = patchC(tP6, b6, lo, la); p.a *= mix(1.0 - water, 1.0, lowK); day = mix(day, toneP(p.rgb), p.a * po.x);
      p = patchC(tP5, b5, lo, la); p.a *= mix(1.0 - water, 1.0, lowK); day = mix(day, toneP(p.rgb), p.a * po.x);
      p = patchC(tP0, b0, lo, la); p.a *= mix(texture2D(tL0, clamp(puv(b0, lo, la), 0.0, 1.0)).r, 1.0, lowK); day = mix(day, toneP(p.rgb), p.a * po.x);
      p = patchC(tP1, b1, lo, la); p.a *= mix(texture2D(tL1, clamp(puv(b1, lo, la), 0.0, 1.0)).r, 1.0, lowK); day = mix(day, toneP(p.rgb), p.a * po.y);
      p = patchC(tP2, b2, lo, la); day = mix(day, toneP(p.rgb), p.a * po.z);
      p = patchC(tP3, b3, lo, la); day = mix(day, toneP(p.rgb), p.a * po.z);
      p = patchC(tP4, b4, lo, la); day = mix(day, toneP(p.rgb), p.a * po.z);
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

// ───────── umumiy ─────────
const ocRed = el('Qizil dengiz', 'ocean shadow'), ocGul = el('Adan koʻrfazi', 'ocean shadow'), ocInd = el('Hind okeani', 'ocean shadow');
const pBabA = mkPin('BOB AL-MANDAB', '', 'big', '#E9A23B'), pPer = mkPin('PERIM', 'mahalliy nomi — Mayyun', 'big', '#E9A23B');
const phCr = el('', 'shadow', 'right:64px;top:84px;font:400 16px Inter;color:rgba(255,255,255,.75);letter-spacing:.03em;text-align:right');
function FULL(e, t, a, b, s0, s1, dx, cr) { const o = fullKB(e, t, a, b, s0, s1, dx); if (o > 0) { phCr.innerHTML = cr; show(phCr, o); } return o; }
const chapCards = CHAP.map((c, i) => { const n = CARD.slice(0, i + 1).reduce((x, y) => x + y, 0); return el(`<div class="n">${String(n).padStart(2, '0')} / ${CARD.reduce((x, y) => x + y, 0)}</div><div class="t shadow">${c}</div><div class="ln"></div>`, 'chapcard'); });
function STAMP(e, a, b, x, y, rot = -8) { const o = W_(a, b, .3, .5); if (o > 0) { show(e, o, `translate(-50%,-50%) rotate(${rot}deg) scale(${lerp(1.6, 1, eo(prog(NOW, a, a + 0.4)))})`); e.style.left = x + 'px'; e.style.top = y + 'px'; } }
function STAMPM(e, ll, a, b) { const o = W_(a, b, .3, .5); if (o > 0) stampAt(e, ll, o, NOW, a); }
const RED = s => `<span style="color:var(--red)">${s}</span>`, BLU = s => `<span style="color:#5CC8EC">${s}</span>`;
const Y2 = 'top:470px';

// ───────── 1 ─────────
const l1a = lower('arabcha nomi', `«${A('koʻz yoshlar')} darvozasi»`);
const s1a = stat('29 <small>km</small>', 'boʻgʻozning eni'), m1 = el('≈ 29 km', 'measure shadow');
const l1b = lower('shu tor yoʻldan oʻtadi', `<span class="x">neft</span><span class="x"> · konteynerlar</span><span class="x"> · ${A('internetingiz')}</span>`);
const l1c = lower('sentabr, 2026', `kalit — ${RED('bitta qurolli guruh')} qoʻlida`);
const q1 = el(`<div class="t shadow" style="font-size:64px">Dunyo savdosiga kim ruxsat beradi?</div>`, 'lower');

// ───────── 2 ─────────
const chip = (t, on) => `<div style="padding:12px 24px;border-radius:40px;font:700 26px var(--sans);${on ? 'background:var(--amber);color:#111' : 'background:rgba(244,236,223,.14);color:var(--dim)'}">${t}</div>`;
const series = el(`<div class="k">«Dunyo savdo yoʻllari» · seriya</div><div style="display:flex;gap:22px;margin-top:16px">${chip('1 · HORMUZ ✓')}${chip('2 · MALAKKA ✓')}${chip('3 · SUVAYSH ✓')}${chip('4 · BOB AL-MANDAB', 1)}</div>`, 'lower');
const pHor = mkPin('HORMUZ', '1-qism', '', '#9aa'), pMal = mkPin('MALAKKA', '2-qism', '', '#9aa'), pSue = mkPin('SUVAYSH', '3-qism', 'left', '#9aa');
const title = el(`<div class="k">GEOILM · HUJJATLI · 4-QISM</div><div class="m shadow">BOB<br>AL-MANDAB</div><div class="s shadow">Qizil dengizning janubiy darvozasi</div>`, 'title');

// ───────── 3 ─────────
const s3a = stat('bob', 'arabcha · darvoza'), s3b = stat('mandab', 'arabcha · yigʻi, qaygʻu', '#A6E6FF', Y2);
const l3a = lower('birinchi izoh', `kuchli ${A('oqim')} · halok boʻlgan kemalar`);
const l3b = lower('ikkinchi izoh', `${A('afsona')}`);
const l3c = lower('afsona', `zilzila Arabistonni Afrikadan ${A('ajratib yuborgan')}`);
const q3 = el(`<div class="q shadow">Darvoza oʻshalarning <em>koʻz yoshi</em><br>bilan atalgan</div><div class="by">qadimgi arab afsonasi</div>`, 'quote');
const tgAr = tag('ARABISTON', '#F3E2BE'), tgAf = tag('AFRIKA', '#F3E2BE');

// ───────── 4 ─────────
const pYe = mkPin('YAMAN', '', 'big', '#EF4B4B'), pDj = mkPin('JIBUTI', '', 'left big', '#5CC8EC'), pEr = mkPin('ERITREYA', '', 'left big', '#5CC8EC');
const fPer = full('assets/img/f_perim.jpg');
const l4 = lower('Perim · Mayyun', `yoʻlni ${A('ikkiga')} boʻladigan orol`);
const s4a = stat('30 <small>m</small>', 'sharqiy yoʻlak · tor', '#EF6B5B'), s4b = stat('300<small>+ m</small>', 'gʻarbiy yoʻlak · keng', '#4FD18B', Y2);
const s4c = stat('3 <small>km</small>', 'har yoʻnalish uchun kema yoʻlagi');
const tgE = tag('SHARQIY', '#EF6B5B'), tgW = tag('GʻARBIY', '#4FD18B');

// ───────── 5 ─────────
const s5a = stat('<span class="n">0</span> <small>mln</small>', 'barrel neft · har kuni · 2023'), s5b = stat('<span class="n">0</span> <small>mln</small>', 'barrel · 2024', '#EF6B5B', Y2);
const l5a = lower('', `${RED('ikki barobardan')} ham koʻp yoʻqotish`);
const s5c = stat('+15 <small>kun</small>', 'Afrikani aylanib oʻtsa', '#EF6B5B');
const pSu5 = mkPin('SUVAYSH', 'shimoliy eshik', 'left big', '#E9A23B'), pBa5 = mkPin('BOB AL-MANDAB', 'janubiy eshik', 'big', '#E9A23B');
const l5b = lower('Suvayshning janubiy eshigi ham yopiladi', `bitta yoʻlning ${A('ikki darvozasi')}`);

// ───────── 6 ─────────
const pLo = mkPin('LONDON', '', 'left', '#E9A23B'), pBo = mkPin('BOMBAY', 'Britaniya Hindistoni', '', '#E9A23B'), pAd = mkPin('ADAN', '', 'big', '#E9A23B');
const l6a = lower('Adan', `Hindiston yoʻlidagi paroxodlar uchun ${A('koʻmir')}`);
const ph6 = photo('assets/img/perim1904.jpg', 'Perim oroli koʻrfazi · 1904', 640, 480);
const l6b = lower('Suvaysh ochilgach', `kichkina orol — gavjum yoʻlning ${A('qorovuli')}`);
const f6 = full('assets/img/f_adan1967.jpg'), l6c = lower('noyabr, 1967', `soʻnggi britan askari Adandan ${A('chiqib ketdi')}`);
const l6d = lower('', `Lekin boʻsh joy uzoq ${A('boʻsh turmadi')}`);

// ───────── 7 ─────────
const pMo = mkPin('MOSKVA', '', '', '#EF4B4B'), pAd7 = mkPin('ADAN', 'sovet kemalari porti', 'big', '#EF4B4B'), pDa7 = mkPin('DAHLAK', 'sovet floti bazasi', 'left big', '#EF4B4B');
const l7a = lower('Janubiy Yaman', `${RED('Moskva')} tomonga oʻtdi`);
const l7b = lower('Qizil dengiz', `ikkala qirgʻoqda — ${RED('sovet bayrogʻi')}`);
const pOm = mkPin('UMMON', '', 'big', '#5CC8EC'), pDg = mkPin('DIYEGO-GARSIYA', 'AQSh bazasi', '', '#5CC8EC'), l7c = lower('Vashington javobi', `${BLU('Ummon')} va Hind okeanidagi tayanchlar`);

// ───────── 8 ─────────
const ph8 = photo('assets/img/kesib1973.jpg', 'Misr qoʻshinlari kanalni kesib oʻtmoqda · 7-oktabr, 1973', 640, 450);
const pSu8 = mkPin('SUVAYSH', 'front', 'left', '#EF4B4B'), pBa8 = mkPin('BOB AL-MANDAB', 'Misr harbiy kemalari', 'big', '#EF4B4B'), m8 = el('', 'measure shadow');
const st8 = stamp('TOʻSILDI'), pEi = mkPin('EYLAT', 'Isroil porti', 'big', '#5CC8EC'), l8a = lower('nishon', `Eron nefti Isroilga ${A('shu yoʻldan')} kelardi`);
const q8 = el(`<div class="q shadow" style="font-size:50px;white-space:nowrap">Suvayshni yopish uchun<br>Suvayshning <em>oʻzi shart emas</em></div><div class="by">1973-yil sabogʻi</div>`, 'quote');

// ───────── 9 ─────────
const cta9 = el(`<div class="k">dunyo savdo yoʻllari</div><div class="t shadow" style="font-size:84px">Hali koʻp darvoza bor</div><div class="btn">OBUNA BOʻLING</div>`, 'cta');

// ───────── 10 ─────────
const pJi = mkPin('JIBUTI', '', 'big', '#E9A23B'), l10a = lower('nefti yoʻq davlat', `lekin uning ${A('manzili')} bor`);
const BASES = [['AQSH', 'Lemonnye lageri', [43.158, 11.541], '#5CC8EC', ''], ['XITOY', 'Doraleh · 2017', [43.062, 11.590], '#EF4B4B', 'left'], ['FRANSIYA', '', [43.150, 11.558], '#A6B8FF', ''], ['YAPONIYA', '', [43.139, 11.549], '#F3E2BE', 'left'], ['ITALIYA', '', [43.134, 11.536], '#4FD18B', 'left']];
const baseEls = BASES.map(b => mkPin(b[0], b[1], b[4], b[3]));
const f10 = full('assets/img/f_lemonnye.jpg'), s10a = stat('$63 <small>mln</small>', 'yiliga · AQSh', '#5CC8EC'), s10b = stat('≈$20 <small>mln</small>', 'yiliga · Xitoy', '#EF4B4B', Y2);
const l10b = lower('2017-yil', `Xitoyning xorijdagi ${RED('birinchi')} harbiy bazasi`), m10 = el('≈ 10 km', 'measure shadow');
const ph10 = photo('assets/img/xitoy_aqsh.jpg', 'Xitoy harbiylari Amerika bazasida · 7-noyabr, 2016', 620, 480);
const q10 = el(`<div class="q shadow">«Bizning neftimiz —<br><em>geografiyamiz</em>»</div><div class="by">Jibutida shunday deyishadi</div>`, 'quote');

// ───────── 11 ─────────
const pAdd = mkPin('ADDIS-ABEBA', '', 'left', '#4FD18B'), pJi11 = mkPin('JIBUTI', '', 'big', '#E9A23B'), s11a = stat('100 <small>mln+</small>', 'aholi · dengizi yoʻq', '#4FD18B');
const y11 = el('', 'year shadow'), st11 = stamp('DENGIZSIZ QOLDI');
const s11b = stat('≈95<small>%</small>', 'tashqi savdo · bitta port orqali', '#EF6B5B'), s11c = stat('$1,5–2 <small>mlrd</small>', 'har yili · port va tranzit uchun', '', Y2);
const f11 = full('assets/img/f_jibuti_port.jpg'), pUz = mkPin('OʻZBEKISTON', 'ikki karra dengizsiz', 'big', '#4FD18B');
const l11 = lower('', `Dengizsizlik nima ekanini ${A('yaxshi bilamiz')}`);

// ───────── 12 ─────────
const pYe12 = mkPin('YAMAN', 'husiylar', 'big', '#EF4B4B'), y12 = el('', 'year shadow');
const f12 = full('assets/img/f_galaxy.jpg'), l12a = lower('«Galaxy Leader»', `vertolyotdan tushib ${RED('egallab olindi')}`), l12b = lower('husiylar', `«Gʻazodagi urushga ${A('javob')}»`);
const HITS = [[41.6, 14.6], [42.4, 13.9], [40.8, 16.1], [43.2, 12.95], [39.9, 17.3], [42.9, 13.3], [41.2, 15.2], [44.6, 12.2], [45.8, 12.1], [42.0, 14.2], [47.2, 12.6], [40.3, 16.8]];
const hitEls = HITS.map(() => mkPin('', '', '', '#EF4B4B'));
const s12a = stat('100<small>+</small>', 'savdo kemasi nishonga olindi', '#EF6B5B'), s12b = stat('4', 'kema choʻkdi · 8 dengizchi halok boʻldi', '', Y2);
const f12b = full('assets/img/f_ike.jpg'), l12c = lower('Qizil dengiz', `${BLU('Amerika va Britaniya')} zarba berdi`);
const pOm12 = mkPin('UMMON', 'vositachi', 'big', '#4FD18B'), st12 = stamp('OʻT OCHISH TOʻXTADI', true), l12d = lower('may, 2025', `lekin husiylar ${RED('joyida qoldi')}`);

// ───────── 13 ─────────
const f13 = full('assets/img/f_kabel.jpg'), s13a = stat('15', 'xalqaro kabel · dengiz tubida', '#7FE3FF'), s13b = stat('≈90<small>%</small>', 'Yevropa ↔ Osiyo aloqasi', '#7FE3FF', Y2);
const pRb = mkPin('RUBYMAR', 'langari sudralib ketmoqda', 'big', '#EF4B4B'), y13 = el('', 'year shadow'), st13 = stamp('3 KABEL UZILDI');
const l13 = lower('bitta langar', `uch qitʼada ${RED('internet sekinlashdi')}`);

// ───────── 14 ─────────
const pHo14 = mkPin('HORMUZ', '', 'big', '#EF4B4B'), st14 = stamp('TOʻSILDI'), pYa14 = mkPin('YANBU', 'quvur oxiri', 'left big', '#4FD18B'), pJe14 = mkPin('JIDDA', '', 'left', '#4FD18B');
const s14 = stat('<span class="n">0</span> <small>mln</small>', 'barrel · har kuni · bahor 2026', '#4FD18B'), s14b = stat('≈2×', 'bir yil avvalgidan koʻp', '', Y2);
const st14b = stamp('QAMAL'), y14 = el('', 'year shadow'), pPe14 = mkPin('PERIM', 'husiylar qoʻlida', 'big', '#EF4B4B');
const l14 = lower('Perim oroli', `bir paytlar Britaniya — endi ${RED('husiylarniki')}`);

// ───────── 15 ─────────
const s15 = stat('1 380', 'kema · noyabr 2026'), s15b = stat('eng yuqori', '2023-yil dekabridan beri', '#4FD18B', Y2 + ';');
s15b.querySelector('.v').style.fontSize = '74px';
const l15a = lower('yoʻl yopilmadi — saralanyapti', `hamma oʻtaversin, ${RED('Saudiya kemalaridan')} tashqari`), pSa15 = mkPin('SAUDIYA TANKERI', 'oʻtkazilmaydi', 'big', '#EF4B4B');
const q15 = el(`<div class="t shadow" style="font-size:66px">Kim yutadi, kim yutqazadi?</div>`, 'lower');
const l15 = [lower('Saudiya', `neft yoʻli ${RED('xavf ostida')}`), lower('Misr', `Suvaysh daromadining ${RED('bir qismidan')} ayrildi`), lower('Amerika', `flotini ${A('shu yerda')} ushlab turibdi`), lower('Rossiya', `nefti shu yoʻldan ${A('Osiyoga')} ketadi`), lower('Xitoy', `ham ${A('bazasini')}, ham ${A('savdosini')} saqlamoqchi`)];
const f15 = full('assets/img/f_enterprise.jpg');

// ───────── 16 ─────────
const pG = [mkPin('HORMUZ', 'neftning darvozasi', 'big', '#E9A23B'), mkPin('SUVAYSH', 'pulning darvozasi', 'left big', '#4FD18B'), mkPin('BOB AL-MANDAB', 'ikkalasining kaliti', 'big', '#EF4B4B')];
const cta16 = el(`<div class="k">izohda yozing</div><div class="t shadow" style="font-size:72px">Bunday boʻgʻozni kim qoʻriqlashi kerak?</div><div class="q shadow">Qirgʻoqdagi davlatmi — yoki butun dunyomi?</div>`, 'cta');
const f16 = full('assets/img/f_panama.jpg'), l16 = lower('keyingi qismda', `kemalar ${A('togʻdan oshib')} oʻtadi`), next16 = card('keyingi qismda', 'Panama kanali', 'okeandan okeanga — togʻ orqali'), pPan = mkPin('PANAMA', '5-qism', 'big', '#E9A23B');
const endCard = el(`<div style="font:800 96px Inter;letter-spacing:.4em;margin-left:.4em">GEO<span style="color:var(--amber)">ILM</span></div>
  <div class="btn" style="margin-top:34px">OBUNA BOʻLING</div>
  <div style="font:400 14px/1.7 Inter;color:rgba(244,236,223,.45);margin:70px auto 0;max-width:1500px;letter-spacing:.03em">
  Sunʼiy yoʻldosh: Sentinel-2 cloudless 2016 © EOX IT Services (CC BY 4.0), Copernicus Sentinel maʼlumotlari · Yer teksturalari: Solar System Scope (CC BY 4.0)<br>
  Musiqa: «Lightless Dawn», «Desert City» — Kevin MacLeod, incompetech.com (CC BY 4.0)<br>
  Suratlar (Wikimedia Commons): <span id="credits"></span></div>`, 'cta');
const flash = el('', '', 'inset:0;background:#fff');

// Subtitrlar (Shorts) — bo'lim ichidagi vaqt
const CAPS = {};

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
  K(0, 26, 10, 5.4, { ox: .1 }),
  K(T(1, 'Eni', -1.2), 43, 14, 1.7),
  K(T(1, 'Eni', 1.0), 43.42, 12.60, 0.030, { tilt: 26, ox: .08 }),
  K(T(1, 'Lekin shu', 0.6), 43.38, 12.60, 0.024, { tilt: 48, hd: -24 }),
  K(T(1, 'hatto', -0.4), 43.35, 12.62, 0.030, { tilt: 52, hd: -30 }),
  K(T(1, 'hatto', 1.4), 46, 18, 2.6),
  K(T(1, 'ikki ming yigirma', -0.2), 45, 16, 2.2),
  K(T(1, 'darvozaning', 0.4), 43.41, 12.65, 0.020, { tilt: 46, hd: 14 }),
  K(T(1, 'Endi', -0.3), 43.41, 12.65, 0.015, { tilt: 50, hd: 22 }),
  K(T(1, 'ruxsat', 0.2), 44, 14, 1.9),
  K(T(2, 'Hormuz', -0.6), 66, 14, 4.9),
  K(T(2, 'Bob', 0.6), 44, 15, 1.7),
  K(S1(2) + 1.2, 43.4, 13.0, 0.95),
  K(S0(3) - 0.3, 42.8, 13.4, 0.42, { tilt: 14, ox: .12 }),
  K(T(3, 'Birinchi', -0.4), 43.2, 12.8, 0.26, { tilt: 18, ox: .12 }),
  K(T(3, 'bu yerda', 0.8), 43.38, 12.62, 0.022, { tilt: 50, hd: -18 }),
  K(T(3, 'Ikkinchisi', -0.2), 43.36, 12.66, 0.026, { tilt: 52, hd: -26 }),
  K(T(3, 'Goyo', 0.2), 42.5, 14.5, 1.0),
  K(T(3, 'suvga', 0.4), 42.8, 14.2, 0.72, { tilt: 12 }),
  K(S1(3), 43.2, 13.0, 0.34, { tilt: 24 }),
  K(S0(4) - 0.5, 43.0, 13.0, 0.17, { tilt: 14 }),
  K(T(4, 'Shimolda', -0.4), 43.1, 13.0, 0.19, { tilt: 14 }),
  K(T(4, 'undan', 0.8), 49, 13.5, 1.15),
  K(T(4, 'Hind', 0.8), 50, 13.2, 1.15),
  K(T(4, 'kichkina', 0.7), 43.41, 12.655, 0.020, { tilt: 38, hd: 0 }),
  K(T(4, 'sharqiy', -0.2), 43.42, 12.64, 0.026, { tilt: 18, ox: .1 }),
  K(T(4, 'Garbiy', 0.8), 43.36, 12.60, 0.030, { tilt: 22, ox: .1 }),
  K(T(4, 'Katta', 1.0), 43.30, 12.64, 0.018, { tilt: 50, hd: -34, ox: .08 }),
  K(S1(4) + 0.4, 43.27, 12.70, 0.015, { tilt: 54, hd: -34, ox: .08 }),
  K(S0(5) - 0.4, 44, 17, 1.7, { ox: .15 }),
  K(T(5, 'Ikki barobardan'), 43.3, 14.5, 0.9, { ox: .15 }),
  K(T(5, 'Agar'), 43.4, 13.4, 0.75, { ox: .12 }),
  K(T(5, 'Afrikani', -0.4), 28, 2, 5.0, { ox: .12 }),
  K(T(5, 'Va eng'), 30, 6, 4.8, { ox: .12 }),
  K(T(5, 'Bob', 0.4), 38.5, 21, 1.15),
  K(S1(5), 38.5, 21.4, 1.05),
  K(S0(6) - 0.4, 44, 22, 3.2, { ox: .1 }),
  K(T(6, 'bir ming sakkiz yuz ottiz', 1.6), 45.02, 12.79, 0.030, { tilt: 42, hd: 10, ox: .08 }),
  K(T(6, 'Hindistonga', -0.4), 45.0, 12.80, 0.024, { tilt: 48, hd: 16, ox: .08 }),
  K(T(6, 'Hindistonga', 1.4), 42, 26, 4.2, { ox: .1 }),
  K(T(6, 'bir ming sakkiz yuz ellik', -0.8), 44, 22, 3.6, { ox: .1 }),
  K(T(6, 'Perim', -0.2), 43.41, 12.655, 0.018, { tilt: 44, hd: 12, ox: -.14 }),
  K(T(6, 'On ikki', 0.2), 43.41, 12.655, 0.015, { tilt: 48, hd: 20, ox: -.14 }),
  K(T(6, 'dunyoning', 0.4), 38, 22, 1.9, { ox: .08 }),
  K(T(6, 'bir ming toqqiz yuz', 0.0), 43, 14, 1.0, { ox: .08 }),
  K(T(6, 'Lekin'), 45.03, 12.80, 0.040, { tilt: 38, hd: 0 }),
  K(S1(6), 45.03, 12.81, 0.028, { tilt: 44, hd: -12 }),
  K(S0(7) - 0.4, 42, 34, 3.7, { ox: .1 }),
  K(T(7, 'bir ming', 0.2), 44, 26, 2.8, { ox: .1 }),
  K(T(7, 'Adan'), 45.03, 12.80, 0.036, { tilt: 40, hd: 8 }),
  K(T(7, 'Qarshi', -0.4), 45.03, 12.80, 0.030, { tilt: 44, hd: 14 }),
  K(T(7, 'Dahlak', -0.2), 40.15, 15.72, 0.10, { tilt: 26, hd: -8 }),
  K(T(7, 'Shunday', -0.2), 40.15, 15.75, 0.085, { tilt: 30, hd: -12 }),
  K(T(7, 'ikkala', 0.4), 42.3, 14.4, 0.40, { tilt: 12 }),
  K(T(7, 'Vashington', -0.2), 42.5, 14.3, 0.44, { tilt: 12 }),
  K(T(7, 'Hind', 0.3), 62, 8, 3.0, { ox: .06 }),
  K(S1(7), 62, 8, 2.9, { ox: .06 }),
  K(S0(8) - 0.4, 32.4, 30.4, 0.26, { tilt: 18, ox: -.12 }),
  K(T(8, 'undan'), 32.4, 30.4, 0.21, { tilt: 22, ox: -.12 }),
  K(T(8, 'janubda', 0.2), 38, 21.5, 1.25),
  K(T(8, 'Bob', -0.4), 38.6, 21, 1.2),
  K(T(8, 'tosdi', -0.2), 43.37, 12.60, 0.032, { tilt: 40, hd: -14 }),
  K(T(8, 'Nishon', 0.2), 43.37, 12.61, 0.028, { tilt: 44, hd: -18 }),
  K(T(8, 'Eylat', 0.4), 34.9, 29.3, 0.17, { tilt: 24, ox: .06 }),
  K(T(8, 'Eron', 0.2), 34.9, 29.2, 0.18, { tilt: 22, ox: .06 }),
  K(T(8, 'aynan', 0.6), 45, 22, 1.8, { ox: .08 }),
  K(T(8, 'Suvayshni yopish', 0.2), 38, 22, 1.4, { ox: .08 }),
  K(S1(8), 38, 21.5, 1.3, { ox: .08 }),
  K(S0(9), 40, 18, 4.4),
  K(S1(9) + 1.0, 50, 16, 4.4),
  K(S0(10) - 0.2, 42.9, 11.9, 0.17, { tilt: 16, ox: .08 }),
  K(T(10, 'Lekin', -0.2), 42.9, 11.75, 0.12, { tilt: 22, ox: .08 }),
  K(T(10, 'beshta', 0.0), 43.115, 11.555, 0.0125, { tilt: 24 }),
  K(T(10, 'Amerika bazasi', -0.2), 43.118, 11.557, 0.0115, { tilt: 30, hd: 6 }),
  K(T(10, 'Xitoy ikki'), 43.10, 11.565, 0.013, { tilt: 30, hd: -6 }),
  K(T(10, 'xorijdagi'), 43.070, 11.588, 0.0085, { tilt: 44, hd: -14 }),
  K(T(10, 'Amerika bazasidan', -0.4), 43.078, 11.586, 0.0085, { tilt: 44, hd: -4 }),
  K(T(10, 'on kilometrcha', -0.2), 43.108, 11.564, 0.012, { tilt: 26, ox: .15 }),
  K(T(10, 'Jibutida shunday'), 43.108, 11.564, 0.0125, { tilt: 28, ox: .15 }),
  K(S1(10), 43.0, 11.9, 0.14, { tilt: 20 }),
  K(S0(11) - 0.4, 40.5, 10.5, 0.62, { ox: .12 }),
  K(T(11, 'bir ming', -0.4), 40.6, 11.2, 0.56, { ox: .12 }),
  K(T(11, 'Efiopiya butun'), 40.6, 13.2, 0.42, { tilt: 12, ox: .1 }),
  K(T(11, 'Bugun'), 41.0, 11.6, 0.40, { tilt: 12, ox: .12 }),
  K(T(11, 'bitta'), 43.0, 11.62, 0.10, { tilt: 28, ox: .1 }),
  K(T(11, 'Buning'), 41.0, 10.6, 0.36, { tilt: 20, ox: .14 }),
  K(T(11, 'Biz', -0.6), 41.4, 10.8, 0.42, { tilt: 16, ox: .14 }),
  K(T(11, 'dengizsizlik'), 63.5, 40.5, 1.25),
  K(S1(11) + 0.6, 64, 41, 1.1),
  K(S0(12) - 0.4, 43.0, 15.0, 0.62, { tilt: 12, ox: .1 }),
  K(T(12, 'vertolyotdan'), 41.6, 14.6, 0.24, { tilt: 24, ox: .06 }),
  K(T(12, 'Keyingi', -0.2), 41.8, 14.6, 0.36, { tilt: 18, ox: .1 }),
  K(T(12, 'Torttasi'), 43.0, 13.6, 0.44, { tilt: 16, ox: .14 }),
  K(T(12, 'Amerika', 0.4), 43.4, 13.8, 0.50, { tilt: 14, ox: .14 }),
  K(T(12, 'Ummon', -0.6), 50, 17.5, 1.35),
  K(T(12, 'Lekin'), 48, 16.5, 1.2),
  K(S1(12) + 0.4, 44.2, 14.6, 0.44, { tilt: 14 }),
  K(S0(13) - 0.3, 43.35, 12.60, 0.045, { tilt: 40, hd: -24 }),
  K(T(13, 'korinmaydigan', 0.8), 43.33, 12.64, 0.030, { tilt: 50, hd: -30 }),
  K(T(13, 'Yevropa', -0.4), 43.2, 13.0, 0.20, { tilt: 26, ox: .1 }),
  K(T(13, 'aloqaning', 0.2), 36, 25, 3.4, { ox: .14 }),
  K(T(13, 'ikki ming'), 40, 21, 2.8, { ox: .14 }),
  K(T(13, 'Rubimar', 0.3), 43.19, 12.92, 0.036, { tilt: 42, hd: -10 }),
  K(T(13, 'Amerika', -0.2), 43.12, 13.08, 0.028, { tilt: 46, hd: -18 }),
  K(T(13, 'kabelni', 0.4), 43.05, 13.19, 0.020, { tilt: 50, hd: -26 }),
  K(T(13, 'Bitta langar', 0.4), 43.04, 13.2, 0.022, { tilt: 46, hd: -26 }),
  K(T(13, 'va uch'), 40, 22, 3.2),
  K(S1(13), 42, 22, 3.4),
  K(S0(14) - 0.4, 55, 26, 0.95, { ox: .08 }),
  K(T(14, 'Hormuz', 0.9), 56, 26.3, 0.55, { tilt: 14 }),
  K(T(14, 'neftini', 0.4), 45, 24, 1.5, { ox: .08 }),
  K(T(14, 'Qizil', 0.8), 39.5, 23, 0.75, { tilt: 12, ox: .1 }),
  K(T(14, 'Bahorda'), 40.5, 20, 0.85, { ox: .14 }),
  K(T(14, 'sakkiz', 0.4), 43.32, 12.66, 0.040, { tilt: 44, hd: -30, ox: .14 }),
  K(T(14, 'Iyulda', -0.4), 43.28, 12.72, 0.034, { tilt: 48, hd: -32, ox: .14 }),
  K(T(14, 'Saudiya portlariga', 0.2), 39.0, 22.4, 0.50, { tilt: 14, ox: .06 }),
  K(T(14, 'on birinchi', -0.2), 39.2, 22.0, 0.46, { tilt: 14, ox: .06 }),
  K(T(14, 'Perim', 0.2), 43.41, 12.655, 0.022, { tilt: 40, hd: 6 }),
  K(T(14, 'Bir paytlar'), 43.41, 12.655, 0.015, { tilt: 48, hd: 24 }),
  K(S1(14) + 0.5, 43.41, 12.655, 0.012, { tilt: 54, hd: 44 }),
  K(S0(15) - 0.3, 43.34, 12.62, 0.032, { tilt: 46, hd: -30, ox: .12 }),
  K(T(15, 'eng'), 43.30, 12.68, 0.024, { tilt: 52, hd: -32, ox: .12 }),
  K(T(15, 'ular yolni'), 43.24, 12.76, 0.024, { tilt: 48, hd: 150 }),
  K(T(15, 'Saudiya'), 43.10, 13.0, 0.020, { tilt: 50, hd: 155 }),
  K(T(15, 'Kim yutadi', -0.2), 43.10, 13.0, 0.022, { tilt: 48, hd: 155 }),
  K(T(15, 'Kim yutadi', 1.4), 46, 18, 2.4),
  K(T(15, 'Saudiyaning', 0.3), 41.5, 22.5, 0.95, { ox: .06 }),
  K(T(15, 'Misr', -0.5), 41, 22.5, 0.9, { ox: .06 }),
  K(T(15, 'Suvaysh', 0.4), 32.5, 29.0, 0.36, { tilt: 16 }),
  K(T(15, 'Amerika', 0.2), 33, 27.5, 0.5),
  K(T(15, 'Rossiya', -0.4), 42, 30, 3.4),
  K(T(15, 'Rossiya', 0.8), 48, 27, 4.0),
  K(T(15, 'Xitoy', -0.3), 52, 24, 3.8),
  K(T(15, 'bazasini', 0.6), 43.07, 11.588, 0.016, { tilt: 40, hd: -10 }),
  K(S1(15) + 0.4, 43.08, 11.60, 0.022, { tilt: 44, hd: -18 }),
  K(S0(16) - 0.4, 50, 24, 2.3),
  K(T(16, 'Suvaysh', 0.6), 42, 25, 1.9),
  K(T(16, 'Bob', 0.6), 43, 19, 1.5),
  K(T(16, 'Sizningcha', -0.2), 43.4, 12.9, 0.22, { tilt: 22 }),
  K(T(16, 'Keyingi', -0.2), 43.4, 12.8, 0.14, { tilt: 26 }),
  K(T(16, 'ulkan', 0.2), -70, 12, 4.2, { ox: .1 }),
  K(T(16, 'Qanday'), -78, 10, 2.4, { ox: .12 }),
  K(T(16, 'Videoga', -0.4), -79, 9.5, 1.5, { ox: .14 }),
  K(T(16, 'Videoga', 1.6), -60, 14, 5.0),
  K(END, -20, 16, 6.4),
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
const MOS = [37.62, 55.75], WAS = [-77.04, 38.9], LON = [-0.12, 51.5], BOM = [72.88, 19.07], MAL = [14.5, 35.9], PS = [32.3, 31.27];
const RUBY = [[43.42, 12.50], [43.33, 12.64], [43.24, 12.82], [43.14, 13.04], [43.03, 13.22], [42.98, 13.34]];
let rubyPath = null;
function buildObjects() {
  rbShip = mkShip(2); shipPath = slerpPath(LANE.slice(3, -2), 1.0, 0.01); rubyPath = slerpPath(RUBY, 1.0, 0.01);
  for (let i = 0; i < 44; i++) laneShips.push(mkShip(i + 1)); for (let i = 0; i < 6; i++) lakeShips.push(mkShip(i + 60));
  FL.lane = new Flow([slerpPath(LANE, 1.00005, 0.02)], { n: 170, color: 0xFFE7C2, size: 5.5, speed: 0.004, trail: 7, trailGap: 0.0004, spread: 0.0018, seed: 3, bidir: true });
  LN.width = makeLine([NARROW.a, NARROW.b], 0xE9A23B, 5, { r: 1.00006, step: 0.01 });
  LN.east = makeLine(EASTCH, 0xEF6B5B, 7, { r: 1.00006, step: 0.004 }); LN.west = makeLine(WESTCH, 0x4FD18B, 9, { r: 1.00006, step: 0.004 });
  LN.tin = makeLine(TSS_IN, 0xE9A23B, 4, { r: 1.00005, step: 0.004 }); LN.tout = makeLine(TSS_OUT, 0x7FE3FF, 4, { r: 1.00005, step: 0.004 });
  LN.rift = makeLine(RIFT, 0xFF7A3C, 9, { step: 0.05 }); LN.base = makeLine([[43.158, 11.541], [43.062, 11.590]], 0xE9A23B, 4, { r: 1.00004, step: 0.002 });
  FL.cur = new Flow([slerpPath(offsetLine(WESTCH, 0.03), 1.00006, 0.004), slerpPath(WESTCH, 1.00006, 0.004), slerpPath(offsetLine(WESTCH, -0.03), 1.00006, 0.004), slerpPath(EASTCH, 1.00006, 0.004)], { n: 90, color: 0x9FE8FF, size: 7, speed: 0.10, trail: 14, trailGap: 0.00009, seed: 9 });
  route('capeR', [[50, 13], [51.5, 9], [46, -2], [42, -16], [36, -30], [26, -35.6], [18.4, -35], [12, -24], [6, -8], [-6, 2], [-15.5, 8.5], [-18.5, 16], [-17.5, 26], [-12.5, 34], [-9.8, 38.5], [-9.8, 43], [-5.5, 48.5], [1.7, 51], [4.1, 51.95]], 0xEF6B5B, 4, { n: 70, size: 8, speed: 0.016, trail: 10, trailGap: 0.004 }, { step: 0.2 });
  route('redsea', [[32.56, 29.9], [33.9, 27.6], [37.0, 23.4], ...LANE.slice(0, 11)], 0xE9A23B, 4, { n: 60, size: 8, speed: 0.02 }, { step: 0.1 });
  route('brit', [LON, [-9.5, 43], [-9.8, 37.5], [-5.6, 35.95], MAL, PS, [32.56, 29.9], [34.5, 26.5], [38, 21], [43.4, 12.6], [45.0, 12.6], [60, 15], BOM], 0xE9A23B, 3, { n: 40 }, { step: 0.2 });
  route('coal', [LON, [-9.5, 43], [-18, 15], [6, -8], [18, -35.5], [34, -30], [44, -10], [51.8, 9], [45.03, 12.6], [60, 15], BOM], 0xE9A23B, 3, { n: 40 }, { step: 0.2 });
  arc('mosAden', MOS, P.aden, 0xEF4B4B, 0.09, 4, { n: 30, size: 11 }); arc('mosDah', MOS, P.dahlak, 0xEF4B4B, 0.10, 4, { n: 30, size: 11 });
  arc('dgOm', [72.4, -7.3], [57.5, 21], 0x5CC8EC, 0.08, 4, { n: 24, size: 10 }); arc('dgBab', [72.4, -7.3], [47, 12.3], 0x5CC8EC, 0.08, 4, { n: 24, size: 10 });
  [31.05, 30.85, 30.6, 30.02].forEach((la, i) => route('x73' + i, [[32.18, la], [32.52, la + 0.02]], 0x4FD18B, 9, { n: 10, size: 10, speed: 0.6 }, { step: 0.02 }));
  LN.block = makeLine([NARROW.a, NARROW.b], 0xEF4B4B, 10, { r: 1.00006, step: 0.01 });
  route('iranOil', [[50.4, 28.9], [54, 26], [56.6, 26.4], [59.5, 23.8], [58, 19], [52, 14.6], [45, 12.1], [43.36, 12.56], [42.2, 14.5], [40, 18.4], [37, 23.4], [34.6, 27.6], [34.7, 28.6], P.eilat], 0xE9A23B, 4, { n: 60, size: 9, speed: 0.03 }, { step: 0.1 });
  route('rail', [P.addis, [39.3, 8.6], [40.2, 9.0], [41.86, 9.6], [42.6, 10.9], P.djibouti], 0x4FD18B, 6, { n: 36, size: 10, speed: 0.06, trailGap: 0.0012 }, { r: 1.0004, step: 0.05 });
  for (let i = 0; i < 5; i++) { LN['cab' + i] = makeLine(offsetLine(CABLE, (i - 2) * 0.035), 0x3FC8FF, 3, { r: 1.00006, step: 0.05 }); FL['cab' + i] = new Flow([LN['cab' + i].userData.path], { n: 46, color: 0x9FEBFF, size: 7, speed: 0.06, trail: 8, trailGap: 0.003, seed: 11 + i * 3, bidir: true }); }
  route('pipe', [[50.1, 26.3], [47, 25.2], [42, 24.6], P.yanbu], 0x4FD18B, 6, { n: 30, size: 10, speed: 0.05 });
  route('yanS', [P.yanbu, [37.2, 23.2], ...LANE.slice(0, -1), [58, 15.5], [66, 18]], 0x4FD18B, 4, { n: 60, size: 8, speed: 0.03 }, { step: 0.1 });
  route('rusOil', [[37.8, 44.7], [34, 43], [29.1, 41.2], [26, 39.5], [27.5, 35.5], [32.3, 31.5], [32.56, 29.9], [33.9, 27.6], [37, 23.4], ...LANE, [62, 16.5], [69.6, 22.4]], 0xEF4B4B, 4, { n: 70, size: 9, speed: 0.025 }, { step: 0.15 });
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
let rbShip; const laneShips = [], lakeShips = []; let shipPath = null;
const _z = new THREE.Vector3();
function shipsOnLane(h, op) {
  if (h > 0.16 || op < 0.05) return; const len = clamp(h * 0.058, 0.0002, 0.0016); const n = laneShips.length;
  for (let i = 0; i < n; i++) {
    // ikki karvon: janubga va shimolga
    const dir = i % 2 ? 1 : -1; let s = ((i / n + NOW * 0.0011 * dir) % 1 + 1) % 1; const a = at(shipPath, s), b = at(shipPath, clamp(s + 0.0015 * dir));
    if (a.distanceTo(b) < 1e-7) continue; _z.crossVectors(_z.copy(b).sub(a).normalize(), a).multiplyScalar(0.00026); a.add(_z); b.add(_z); putShip(laneShips[i], a, b, len);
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
  globeU.lowK.value = 1 - prog(h, 0.05, 0.12);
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
  HIST(6, 8, 0.45);
  const YR = (e, a, b, y, s) => { if (up(e, a, b) > 0) e.innerHTML = `${y}<small>${s}</small>`; };
  const cables = (a, b, op = 0.8, dd = 2.2) => { for (let i = 0; i < 5; i++) drawR('cab' + i, a + i * 0.12, b, op, 1, dd); };
  const seq = (e, ts) => e.querySelectorAll('.x').forEach((x, i) => { x.style.opacity = prog(t, ts[i], ts[i] + 0.3).toFixed(2); });

  // ═════════ 1. KIRISH ═════════
  if (t < S1(1) + 3) {
    const b = T(1, 'Eni'), c = T(1, 'Lekin shu'), d = T(1, 'hatto'), e = T(1, 'ikki ming yigirma'), f = T(1, 'Endi');
    pinA(pBabA, P.bab, 0.9, b); up(l1a, T(1, 'koz'), b - 0.1); laneOp.push(W_(b - 1, d + 1, 1, 1), 0.7 * W_(e + 1.5, f + 1));
    measure(LN.width, m1, NOW, b + 0.5, c + 0.4, [43.42, 12.57], p => `≈ ${Math.round(p * 29)} km`); m1.style.marginLeft = '120px'; up(s1a, b + 0.7, c + 0.2);
    up(l1b, T(1, 'neft', -0.1), e - 0.2); seq(l1b, [T(1, 'neft'), T(1, 'konteynerlar'), T(1, 'internetingiz', -0.2)]);
    cables(d + 0.3, e + 1.2);
    pinA(pPer, P.perim, e + 2.2, f + 0.6); up(l1c, e, f - 0.1); setHL('YEM', 0.55 * W_(e, f + 2.4), 0xEF4B4B);
    up(q1, f, S1(1) + 0.9);
  }
  // ═════════ 2. SALOM ═════════
  if (t > S0(2) - 1 && t < S1(2) + 4) {
    const a = T(2, 'Dunyo'), b = T(2, 'Hormuz'), c = T(2, 'Bob');
    up(series, a, c - 0.1); pinA(pHor, P.hormuz, b, c); pinA(pMal, P.malacca, T(2, 'Malakka'), c); pinA(pSue, P.suez, T(2, 'Suvayshdan'), c + 0.5);
    const tp = prog(t, c, c + 1.2); const o = W_(c, S1(2) + 1.8, .5, .6);
    if (o > 0) { show(title, o, `translateY(-50%) scale(${lerp(1.08, 1.0, eo(tp)) + prog(t, c + 1.2, c + 4) * 0.02})`); title.querySelector('.m').style.letterSpacing = lerp(0.2, 0.05, eo(tp)) + 'em'; }
    drawR('redsea', c, S1(2) + 1.6, 0.7, 1, 1.6);
  }
  // ═════════ 3. KO'Z YOSHLAR ═════════
  if (t > S0(3) - 2 && t < S1(3) + 2) {
    const a = T(3, 'Arabchada'), b = T(3, 'mandab'), c = T(3, 'Birinchi'), d = T(3, 'bu yerda'), e = T(3, 'Ikkinchisi'), f = T(3, 'Goyo'), g = T(3, 'Arabistonni'), h = T(3, 'Darvoza osh');
    pinA(pBabA, P.bab, S0(3), c); up(s3a, a, c - 0.1); up(s3b, b, c - 0.1);
    up(l3a, c, e - 0.1); FL.cur.update(ft, W_(d - 0.4, e + 0.3, .6, .6), { sizeK: 1.1 });
    if (t > d && t < e + 0.4) { const p = prog(t, d, e + 0.4); lakeShips.slice(0, 3).forEach((s, i) => { const x = 43.345 + i * 0.03 + p * 0.004, y = 12.60 - i * 0.02; const w = Math.sin(t * 0.9 + i) * 0.3; putShip(s, ll2v(x, y), ll2v(x + 0.02 * Math.cos(2.3 + i + w), y + 0.02 * Math.sin(2.3 + i + w)), clamp(h_ * 0.05, 0.0002, 0.0012), false); }); }
    up(l3b, e, f - 0.1); up(l3c, f, h - 0.2); sepia = Math.max(sepia, 0.55 * W_(e, S1(3) + 0.6, 1, 1));
    setLine(LN.rift, W_(T(3, 'dahshatli'), h + 0.6, .3, .8), eo(prog(t, T(3, 'dahshatli'), g + 0.8)));
    const z = T(3, 'zilzila'); flashO = Math.max(flashO, 0.45 * (t >= z ? 1 - prog(t, z, z + 0.6) : 0));
    pin(tgAr, [46.5, 18.5], W_(g, h)); pin(tgAf, [39.0, 13.2], W_(T(3, 'Afrikadan'), h));
    up(q3, h, S1(3) + 1.0);
  }
  // ═════════ 4. GEOGRAFIYA ═════════
  if (t > S0(4) - 2 && t < S1(4) + 2) {
    const a = T(4, 'Yaman'), b = T(4, 'Jibuti'), c = T(4, 'Shimolda'), d = T(4, 'Bogoz'), e = T(4, 'mahalliy'), f = T(4, 'U yolni'), g = T(4, 'sharqiy'), h2 = T(4, 'Garbiy'), i = T(4, 'Katta');
    { const u = T(4, 'undan', 0.6); pinA(pYe, [43.75, 13.15], a, u); pinA(pDj, [42.9, 12.0], b, u); pinA(pEr, [42.55, 12.95], T(4, 'Eritreya'), u); }
    setHL('YEM', 0.4 * W_(a, d), 0xEF4B4B); setHL('DJI', 0.45 * W_(b, d), 0x5CC8EC); setHL('ERI', 0.45 * W_(T(4, 'Eritreya'), d), 0x5CC8EC);
    pinA(ocRed, [40.4, 16.6], c, d, .5, .5); pinA(ocGul, [46.6, 12.2], T(4, 'Adan'), d, .5, .5); pinA(ocInd, [56, 11.5], T(4, 'Hind'), d, .5, .5);
    pinA(pPer, P.perim, T(4, 'Perim'), e + 0.4);
    FULL(fPer, t, e - 0.2, g - 0.1, 1.04, 1.16, 20, 'Perim oroli va Yaman qirgʻogʻi · Xalqaro kosmik stansiyadan, 13-mart 2010 · NASA (jamoat mulki)'); up(l4, e + 0.4, g - 0.4);
    setLine(LN.east, W_(g, i, .4, .6), eo(prog(t, g, g + 1.2))); setLine(LN.west, W_(h2, i, .4, .6), eo(prog(t, h2, h2 + 1.2)));
    pin(tgE, [43.50, 12.60], W_(g, i)); pin(tgW, [43.27, 12.76], W_(h2, i));
    up(s4a, T(4, 'chuqurligi'), i - 0.1); up(s4b, T(4, 'chuqurligi', 0, 2), i - 0.1);
    setLine(LN.tin, 0.8 * W_(i, S1(4) + 1), eo(prog(t, i, i + 1.4))); setLine(LN.tout, 0.8 * W_(i, S1(4) + 1), eo(prog(t, i + 0.2, i + 1.6))); laneOp.push(W_(i, S1(4) + 1.4, .8, .8)); up(s4c, T(4, 'har yonalishda'), S1(4) + 0.6);
  }
  // ═════════ 5. RAQAMLAR ═════════
  if (t > S0(5) - 1.5 && t < S1(5) + 2) {
    const a = T(5, 'toqqiz million'), b = T(5, 'tort million'), c = T(5, 'Ikki barobardan'), d = T(5, 'Agar'), e = T(5, 'Afrikani'), f = T(5, 'Va eng'), g = T(5, 'Bob');
    drawR('redsea', S0(5) - 0.5, d + 0.4, 0.9, 1, 1.6); pinA(pBabA, P.bab, S0(5), d);
    up(s5a, S0(5) + 1.7, d - 0.1); count(s5a, a - 0.2, 9.3, 1, 1.6); up(s5b, b - 0.2, d - 0.1); count(s5b, b - 0.2, 4.1, 1, 1.2); up(l5a, c, d - 0.1);
    setLine(LN.block, W_(d, e), 1); drawR('capeR', e - 0.6, f + 0.6, 0.9, 1, 2.4); up(s5c, T(5, 'on besh'), f);
    pinA(pBa5, P.bab, g, S1(5) + 1.2); pinA(pSu5, P.suez, T(5, 'Suvayshning'), S1(5) + 1.2); drawR('redsea', g, S1(5) + 1.2, 1, 1, 1.8); up(l5b, T(5, 'Suvayshning'), S1(5) + 0.8);
  }
  // ═════════ 6. BRITANIYA ═════════
  if (t > S0(6) - 2 && t < S1(6) + 2) {
    const a = T(6, 'bir ming sakkiz yuz ottiz'), b = T(6, 'Hindistonga'), c = T(6, 'bir ming sakkiz yuz ellik'), d = T(6, 'On ikki'), e = T(6, 'kichkina'), f = T(6, 'bir ming toqqiz yuz'), g = T(6, 'Lekin');
    setHL('GBR', 0.6 * W_(S0(6), d + 2), 0xE9A23B); drawR('coal', S0(6) + 0.3, a + 1.2, 0.7, 1, 2.4); YR(y11, a, b - 0.1, '1839', 'Britaniya Adanni egalladi'); pinA(pAd, P.aden, a + 0.4, b + 1);
    drawR('coal', b, c + 0.2, 0.9, 1, 2.0); pinA(pLo, LON, b + 0.6, c + 0.2); pinA(pBo, BOM, b + 1.0, c + 0.2); pinA(pAd, P.aden, b + 1, c + 0.2); up(l6a, b + 0.4, c - 0.1);
    YR(y11, c, d - 0.1, '1857', 'Perim oroli ham inglizlarniki'); pinA(pPer, P.perim, T(6, 'Perim'), d + 0.3); kbA(ph6, T(6, 'Perim', -0.4), d + 0.6, 1160, 210, 1.0, 1.08, 1.5);
    drawR('brit', d + 0.6, f, 0.95, 1, 2.0); pinA(pSue, P.suez, T(6, 'Suvaysh'), f); pinA(pPer, P.perim, e, f); up(l6b, e, f - 0.1);
    FULL(f6, t, T(6, 'songgi', -0.9), g - 0.1, 1.04, 1.14, 30, 'Adan, Stimer-Poynt · 1967 · Wikimedia Commons (CC BY-SA 2.0)'); up(l6c, f + 0.2, g - 0.2);
    up(l6d, g, S1(6) + 0.6);
  }
  // ═════════ 7. SOVET ═════════
  if (t > S0(7) - 2 && t < S1(7) + 2) {
    const a = S0(7), b = T(7, 'bir ming'), c = T(7, 'Adan'), d = T(7, 'Qarshi'), e = T(7, 'Dahlak'), f = T(7, 'Shunday'), g = T(7, 'Vashington');
    setHL('RUS', 0.55 * W_(a - 0.5, c), 0xEF4B4B); setHL('YEM', 0.5 * W_(a, c + 1), 0xEF4B4B); drawR('mosAden', a + 0.4, c + 1, 1, 1, 1.6); pinA(pMo, MOS, a, c); pinA(pAd7, P.aden, c - 0.6, d + 0.6); up(l7a, a, b + 0.6);
    if (t > c - 0.5 && t < d + 1) lakeShips.slice(0, 4).forEach((s, i) => putShip(s, ll2v(44.925 + i * 0.013, 12.79 + i * 0.004), ll2v(44.95 + i * 0.013, 12.795 + i * 0.004), clamp(h_ * 0.04, 0.0002, 0.0009), false));
    drawR('mosDah', d + 0.4, f + 0.6, 1, 1, 1.4); pinA(pDa7, P.dahlak, e, g); setHL('ETH', 0.4 * W_(T(7, 'Efiopiyaga'), f), 0xEF4B4B); setHL('ERI', 0.45 * W_(T(7, 'Efiopiyaga'), g), 0xEF4B4B);
    pinA(pAd7, P.aden, f + 0.8, g + 0.2); setHL('YEM', 0.5 * W_(f, g), 0xEF4B4B); up(l7b, f, g - 0.1);
    setHL('USA', 0.5 * W_(g, S1(7) + 1), 0x5CC8EC); setHL('OMN', 0.6 * W_(T(7, 'Ummon'), S1(7) + 1), 0x5CC8EC); pinA(pOm, [57.5, 21], T(7, 'Ummon'), S1(7) + 1); pinA(pDg, [72.4, -7.3], T(7, 'Hind'), S1(7) + 1); drawR('dgOm', T(7, 'Ummon'), S1(7) + 1, 1, 1, 1.4); drawR('dgBab', T(7, 'Hind'), S1(7) + 1, 1, 1, 1.4); up(l7c, g, S1(7) + 0.6);
  }
  // ═════════ 8. 1973 ═════════
  if (t > S0(8) - 2 && t < S1(8) + 2) {
    const a = S0(8), b = T(8, 'undan'), c = T(8, 'Misr harbiy'), d = T(8, 'Nishon'), e = T(8, 'Eron'), f = T(8, 'Dunyo'), g = T(8, 'Suvayshni yopish');
    YR(y12, a, T(8, 'Misr') + 1.2, 'oktabr, 1973', 'Misr — Isroil urushi'); [0, 1, 2, 3].forEach(i => drawR('x73' + i, T(8, 'Misr') + i * 0.25, b + 0.6, 1, 1, 0.8)); kbA(ph8, T(8, 'Misr'), b + 0.5, 1150, 210, 1.0, 1.1, -1.5); setHL('EGY', 0.35 * W_(a, d), 0x4FD18B);
    pinA(pSu8, P.suez, b, c + 0.6); measure(LN.redsea, m8, NOW, b, c + 1.0, [39.4, 20.6], p => `≈ ${Math.round(p * 22) * 100} km`); m8.style.marginLeft = '150px';
    pinA(pBa8, P.bab, c, d + 0.6); setLine(LN.block, W_(T(8, 'tosdi', -0.4), d + 0.8), eo(prog(t, T(8, 'tosdi', -0.4), T(8, 'tosdi', 0.4)))); STAMP(st8, T(8, 'tosdi'), d + 0.3, 1330, 400);
    if (t > c + 0.6 && t < d + 1.2) lakeShips.slice(0, 5).forEach((s, i) => { const u = (i + 0.5) / 5, x = lerp(NARROW.a[0], NARROW.b[0], u), y = lerp(NARROW.a[1], NARROW.b[1], u); putShip(s, ll2v(x, y), ll2v(x + 0.015, y + 0.0205), clamp(h_ * 0.06, 0.0002, 0.0012), false); });
    pinA(pEi, P.eilat, T(8, 'Eylat'), f); drawR('iranOil', e, g + 0.4, 1, 1, 2.6); up(l8a, e, f - 0.1);
    up(q8, g - 0.3, S1(8) + 0.6); drawR('redsea', g - 0.3, S1(8) + 0.8, 0.6, 0.6, 1.2);
  }
  // ═════════ 9. OBUNA ═════════
  if (t > S0(9) - 1 && t < S1(9) + 1.5) {
    const o = W_(S0(9) - 0.2, S1(9) + 0.8, .5, .6); if (o > 0) { show(cta9, o, `translateY(-50%) scale(${lerp(0.96, 1, eo(prog(t, S0(9), S0(9) + 0.8)))})`); expo = Math.min(expo, 1 - 0.35 * o); }
  }
  // ═════════ 10. JIBUTI ═════════
  if (t > S0(10) - 2 && t < S1(10) + 2) {
    const a = T(10, 'Jibuti'), b = T(10, 'Lekin'), c = T(10, 'beshta'), d = T(10, 'Amerika bazasi'), e = T(10, 'Xitoy ikki'), f = T(10, 'Amerika bazasidan'), g = T(10, 'Jibutida shunday');
    setHL('DJI', 0.55 * W_(a - 0.4, c), 0xE9A23B); pinA(pJi, P.djibouti, a, c + 0.2); up(l10a, T(10, 'nefti'), c - 0.2); laneOp.push(0.7 * W_(S0(10) - 1, c));
    ['Amerika', 'Xitoy', 'Frantsiya', 'Yaponiya', 'Italiya'].forEach((n, i) => pinA(baseEls[i], BASES[i][2], T(10, n), i < 2 ? (i ? g : d + 0.4) : d + 0.4));
    FULL(f10, t, d + 0.1, e - 0.1, 1.03, 1.13, 20, 'Lemonnye lageri, Jibuti · 29-oktabr 2023 · AQSh havo kuchlari (jamoat mulki)'); up(s10a, T(10, 'oltmish'), e - 0.1); up(s10b, T(10, 'taxminan'), e - 0.1);
    up(l10b, e, f - 0.1); pinA(baseEls[0], BASES[0][2], f, g); measure(LN.base, m10, NOW, f + 0.2, g + 0.2, [43.106, 11.5655], p => `≈ ${Math.round(p * 10)} km`);
    kbA(ph10, f + 0.6, g + 0.2, 90, 230, 1.0, 1.06, -1.5); up(q10, g + 0.2, S1(10) + 1.0);
  }
  // ═════════ 11. EFIOPIYA ═════════
  if (t > S0(11) - 2 && t < S1(11) + 2) {
    const a = S0(11), b = T(11, 'bir ming'), c = T(11, 'Efiopiya butun'), d = T(11, 'Bugun'), e = T(11, 'bitta'), f = T(11, 'Buning'), g = T(11, 'Biz');
    setHL('ETH', 0.55 * W_(a - 0.5, g), 0x4FD18B); up(s11a, T(11, 'Aholisi'), b - 0.1); pinA(pAdd, P.addis, a, g);
    YR(y11, b, d - 0.1, '1993', 'Eritreya mustaqil boʻldi'); setHL('ERI', 0.6 * W_(T(11, 'Eritreya'), d), 0xE9A23B); STAMP(st11, T(11, 'ayrildi', -0.3), d + 0.2, 1330, 440);
    drawR('rail', d, g + 0.4, 1, 1, 1.8); pinA(pJi11, P.djibouti, d, g); up(s11b, T(11, 'qariyb'), g - 0.1); setHL('DJI', 0.5 * W_(d, g), 0xE9A23B);
    FULL(f11, t, e, f + 0.1, 1.03, 1.13, 25, 'Jibuti porti, konteyner terminali · 2015 · Wikimedia Commons (CC BY-SA 4.0)'); up(s11c, T(11, 'bir yarim'), g - 0.1);
    setHL('UZB', 0.65 * W_(g, S1(11) + 1.2), 0x4FD18B); pinA(pUz, [64.2, 41.2], g + 0.8, S1(11) + 1); up(l11, T(11, 'dengizsizlik'), S1(11) + 0.6);
  }
  // ═════════ 12. HUSIYLAR ═════════
  if (t > S0(12) - 2 && t < S1(12) + 2) {
    const a = S0(12), b = T(12, 'Yamandagi'), c = T(12, 'Gelaksi'), d = T(12, 'Ular buni'), e = T(12, 'Keyingi'), f = T(12, 'Torttasi'), g = T(12, 'Amerika'), h2 = T(12, 'ikki ming yigirma beshinchi'), i = T(12, 'Lekin');
    YR(y12, a, c - 0.2, '19-noyabr, 2023', 'Qizil dengiz'); setHL('YEM', 0.55 * W_(b - 0.5, h2 + 1), 0xEF4B4B); pinA(pYe12, [44.2, 15.4], b, h2);
    FULL(f12, t, c - 0.5, d + 0.1, 1.02, 1.12, 20, '«Galaxy Leader» · 2006-yilgi surat · Wikimedia Commons (jamoat mulki)'); up(l12a, c - 0.1, d - 0.1); up(l12b, d + 0.1, e - 0.1);
    hitEls.forEach((h, k) => pinA(h, HITS[k], e + 0.4 + k * 0.22, g + 0.3, .15, .4)); up(s12a, T(12, 'yuzdan'), g - 0.1); up(s12b, f, g - 0.1); laneOp.push(0.6 * W_(d, g));
    FULL(f12b, t, g - 0.2, h2 + 0.2, 1.03, 1.14, -20, 'USS «Eisenhower», Qizil dengiz · 3-fevral 2024 · AQSh harbiy-dengiz kuchlari (jamoat mulki)'); up(l12c, g, h2 - 0.1);
    YR(y12, h2 + 0.1, i - 0.1, 'may, 2025', 'Vashington — husiylar'); setHL('OMN', 0.6 * W_(T(12, 'Ummon'), i + 1), 0x4FD18B); pinA(pOm12, [57.5, 21], T(12, 'Ummon'), i + 0.6); setHL('YEM', 0.55 * W_(h2, S1(12) + 1.2), 0xEF4B4B); pinA(pYe12, [44.2, 15.4], h2 + 0.5, S1(12) + 1);
    STAMP(st12, T(12, 'toxtatdi', -0.4), i + 0.2, 1250, 760, -6); up(l12d, i, S1(12) + 0.7);
  }
  // ═════════ 13. KABELLAR ═════════
  if (t > S0(13) - 2 && t < S1(13) + 2) {
    const a = S0(13), b = T(13, 'Dengiz'), c = T(13, 'Yevropa'), d = T(13, 'ikki ming'), e = T(13, 'Rubimar'), f = T(13, 'aynan'), g = T(13, 'uchta'), h2 = T(13, 'Bitta langar');
    const cut = t > T(13, 'uzgan', -0.2) ? 0.35 + 0.35 * (Math.sin(t * 23) > 0.2 ? 1 : 0) * (1 - prog(t, h2, S1(13))) : 1;
    for (let i = 0; i < 5; i++) drawR('cab' + i, a + 0.3 + i * 0.25, S1(13) + 1.2, i < 3 ? 0.9 * cut : 0.9, i < 3 ? cut : 1, 2.6);
    FULL(f13, t, b - 0.1, c - 0.1, 1.03, 1.12, 25, 'Suv osti kabelini yotqizuvchi kema «Global Sentinel» · Wikimedia Commons (CC BY-SA 4.0)'); up(s13a, T(13, 'on besh'), d - 0.1); up(s13b, T(13, 'toqson'), d - 0.1);
    YR(y13, d, f, 'fevral, 2024', '«Rubymar» kemasi');
    if (t > e - 0.6 && t < h2 + 2.2) { const s = 0.15 + 0.8 * prog(t, e - 0.6, h2 + 1); const p = at(rubyPath, s), q = at(rubyPath, clamp(s + 0.02)); const fw = q.clone().sub(p).normalize(), sd2 = new THREE.Vector3().crossVectors(fw, p); putShip(rbShip, p, p.clone().addScaledVector(fw, 0.0003).addScaledVector(sd2, 0.00022 * Math.sin(t * 0.7)), clamp(h_ * 0.075, 0.0003, 0.0022)); const n = p.clone(); pinA(pRb, [Math.atan2(-n.z, n.x) / DEG, Math.asin(n.y / n.length()) / DEG], e, h2 + 0.4); }
    STAMP(st13, g, h2 + 0.4, 1380, 330); up(l13, h2, S1(13) + 0.7);
  }
  // ═════════ 14. 2026 ═════════
  if (t > S0(14) - 2 && t < S1(14) + 2) {
    const a = T(14, 'Hormuz'), b = T(14, 'Saudiya'), c = T(14, 'Bahorda'), d = T(14, 'Iyulda'), e = T(14, 'on birinchi'), f = T(14, 'Perim'), g = T(14, 'Bir paytlar');
    YR(y14, S0(14), b - 0.1, '2026', ''); pinA(pHo14, P.hormuz, a, b + 1); STAMPM(st14, [59.5, 22.4], T(14, 'tosilgach'), b + 0.8);
    drawR('pipe', b, d, 1, 1, 1.6); pinA(pYa14, P.yanbu, T(14, 'quvur'), e); setHL('SAU', 0.45 * W_(b, e), 0x4FD18B); drawR('yanS', T(14, 'Qizil'), d + 0.4, prog(h_, 0.02, 0.1) * 0.95, prog(h_, 0.02, 0.1), 2.0); laneOp.push(W_(c, d + 0.6, 1, .8));
    up(s14, T(14, 'sakkiz', -0.6), d - 0.1); count(s14, T(14, 'sakkiz', -0.6), 8.1, 1, 1.6); up(s14b, T(14, 'deyarli'), d - 0.1);
    pinA(pJe14, P.jeddah, d + 0.8, e); STAMP(st14b, T(14, 'qamal'), e + 0.2, 1240, 470); setHL('YEM', 0.55 * W_(d, S1(14) + 1), 0xEF4B4B);
    YR(y14, e, g - 0.1, '11-sentabr, 2026', 'Perim oroli husiylar qoʻliga oʻtdi'); pinA(pPe14, P.perim, f, S1(14) + 1.4); up(l14, g, S1(14) + 0.7); laneOp.push(0.8 * W_(f - 0.5, S1(14) + 2));
  }
  // ═════════ 15. KIMGA OCHIQ ═════════
  if (t > S0(15) - 2 && t < S1(15) + 2) {
    const a = T(15, 'noyabrda'), b = T(15, 'eng'), c = T(15, 'Husiylar'), d = T(15, 'ular yolni'), e = T(15, 'Saudiya'), q = T(15, 'Kim yutadi');
    const L5 = [T(15, 'Saudiyaning'), T(15, 'Misr'), T(15, 'Amerika'), T(15, 'Rossiya'), T(15, 'Xitoy'), S1(15) + 0.8];
    laneOp.push(W_(S0(15) - 1.6, q + 0.8)); up(s15, a, d - 0.1); up(s15b, b, d - 0.1);
    up(l15a, d, q - 0.1); if (t > d - 1 && t < q + 1) { putShip(rbShip, ll2v(43.135, 12.985), ll2v(43.15, 12.96), clamp(h_ * 0.10, 0.0003, 0.002), false); pinA(pSa15, [43.135, 12.985], e, q); }
    up(q15, q, L5[0] - 0.1); L5.slice(0, 5).forEach((x, i) => up(l15[i], x, L5[i + 1] - 0.1));
    setHL('SAU', 0.55 * W_(L5[0] - 0.5, L5[1]), 0xEF6B5B); drawR('yanS', L5[0] - 0.4, L5[1] + 0.3, 0.9, 1, 1.4); pinA(pYa14, P.yanbu, L5[0], L5[1]);
    setHL('EGY', 0.55 * W_(L5[1] - 0.2, L5[2] + 0.4), 0xEF6B5B); pinA(pSu5, P.suez, L5[1], L5[2]);
    FULL(f15, t, L5[2] - 0.2, L5[3] + 0.1, 1.03, 1.13, 25, 'USS «Enterprise» Bob al-Mandab boʻgʻozida · 7-aprel 2012 · AQSh harbiy-dengiz kuchlari (jamoat mulki)');
    setHL('RUS', 0.55 * W_(L5[3] - 0.2, L5[4] + 0.6), 0xEF4B4B); drawR('rusOil', L5[3], L5[4] + 0.6, 1, 1, 2.4);
    setHL('CHN', 0.6 * W_(L5[4] - 0.6, T(15, 'bazasini') + 0.6), 0xEF4B4B); pinA(baseEls[1], BASES[1][2], T(15, 'bazasini'), S1(15) + 1); laneOp.push(W_(T(15, 'savdosini') - 0.5, S1(15) + 1));
  }
  // ═════════ 16. XULOSA ═════════
  if (t > S0(16) - 2) {
    const a = S0(16), b = T(16, 'Suvaysh'), c = T(16, 'Bob'), d = T(16, 'Sizningcha'), e = T(16, 'Keyingi'), f = T(16, 'ulkan'), g = T(16, 'Qanday'), v = T(16, 'Videoga');
    pinA(pG[0], P.hormuz, a, d); pinA(pG[1], P.suez, b, d); pinA(pG[2], P.bab, c, d); drawR('redsea', b, d + 0.5, 0.9, 1, 1.6); setLine(LN.block, 0, 1);
    const co = up(cta16, d, e - 0.1, 'translateY(-50%)'); if (co > 0) expo = Math.min(expo, 1 - 0.35 * co); laneOp.push(0.6 * W_(d, e + 1));
    FULL(f16, t, f, g + 0.2, 1.03, 1.14, -25, 'Panama kanali, Miraflores shlyuzlari · 2015 · Wikimedia Commons (CC BY-SA 4.0)'); up(l16, f + 0.2, g - 0.1);
    pinA(pPan, P.panama, g + 0.4, v); up(next16, T(16, 'Javobi', -0.2), v - 0.1, 'translateY(-50%)');
    const eo2 = W_(v, END + 1, .8, .01); if (eo2 > 0) { show(endCard, eo2, 'translateY(-50%)'); expo = Math.min(expo, 1 - 0.55 * eo2); }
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
  cue(T(1, 'Eni', 0.8), 'hit', -10); cue(T(1, 'Lekin shu'), 'waves', -20); cue(T(1, 'hatto', 0.3), 'blip', -18); cue(T(1, 'bitta'), 'hit', -8);
  cue(T(2, 'Bob'), 'boom', -5);
  cue(T(3, 'bu yerda'), 'waves', -16); cue(T(3, 'zilzila'), 'boom', -3); cue(T(3, 'Ikkinchisi'), 'projector', -24, 12);
  cue(T(4, 'Perim'), 'ping', -16); cue(T(4, 'sharqiy'), 'ping', -18); cue(T(4, 'Garbiy'), 'ping', -18); cue(T(4, 'Katta', 0.8), 'horn', -16);
  cue(T(5, 'toqqiz million'), 'hit', -11); ticks(T(5, 'toqqiz million'), T(5, 'toqqiz million', 1.5), 0.08, -26); cue(T(5, 'tort million'), 'hit', -10); cue(T(5, 'Agar'), 'alarm', -22, 2); cue(T(5, 'Bob'), 'whoosh', -15);
  cue(S0(6) - 1.0, 'projector', -22, 30); cue(T(6, 'bir ming sakkiz yuz ottiz'), 'hit', -12); cue(T(6, 'bir ming sakkiz yuz ellik'), 'hit', -12); cue(T(6, 'bir ming toqqiz yuz'), 'boom', -9);
  cue(T(7, 'Moskva'), 'hit', -10); cue(T(7, 'Dahlak'), 'ping', -15); cue(T(7, 'ikkala', 0.4), 'boom', -8);
  cue(T(8, 'Misr'), 'boom', -6); cue(T(8, 'tosdi'), 'hit', -6); cue(T(8, 'Eylat'), 'ping', -16); cue(T(8, 'Suvayshni yopish'), 'boom', -8);
  ['Amerika', 'Xitoy', 'Frantsiya', 'Yaponiya', 'Italiya'].forEach(n => cue(T(10, n), 'ping', -15)); cue(T(10, 'oltmish'), 'hit', -12); cue(T(10, 'Xitoy ikki'), 'whoosh', -15);
  cue(T(11, 'ayrildi', -0.3), 'hit', -8); cue(T(11, 'qariyb'), 'hit', -12); cue(T(11, 'bitta'), 'port', -20);
  cue(T(12, 'Gelaksi', -0.4), 'alarm', -20, 2.5); for (let i = 0; i < 12; i++) cue(T(12, 'Keyingi', 0.4 + i * 0.22), 'blip', -19); cue(T(12, 'Torttasi'), 'boom', -8); cue(T(12, 'Amerika', -0.1), 'boom', -6); cue(T(12, 'toxtatdi', -0.4), 'hit', -10);
  for (let i = 0; i < 5; i++) cue(S0(13) + 0.3 + i * 0.25, 'blip', -20); cue(T(13, 'uchta'), 'hit', -7); cue(T(13, 'uzgan'), 'alarm', -22, 2);
  cue(T(14, 'tosilgach'), 'hit', -9); cue(T(14, 'sakkiz'), 'hit', -12); cue(T(14, 'qamal'), 'hit', -8); cue(T(14, 'on birinchi'), 'alarm', -20, 2.5); cue(T(14, 'Perim'), 'boom', -4);
  cue(T(15, 'noyabrda'), 'horn', -16); cue(T(15, 'Saudiya'), 'hit', -12); ['Saudiyaning', 'Misr', 'Amerika', 'Rossiya', 'Xitoy'].forEach(n => cue(T(15, n), 'ping', -17));
  cue(T(16, 'Bob'), 'hit', -11); cue(T(16, 'ulkan'), 'horn', -14); cue(T(16, 'Videoga'), 'boom', -8);
  EVENTS.sort((a, b) => a.t - b.t);
}


// ───────────────────────── Yuklash ─────────────────────────
(async () => {
  topo = await (await fetch('node_modules/world-atlas/countries-50m.json')).json();
  countries = topojson.feature(topo, topo.objects.countries).features;
  const [day, night, spec, cl, st, p0, p1, p2, p3, p4, p5, p6] = await Promise.all([
    tex('assets/tex/day.jpg'), tex('assets/tex/night.jpg'), tex('assets/tex/spec.jpg', false), tex('assets/tex/clouds.jpg', false), tex('assets/tex/stars.jpg'),
    tex('assets/tex/region_z9.jpg'), tex('assets/tex/strait_z12.jpg'), tex('assets/tex/perim_z14.jpg'), tex('assets/tex/jibuti_z14.jpg'), tex('assets/tex/adan_z13.jpg'), tex('assets/tex/shimol_z9.jpg'), tex('assets/tex/keng_z8.jpg')]);
  globeU.tP3.value = p3; globeU.tP4.value = p4; globeU.tP5.value = p5; globeU.tP6.value = p6;
  globeU.tDay.value = day; globeU.tNight.value = night; globeU.tSpec.value = spec;
  globeU.tP0.value = p0; globeU.tP1.value = p1; globeU.tP2.value = p2; cloudU.tC.value = cl; starsMat.map = st; starsMat.needsUpdate = true;
  for (const t of [p0, p1, p2, p3, p4, p5, p6]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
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
