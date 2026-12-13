const { chromium } = require('C:/Users/Surface/geoilm-auto/episodes/malakka/node_modules/playwright');
const fs = require('fs');
const svg = fs.readFileSync(__dirname + '/logo_A.svg', 'utf8').replace('width="100" height="100"', 'width="400" height="400"');
const html = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@600&display=swap">
<body style="margin:0"><div id="x" style="width:800px;height:800px;background:#0B1B2B;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding-top:10px;box-sizing:border-box">
${svg}<span style="font:600 132px 'IBM Plex Sans';letter-spacing:-3px;line-height:1;color:#F6EBD6">Geo<span style="color:#E3A94B">Ilm</span></span></div>
<div id="c" style="position:absolute;left:0;top:0;width:800px;height:800px;border-radius:50%;box-shadow:0 0 0 2px red;display:none"></div></body>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 800, height: 800 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.locator('#x').screenshot({ path: __dirname + '/youtube_avatar_800.png' });
  await p.evaluate(() => document.getElementById('c').style.display = 'block');
  await p.screenshot({ path: process.argv[2] });
  await b.close();
})();
