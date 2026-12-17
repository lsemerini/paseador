const { chromium } = require('playwright-core');
(async () => {
  const [q, out, zoom = '4', breeds = 'mestizo,salchicha,golden,chihuahua,dalmata,corgi,pug,boyero'] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:5173/' + q); await p.waitForTimeout(6000);
  await p.evaluate(([z, br]) => { const sc = window.__paseador.scene.getScene('world'); const s = sc.sim; const ar = s.location.areas.find(x => x.id === 'villa');
    s.placeWalker({ x: ar.spawn.x * 16, y: ar.spawn.y * 16 }); s.stepArea = 'villa'; s.events.push({ type: 'travel', area: 'villa', lostDogs: 0, lostPay: 0 });
    for (const id of br.split(',')) sc.addDog(id); sc.cameras.main.setZoom(+z); }, [zoom, breeds]);
  await p.waitForTimeout(20000);
  await p.screenshot({ path: out, clip: { x: 240, y: 150, width: 800, height: 500 } });
  if (errs.length) console.log('ERR', errs.slice(0, 3).join(' | '));
  await b.close();
})();
