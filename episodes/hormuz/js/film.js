// GeoIlm · Hormuz bo'g'ozi — deterministik kadr-ma-kadr film dvigateli (Malakka dvigateli asosida).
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
import { P, ROUTES, LANE, NARROW } from './geo.js';

const Q = new URLSearchParams(location.search);
const V = Q.get('fmt') === 'v';
const SHORT = +(Q.get('short') || 0);           // 1, 2, 5, 7 — Shorts rejimi
document.body.classList.add(V ? 'v' : 'h');
if (SHORT) { const st = document.createElement('style'); st.textContent = '.lower{display:none!important}'; document.head.appendChild(st); }
if (Q.get('clean')) { const st = document.createElement('style'); st.textContent = '#ov,#hud,#corner{display:none!important}'; document.head.appendChild(st); }
const W = V ? 1080 : 1920, H = V ? 1920 : 1080;
const DEG = Math.PI / 180;

// ───────────────────────── Vaqt jadvali ─────────────────────────
const NS = 10;
const VOICE = [27.246, 34.691, 43.651, 38.922, 59.559, 43.154, 37.799, 32.758, 22.518, 32.444];
const GAP = [1.5, 2.0, 2.2, 1.8, 2.2, 1.8, 2.0, 1.8, 1.6, 1.8];
const SEC = []; { let a = 0; for (let i = 0; i < NS; i++) { a += GAP[i]; SEC.push({ t0: a, dur: VOICE[i] }); a += VOICE[i]; } }
const END = SEC[NS - 1].t0 + SEC[NS - 1].dur + 5.8;
const L = (k, x) => SEC[k - 1].t0 + x;
const CHAP = ['Kirish', 'Nomi qayerdan kelgan?', 'Geografiya', 'Raqamlar', 'Qadimgi Hormuz', 'Portugallar va Shoh Abbos', 'Kamalak oroli', 'Aylanib oʻtish yoʻllari', 'Bugun', 'Xulosa'];
const SH_LEAD = 0.9, SH_TAIL = 3.6;
const T0 = SHORT ? SEC[SHORT - 1].t0 - SH_LEAD : 0;
const DURATION = SHORT ? SH_LEAD + SEC[SHORT - 1].dur + SH_TAIL : END;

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
const HL = ['IRN', 'OMN', 'ARE', 'SAU', 'IRQ', 'KWT', 'QAT', 'CHN', 'IND', 'JPN', 'KOR', 'BHR'];
const ISO = { IRN: 364, OMN: 512, ARE: 784, SAU: 682, IRQ: 368, KWT: 414, QAT: 634, CHN: 156, IND: 356, JPN: 392, KOR: 410, BHR: 48 };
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
  b0: { value: new THREE.Vector4(47, 62, 22, 31) }, b1: { value: new THREE.Vector4(55.6, 57.6, 25.6, 27.4) }, b2: { value: new THREE.Vector4(56.2, 56.75, 26.85, 27.25) },
  po: { value: new THREE.Vector3() },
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
    uniform vec3 sunDir, camPos, dimC; uniform float nightK, specK, hazeK, dayK, dimA, dimR;
    varying vec2 vUv; varying vec3 vN; varying vec3 vW;
    uniform sampler2D tL0, tL1;
    vec2 puv(vec4 b, float lo, float la){ return vec2((lo - b.x) / (b.y - b.x), (la - b.z) / (b.w - b.z)); }
    vec4 patchC(sampler2D t, vec4 b, float lo, float la){
      vec2 uv = vec2((lo - b.x) / (b.y - b.x), (la - b.z) / (b.w - b.z));
      float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
      float f = smoothstep(0.0, 0.14, uv.x) * smoothstep(1.0, 0.86, uv.x) * smoothstep(0.0, 0.14, uv.y) * smoothstep(1.0, 0.86, uv.y);
      return vec4(texture2D(t, clamp(uv, 0.0, 1.0)).rgb, f * inside);
    }
    void main(){
      vec3 N = normalize(vN);
      float la = degrees(asin(clamp(N.y, -1.0, 1.0))); float lo = degrees(atan(-N.z, N.x));
      vec3 day = texture2D(tDay, vUv).rgb;
      float water = texture2D(tSpec, vUv).r;
      day *= mix(vec3(1.0), vec3(0.62, 0.70, 0.42), water);   // okean: chuqur to'q-moviy (Sentinel'ga mos)
      vec4 p;
      p = patchC(tP0, b0, lo, la); p.a *= texture2D(tL0, clamp(puv(b0, lo, la), 0.0, 1.0)).r; day = mix(day, p.rgb * vec3(0.66, 0.66, 0.68), p.a * po.x);
      p = patchC(tP1, b1, lo, la); p.a *= texture2D(tL1, clamp(puv(b1, lo, la), 0.0, 1.0)).r; day = mix(day, p.rgb * vec3(0.62, 0.62, 0.65), p.a * po.y);
      p = patchC(tP2, b2, lo, la); day = mix(day, p.rgb * vec3(0.70, 0.70, 0.74), p.a * po.z);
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
const ety = el(`<div class="row"><div class="w">AHURA MAZDA<small>qadimgi fors · bosh xudo</small></div><div class="ar">→</div><div class="w">OHRMAZD<small>oʻrta fors tili</small></div><div class="ar">→</div><div class="w">HORMOZ<small>bugungi shakl</small></div></div>`, 'ety');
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
const chips = el(`<div class="row"><div class="c" style="background:#C8402F;color:#fff">QIZIL</div><div class="c" style="background:#E3B23C">SARIQ</div><div class="c" style="background:#EEEAE2">OQ</div><div class="c" style="background:#8E5BA8;color:#fff">BINAFSHA</div></div>`, 'chips');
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
const CAM = [
  { t: 0, lon: 20, lat: 10, alt: 6.0, ox: .12 },
  { t: L(1, 5.6), lon: 52, lat: 22, alt: 2.6, ox: .12 },
  { t: L(1, 8.8), lon: 56.3, lat: 26.6, alt: 0.24, tilt: 14 },
  { t: L(1, 10.0), lon: 56.4, lat: 26.6, alt: 0.18, tilt: 18 },
  { t: L(1, 14.4), lon: 56.45, lat: 26.58, alt: 0.075, tilt: 34, hd: -12 },
  { t: L(1, 15.6), lon: 56.0, lat: 26.3, alt: 0.34, tilt: 16 },
  { t: L(1, 17.4), lon: 55.9, lat: 26.3, alt: 0.36, tilt: 16 },
  { t: L(1, 20.4), lon: 56.5, lat: 29.5, alt: 0.7, tilt: 10 },
  { t: L(1, 23.4), lon: 60.5, lat: 25.5, alt: 0.75, tilt: 10 },
  { t: L(1, 27.3), lon: 56.47, lat: 26.98, alt: 0.035, tilt: 36, hd: 10 },
  // 2
  { t: L(2, -0.6), lon: 54, lat: 29.5, alt: 1.3, tilt: 6 },
  { t: L(2, 20.5), lon: 52.5, lat: 30.5, alt: 1.15, tilt: 8 },
  { t: L(2, 23.6), lon: 57.0, lat: 26.9, alt: 0.3, tilt: 24 },
  { t: L(2, 31.2), lon: 56.95, lat: 26.95, alt: 0.25, tilt: 28 },
  { t: L(2, 34.7), lon: 55, lat: 27, alt: 0.9, tilt: 10 },
  // 3
  { t: L(3, 0.4), lon: 56.5, lat: 23.5, alt: 1.15, tilt: 6 },
  { t: L(3, 6.9), lon: 57, lat: 24, alt: 1.0, tilt: 8 },
  { t: L(3, 9.6), lon: 56.6, lat: 25.6, alt: 0.45, tilt: 14 },
  { t: L(3, 20.2), lon: 56.0, lat: 25.3, alt: 0.55, tilt: 14 },
  { t: L(3, 27.6), lon: 56.3, lat: 26.0, alt: 0.2, tilt: 30, hd: -8 },
  { t: L(3, 31.6), lon: 56.42, lat: 26.62, alt: 0.2, tilt: 16 },
  { t: L(3, 35.8), lon: 56.45, lat: 26.55, alt: 0.085, tilt: 30, hd: -18 },
  { t: L(3, 43.6), lon: 56.38, lat: 26.6, alt: 0.07, tilt: 36, hd: -28 },
  // 4
  { t: L(4, 0.4), lon: 54.5, lat: 26.5, alt: 0.8, tilt: 10, ox: .14 },
  { t: L(4, 9.8), lon: 53.5, lat: 27, alt: 0.85, tilt: 10, ox: .14 },
  { t: L(4, 19.2), lon: 51.5, lat: 27.5, alt: 0.95, tilt: 10, ox: .1 },
  { t: L(4, 25.9), lon: 52.5, lat: 26.5, alt: 0.85, tilt: 10, ox: .14 },
  { t: L(4, 29.6), lon: 92, lat: 18, alt: 3.0, tilt: 4, ox: .1 },
  { t: L(4, 34.4), lon: 96, lat: 20, alt: 3.1, tilt: 4, ox: .1 },
  { t: L(4, 38.9), lon: 62, lat: 24, alt: 1.8, tilt: 6 },
  // 5
  { t: L(5, 0.5), lon: 61, lat: 25, alt: 1.25, tilt: 8, ox: -.12 },
  { t: L(5, 8.0), lon: 62, lat: 25.5, alt: 1.15, tilt: 8 },
  { t: L(5, 17.2), lon: 59.5, lat: 26.2, alt: 0.85, tilt: 10 },
  { t: L(5, 20.6), lon: 57.0, lat: 26.95, alt: 0.22, tilt: 22 },
  { t: L(5, 31.3), lon: 56.75, lat: 27.0, alt: 0.15, tilt: 26 },
  { t: L(5, 34.3), lon: 56.6, lat: 26.95, alt: 0.18, tilt: 24 },
  { t: L(5, 36.6), lon: 62, lat: 20, alt: 2.0, tilt: 6 },
  { t: L(5, 47.8), lon: 64, lat: 20, alt: 2.1, tilt: 6 },
  { t: L(5, 50.8), lon: 88, lat: 16, alt: 3.5, tilt: 4 },
  { t: L(5, 52.5), lon: 86, lat: 16, alt: 3.6, tilt: 4 },
  { t: L(5, 59.6), lon: 57, lat: 26, alt: 1.3, tilt: 8, ox: -.22 },
  // 6
  { t: L(6, 0.2), lon: 22, lat: 2, alt: 4.4, tilt: 0, ox: -.12 },
  { t: L(6, 6.4), lon: 38, lat: 6, alt: 3.8, tilt: 0, ox: -.12 },
  { t: L(6, 10.6), lon: 56.47, lat: 27.0, alt: 0.05, tilt: 32 },
  { t: L(6, 22.6), lon: 56.45, lat: 26.97, alt: 0.11, tilt: 24 },
  { t: L(6, 29.4), lon: 56.4, lat: 27.02, alt: 0.09, tilt: 28, ox: .12 },
  { t: L(6, 34.7), lon: 56.33, lat: 27.08, alt: 0.065, tilt: 30 },
  { t: L(6, 43.2), lon: 56.3, lat: 27.08, alt: 0.075, tilt: 30, ox: -.15 },
  // 7
  { t: L(7, 0.0), lon: 56.47, lat: 26.98, alt: 0.04, tilt: 30 },
  { t: L(7, 5.2), lon: 56.46, lat: 27.02, alt: 0.016, tilt: 42, hd: 10 },
  { t: L(7, 14.6), lon: 56.47, lat: 27.04, alt: 0.012, tilt: 48, hd: 30 },
  { t: L(7, 17.6), lon: 56.47, lat: 27.04, alt: 0.012, tilt: 48, hd: 36 },
  { t: L(7, 29.8), lon: 56.0, lat: 26.75, alt: 0.12, tilt: 22 },
  { t: L(7, 37.8), lon: 53.5, lat: 26.0, alt: 0.45, tilt: 10, ox: .12 },
  // 8
  { t: L(8, 0.4), lon: 51, lat: 25.5, alt: 1.0, tilt: 6 },
  { t: L(8, 10.1), lon: 46, lat: 25, alt: 0.95, tilt: 6 },
  { t: L(8, 16.2), lon: 53.5, lat: 25, alt: 0.8, tilt: 8, ox: .12 },
  { t: L(8, 29.2), lon: 53.5, lat: 25.3, alt: 0.85, tilt: 8, ox: .12 },
  { t: L(8, 32.8), lon: 52, lat: 25.8, alt: 0.55, tilt: 12 },
  // 9
  { t: L(9, 0.4), lon: 56.6, lat: 26.2, alt: 0.32, tilt: 20 },
  { t: L(9, 11.2), lon: 56.7, lat: 26.0, alt: 0.28, tilt: 22 },
  { t: L(9, 14.9), lon: 60, lat: 30, alt: 4.2, tilt: 2 },
  { t: L(9, 17.4), lon: 62, lat: 30, alt: 4.2, tilt: 2 },
  { t: L(9, 22.5), lon: 56.4, lat: 26.6, alt: 0.22, tilt: 16 },
  // 10
  { t: L(10, 0.4), lon: 56, lat: 26, alt: 0.6, tilt: 10 },
  { t: L(10, 12.0), lon: 57, lat: 26, alt: 1.4, tilt: 6 },
  { t: L(10, 17.4), lon: 62, lat: 24, alt: 2.0, tilt: 4 },
  { t: L(10, 26.8), lon: 82, lat: 14, alt: 3.2, tilt: 4 },
  { t: END, lon: 70, lat: 15, alt: 5.6 },
];

CAM.forEach(k => { k.tilt ??= 0; k.hd ??= 0; k.ox ??= 0; k.oy ??= 0; });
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
  globeU.dimA.value = 0; globeU.nightK.value = 1.7; globeU.dayK.value = 0.8; globeU.specK.value = 0.08 + 0.32 * prog(h, 0.8, 3.0);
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
    setLine(LN.tssIn, ts * 0.13, tp); setLine(LN.tssOut, ts * 0.13, tp); setLine(LN.tssC, ts * 0.8, tp);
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
      globeU.dayK.value = 0.8 * (1 - 0.45 * eo2);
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
    setLine(LN.tssIn, ts * 0.13, tp); setLine(LN.tssOut, ts * 0.13, tp);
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
    if (qo > 0) { if (V) kb(phOrmus, lt, 52.6, 60.0, 230, 300, 1, 1.12, -2); else kb(phOrmus, lt, 52.6, 60.0, 150, 200, 1, 1.12, -2); globeU.dayK.value = 0.8 * (1 - 0.5 * qo); }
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
