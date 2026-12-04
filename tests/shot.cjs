// צילומי מסך לתיק הראיות: כל דף, במחשב ובנייד. שימוש: node tests/shot.cjs <url> <outDir>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'http://localhost:8765/', out = process.argv[3] || 'tests/shots';
  const b = await chromium.launch(), errs = [];
  for (const [name, vp] of [['desk', { width: 1440, height: 900 }], ['mob', { width: 390, height: 844 }]]) {
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: 1 });
    p.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(`${name}: ${m.text()}`); });
    for (const v of ['cover', 'open', 'desk', 'team', 'portrait', 'sources']) {
      await p.goto(`${url}#${v}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(2200);
      await p.screenshot({ path: `${out}/${v}-${name}.png`, fullPage: v !== 'cover' });
      const o = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight, ch: innerHeight }));
      console.log(v, name, o.sw > o.cw ? 'גלישה אופקית' : 'רוחב תקין', `גובה ${o.sh}/${o.ch}`);
    }
    await p.close();
  }
  console.log(errs.length ? errs.join('\n') : 'בלי שגיאות');
  await b.close();
})();
