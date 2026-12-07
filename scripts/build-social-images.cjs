// Renders public/brand/og.png, the 1024px crest PNG and src/app/apple-icon.png from the SVG marks (needs Playwright).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'public/brand/');
const crest = 'data:image/svg+xml;base64,' + fs.readFileSync(dir + 'wise-sfl-crest.svg').toString('base64');
const mark = 'data:image/svg+xml;base64,' + fs.readFileSync(dir + 'wise-sfl-mark.svg').toString('base64');
const font = 'data:font/woff;base64,' + fs.readFileSync(path.join(root, 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff')).toString('base64');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(`<style>@font-face{font-family:A;src:url(${font})}body{margin:0;width:1200px;height:630px;background:#08080a;display:flex;align-items:center;gap:60px;padding:0 90px;box-sizing:border-box;font-family:A;color:#fff;overflow:hidden;position:relative}
  .g{position:absolute;right:-200px;top:-200px;width:700px;height:700px;border-radius:50%;background:rgba(255,194,26,.14);filter:blur(80px)}
  h1{font-size:120px;line-height:.92;margin:0;text-transform:uppercase}span{color:#FFC21A}p{font-size:30px;letter-spacing:6px;color:#a1a1aa;margin:24px 0 0;text-transform:uppercase}</style>
  <div class="g"></div><img src="${crest}" width="380"><div><h1>Wise <span>SFL</span></h1><h1 style="font-size:50px;white-space:nowrap">Street Football League</h1><p>Halifax · Live scores · Table</p></div>`);
  await p.waitForTimeout(300); await p.screenshot({ path: dir + 'og.png' });
  await p.setViewportSize({ width: 180, height: 180 });
  await p.setContent(`<body style="margin:0;background:#0B0B0E"><img src="${mark}" width="180" height="180" style="display:block">`);
  await p.screenshot({ path: path.join(root, 'src/app/apple-icon.png') });
  await p.setViewportSize({ width: 1024, height: 1024 });
  await p.setContent(`<body style="margin:0;background:transparent"><img src="${crest}" width="1024" height="1024" style="display:block">`);
  await p.screenshot({ path: dir + 'wise-sfl-crest-1024.png', omitBackground: true });
  await b.close();
})();
