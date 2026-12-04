// Opens the game once and reports canvas size, page colours and fonts, plus a screenshot.
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.GAME_URL || 'https://lukeda.me/rpg/';
const q = process.argv[2] || 'autostart&kit';
const out = process.argv[3] || 'probe';
fs.mkdirSync('capture/shots', { recursive: true });

const browser = await chromium.launch({ headless: false, args: ['--use-gl=angle', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
const t0 = Date.now();
await page.goto(BASE + '?' + q);
await page.waitForFunction(() => document.getElementById('loading')?.hidden, null, { timeout: 120000 });
console.log('loaded in', Date.now() - t0, 'ms');
await page.waitForTimeout(Number(process.env.WAIT || 3000));
const info = await page.evaluate(() => {
  const c = document.getElementById('canvas');
  const cs = (el) => { const s = getComputedStyle(el); return { color: s.color, bg: s.backgroundColor, font: s.font }; };
  return { w: c.width, h: c.height, cw: c.clientWidth, ch: c.clientHeight, body: cs(document.body), status: cs(document.getElementById('status')), fill: getComputedStyle(document.getElementById('fill')).backgroundColor, fonts: [...document.fonts].map((f) => f.family) };
});
console.log(JSON.stringify(info, null, 1));
await page.screenshot({ path: `capture/shots/${out}.png` });
await browser.close();
