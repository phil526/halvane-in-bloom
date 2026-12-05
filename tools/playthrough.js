// node tools/playthrough.js -> clears all 3 squares through the real game functions, checks blooms, garden, map
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + __dirname + '/../dist/index.html'); await p.waitForTimeout(1200);
  await p.evaluate(() => localStorage.clear());
  for (let i = 0; i < 3; i++) {
    await p.evaluate((i) => { const H = window.__hb; H.enterSquare(i); H.G.dialog = null; }, i);
    for (let round = 0; round < 30; round++) {
      const r = await p.evaluate(() => {
        const H = window.__hb, G = H.G, S = H.SAVE(); G.dialog = null;
        for (const it of G.items) if (!it.gone) { if (it.helper && !S.friends[it.helper]) continue; H.tapMess(it); }
        for (const f of G.fixes) if (!f.done) H.tapFix(f);
        for (const k of [...G.keepsOut]) { /* pick up */ S.keeps[k.keep] = 1; }
        return { left: G.items.filter((x) => !x.gone).map((x) => x.kind), fixes: G.fixes.filter((f) => !f.done).map((f) => f.id), res: { ...S.res }, done: { ...S.done }, friends: Object.keys(S.friends) };
      });
      if (round % 5 === 0 || (!r.left.length && !r.fixes.length)) console.log('sq', i, 'round', round, JSON.stringify(r));
      if (!r.left.length && !r.fixes.length) break;
      await p.waitForTimeout(400);
    }
    await p.waitForTimeout(3500); await p.screenshot({ path: '/tmp/done' + (i + 1) + '.png' });
  }
  await p.evaluate(() => { window.__hb.G.dialog = null; window.__hb.enterGarden(); }); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/garden.png' });
  await p.evaluate(() => { window.__hb.G.dialog = null; window.__hb.enterMap(); }); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/map.png' });
  console.log('errors:', errs.length ? errs : 'none'); await b.close();
})();
