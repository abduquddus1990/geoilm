// index.html ni kadrma-kadr render qilib, FFmpeg orqali ovozsiz MP4 yasaydi.
// Ishlatish: node render.js <chiqish.mp4> <events.json> [index.html|player.html]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');

const OUT = process.argv[2] || 'silent.mp4';
const EVENTS = process.argv[3] || 'events.json';
const PAGE = process.argv[4] || 'index.html';
const FPS = +(process.env.FPS || 30);

(async () => {
  // globe3d.html — WebGL (Three.js): GPU, 1080×1920 va HTTP orqali (file:// da modul va teksturalar ishlamaydi)
  const GL = PAGE.startsWith('globe3d');
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--run-all-compositor-stages-before-draw'].concat(GL ? ['--use-angle=' + (process.platform === 'win32' ? 'd3d11' : 'swiftshader'),
      '--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'] : []),
  });
  const page = await browser.newPage({ viewport: GL ? { width: 1080, height: 1920 } : { width: 720, height: 1280 } });
  page.on('pageerror', e => console.error('Sahifa xatosi:', e.message));
  let srv = null;
  if (GL) {
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
    srv = await new Promise(res => { const s = http.createServer((req, rsp) => {
      const p = path.join(__dirname, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(__dirname) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(s)); });
    await page.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`, { timeout: 300000 });
  } else await page.goto("file://" + path.join(__dirname, PAGE), { timeout: 300000 });
  await page.waitForFunction('window.READY === true', null, { timeout: 300000 });
  // Gamebozor reklamasi (oson bosqichdan keyin) — promo_ad.js
  if (await page.evaluate('!!(window.QUIZ && window.QUIZ.ad && window.EVENTS)')) {
    await page.addScriptTag({ path: path.join(__dirname, 'promo_ad.js') });
    console.log('Reklama:', await page.evaluate('installAd()') ? 'qo‘shildi' : 'bu formatda o‘rni yo‘q');
  }
  if (process.env.STILLS) {   // QA: STILLS="1.2,5,9" — faqat shu soniyalardagi kadrlar (jpg) chiqadi
    for (const t of process.env.STILLS.split(',').map(Number)) { await page.evaluate(`render(${t})`);
      const r = await (await page.context().newCDPSession(page)).send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      fs.writeFileSync(`${OUT}_${t.toFixed(1)}.jpg`, Buffer.from(r.data, 'base64')); }
    await browser.close(); if (srv) srv.close(); return;
  }

  const D = await page.evaluate('DURATION');
  fs.writeFileSync(EVENTS, JSON.stringify({ D, ev: await page.evaluate('EVENTS'), ad: await page.evaluate('window.AD || null') }));
  const N = Math.round(D * FPS);

  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-vf', 'scale=1080:1920:flags=lanczos', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', OUT],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const cdp = await page.context().newCDPSession(page);
  const t0 = Date.now();
  for (let f = 0; f < N; f++) {
    await page.evaluate(`render(${f / FPS})`);
    const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true });
    if (!ff.stdin.write(Buffer.from(r.data, 'base64'))) await new Promise(res => ff.stdin.once('drain', res));
    if (f % 300 === 0) console.log(`  kadr ${f}/${N}  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg xato: ' + c)))));
  await browser.close(); if (srv) srv.close();
  console.log(`Render tugadi: ${OUT} (${D.toFixed(1)} s)`);
})().catch(e => { console.error(e); process.exit(1); });
