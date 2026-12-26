const { chromium } = require('playwright');
(async () => {
  for (const args of [[], ['--use-angle=d3d11','--use-gl=angle','--enable-gpu','--ignore-gpu-blocklist']]) {
    const b = await chromium.launch({ args, headless: true });
    const p = await b.newPage();
    const r = await p.evaluate(() => { const c=document.createElement('canvas'); const g=c.getContext('webgl2'); if(!g) return 'no webgl2';
      const e=g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER); });
    console.log(JSON.stringify(args), '->', r); await b.close();
  }
})();
