// Tries a shot before recording it: plays a key script and saves a timed contact sheet (every 250 ms).
//   node capture/plan.mjs <name> '<query>' '<steps json>'
// steps: [["wait", ms], ["hold", ["KeyW","KeyD"], ms], ["tap", "KeyR"]]
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.GAME_URL || 'http://127.0.0.1:8377/';
const [name, q, stepsJson] = process.argv.slice(2);
const steps = JSON.parse(stepsJson);
const dir = `capture/frames/plan/${name}`;
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ headless: false, args: ['--use-gl=angle', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(BASE + '?' + q);
await page.waitForFunction(() => document.getElementById('loading')?.hidden, null, { timeout: 120000 });
await page.waitForTimeout(1500);
const t0 = Date.now();
let n = 0, stop = false;
const snap = (async () => {
  while (!stop) {
    const t = ((Date.now() - t0) / 1000).toFixed(2);
    await page.screenshot({ path: `${dir}/${String(n++).padStart(3, '0')}_${t}.jpg`, type: 'jpeg', quality: 60, scale: 'css' }).catch(() => {});
    await page.waitForTimeout(150);
  }
})();
for (const [kind, a, b] of steps) {
  if (kind === 'wait') await page.waitForTimeout(a);
  if (kind === 'tap') { await page.keyboard.press(a); await page.waitForTimeout(120); }
  if (kind === 'hold') { for (const k of a) await page.keyboard.down(k); await page.waitForTimeout(b); for (const k of [...a].reverse()) await page.keyboard.up(k); }
}
await page.waitForTimeout(400);
stop = true;
await snap;
await browser.close();
console.log(dir, n, 'frames');
