// GeoIlm · Malakka bo'g'ozi — deterministik kadr-ma-kadr film dvigateli.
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
import { P, ROUTES, STRAIT_LANE, PHILLIP, STRAIT_MEASURE, piracyPoints } from './geo.js';

const Q = new URLSearchParams(location.search);
const V = Q.get('fmt') === 'v';
const SHORT = +(Q.get('short') || 0);           // 1, 3, 4 — Shorts rejimi
document.body.classList.add(V ? 'v' : 'h');
if (SHORT) { const st = document.createElement('style'); st.textContent = '.lower{display:none!important}'; document.head.appendChild(st); }
if (Q.get('clean')) { const st = document.createElement('style'); st.textContent = '#ov,#hud,#corner{display:none!important}'; document.head.appendChild(st); }
const W = V ? 1080 : 1920, H = V ? 1920 : 1080;
const DEG = Math.PI / 180;

// ───────────────────────── Vaqt jadvali ─────────────────────────
const VOICE = [33.228, 30.354, 37.251, 35.318, 19.801, 17.476, 26.671];
const GAP = [1.5, 1.6, 2.4, 1.6, 1.4, 1.2, 1.4];
const SEC = []; { let a = 0; for (let i = 0; i < 7; i++) { a += GAP[i]; SEC.push({ t0: a, dur: VOICE[i] }); a += VOICE[i]; } }
const END = SEC[6].t0 + SEC[6].dur + 5.2;
const L = (k, x) => SEC[k - 1].t0 + x;
const CHAP = ['Kirish va geografiya', 'Raqamlar', 'Tarix: boʻgʻoz uchun kurash', 'Malakka dilemmasi', 'Xavflar: qaroqchilar va sayoz suv', 'Muqobil yoʻllar', 'Xulosa'];
const SH_LEAD = 0.9, SH_TAIL = 3.6;
const T0 = SHORT ? SEC[SHORT - 1].t0 - SH_LEAD : 0;
const DURATION = SHORT ? SH_LEAD + SEC[SHORT - 1].dur + SH_TAIL : END;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const ease = p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const eo = p => 1 - Math.pow(1 - p, 3);
const prog = (t, a, b) => clamp((t - a) / (b - a));
const win = (t, a, b, fi = .5, fo = .5) => Math.min(prog(t, a, a + fi), 1 - prog(t, b - fo, b));
const fmtN = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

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
const HL = ['IDN', 'MYS', 'SGP', 'CHN', 'JPN', 'KOR', 'MMR', 'PAK', 'THA', 'IRN', 'IND', 'OMN'];
const ISO = { IDN: 360, MYS: 458, SGP: 702, CHN: 156, JPN: 392, KOR: 410, MMR: 104, PAK: 586, THA: 764, IRN: 364, IND: 356, OMN: 512 };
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
  b0: { value: new THREE.Vector4(88, 122, -12, 16) }, b1: { value: new THREE.Vector4(97, 105, -1, 7) }, b2: { value: new THREE.Vector4(103.4, 104.4, 0.9, 1.6) },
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
      p = patchC(tP0, b0, lo, la); p.a *= texture2D(tL0, clamp(puv(b0, lo, la), 0.0, 1.0)).r; day = mix(day, p.rgb * vec3(0.95, 0.97, 1.0), p.a * po.x);
      p = patchC(tP1, b1, lo, la); p.a *= texture2D(tL1, clamp(puv(b1, lo, la), 0.0, 1.0)).r; day = mix(day, p.rgb * vec3(0.95, 0.97, 1.0), p.a * po.y);
      p = patchC(tP2, b2, lo, la); day = mix(day, p.rgb * vec3(0.92, 0.95, 1.02), p.a * po.z);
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
function show(e, o, tf = '') { e.style.opacity = o.toFixed(3); e.style.display = o > 0.002 ? 'block' : 'none'; if (tf !== null) e.dataset.tf = tf; if (tf) e.style.transform = tf; }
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
const chapCards = CHAP.map((c, i) => el(`<div class="n">${String(i + 1).padStart(2, '0')} / 07</div><div class="t shadow">${c}</div><div class="ln"></div>`, 'chapcard'));

// 1-bo'lim
const s1stat = el(`<div class="v shadow">⅓</div><div class="l">dengiz orqali tashiladigan neftning</div>`, 'stat');
const s1note = el(`<div class="note shadow">eng tor joyi — <b>3 km dan kam</b></div>`, '', V ? 'left:70px;top:620px' : 'left:110px;top:470px');
const title = el(`<div class="k">GEOILM · HUJJATLI</div><div class="m shadow">MALAKKA<br>BOʻGʻOZI</div><div class="s shadow">dunyo savdosining tor boʻgʻzi</div>`, 'title');
const ocI = el('Hind okeani', 'ocean shadow'), ocP = el('Tinch okeani', 'ocean shadow');
const pSum = mkPin('SUMATRA', 'Indoneziya', 'left'), pMal = mkPin('MALAYZIYA', '', '', '#5CC8EC'), pSgp = mkPin('SINGAPUR', '', 'big', '#ffffff');
const m900 = el('≈ 900 km', 'measure shadow'), m28 = el('≈ 2,8 km', 'measure shadow');
const pPhil = mkPin('FILLIPS KANALI', 'eng tor joy', 'left', '#E9A23B'), pBatam = mkPin('BATAM', 'Indoneziya', '', '#9fb4c8'), pSgp2 = mkPin('SINGAPUR', '', '', '#ffffff');

// 2-bo'lim
const s2a = el(`<div class="v shadow"><span class="n">0</span><small>+</small></div><div class="l">kema · 2025-yil</div><div class="src">Manba: Malayziya dengiz departamenti</div>`, 'stat');
const s2b = el(`<div class="v shadow" style="font-size:96px">≈ 280</div><div class="l">kema · har kuni</div>`, 'stat', V ? 'top:620px' : 'top:520px');
const s2k = el(`<div class="k">neft boʻyicha</div><div class="t shadow">dunyodagi eng gavjum boʻgʻoz</div>`, 'lower');
const pColM = mkPin('MALAKKA', '<b style="color:#E9A23B;font-size:26px">23</b> mln barrel/kun', '', '#E9A23B');
const pColH = mkPin('HORMUZ', '≈ 20 mln barrel/kun', 'left', '#e0e0e0');
const src2 = el('Manba: EIA, 2024–2025', '', 'right:64px;top:48px;font:400 15px Inter;color:rgba(244,236,223,.5);letter-spacing:.06em');
const legend = el(`<div class="it"><i style="background:#5CC8EC;box-shadow:0 0 12px #5CC8EC"></i>Suyultirilgan gaz → Xitoy, Yaponiya, Koreya</div>
  <div class="it"><i style="background:#E07A3B;box-shadow:0 0 12px #E07A3B"></i>Ruda va koʻmir → Osiyo zavodlari</div>
  <div class="it"><i style="background:#B9C8FF;box-shadow:0 0 12px #B9C8FF"></i>Konteynerlar → Yevropa</div>`, 'legend shadow');
const pCN = mkPin('XITOY', '', '', '#5CC8EC'), pJP = mkPin('YAPONIYA', '', '', '#5CC8EC'), pKR = mkPin('KOREYA', '', 'left', '#5CC8EC'), pEU = mkPin('YEVROPA', '', '', '#B9C8FF');
const pHub = mkPin('', '', '', '#ffffff');

// 3-bo'lim (tarix)
const big600 = el(`<div class="k">olti asr</div><div class="m shadow" style="font-size:200px">600 YIL</div><div class="s shadow">boʻgʻoz uchun kurash</div>`, 'title');
const tl = el(`<div class="axis"></div><div class="prog"></div>`, '', ''); tl.id = 'tl';
const YEARS = [['XV asr', 'Sultonlik'], ['1511', 'Portugallar'], ['1641', 'Gollandlar'], ['1795', 'Inglizlar'], ['1819', 'Singapur']];
const yrEls = YEARS.map(([y, n], i) => { const d = document.createElement('div'); d.className = 'yr'; d.style.left = (i / (YEARS.length - 1) * 100) + '%'; d.innerHTML = `${y}<i></i><span>${n}</span>`; tl.appendChild(d); return d; });
const pMalaka = mkPin('MALAKKA', 'sultonlik poytaxti', 'big', '#F3E2BE'), pSgp3 = mkPin('SINGAPUR', '1819', 'big', '#F3E2BE');
const pIndia = mkPin('HIND', 'savdogarlari', 'left', '#F3E2BE'), pArab = mkPin('ARAB', 'savdogarlari', 'left', '#F3E2BE'), pChina = mkPin('XITOY', 'savdogarlari', '', '#F3E2BE');
function photo(src, cap, w, h) {
  return el(`<div class="im" style="width:${w}px;height:${h}px"><img src="${src}"></div><div class="cap">${cap}</div>`, 'photo');
}
const phBocarro = photo('assets/img/malacca1630.jpg', 'Portugal Malakkasi · A. Bocarro chizmasi, 1635', 640, 440);
const phDutch = photo('assets/img/map_malacca.jpg', 'Gollandlar davridagi Malakka · XVIII asr xaritasi', 520, 640);
const phRaffles = photo('assets/img/raffles.jpg', 'Stamford Raffles · Singapur, 1819', 420, 560);
const fullPort = el(`<img src="assets/img/port_sea.jpg"><div class="shade"></div>`, 'full');
const fullAnch = el(`<img src="assets/img/anchorage_s.jpg"><div class="shade"></div>`, 'full');
const lowPort = el(`<div class="k">bugun</div><div class="t shadow">Singapur — dunyodagi eng yirik portlardan biri</div>`, 'lower');
const lowAnch = el(`<div class="t shadow">Kichkina orol-davlat boyligining asosi — <span style="color:var(--amber)">aynan shu boʻgʻoz</span></div>`, 'lower');
const photoCredit = el('', '', 'right:64px;top:48px;font:400 14px Inter;color:rgba(255,255,255,.55);letter-spacing:.04em;text-align:right');

// 4-bo'lim
function donut(val, label, sub, color) {
  const r = 92, c = 2 * Math.PI * r;
  return el(`<svg width="230" height="230" viewBox="0 0 230 230"><circle cx="115" cy="115" r="${r}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="16"/>
    <circle class="arc" cx="115" cy="115" r="${r}" fill="none" stroke="${color}" stroke-width="16" stroke-linecap="round" stroke-dasharray="0 ${c}" transform="rotate(-90 115 115)" style="filter:drop-shadow(0 0 10px ${color})"/></svg>
    <div style="position:absolute;left:0;top:0;width:230px;height:230px;display:flex;align-items:center;justify-content:center;font:700 64px Lora" class="shadow">${val}</div>
    <div style="font:600 24px Inter;letter-spacing:.18em;margin-top:14px">${label}</div><div style="font:400 19px Inter;color:var(--dim);margin-top:6px;max-width:300px;line-height:1.35">${sub}</div>`, '', '');
}
const dCN = donut('¾', 'XITOY', 'dengiz orqali import qilinadigan neftining', '#EF6B4B');
const dJP = donut('~80%', 'YAPONIYA', 'xuddi shu koʻrsatkich', '#E9A23B');
const phHu = photo('assets/img/hu_jintao.jpg', 'Xu Szintao · Xitoy rahbari (2002–2012)', 400, 500);
const quote = el(`<div class="q shadow">«Malakka<br><em>dilemmasi</em>»</div><div class="by">Xu Szintao · 2003</div>`, 'quote');
const stampClosed = el('YOPIQ', 'stamp');
const lowClose = el(`<div class="t shadow">Dunyoning <span style="color:var(--red)">2-iqtisodiyoti</span> energiyasiz qolishi mumkin</div>`, 'lower');
const pKyauk = mkPin('KYAUKPYU', 'Myanma', 'left', '#5CC8EC'), pKunming = mkPin('KUNMING', 'Xitoy', '', '#5CC8EC');
const pGwadar = mkPin('GVADAR', 'Pokiston porti', 'left', '#B9C8FF'), pKashgar = mkPin('QASHQAR', 'Xitoy', '', '#B9C8FF');
const capPipe = el(`<div class="k">aylanib oʻtish yoʻllari</div><div class="t shadow" style="font-size:44px">Myanma quvurlari · Gvadar porti</div>`, 'lower', V ? '' : 'top:120px;bottom:auto');
const bars = el(`<div class="row"><div class="nm">MALAKKA BOʻGʻOZI <span>neft · ≈ 23 mln barrel/kun</span></div><div class="b" style="background:#E9A23B"></div></div>
  <div class="row"><div class="nm">MYANMA NEFT QUVURI <span>≈ 0,44 mln barrel/kun</span></div><div class="b" style="background:#5CC8EC;box-shadow:0 0 16px rgba(92,200,236,.6)"></div></div>
  <div style="font:400 15px Inter;color:rgba(244,236,223,.5);letter-spacing:.05em">Manba: EIA; quvur quvvati — 22 mln t/yil</div>`, 'bars shadow');

// 5-bo'lim
const piracy = piracyPoints(46);
const pirEls = piracy.map(() => el('<div class="dot"></div><div class="ring"></div>', 'pin', '--c:#EF4B4B'));
const s5 = el(`<div class="v shadow" style="color:#FF8A80"><span class="n">0</span><small style="color:#EF4B4B">+</small></div><div class="l">hujum va oʻgʻirlik · 2025</div><div class="src">Manba: ReCAAP ISC</div>`, 'stat');
const xsec = el(`<svg id="xs" width="100%" height="100%"></svg>`, ''); xsec.id = 'xsec';
const pLombok = mkPin('LOMBOK BOʻGʻOZI', 'supertankerlar yoʻli', '', '#F2C94C');

// 6-bo'lim
const q6 = el(`<div class="t shadow" style="font-size:72px">Muqobil yoʻllar bormi?</div>`, 'lower');
const pSunda = mkPin('SUNDA', 'boʻgʻozi', 'left', '#E07A3B'), pLomb2 = mkPin('LOMBOK', 'boʻgʻozi', '', '#F2C94C'), pMal6 = mkPin('MALAKKA', '', '', '#ffffff');
const low6 = el(`<div class="t shadow"><span class="a1">Uzoqroq yoʻl</span> <span class="a2" style="color:var(--amber)">→ qimmatroq tashish</span></div>`, 'lower');
const pKra = mkPin('KRA BOʻYNI', 'Tailand · eng tor joyi ≈ 44 km', '', '#E9A23B');
const low6b = el(`<div class="k">kanal gʻoyasi</div><div class="t shadow">1677-yildan beri muhokamada</div>`, 'lower');
const stampKra = el('QURILMAGAN', 'stamp');

// 7-bo'lim
const pHorm7 = mkPin('HORMUZ', 'inqiroz', 'left', '#EF4B4B');
const stampOpen = el('OCHIQ', 'stamp ok');
const pIDN = mkPin('INDONEZIYA', '', 'left', '#4FD18B'), pMYS = mkPin('MALAYZIYA', '', '', '#4FD18B'), pSGP7 = mkPin('SINGAPUR', '', '', '#4FD18B');
const low7a = el(`<div class="t shadow">Uch davlat vaʼdasi: <span style="color:var(--green)">boʻgʻoz erkin qoladi</span></div>`, 'lower');
const low7b = el(`<div class="t shadow" style="font-size:60px">Lekin bitta haqiqat oʻzgarmaydi:</div>`, 'lower');
const low7c = el(`<div class="t shadow" style="font-size:60px">Malakka yopilsa — <span style="color:var(--red)">Osiyo zavodlari toʻxtaydi</span></div>`, 'lower');
const low7d = el(`<div class="t shadow" style="font-size:60px">butun dunyoda <span style="color:var(--red)">narxlar oshadi ▲</span></div>`, 'lower');
const CITIES = [[77.2, 28.6], [72.9, 19.1], [121.5, 31.2], [139.7, 35.7], [126.98, 37.57], [106.8, -6.2], [100.5, 13.75], [55.3, 25.2], [151.2, -33.9], [114.2, 22.3], [90.4, 23.8], [67.0, 24.9]];
const priceEls = CITIES.map(() => el('<div style="font:800 30px Inter;color:#FF6B6B;text-shadow:0 0 14px rgba(255,80,80,.8)">▲</div>', 'pin'));
const next = el(`<div class="k">keyingi videoda</div><div class="t shadow">Suvaysh kanali</div>`, 'cta');
const pSuez = mkPin('SUVAYSH', '', '', '#E9A23B');
const ctaEl = el(`<div class="t shadow" style="font-size:84px">Malakka yopilsa,<br>birinchi boʻlib kim zarar koʻradi?</div><div class="q shadow">Fikringizni izohda yozing</div><div class="btn">OBUNA BOʻLING</div>`, 'cta');
const endCard = el(`<div style="font:800 96px Inter;letter-spacing:.4em;margin-left:.4em">GEO<span style="color:var(--amber)">ILM</span></div>
  <div style="font:400 italic 30px Lora;color:var(--dim);margin-top:14px">geografiya — dunyoni tushunish kaliti</div>
  <div style="font:400 14px/1.7 Inter;color:rgba(244,236,223,.45);margin:80px auto 0;max-width:1300px;letter-spacing:.03em">
  Sunʼiy yoʻldosh: Sentinel-2 cloudless 2016 © EOX IT Services (CC BY 4.0), Copernicus Sentinel maʼlumotlari · Yer teksturalari: Solar System Scope (CC BY 4.0)<br>
  Musiqa: «Echoes of Time v2» — Kevin MacLeod, incompetech.com (CC BY 4.0) · Suratlar: Wikimedia Commons (jamoat mulki; «Singapore Anchorage» — ---=XEON=---, CC BY 3.0)</div>`, 'cta');
const shortEnd = el(`<div class="k">toʻliq video</div><div class="t shadow" style="font-size:80px">GeoIlm kanalida</div><div class="btn">OBUNA BOʻLING</div>`, 'cta');

// Subtitrlar (Shorts)
const CAPS = {
  1: [[0, 4.24, 'Dunyoda dengiz orqali tashiladigan neftning qariyb uchdan biri...'], [4.78, 9.08, 'eng tor joyi uch kilometrga ham yetmaydigan yoʻlakdan oʻtadi.'], [9.22, 11.62, 'Bu — Malakka boʻgʻozi.'],
    [11.68, 15.02, 'Boʻgʻoz Hind okeanini Tinch okeani bilan bogʻlaydi.'], [15.54, 18.16, 'Uzunligi qariyb 900 kilometr.'], [18.3, 21.3, 'Bir tomonda — Indoneziyaning Sumatra oroli,'],
    [21.54, 23.52, 'ikkinchi tomonda — Malayziya,'], [23.74, 25.44, 'oxirida esa — Singapur.'], [25.86, 29.18, 'Eng tor joyi — Singapur yonidagi Fillips kanali,'], [29.18, 32.96, 'kengligi bor-yoʻgʻi 2,5 kilometrdan sal koʻproq.']],
  3: [[0, 3.76, 'Bu boʻgʻoz uchun 600 yildan beri kurash ketmoqda.'], [3.9, 8.26, 'XV asr boshida shu yerda Malakka sultonligi tashkil topdi.'], [8.48, 12.62, 'Hind, arab va xitoy savdogarlari shu portda uchrashardi.'],
    [13.36, 17.36, '1511-yilda Malakkani portugallar bosib oldi.'], [17.58, 20.92, 'Keyin uni gollandlar, soʻng inglizlar egalladi.'], [21.92, 26.76, '1819-yilda inglizlar boʻgʻoz chiqishida yangi port qurdi —'],
    [26.92, 28.6, 'bu Singapur edi.'], [28.6, 32.54, 'Bugun Singapur — dunyodagi eng yirik portlardan biri.'], [33.04, 36.98, 'Kichkina orol-davlat boyligining asosi — aynan shu boʻgʻoz.']],
  4: [[0, 5.9, 'Xitoy dengiz orqali import qiladigan neftining toʻrtdan uch qismi shu boʻgʻozdan oʻtadi.'], [6.04, 9.38, 'Yaponiyada bu koʻrsatkich 80 foizga yaqin.'],
    [9.64, 15.7, '2003-yilda Xitoy rahbari Xu Szintao bu muammoni «Malakka dilemmasi» deb atagan:'], [16.32, 21.52, 'agar boʻgʻoz yopilsa, dunyoning ikkinchi iqtisodiyoti energiyasiz qolishi mumkin.'],
    [22.12, 24.76, 'Shuning uchun Xitoy aylanib oʻtish yoʻllarini qurdi:'], [24.76, 30.28, 'Myanma orqali neft va gaz quvurlari, Pokistondagi Gvadar porti.'], [30.7, 35.04, 'Lekin bu yoʻllar boʻgʻozdagi hajmning faqat kichik qismini oʻrnini bosa oladi.']],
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
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.55, 0.55, 0.78); // NaN/Inf piksellarni tozalash — aks holda bloom ularni butun kadrga yoyadi (qora kadr)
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
// Kalit nuqtalar: {t, lon, lat, alt, tilt, hd, ox}
const CAM = [
  { t: 0, lon: 38, lat: 8, alt: 6.4, ox: .14 },
  { t: L(1, 8.4), lon: 80, lat: 6, alt: 3.3, ox: .14 },
  { t: L(1, 11.6), lon: 95, lat: 4, alt: 2.4 },
  { t: L(1, 15.2), lon: 104, lat: 3, alt: 1.2 },
  { t: L(1, 18.0), lon: 100.6, lat: 3.3, alt: 0.36, tilt: 16 },
  { t: L(1, 23.4), lon: 101.9, lat: 2.4, alt: 0.30, tilt: 22, hd: 8 },
  { t: L(1, 26.4), lon: 103.75, lat: 1.22, alt: 0.055, tilt: 30, hd: 14 },
  { t: L(1, 29.0), lon: 103.86, lat: 1.165, alt: 0.019, tilt: 40, hd: 20 },
  { t: L(1, 34.0), lon: 103.88, lat: 1.17, alt: 0.015, tilt: 44, hd: 28 },
  // 2
  { t: L(2, 4.6), lon: 101.3, lat: 2.6, alt: 0.40, tilt: 26, hd: 0 },
  { t: L(2, 8.7), lon: 101.0, lat: 2.9, alt: 0.46, tilt: 30 },
  { t: L(2, 12.6), lon: 79, lat: 4, alt: 1.55, tilt: 34 },
  { t: L(2, 17.2), lon: 81, lat: 4, alt: 1.6, tilt: 36 },
  { t: L(2, 20.8), lon: 100, lat: 17, alt: 2.6, tilt: 10 },
  { t: L(2, 24.6), lon: 75, lat: 3, alt: 3.0, tilt: 6 },
  { t: L(2, 29.2), lon: 62, lat: 22, alt: 3.1, tilt: 6 },
  // 3
  { t: L(3, -0.4), lon: 88, lat: 8, alt: 1.95, tilt: 8 },
  { t: L(3, 3.6), lon: 90, lat: 8, alt: 1.8, tilt: 8 },
  { t: L(3, 6.0), lon: 88, lat: 10, alt: 1.75, tilt: 12 },
  { t: L(3, 13.0), lon: 101.0, lat: 3.2, alt: 0.5, tilt: 20 },
  { t: L(3, 21.0), lon: 102.4, lat: 2.4, alt: 0.40, tilt: 22 },
  { t: L(3, 24.0), lon: 103.5, lat: 1.5, alt: 0.15, tilt: 30 },
  { t: L(3, 28.6), lon: 103.8, lat: 1.3, alt: 0.11, tilt: 32 },
  // 4
  { t: L(4, 0.6), lon: 104, lat: 20, alt: 2.2, tilt: 8, ox: .17 },
  { t: L(4, 9.3), lon: 108, lat: 22, alt: 2.05, tilt: 8, ox: .17 },
  { t: L(4, 10.8), lon: 106, lat: 24, alt: 3.4, tilt: 4, ox: -.3 },
  { t: L(4, 15.9), lon: 104, lat: 24, alt: 3.5, tilt: 4, ox: -.3 },
  { t: L(4, 17.2), lon: 101.3, lat: 2.6, alt: 0.62, tilt: 24 },
  { t: L(4, 21.9), lon: 101.3, lat: 2.6, alt: 0.70, tilt: 24 },
  { t: L(4, 24.6), lon: 85, lat: 25, alt: 1.5, tilt: 16 },
  { t: L(4, 30.5), lon: 87, lat: 23, alt: 1.6, tilt: 16 },
  { t: L(4, 31.2), lon: 90, lat: 20, alt: 1.9, tilt: 14, ox: .26 },
  { t: L(4, 35.4), lon: 91, lat: 20, alt: 1.95, tilt: 14, ox: .26 },
  // 5
  { t: L(5, 0.6), lon: 103.4, lat: 0.95, alt: 0.24, tilt: 38, hd: 14 },
  { t: L(5, 9.8), lon: 103.7, lat: 1.1, alt: 0.15, tilt: 42, hd: 22 },
  { t: L(5, 10.8), lon: 103.0, lat: 2.5, alt: 0.55, tilt: 12, oy: -.12 },
  { t: L(5, 15.6), lon: 103.0, lat: 2.5, alt: 0.6, tilt: 12, oy: -.12 },
  { t: L(5, 18.0), lon: 108, lat: -3, alt: 1.7, tilt: 10 },
  { t: L(5, 20.0), lon: 110, lat: -2, alt: 1.6, tilt: 10 },
  // 6
  { t: L(6, 0.8), lon: 108, lat: -1, alt: 1.2, tilt: 8 },
  { t: L(6, 9.0), lon: 108.5, lat: 0, alt: 1.25, tilt: 8 },
  { t: L(6, 11.0), lon: 99.4, lat: 9.2, alt: 0.32, tilt: 28 },
  { t: L(6, 17.6), lon: 99.1, lat: 9.6, alt: 0.26, tilt: 32 },
  // 7
  { t: L(7, 0.6), lon: 80, lat: 16, alt: 2.3, tilt: 6 },
  { t: L(7, 3.4), lon: 80, lat: 15, alt: 2.25, tilt: 6 },
  { t: L(7, 5.4), lon: 106, lat: 2, alt: 0.95, tilt: 10 },
  { t: L(7, 9.6), lon: 106, lat: 3, alt: 1.0, tilt: 10 },
  { t: L(7, 12.2), lon: 112, lat: 22, alt: 2.4, tilt: 6 },
  { t: L(7, 17.8), lon: 100, lat: 22, alt: 2.7, tilt: 6 },
  { t: L(7, 20.6), lon: 42, lat: 27, alt: 2.4, tilt: 6 },
  { t: L(7, 26.6), lon: 36, lat: 26, alt: 3.2, tilt: 4 },
  { t: END, lon: 25, lat: 20, alt: 5.0 },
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

// Quyosh holati (quyosh tik turgan nuqta)
const SUN = [
  { t: 0, lon: 128, lat: -8 }, { t: L(1, 10), lon: 86, lat: -10 }, { t: L(1, 26), lon: 78, lat: -14 },
  { t: L(4, 0), lon: 82, lat: -6 }, { t: L(5, -1), lon: 82, lat: -6 }, { t: L(5, 1.0), lon: 44, lat: -5 }, { t: L(5, 15), lon: 52, lat: -10 },
  { t: L(6, 0.5), lon: 80, lat: -8 }, { t: L(7, 9.9), lon: 82, lat: -8 }, { t: L(7, 12.0), lon: -45, lat: 10 }, { t: END, lon: -60, lat: 10 },
];
function sunAt(t) { let i = 0; while (i < SUN.length - 2 && t > SUN[i + 1].t) i++; const a = SUN[i], b = SUN[i + 1]; const p = ease(prog(t, a.t, b.t)); return ll2v(lerp(a.lon, b.lon, p), lerp(a.lat, b.lat, p)).normalize(); }

// Oqim vaqti (tezlik o'zgaruvchan bo'lgani uchun integral)
const SPEED = t => { if (t > L(4, 16.3) && t < L(4, 22.5)) return lerp(1, 0.0, prog(t, L(4, 16.3), L(4, 18.0))); return 1; };
const FT = [0]; const FT_DT = 1 / 60; for (let k = 1; k * FT_DT < END + 2; k++) FT.push(FT[k - 1] + SPEED(k * FT_DT) * FT_DT);
const flowT = t => FT[Math.min(FT.length - 1, Math.max(0, Math.round(t / FT_DT)))];

// ───────────────────────── Obyektlar ─────────────────────────
let LN = {}, FL = {}, COL = {}, outlines = {};
function buildObjects() {
  const lanePath = slerpPath(STRAIT_LANE, 1.00025, 0.02);
  FL.lane = new Flow([lanePath], { n: 340, color: 0xFFE7C2, size: 5.5, speed: 0.012, trail: 7, trailGap: 0.00045, spread: 0.0055, seed: 3, bidir: true });
  FL.laneNear = new Flow([lanePath], { n: 260, color: 0xFFFFFF, size: 7, speed: 0.0016, trail: 10, trailGap: 0.000006, spread: 0.00042, seed: 5, bidir: true, jitterSpeed: 0.5 });
  LN.link = makeLine([[80, -4], [88, 2], [94.6, 6.3], ...STRAIT_LANE.slice(1), [112, 12], [126, 14]], 0x5CC8EC, 4);
  FL.link = new Flow([LN.link.userData.path], { n: 14, color: 0xBDEBFF, size: 9, speed: 0.12, trail: 12, trailGap: 0.004 });
  LN.m900 = makeLine(STRAIT_LANE.slice(1, 12), 0xE9A23B, 5, { r: 1.0016, step: 0.05 });
  LN.m28 = makeLine([PHILLIP.a, PHILLIP.b], 0xE9A23B, 5, { r: 1.00006, step: 0.0005 });
  const oilC = slerpPath(ROUTES.oil_china), oilJ = slerpPath(ROUTES.oil_japan);
  LN.oilC = makeLine(ROUTES.oil_china, 0xE9A23B, 2.5); LN.oilJ = makeLine(ROUTES.oil_japan, 0xE9A23B, 2.5);
  FL.oil = new Flow([oilC, oilJ], { n: 70, color: 0xFFC46B, size: 7, speed: 0.035, trail: 10, trailGap: 0.004 });
  LN.lngC = makeLine(ROUTES.lng_china, 0x5CC8EC, 2.5); LN.lngJ = makeLine(ROUTES.lng_japan, 0x5CC8EC, 2.5); LN.lngK = makeLine(ROUTES.lng_korea, 0x5CC8EC, 2.5);
  FL.lng = new Flow([LN.lngC, LN.lngJ, LN.lngK].map(l => l.userData.path), { n: 60, color: 0xA6E6FF, size: 7, speed: 0.035, trail: 10, trailGap: 0.004, seed: 7 });
  LN.ore = makeLine(ROUTES.ore, 0xE07A3B, 2.5); LN.coal = makeLine(ROUTES.coal, 0xE07A3B, 2.5);
  FL.ore = new Flow([LN.ore, LN.coal].map(l => l.userData.path), { n: 50, color: 0xFFA36B, size: 7, speed: 0.03, trail: 10, trailGap: 0.004, seed: 9 });
  LN.cont = makeLine(ROUTES.containers, 0xB9C8FF, 2.5);
  FL.cont = new Flow([LN.cont.userData.path], { n: 50, color: 0xDDE4FF, size: 7, speed: 0.025, trail: 10, trailGap: 0.004, seed: 11 });
  for (const k of ['trade_india', 'trade_arab', 'trade_china']) LN[k] = makeLine(ROUTES[k], 0xF3E2BE, 3);
  FL.trade = new Flow(['trade_india', 'trade_arab', 'trade_china'].map(k => LN[k].userData.path), { n: 24, color: 0xFFF1D0, size: 8, speed: 0.05, trail: 8, trailGap: 0.004, seed: 13 });
  LN.pipe = makeLine(ROUTES.myanmar_pipe, 0x5CC8EC, 5); LN.cpec = makeLine(ROUTES.cpec, 0xB9C8FF, 5);
  FL.pipe = new Flow([LN.pipe.userData.path, LN.cpec.userData.path], { n: 16, color: 0xE0F6FF, size: 8, speed: 0.12, trail: 8, trailGap: 0.003, seed: 15 });
  LN.block = makeLine([[100.95, 1.95], [101.25, 2.4], [101.6, 2.85]], 0xEF4B4B, 9, { r: 1.002, step: 0.02 });
  LN.ulcc = makeLine(ROUTES.ulcc, 0xF2C94C, 4);
  FL.ulcc = new Flow([LN.ulcc.userData.path], { n: 10, color: 0xFFE9A6, size: 10, speed: 0.05, trail: 10, trailGap: 0.004, seed: 17 });
  LN.sunda = makeLine(ROUTES.sunda, 0xE07A3B, 4); LN.lombok = makeLine(ROUTES.lombok, 0xF2C94C, 4); LN.malAlt = makeLine(ROUTES.malacca_alt, 0xffffff, 3);
  FL.alt = new Flow([LN.sunda, LN.lombok, LN.malAlt].map(l => l.userData.path), { n: 36, color: 0xFFE2B0, size: 8, speed: 0.03, trail: 10, trailGap: 0.004, seed: 19 });
  LN.kra = makeLine(ROUTES.kra, 0xE9A23B, 6, { r: 1.0012, step: 0.01, dashed: true, dash: 0.0016, gap: 0.0012 });
  COL.m = column(P.malacca, 0xE9A23B); COL.h = column(P.hormuz, 0x7f93ad);
  // Davlat konturlari
  const meshFor = code => topojson.mesh(topo, topo.objects.countries, (a, b) => (+a.id === ISO[code]) !== (b && +b.id === ISO[code]) || (a === b && +a.id === ISO[code]));
  for (const code of ['IDN', 'MYS', 'SGP', 'CHN', 'JPN', 'THA']) {
    const ml = meshFor(code); const pos = [];
    for (const line of ml.coordinates) for (let i = 0; i < line.length - 1; i++) { const a = ll2v(...line[i], 1.0006), b = ll2v(...line[i + 1], 1.0006); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    outlines[code] = new THREE.LineSegments(g, m); scene.add(outlines[code]);
  }
  // umumiy chegaralar (juda xira)
  const all = topojson.mesh(topo, topo.objects.countries, (a, b) => a !== b); const pos = [];
  for (const line of all.coordinates) for (let i = 0; i < line.length - 1; i++) { const a = ll2v(...line[i], 1.0005), b = ll2v(...line[i + 1], 1.0005); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  outlines.all = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false }));
  scene.add(outlines.all);
}
function setHL(code, amt, color) { if (amt <= 0.001) return; const i = HL.indexOf(code); hlAmt[i] = Math.max(hlAmt[i], amt); if (color) hlColor[i].set(color); if (outlines[code]) outlines[code].material.opacity = Math.max(outlines[code].material.opacity, amt * 0.85); }

// ───────────────────────── Kesim sxemasi (5-bo'lim) ─────────────────────────
const XS = document.getElementById('xs');
function drawXsec(lt) {
  const w = W, h = V ? 760 : 520; const sea = 150, depthPx = (h - sea - 90);
  const mPx = depthPx * 0.82 / 25;
  const p1 = eo(prog(lt, 10.3, 11.4)), p2 = prog(lt, 11.0, 11.8), p3 = eo(prog(lt, 11.8, 13.0)), p4 = eo(prog(lt, 12.9, 14.1)), hit = prog(lt, 14.1, 14.4);
  const bottom = sea + 25 * mPx;
  const prof = [];
  for (let x = 0; x <= w; x += 20) { const yy = bottom + 18 * Math.sin(x / 140) + 10 * Math.sin(x / 47 + 1) + (Math.abs(x - w * 0.62) < 160 ? -6 : 18); prof.push([x, yy]); }
  const shown = prof.filter(p => p[0] <= w * p1);
  const ship = (x, draft, len, col, lab) => {
    const d = draft * mPx, top = sea - 22;
    return `<g transform="translate(${x},0)"><path d="M0 ${top} L${len - 10} ${top} L${len} ${top + 8} L${len - 6} ${sea + d} L${len * 0.12} ${sea + d} C${len * 0.03} ${sea + d} 0 ${sea + d * 0.5} 0 ${top}Z" fill="${col}" opacity=".95"/>
      <rect x="${len - 95}" y="${top - 58}" width="64" height="58" rx="3" fill="#e9e4da" opacity=".95"/><rect x="${len - 82}" y="${top - 84}" width="14" height="26" fill="#e9e4da"/>
      <line x1="0" y1="${sea}" x2="${len}" y2="${sea}" stroke="#ffffff" stroke-width="1.5" opacity=".5"/>
      <line x1="${len + 14}" y1="${sea}" x2="${len + 14}" y2="${sea + d}" stroke="#fff" stroke-width="2"/><text x="${len + 26}" y="${sea + d / 2 + 8}" fill="#fff" font-family="Inter" font-weight="600" font-size="24">${lab}</text></g>`;
  };
  const shipX1 = lerp(-700, w * 0.17, p3), shipX2 = lerp(w + 50, w * 0.48, p4);
  XS.innerHTML = `<defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d4a6e" stop-opacity=".85"/><stop offset="1" stop-color="#03131f" stop-opacity=".95"/></linearGradient></defs>
    <rect x="0" y="${sea}" width="${w}" height="${h - sea}" fill="url(#wg)"/>
    <line x1="0" y1="${sea}" x2="${w}" y2="${sea}" stroke="#9fd8f0" stroke-width="2" opacity=".8"/>
    <path d="M0 ${h} L${shown.map(p => p.join(' ')).join(' L')} L${shown.length ? shown[shown.length - 1][0] : 0} ${h} Z" fill="#3a2c1d" stroke="#c9a46b" stroke-width="2"/>
    <g opacity="${p2 * (1 - p4 * 0.0)}"><line x1="${w * 0.05}" y1="${sea}" x2="${w * 0.05}" y2="${bottom}" stroke="#E9A23B" stroke-width="3"/>
      <text x="${w * 0.05 + 16}" y="${(sea + bottom) / 2}" text-anchor="start" fill="#E9A23B" font-family="Lora" font-weight="700" font-size="40">≈ 25 m</text>
      <text x="${w * 0.05 + 16}" y="${(sea + bottom) / 2 + 32}" text-anchor="start" fill="#f4ecdf" font-family="Inter" font-size="20" letter-spacing="2">ENG SAYOZ JOY</text></g>
    <g opacity="${p3 * (1 - p4)}">${ship(shipX1, 20.5, 560, '#2f7d5b', 'Malaccamax · 20,5 m')}</g>
    <g opacity="${p4}">${ship(shipX2, 24.8, 760, hit > 0 ? '#a83232' : '#4a515b', 'ULCC · 24+ m')}</g>
    <g opacity="${hit}"><circle cx="${shipX2 + 360}" cy="${sea + 24.8 * mPx}" r="${30 + 30 * hit}" fill="none" stroke="#EF4B4B" stroke-width="5"/>
      <text x="${shipX2 + 380}" y="${sea - 110}" text-anchor="middle" fill="#EF4B4B" font-family="Inter" font-weight="800" font-size="30" letter-spacing="3">OʻTA OLMAYDI</text></g>
    <text x="${V ? 60 : 110}" y="60" fill="#f4ecdf" font-family="Lora" font-weight="600" font-size="44" opacity="${p2}">Boʻgʻoz sayoz</text>`;
}

// ───────────────────────── Bitta kadr ─────────────────────────
let frameNo = 0;
function render(tt) {
  const t = tt + T0;
  frameNo = Math.round(tt * 30);
  const c = camAt(t); const h = applyCam(c);
  const sd = sunAt(t); globeU.sunDir.value.copy(sd); globeU.camPos.value.copy(camera.position);
  sun.position.copy(sd).multiplyScalar(45);
  // Avtomatik qatlamlar (balandlikka qarab)
  globeU.po.value.set(1 - prog(h, 0.75, 1.25), 1 - prog(h, 0.30, 0.5), 1 - prog(h, 0.05, 0.085));
  cloudU.k.value = 0.55 * prog(h, 0.6, 1.6);
  atmoU.k.value = prog(h, 0.25, 0.9);
  globeU.hazeK.value = 0.35 + 0.65 * prog(h, 0.05, 0.6);
  starsMat.color.setScalar(0.42 * prog(h, 0.3, 1.2));
  globeU.dimA.value = 0; globeU.nightK.value = 1.7; globeU.dayK.value = 1; globeU.specK.value = 0.08 + 0.32 * prog(h, 0.8, 3.0);
  for (let i = 0; i < 12; i++) hlAmt[i] = 0;
  for (const k in outlines) if (k !== 'all') outlines[k].material.opacity = 0;
  outlines.all.material.opacity = 0.10 * prog(h, 0.04, 0.12);
  lines.forEach(l => setLine(l, 0));
  for (const k in FL) FL[k].update(0, 0);
  setColumn(COL.m, 0, 0); setColumn(COL.h, 0, 0);
  OV.querySelectorAll('.el').forEach(e => { e.style.opacity = 0; e.style.display = 'none'; });
  let sepia = 0, black = 0, expo = 1, sat = 1.06, tint = [1, 1, 1];
  const ft = flowT(t);

  // HUD
  let ci = 0; for (let i = 0; i < 7; i++) if (t >= SEC[i].t0 - 1.0) ci = i;
  if (SHORT) ci = SHORT - 1;
  hudChap.innerHTML = `<b>${String(ci + 1).padStart(2, '0')}</b>${CHAP[ci]}`;
  hud.style.opacity = (SHORT ? 0.9 : win(t, 1.2, END - 3.5, 1.0, 1.0)).toFixed(3);
  hudBar.style.width = (SHORT ? prog(tt, 0, DURATION) * 100 : prog(t, 0, END) * 100) + '%';
  corner.style.opacity = (SHORT ? 0.9 * (1 - win(t, L(1, 9.0), L(1, 14.8), .4, .6)) : win(t, L(1, 15.5), END - 6, 1, 1) * 0.85).toFixed(3);

  // Bob kartalari (1-bo'limdan tashqari)
  for (let i = 1; i < 7; i++) {
    const a = SEC[i].t0 - GAP[i] - 0.1, b = SEC[i].t0 + ([2, 5].includes(i) ? 0.75 : 1.7), o = win(t, a, b, 0.45, 0.5);
    if (o > 0) { show(chapCards[i], o, `translateY(-50%) translateX(${(1 - eo(prog(t, a, a + 0.8))) * -40}px)`); chapCards[i].querySelector('.ln').style.width = (eo(prog(t, a + 0.2, a + 1.2)) * 260) + 'px'; }
  }

  // ═════════ 1. KIRISH ═════════
  {
    const lt = t - SEC[0].t0;
    show(s1stat, win(lt, 0.3, 8.9, 0.8, 0.6), `translateY(${(1 - eo(prog(lt, 0.3, 1.3))) * 20}px)`);
    show(s1note, win(lt, 4.9, 8.9, 0.6, 0.6), `translateY(${(1 - eo(prog(lt, 4.9, 5.7))) * 16}px)`);
    const tp = prog(lt, 9.15, 10.4);
    show(title, win(lt, 9.15, 12.2, 0.5, 0.6), `translateY(-50%) scale(${lerp(1.08, 1.0, eo(tp)) + prog(lt, 10.4, 14.7) * 0.03})`);
    title.querySelector('.m').style.letterSpacing = lerp(0.24, 0.06, eo(tp)) + 'em';
    const oo = win(lt, 11.9, 16.6, 0.6, 0.8);
    pin(ocI, [80, -12], oo); pin(ocP, [142, 14], oo);
    setLine(LN.link, 0.9 * win(lt, 11.8, 17.0, 0.3, 1.0), eo(prog(lt, 11.8, 14.6)));
    FL.link.update(ft, win(lt, 13.4, 17.0, 0.6, 1.0));
    // 900 km
    const mp = prog(lt, 15.6, 17.6);
    setLine(LN.m900, win(lt, 15.5, 19.2, 0.2, 0.7), eo(mp));
    pin(m900, [100.4, 3.9], win(lt, 15.7, 19.2, 0.3, 0.7)); m900.textContent = `≈ ${Math.round(eo(mp) * 900)} km`;
    // davlatlar
    const sA = win(lt, 18.3, 26.6, 0.6, 1.0), mA = win(lt, 21.5, 26.6, 0.6, 1.0), gA = win(lt, 23.7, 26.8, 0.4, 0.8);
    setHL('IDN', sA * 0.9, 0xE9A23B); setHL('MYS', mA * 0.9, 0x5CC8EC); setHL('SGP', gA * 0.6, 0xffffff);
    pin(pSum, [99.6, 0.4], sA); pin(pMal, [101.9, 4.3], mA); pin(pSgp, P.singapore, gA); ringPulse(pSgp, lt, 23.7);
    // Fillips kanali
    const near = win(lt, 26.0, 36.3, 0.8, 1.2);
    FL.lane.update(ft, win(lt, 15.0, 27.5, 1.5, 1.5) * 0.6 * (1 - near * 0.6), { sizeK: 1 });
    pin(pSgp2, [103.83, 1.285], win(lt, 26.6, 34.2, 0.6, 0.8)); pin(pBatam, [104.02, 1.1], win(lt, 27.0, 34.2, 0.6, 0.8));
    pin(pPhil, [103.842, 1.187], win(lt, 27.0, 34.4, 0.6, 0.8));
    const m2 = prog(lt, 29.3, 30.6);
    setLine(LN.m28, win(lt, 29.2, 35.0, 0.2, 0.8), eo(m2));
    pin(m28, [(PHILLIP.a[0] + PHILLIP.b[0]) / 2 + 0.012, (PHILLIP.a[1] + PHILLIP.b[1]) / 2 - 0.004], win(lt, 29.4, 35.0, 0.3, 0.8)); m28.style.marginLeft = '110px'; m28.textContent = `≈ ${(eo(m2) * 2.8).toFixed(1).replace('.', ',')} km`;
  }
  // Yaqin kemalar (S1 oxiri – S2 boshi)
  FL.laneNear.update(ft, win(t, L(1, 25.6), L(2, 3.5), 1.2, 1.5), { sizeK: 1, spreadFn: lon => (lon > 103.3 && lon < 104.3 ? 1 : 6) });

  // ═════════ 2. RAQAMLAR ═════════
  {
    const lt = t - SEC[1].t0;
    FL.lane.update(ft, Math.max(FL.lane.mat.uniforms.op.value, win(lt, -0.5, 10.5, 1.5, 1.2)), { sizeK: 1 });
    const cp = eo(prog(lt, 0.4, 2.8));
    show(s2a, win(lt, 0.3, 8.9, 0.5, 0.6)); s2a.querySelector('.n').textContent = fmtN(cp * 102000);
    show(s2b, win(lt, 5.5, 8.9, 0.5, 0.6), `translateY(${(1 - eo(prog(lt, 5.5, 6.2))) * 16}px)`);
    show(s2k, win(lt, 9.2, 17.3, 0.6, 0.6));
    const gm = eo(prog(lt, 10.4, 12.8)), gh = eo(prog(lt, 15.4, 16.8));
    const co = win(lt, 9.5, 18.6, 0.5, 1.0);
    setColumn(COL.m, 0.22 * gm, co, 0.011); setColumn(COL.h, 0.22 * 20 / 23.2 * gh, co, 0.011);
    pin(pColM, P.malacca, win(lt, 11.4, 18.0, 0.5, 0.8), 1 + 0.22 * gm + 0.01);
    pin(pColH, P.hormuz, win(lt, 15.6, 18.0, 0.5, 0.8), 1 + 0.22 * 20 / 23.2 * gh + 0.01);
    show(src2, win(lt, 11.5, 17.8, 0.5, 0.6) * 0.9);
    const oil = win(lt, 9.4, 18.5, 1.0, 1.0);
    setLine(LN.oilC, oil * 0.35, eo(prog(lt, 9.4, 12))); setLine(LN.oilJ, oil * 0.35, eo(prog(lt, 9.4, 12)));
    FL.oil.update(ft, oil * 0.9);
    // yuk oqimlari
    const g1 = eo(prog(lt, 18.8, 21.6)), g2 = eo(prog(lt, 23.1, 25.6)), g3 = eo(prog(lt, 26.2, 28.6));
    const fo = 1 - prog(lt, 31.2, 32.6);
    for (const l of [LN.lngC, LN.lngJ, LN.lngK]) setLine(l, 0.55 * fo * (g1 > 0 ? 1 : 0), g1);
    FL.lng.update(ft, prog(lt, 19.6, 21) * fo);
    for (const l of [LN.ore, LN.coal]) setLine(l, 0.55 * fo * (g2 > 0 ? 1 : 0), g2);
    FL.ore.update(ft, prog(lt, 24, 25.4) * fo);
    setLine(LN.cont, 0.55 * fo * (g3 > 0 ? 1 : 0), g3);
    FL.cont.update(ft, prog(lt, 27, 28.4) * fo);
    show(legend, win(lt, 18.4, 31.4, 0.4, 0.8));
    legend.querySelectorAll('.it').forEach((it, i) => { const a = [18.76, 23.06, 26.18][i]; it.style.opacity = eo(prog(lt, a, a + 0.6)); it.style.transform = `translateX(${(1 - eo(prog(lt, a, a + 0.6))) * -30}px)`; });
    const lp = win(lt, 19.6, 31.0, 0.5, 0.8);
    pin(pCN, [113, 30], lp); pin(pJP, [138.5, 37.2], lp); pin(pKR, [127.8, 36.4], lp); pin(pEU, [6, 50.5], win(lt, 27.6, 31.0, 0.5, 0.8));
    pin(pHub, P.malacca, win(lt, 28.4, 31.6, 0.2, 0.8)); ringPulse(pHub, lt, 28.4, 1.0);
    setHL('CHN', 0.5 * win(lt, 19, 31, 1, 1), 0x5CC8EC); setHL('JPN', 0.5 * win(lt, 19, 31, 1, 1), 0x5CC8EC); setHL('KOR', 0.5 * win(lt, 19, 31, 1, 1), 0x5CC8EC);
  }

  // ═════════ 3. TARIX ═════════
  {
    const lt = t - SEC[2].t0;
    sepia = Math.max(sepia, 0.92 * win(lt, -2.0, 29.4, 1.6, 1.4));
    show(big600, win(lt, 0.9, 3.9, 0.4, 0.5), `translateY(-50%) scale(${lerp(1.0, 1.06, prog(lt, 0, 3.8))})`);
    show(tl, win(lt, 3.7, 28.2, 0.6, 0.8));
    const ys = [4.0, 13.4, 17.8, 19.4, 21.95]; let lastP = 0;
    yrEls.forEach((y, i) => { const o = eo(prog(lt, ys[i], ys[i] + 0.6)); y.style.opacity = o; y.style.transform = `translateX(-50%) translateY(${(1 - o) * 14}px)`; if (lt > ys[i]) lastP = i; });
    tl.querySelector('.prog').style.width = (lerp(lastP > 0 ? (lastP - 1) / 4 : 0, lastP / 4, eo(prog(lt, ys[lastP], ys[lastP] + 1.0))) * 100) + '%';
    pin(pMalaka, P.malacca, win(lt, 4.2, 21.0, 0.6, 0.8)); ringPulse(pMalaka, lt, 4.2, 2.0);
    pin(pSgp3, P.singapore, win(lt, 22.4, 28.4, 0.6, 0.6)); ringPulse(pSgp3, lt, 22.4, 1.8);
    const tr = win(lt, 8.4, 14.0, 0.4, 1.2), dp = eo(prog(lt, 8.4, 11.5));
    for (const k of ['trade_india', 'trade_arab', 'trade_china']) setLine(LN[k], tr * 0.85, dp);
    FL.trade.update(ft, tr * prog(lt, 9.5, 10.5));
    pin(pIndia, [74.5, 15.5], tr); pin(pArab, [47, 15.5], tr); pin(pChina, [116, 24.5], tr);
    // rasmlar
    const kb = (e, a, b, x, y, fromS = 1.0, toS = 1.12, rot = -2) => {
      const o = win(lt, a, b, 0.6, 0.6); if (o <= 0) return;
      show(e, o, `translate(${x}px, ${y + (1 - eo(prog(lt, a, a + 0.8))) * 30}px) rotate(${rot}deg)`);
      e.style.left = '0px'; e.style.top = '0px';
      const im = e.querySelector('img'); const s = lerp(fromS, toS, prog(lt, a, b));
      const box = e.querySelector('.im'); const bw = box.clientWidth, bh = box.clientHeight;
      const k = Math.max(bw / (im.naturalWidth || 1), bh / (im.naturalHeight || 1));
      im.style.width = (im.naturalWidth * k) + 'px'; im.style.transform = `translate(-50%,-50%) scale(${s})`;
    };
    if (V) { kb(phBocarro, 13.3, 17.7, 210, 300, 1, 1.15, -2); kb(phDutch, 17.5, 21.6, 280, 260, 1.05, 1.2, 2); kb(phRaffles, 21.9, 28.4, 330, 260, 1, 1.12, -2); }
    else { kb(phBocarro, 13.3, 17.7, 1240, 150, 1, 1.15, -2); kb(phDutch, 17.5, 21.6, 1250, 120, 1.05, 1.2, 2); kb(phRaffles, 21.9, 28.4, 140, 140, 1, 1.12, -2); }
    // to'liq ekran zamonaviy suratlar
    const fullKB = (e, a, b, s0, s1, dx) => {
      const o = win(lt, a, b, 0.9, 0.9); if (o <= 0) return; show(e, o, null);
      const im = e.querySelector('img'); const k = Math.max(W / (im.naturalWidth || 1), H / (im.naturalHeight || 1));
      im.style.width = (im.naturalWidth * k) + 'px'; const p = prog(lt, a, b);
      im.style.transform = `translate(calc(-50% + ${lerp(-dx, dx, p)}px), -50%) scale(${lerp(s0, s1, p)})`;
    };
    fullKB(fullPort, 28.5, 33.6, 1.05, 1.18, 30); fullKB(fullAnch, 32.9, 38.4, 1.18, 1.06, -40);
    show(lowPort, win(lt, 28.9, 33.3, 0.6, 0.5), `translateY(${(1 - eo(prog(lt, 28.9, 29.7))) * 20}px)`);
    show(lowAnch, win(lt, 33.2, 38.0, 0.6, 0.6), `translateY(${(1 - eo(prog(lt, 33.2, 34.0))) * 20}px)`);
    const cr = win(lt, 28.6, 38.2, 0.8, 0.8);
    if (cr > 0) { photoCredit.textContent = lt < 33.2 ? 'Surat: Rifleman 82 / Wikimedia Commons (jamoat mulki)' : 'Surat: ---=XEON=--- / Wikimedia Commons (CC BY 3.0)'; show(photoCredit, cr); }
    if (lt > 13 && lt < 28.5) { const a = win(lt, 13.2, 28.5, 1, 1); setHL('MYS', 0.3 * a, 0xF3E2BE); }
  }

  // ═════════ 4. DILEMMA ═════════
  {
    const lt = t - SEC[3].t0;
    const dA = win(lt, 1.55, 9.6, 0.6, 0.6), dB = win(lt, 6.0, 9.6, 0.5, 0.6);
    const dx = V ? 70 : 120, dy = V ? 300 : 300;
    show(dCN, dA, `translate(${dx}px, ${dy}px)`); dCN.style.left = '0'; dCN.style.top = '0';
    show(dJP, dB, `translate(${dx + (V ? 480 : 0)}px, ${dy + (V ? 0 : 400)}px)`); dJP.style.left = '0'; dJP.style.top = '0';
    const C = 2 * Math.PI * 92;
    dCN.querySelector('.arc').setAttribute('stroke-dasharray', `${C * 0.75 * eo(prog(lt, 0.5, 2.2))} ${C}`);
    dJP.querySelector('.arc').setAttribute('stroke-dasharray', `${C * 0.80 * eo(prog(lt, 6.1, 7.8))} ${C}`);
    setHL('CHN', 0.85 * win(lt, 0.2, 22.0, 0.8, 0.8) * (1 - 0.75 * prog(lt, 17.5, 19.5)), 0xEF6B4B);
    setHL('JPN', 0.85 * win(lt, 6.0, 15.0, 0.6, 0.8), 0xE9A23B);
    const oil = win(lt, -0.5, 17.0, 1.0, 1.0);
    setLine(LN.oilC, oil * 0.45, 1); setLine(LN.oilJ, oil * 0.45 * prog(lt, 5.8, 6.5), 1);
    FL.oil.update(ft, Math.max(oil * 0.9, 0));
    // Iqtibos
    const qo = win(lt, 9.6, 16.0, 0.6, 0.6);
    globeU.dayK.value = 1 - 0.55 * qo; globeU.nightK.value = 1.7 * (1 - 0.55 * qo);
    if (qo > 0) {
      phHu.style.display = 'block';
      const im = phHu.querySelector('img'), box = phHu.querySelector('.im'); const k = Math.max(box.clientWidth / (im.naturalWidth || 1), box.clientHeight / (im.naturalHeight || 1));
      im.style.width = (im.naturalWidth * k) + 'px'; im.style.transform = `translate(-50%,-50%) scale(${lerp(1, 1.1, prog(lt, 9.6, 16))})`;
      show(phHu, qo, V ? `translate(310px, 280px) rotate(-2deg)` : `translate(250px, 220px) rotate(-2deg)`); phHu.style.left = '0'; phHu.style.top = '0';
    }
    show(quote, qo, `translateX(${(1 - eo(prog(lt, 9.9, 10.9))) * 30}px)`);
    // Yopilish
    const cl = win(lt, 16.3, 22.3, 0.3, 0.8);
    setLine(LN.block, cl, eo(prog(lt, 16.4, 17.0)));
    pin(stampClosed, [101.25, 2.4], cl); stampClosed.style.transform = `translate(-50%,-50%) rotate(-8deg) scale(${lerp(1.6, 1, eo(prog(lt, 16.4, 16.8)))})`;
    show(lowClose, win(lt, 17.0, 22.0, 0.5, 0.6));
    FL.lane.update(ft, Math.max(FL.lane.mat.uniforms.op.value, win(lt, 15.5, 22.5, 1, 1)), { sizeK: 1 });
    if (cl > 0) tint = [1, lerp(1, 0.86, cl), lerp(1, 0.86, cl)];
    // Aylanib o'tish yo'llari
    const pp = eo(prog(lt, 24.9, 27.2)), cp = eo(prog(lt, 27.3, 29.8));
    const ro = win(lt, 22.4, 36.0, 0.5, 1.0);
    setLine(LN.pipe, ro * (pp > 0 ? 1 : 0), pp); setLine(LN.cpec, ro * (cp > 0 ? 1 : 0), cp);
    FL.pipe.update(ft, ro * prog(lt, 25.5, 27));
    pin(pKyauk, P.kyaukphyu, win(lt, 24.9, 36, 0.5, 1)); pin(pKunming, P.kunming, win(lt, 26.4, 36, 0.5, 1));
    pin(pGwadar, P.gwadar, win(lt, 27.3, 36, 0.5, 1)); pin(pKashgar, P.kashgar, win(lt, 29.0, 36, 0.5, 1));
    setHL('MMR', 0.55 * win(lt, 24.7, 36, 0.8, 1), 0x5CC8EC); setHL('PAK', 0.55 * win(lt, 27.2, 36, 0.8, 1), 0xB9C8FF);
    show(capPipe, win(lt, 22.3, 30.4, 0.5, 0.5));
    show(bars, win(lt, 30.7, 36.4, 0.5, 0.8));
    const bw = V ? 960 : 900; const b = bars.querySelectorAll('.b');
    b[0].style.width = (bw * eo(prog(lt, 31.0, 32.4))) + 'px'; b[1].style.width = Math.max(4, bw * 0.44 / 23 * eo(prog(lt, 32.2, 33.0))) + 'px';
  }

  // ═════════ 5. XAVFLAR ═════════
  {
    const lt = t - SEC[4].t0;
    const pir = win(lt, 0.2, 10.4, 0.6, 0.8);
    if (pir > 0) {
      const pd = Math.round(lerp(0, 0, 0)); void pd;
      piracy.forEach((p, i) => { const a = 3.9 + i * 0.09; const o = pir * eo(prog(lt, a, a + 0.25)); pin(pirEls[i], p, o); ringPulse(pirEls[i], lt, a, 1.4 + (i % 5) * 0.12); });
      show(s5, win(lt, 4.1, 10.2, 0.4, 0.7)); s5.querySelector('.n').textContent = Math.round(eo(prog(lt, 4.2, 6.4)) * 100);
      FL.lane.update(ft, Math.max(FL.lane.mat.uniforms.op.value, pir * 0.75), { sizeK: 1 });
      tint = [lerp(1, 1.04, pir), lerp(1, 0.94, pir), lerp(1, 0.98, pir)];
    }
    const xo = win(lt, 10.2, 16.8, 0.5, 0.8);
    if (xo > 0) { show(xsec, xo); drawXsec(lt); globeU.dayK.value = 1 - 0.5 * xo; }
    const uo = win(lt, 15.8, 21.4, 0.4, 1.2);
    setLine(LN.ulcc, uo, eo(prog(lt, 15.9, 18.6))); FL.ulcc.update(ft, uo * prog(lt, 17, 18));
    pin(pLombok, [115.75, -8.7], win(lt, 17.0, 21.0, 0.5, 1.0));
  }

  // ═════════ 6. MUQOBIL YO'LLAR ═════════
  {
    const lt = t - SEC[5].t0;
    show(q6, win(lt, 0.55, 1.95, 0.3, 0.35));
    const ao = win(lt, 0.2, 10.0, 0.6, 1.0);
    setLine(LN.malAlt, ao * 0.7, 1); setLine(LN.sunda, ao, eo(prog(lt, 1.95, 3.6))); setLine(LN.lombok, ao, eo(prog(lt, 3.0, 4.9)));
    FL.alt.update(ft, ao * prog(lt, 3.5, 5));
    pin(pSunda, [105.75, -6.05], win(lt, 2.1, 10, 0.4, 1)); pin(pLomb2, [115.75, -8.7], win(lt, 3.3, 10, 0.4, 1)); pin(pMal6, [100.6, 3.4], win(lt, 1.0, 10, 0.4, 1));
    show(low6, win(lt, 5.3, 9.5, 0.4, 0.5)); low6.querySelector('.a2').style.opacity = eo(prog(lt, 6.9, 7.4));
    const ko = win(lt, 9.6, 18.4, 0.6, 1.0);
    setLine(LN.kra, ko, eo(prog(lt, 10.4, 12.2)));
    setHL('THA', 0.35 * ko, 0xE9A23B);
    pin(pKra, [99.2, 10.42], win(lt, 10.6, 18.4, 0.5, 1.0));
    show(low6b, win(lt, 13.1, 18.0, 0.5, 0.6));
    pin(stampKra, [98.95, 9.7], win(lt, 15.7, 18.6, 0.2, 0.8)); stampKra.style.transform = `translate(-50%,-50%) rotate(-8deg) scale(${lerp(1.6, 1, eo(prog(lt, 15.7, 16.1)))})`;
  }

  // ═════════ 7. XULOSA ═════════
  {
    const lt = t - SEC[6].t0;
    const ho = win(lt, 0.0, 4.0, 0.5, 0.7);
    pin(pHorm7, P.hormuz, ho); ringPulse(pHorm7, lt, 0, 1.2);
    pin(stampOpen, [101.5, 3.0], ho); stampOpen.style.transform = `translate(-50%,-50%) rotate(-6deg) scale(${lerp(1.5, 1, eo(prog(lt, 0.4, 0.8)))})`;
    FL.oil.update(ft, Math.max(FL.oil.mat.uniforms.op.value, ho * 0.7));
    const c3 = win(lt, 3.8, 10.2, 0.6, 0.8);
    setHL('IDN', c3 * 0.8, 0x4FD18B); setHL('MYS', c3 * 0.8 * prog(lt, 4.5, 5), 0x4FD18B); setHL('SGP', c3 * prog(lt, 5.5, 6), 0x4FD18B);
    pin(pIDN, [113, -1.5], c3); pin(pMYS, [113.5, 3.2], c3 * prog(lt, 4.5, 5)); pin(pSGP7, P.singapore, c3 * prog(lt, 5.5, 6));
    show(low7a, win(lt, 5.8, 9.8, 0.5, 0.5));
    FL.lane.update(ft, Math.max(FL.lane.mat.uniforms.op.value, c3 * 0.6), { sizeK: 1 });
    show(low7b, win(lt, 10.0, 12.2, 0.4, 0.3));
    show(low7c, win(lt, 12.4, 15.6, 0.3, 0.3));
    show(low7d, win(lt, 15.8, 18.2, 0.3, 0.4));
    if (lt > 12.4) { globeU.dimA.value = 0.92 * eo(prog(lt, 12.5, 14.6)) * (1 - prog(lt, 18.0, 20.0)); globeU.dimC.value.copy(ll2v(112, 28).normalize()); globeU.dimR.value = 0.62; }
    CITIES.forEach((c, i) => { const a = 15.9 + i * 0.12; pin(priceEls[i], c, win(lt, a, 18.4, 0.2, 0.4)); priceEls[i].style.transform = `translate(-50%,-50%) translateY(${-eo(prog(lt, a, a + 0.6)) * 18}px)`; });
    show(next, win(lt, 18.4, 21.0, 0.4, 0.4)); pin(pSuez, P.suez, win(lt, 19.2, 26.8, 0.5, 0.8)); ringPulse(pSuez, lt, 19.2, 1.5);
    show(ctaEl, win(lt, 21.2, 26.7, 0.5, 0.5), `translateY(-50%) scale(${lerp(0.97, 1, eo(prog(lt, 21.2, 22)))})`);
    if (!SHORT) { show(endCard, win(lt, 27.0, 32.5, 0.8, 0.01), 'translateY(-50%)'); expo = 1 - 0.55 * prog(lt, 26.8, 27.6); black = Math.max(black, prog(t, END - 1.6, END - 0.05)); }
  }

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
  cue(L(1, 4.6), 'whoosh', -13);
  cue(L(1, 9.1), 'boom', -3);
  cue(L(1, 11.7), 'whoosh', -15);
  ticks(L(1, 15.6), L(1, 17.6), 0.08, -25);
  for (const x of [18.3, 21.5, 23.7]) cue(L(1, x), 'blip', -17);
  cue(L(1, 25.4), 'whoosh', -10);
  cue(L(1, 26.2), 'waves', -19); cue(L(1, 28.2), 'horn', -13);
  cue(L(1, 29.3), 'ping', -19);
  ticks(L(2, 0.4), L(2, 2.8), 0.07, -25); cue(L(2, 5.5), 'blip', -16);
  cue(L(2, 8.8), 'whoosh', -15); cue(L(2, 10.4), 'hit', -11); cue(L(2, 15.4), 'hit', -13);
  cue(L(2, 17.4), 'whoosh', -15); for (const x of [18.76, 23.06, 26.18]) cue(L(2, x), 'blip', -16);
  cue(L(2, 28.4), 'hit', -12);
  for (let i = 1; i < 7; i++) cue(SEC[i].t0 - GAP[i] - 0.05, 'whoosh', -13);
  // tarix
  cue(L(3, -2.0), 'projector', -18); cue(L(3, 9.8), 'projector', -19); cue(L(3, 19.5), 'projector', -19, 9.0);
  cue(L(3, 0.05), 'hit', -8);
  for (const x of [4.0, 13.4, 17.8, 19.4, 21.95]) cue(L(3, x), 'blip', -17);
  cue(L(3, 13.3), 'hit', -15);
  cue(L(3, 28.3), 'whoosh', -12); cue(L(3, 28.5), 'port', -15, 10.5); cue(L(3, 29.8), 'horn', -11);
  // dilemma
  cue(L(4, 0.4), 'hit', -12); cue(L(4, 6.0), 'blip', -15); cue(L(4, 9.6), 'hit', -8);
  cue(L(4, 16.3), 'boom', -6); cue(L(4, 16.6), 'alarm', -18);
  cue(L(4, 22.2), 'whoosh', -13); cue(L(4, 24.9), 'blip', -15); cue(L(4, 27.3), 'blip', -15); cue(L(4, 31.0), 'riser', -18);
  // xavflar
  cue(L(5, 0.2), 'ping', -12); cue(L(5, 4.0), 'alarm', -18); ticks(L(5, 4.2), L(5, 6.4), 0.09, -25);
  cue(L(5, 10.2), 'whoosh', -14); cue(L(5, 11.6), 'ping', -14); cue(L(5, 14.1), 'hit', -9); cue(L(5, 15.9), 'whoosh', -14);
  // muqobil
  cue(L(6, 2.0), 'blip', -15); cue(L(6, 3.2), 'blip', -15); cue(L(6, 9.7), 'whoosh', -12); cue(L(6, 15.7), 'hit', -8);
  // xulosa
  cue(L(7, 0.4), 'hit', -12); for (const x of [3.8, 4.6, 5.5]) cue(L(7, x), 'blip', -16);
  cue(L(7, 9.9), 'drone', -15); cue(L(7, 12.4), 'boom', -4);
  for (let i = 0; i < CITIES.length; i++) cue(L(7, 15.9 + i * 0.12), 'tick', -21);
  cue(L(7, 18.3), 'whoosh', -11); cue(L(7, 21.2), 'hit', -12); cue(L(7, 26.9), 'boom', -9);
  EVENTS.sort((a, b) => a.t - b.t);
}

// ───────────────────────── Yuklash ─────────────────────────
(async () => {
  topo = await (await fetch('node_modules/world-atlas/countries-50m.json')).json();
  countries = topojson.feature(topo, topo.objects.countries).features;
  const [day, night, spec, cl, st, p0, p1, p2] = await Promise.all([
    tex('assets/tex/day.jpg'), tex('assets/tex/night.jpg'), tex('assets/tex/spec.jpg', false), tex('assets/tex/clouds.jpg', false), tex('assets/tex/stars.jpg'),
    tex('assets/tex/region_z8.jpg'), tex('assets/tex/strait_z10.jpg'), tex('assets/tex/phillip_z13.jpg')]);
  Object.assign(globeU, {}); globeU.tDay.value = day; globeU.tNight.value = night; globeU.tSpec.value = spec;
  globeU.tP0.value = p0; globeU.tP1.value = p1; globeU.tP2.value = p2; cloudU.tC.value = cl; starsMat.map = st; starsMat.needsUpdate = true;
  for (const t of [p0, p1, p2]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
  const t10 = await (await fetch('node_modules/world-atlas/countries-10m.json')).json(); const land10 = topojson.merge(t10, t10.objects.countries.geometries);
  globeU.tL0.value = landMask(land10, globeU.b0.value, 4096); globeU.tL1.value = landMask(land10, globeU.b1.value, 4096);
  const m = maskTextures(); globeU.tM0.value = m[0]; globeU.tM1.value = m[1]; globeU.tM2.value = m[2]; globeU.tM3.value = m[3];
  buildObjects(); buildCues();
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })));
  window.render = render; window.DURATION = DURATION; window.EVENTS = SHORT ? EVENTS.filter(e => e.t >= T0 - 0.5 && e.t < T0 + DURATION).map(e => ({ ...e, t: +(e.t - T0).toFixed(3) })) : EVENTS;
  window.__dbg = () => { const bad = []; for (const k in FL) { const P = FL[k].pos; if (FL[k].obj.visible) for (let i = 0; i < P.length; i++) if (!isFinite(P[i])) { bad.push(k); break; } } camera.matrixWorld.elements.forEach(v => { if (!isFinite(v)) bad.push('cam'); }); for (const u in globeU) { const v = globeU[u].value; if (v && v.isVector3 && !isFinite(v.x + v.y + v.z)) bad.push(u); } return bad; };
  window.SECTIONS = SEC; window.T0 = T0; window.END = END;
  render(0); renderer.compile(scene, camera);
  window.READY = true;
})();
