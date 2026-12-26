// Ishlatish:
//   node tools/render.js video <chiqish.mp4> "<query>" [boshi] [oxiri]   — kadrma-kadr MP4 (ovozsiz) + events.json
//   node tools/render.js stills <papka> "<query>" t1 t2 ...             — QA uchun alohida kadrlar (PNG)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff' };
function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

(async () => {
  const [mode, out, query, ...rest] = process.argv.slice(2);
  const FPS = +(process.env.FPS || 30);
  const srv = await serve(); const port = srv.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=d3d11', '--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox', '--run-all-compositor-stages-before-draw'] });
  const v = /fmt=v/.test(query || '');
  const page = await browser.newPage({ viewport: v ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('Sahifa xatosi:', e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('console:', m.text().slice(0, 300)); });
  await page.goto(`http://127.0.0.1:${port}/film.html?${query || ''}`);
  await page.waitForFunction('window.READY === true', null, { timeout: 300000 });
  const D = await page.evaluate('DURATION');
  const miss = await page.evaluate('window.MISSING || []'); if (miss.length) { console.error('TOPILMAGAN KALIT SOʻZLAR:', miss.join(' | ')); if (process.env.STRICT) process.exit(2); }
  const cdp = await page.context().newCDPSession(page);
  const shot = async (fmt) => (await cdp.send('Page.captureScreenshot', { format: fmt, quality: fmt === 'jpeg' ? 95 : undefined, optimizeForSpeed: true })).data;

  if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    for (const t of rest.map(Number)) {
      await page.evaluate(`render(${t})`); await page.evaluate('new Promise(r => requestAnimationFrame(() => r()))');
      fs.writeFileSync(path.join(out, `f_${t.toFixed(2).padStart(7, '0')}.jpg`), Buffer.from(await shot('jpeg'), 'base64'));
      process.stdout.write('.');
    }
    console.log(' ok');
  } else {
    const t0 = +(rest[0] || 0), t1 = Math.min(+(rest[1] || D), D);
    fs.writeFileSync(out.replace(/\.mp4$/, '.events.json'), JSON.stringify({ D, ev: await page.evaluate('EVENTS'), sections: await page.evaluate('SECTIONS'), T0: await page.evaluate('T0') }, null, 1));
    const N = Math.round((t1 - t0) * FPS);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', process.env.CRF || '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const st = Date.now();
    for (let f = 0; f < N; f++) {
      await page.evaluate(`render(${(t0 + f / FPS).toFixed(5)})`);
      const buf = Buffer.from(await shot('jpeg'), 'base64');
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 150 === 0) { const el = (Date.now() - st) / 1000; console.log(`kadr ${f}/${N}  ${el.toFixed(0)} s  (~${((N - f) * el / Math.max(f, 1) / 60).toFixed(1)} daq qoldi)`); }
    }
    ff.stdin.end(); await new Promise((r, j) => ff.on('close', c => c === 0 ? r() : j(new Error('ffmpeg ' + c))));
    console.log('tayyor', out, ((Date.now() - st) / 60000).toFixed(1), 'daq');
  }
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
