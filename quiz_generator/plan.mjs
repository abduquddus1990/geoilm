// globe3d.html uchun kamera rejasi: har davlat uchun markaz, balandlik va sun'iy yo'ldosh patch chegaralari.
// Ishlatish: node plan.mjs <items.json> <chiqish.json>
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const d3 = await import('d3-geo');
const topojson = require('topojson-client');
const DIR = path.dirname(fileURLToPath(import.meta.url));
const WORLD = JSON.parse(fs.readFileSync(path.join(DIR, 'node_modules/world-atlas/countries-50m.json'), 'utf8'));
const feats = topojson.feature(WORLD, WORLD.objects.countries).features;
const byId = {}; feats.forEach(f => { const o = byId[f.id]; if (!o || d3.geoArea(f) > d3.geoArea(o)) byId[f.id] = f; });
function mainGeom(f) {
  const g = f.geometry; if (g.type !== 'MultiPolygon') return f;
  const ps = g.coordinates.map(c => ({ type: 'Polygon', coordinates: c })).map(p => ({ p, a: d3.geoArea(p), c: d3.geoCentroid(p) }));
  const big = ps.reduce((a, b) => b.a > a.a ? b : a);
  const keep = ps.filter(q => d3.geoDistance(q.c, big.c) * 6371 < 1800 && (q.a > big.a * .015 || d3.geoDistance(q.c, big.c) * 6371 < 600));
  return { type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: keep.map(q => q.p.coordinates) } };
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const items = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = items.map(it => {
  const g = mainGeom(byId[it.id]); const c = d3.geoCentroid(g); const b = d3.geoBounds(g);
  const ang = Math.max(.004, d3.geoDistance(b[0], b[1]) / 2);
  const alt = clamp(ang * 10.5, 0.16, 3.0);
  let lon0 = b[0][0], lon1 = b[1][0]; if (lon1 < lon0) lon1 += 360;
  const cos = Math.max(.2, Math.cos(c[1] * Math.PI / 180));
  if (alt > 1.25) return { c, alt, patch: null };
  const lonHalf = Math.max((lon1 - lon0) / 2 * 1.3, 11.7 * alt * 2.2 / cos), latHalf = Math.max((b[1][1] - b[0][1]) / 2 * 1.3, 20.8 * alt * 1.7);
  const pb = [c[0] - lonHalf, c[0] + lonHalf, clamp(c[1] - latHalf * 0.85, -80, 80), clamp(c[1] + latHalf * 1.2, -80, 80)];
  if (pb[0] < -180 || pb[1] > 180) return { c, alt, patch: null };
  let ppd = 52 / alt; ppd = Math.min(ppd, 4800 / (pb[1] - pb[0]), 4800 / (pb[3] - pb[2]));
  const z = clamp(Math.ceil(Math.log2(ppd * 360 / 256 * cos)), 3, 12);
  return { c, alt, patch: { b: pb.map(x => +x.toFixed(4)), ppd: +ppd.toFixed(2), z } };
});
fs.writeFileSync(process.argv[3], JSON.stringify(out));
console.log(out.map((p, i) => `${items[i].name}: alt=${p.alt.toFixed(2)} ${p.patch ? 'z' + p.patch.z + ' ppd' + p.patch.ppd : 'global'}`).join('\n'));
