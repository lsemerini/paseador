const { chromium } = require('playwright-core');
(async () => { const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
 const p = await b.newPage(); await p.goto('http://localhost:5173/?dogs'); await p.waitForTimeout(6000);
 console.log(await p.evaluate(async (areas) => { const L = window.__paseador.scene.getScene('world').sim.location; const { areaOfTile } = await import('/src/world/layout.ts');
   const out = {};
   for (const bl of L.blocks) { const a = areaOfTile(bl.x, bl.y + bl.h - 1); if (!areas.includes(a)) continue; for (const bd of bl.buildings) { const k = `${bd.kind} w${bd.w} f${bd.floors} d${bd.door}`; out[k] = (out[k] || 0) + 1; } }
   return Object.entries(out).sort((x, y) => y[1] - x[1]).map(e => e.join(':')).join('  '); }, process.argv.slice(2)));
 await b.close(); })();
