const { chromium } = require('playwright');
(async () => {
  const path = require('path');
  const src = path.resolve(__dirname, 'guide.html');
  const out = process.argv[2] || path.resolve(__dirname, '../../../guides/guided-practice-coaching-guide.pdf');
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + src); await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: out, width: '8.5in', height: '11in', printBackground: true, tagged: true, outline: true, preferCSSPageSize: true });
  await b.close();
})();
