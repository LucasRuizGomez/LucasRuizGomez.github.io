// Opens the live game as a phone (touch, small viewport, high DPR) and records what happens.
import { chromium, devices } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.GAME_URL || 'https://lukeda.me/rpg/';
fs.mkdirSync('capture/mobile', { recursive: true });
const browser = await chromium.launch({ headless: false, args: ['--use-gl=angle', '--enable-gpu'] });

for (const [name, opts] of [
  ['portrait', { ...devices['iPhone 13'] }],
  ['landscape', { ...devices['iPhone 13 landscape'] }],
]) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const t0 = Date.now();
  await page.goto(BASE);
  const ok = await page.waitForFunction(() => document.getElementById('loading')?.hidden, null, { timeout: 60000 }).then(() => true, () => false);
  console.log(name, 'loaded:', ok, Date.now() - t0, 'ms');
  await page.waitForTimeout(2500);
  const info = await page.evaluate(() => {
    const c = document.getElementById('canvas');
    return { viewport: [innerWidth, innerHeight], dpr: devicePixelRatio, canvas: [c.width, c.height], css: [c.clientWidth, c.clientHeight] };
  });
  console.log(name, JSON.stringify(info));
  await page.screenshot({ path: `capture/mobile/${name}-1-title.png` });
  // tap "New game" (title menu, left side) the way a phone user would
  const vw = info.viewport[0], vh = info.viewport[1];
  const box = { x: vw * 0.12, y: vh * 0.55 };
  await page.touchscreen.tap(box.x, box.y);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `capture/mobile/${name}-2-after-tap.png` });
  // tap Enter-equivalent again, then try to "move" by tapping/dragging on the right of the screen
  await page.touchscreen.tap(box.x, box.y);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `capture/mobile/${name}-3-after-tap2.png` });
  // a drag gesture (what a virtual stick would need)
  const cdp = await ctx.newCDPSession(page);
  const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await tp('touchStart', vw * 0.2, vh * 0.7);
  for (let i = 1; i <= 15; i++) { await tp('touchMove', vw * 0.2 + i * 4, vh * 0.7); await page.waitForTimeout(60); }
  await page.waitForTimeout(800);
  await tp('touchEnd');
  await page.screenshot({ path: `capture/mobile/${name}-4-after-drag.png` });
  console.log(name, 'errors:', errors.slice(0, 5));
  await ctx.close();
}
await browser.close();
