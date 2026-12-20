const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  await new Promise(r => srv.on('listening', r));
  const b = await chromium.launch({ args: ['--use-angle=d3d11', '--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/film.html?fmt=h`); await pg.waitForFunction('window.READY === true', null, { timeout: 300000 });
  const res = await pg.evaluate(([a, z]) => { const out = []; for (let f = Math.round(a * 30); f < z * 30; f++) { render(f / 30); const bd = __dbg(); if (bd.length) out.push((f / 30).toFixed(2) + ':' + bd.join(',')); } return out; }, [+process.argv[2], +process.argv[3]]);
  console.log(res.length, 'NaN kadr'); console.log(res.slice(0, 40).join('\n')); await b.close(); srv.close();
})();
