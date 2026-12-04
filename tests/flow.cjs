// בדיקת זרימה: פסק האוצר מופיע, הכרעה נשמרת בענן, ומכשיר שני ונקי רואה אותה. בסוף ההכרעה מבוטלת.
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'http://localhost:8765/';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(url + '#desk', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  await p.fill('#req', 'מגזין שמחבר מאמרים מכל האפליקציות'); await p.waitForTimeout(500);
  console.log('פסק האוצר:', (await p.textContent('#verdict .vh b')), '| קרובות:', await p.locator('#verdict .app').count());
  const card = p.locator('.card[data-k="sys:budget"]');
  await card.locator('button[data-o="5 ביום"]').click(); await p.waitForTimeout(2500);
  const p2 = await (await b.newContext()).newPage();
  await p2.goto(url + '#desk', { waitUntil: 'networkidle' }); await p2.waitForTimeout(1500);
  await p2.click('.chip[data-f="done"]');
  console.log('מכשיר שני רואה הכרעה:', await p2.locator('.card.decided[data-k="sys:budget"]').count() === 1);
  await p.click('.chip[data-f="done"]'); await p.locator('.card[data-k="sys:budget"] [data-undo]').click(); await p.waitForTimeout(2000);
  await p.click('.chip[data-f="open"]');
  console.log('ההכרעה בוטלה:', await p.locator('.card[data-k="sys:budget"] button[data-o]').count() === 3);
  await b.close();
})();
