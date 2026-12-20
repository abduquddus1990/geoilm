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
