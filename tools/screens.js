// node tools/screens.js -> a set of screenshots of the main screens at several sizes
const { chromium } = require('playwright');
const SETUP = `localStorage.setItem('halvane-in-bloom-v1', JSON.stringify({res:{petal:30,seed:40,wood:30,stone:20},basket:24,friends:{hazel:1,rabbit:1,badger:1,beavers:1,ducklings:1},keeps:{teacup:1,marble:1,locket:1,key:1},done:{gate1:1},seen:{gate1:1,gate2:1,gate3:1,start:1},sq:{},decor:[{n:'dec_appletree',x:300,y:520},{n:'dec_bench',x:900,y:600}],sound:1,music:1}));`;
const shots = [
  ['title', '', 1280, 720, ''],
  ['square1', '?square=1', 1280, 720, ''],
  ['shop', '?garden', 1280, 720, 'window.__hb.G.dialog=null; window.__hb.G.shop=true'],
  ['album', '?garden', 1280, 720, 'window.__hb.G.dialog=null; window.__hb.G.scene="album"'],
  ['map', '?map', 1280, 720, 'window.__hb.G.dialog=null'],
  ['phone_sq2', '?square=2', 844, 390, 'window.__hb.G.dialog=null'],
  ['ipad_garden', '?garden', 1024, 768, 'window.__hb.G.dialog=null'],
  ['xbox_sq3', '?square=3', 1920, 1080, 'window.__hb.G.dialog=null'],
];
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [name, q, w, h, js] of shots) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', (e) => errs.push(name + ': ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(name + ': ' + m.text()); });
    await p.goto('file://' + __dirname + '/../dist/index.html'); await p.evaluate(SETUP);
    await p.goto('file://' + __dirname + '/../dist/index.html' + q); await p.waitForTimeout(1500);
    if (js) { await p.evaluate(js); await p.waitForTimeout(900); }
    await p.screenshot({ path: '/tmp/scr_' + name + '.png' }); await p.close();
  }
  console.log('errors:', errs.length ? errs : 'none'); await b.close();
})();
