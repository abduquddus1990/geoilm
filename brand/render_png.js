const { chromium } = require('C:/Users/Surface/geoilm-auto/episodes/malakka/node_modules/playwright');
const fs = require('fs');
const svg = fs.readFileSync(__dirname + '/logo_A.svg', 'utf8');
const font = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@600&display=swap">`;
const mark = s => svg.replace('width="100" height="100"', `width="${s}" height="${s}"`);
const lock = (bg, a, b) => `${font}<body style="margin:0;background:transparent"><div id="x" style="display:inline-flex;align-items:center;gap:40px;padding:60px 80px;background:${bg}">${mark(220)}<span style="font:600 150px 'IBM Plex Sans';letter-spacing:-3px;color:${a}">Geo<span style="color:${b}">Ilm</span></span></div></body>`;
const jobs = [
  ['logo_A_800.png', `<body style="margin:0;background:transparent"><div id="x" style="width:800px;height:800px">${mark(800)}</div></body>`],
  ['logo_A_150_watermark.png', `<body style="margin:0;background:transparent"><div id="x" style="width:150px;height:150px">${mark(150)}</div></body>`],
  ['logo_A_nom_qora.png', lock('#0B1B2B', '#F6EBD6', '#E3A94B')],
  ['logo_A_nom_oq.png', lock('#FFFFFF', '#0B1B2B', '#9A6417')],
];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  for (const [f, html] of jobs) {
    await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.locator('#x').screenshot({ path: __dirname + '/' + f, omitBackground: true });
    console.log(f);
  }
  await b.close();
})();
