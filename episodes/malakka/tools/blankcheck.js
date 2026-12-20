const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
(async () => {
  const [q, a, z, mode] = process.argv.slice(2);
  const srv = http.createServer((rq, r) => { const p = path.join(ROOT, decodeURIComponent(rq.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  await new Promise(r => srv.on('listening', r));
  const b = await chromium.launch({ args: ['--use-angle=d3d11', '--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist', '--run-all-compositor-stages-before-draw'] });
  const v = /fmt=v/.test(q);
  const pg = await b.newPage({ viewport: v ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 } });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/film.html?${q}`); await pg.waitForFunction('window.READY === true', null, { timeout: 300000 });
  const cdp = await pg.context().newCDPSession(pg);
  const out = [];
  for (let f = Math.round(+a * 30); f < +z * 30; f++) {
    // gl kanvasning o'zidan o'qish (kompozitordan qat'i nazar)
    const lum = await pg.evaluate(t => { render(t); const c = document.getElementById('gl'); const s = document.createElement('canvas'); s.width = 48; s.height = 48; const g = s.getContext('2d'); g.drawImage(c, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += d[i] + d[i + 1] + d[i + 2]; return m / (48 * 48 * 3); }, f / 30);
    let shot = -1;
    if (mode === 'shot') { const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 50, optimizeForSpeed: true }); shot = r.data.length; }
    out.push([f / 30, lum, shot]);
  }
  const L = out.map(o => o[1]);
  for (let i = 1; i < L.length - 1; i++) if (L[i] < 0.5 * Math.min(L[i - 1], L[i + 1])) console.log('BO\'SH gl:', out[i][0].toFixed(3), L[i].toFixed(1));
  if (mode === 'shot') { const S = out.map(o => o[2]); for (let i = 1; i < S.length - 1; i++) if (S[i] < 0.75 * Math.min(S[i - 1], S[i + 1])) console.log('skrinshot kichik:', out[i][0].toFixed(3), S[i]); }
  console.log('tekshirildi', out.length); await b.close(); srv.close();
})();
