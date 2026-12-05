// node tools/shot.js "<query>" out.png [w h] [js to run after load] -> screenshot of dist/index.html
const { chromium } = require('playwright');
(async () => {
  const [q, out, w, h, js] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +(w || 1280), height: +(h || 720) } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + __dirname + '/../dist/index.html' + (q || ''));
  await p.waitForTimeout(1500);
  if (js) { await p.evaluate(js); await p.waitForTimeout(1800); }
  await p.screenshot({ path: out }); console.log('errors:', errs.length ? errs : 'none'); await b.close();
})();
