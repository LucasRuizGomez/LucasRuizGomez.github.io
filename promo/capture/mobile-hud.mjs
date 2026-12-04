// The in-game screen on a phone, portrait and landscape.
import { chromium, devices } from 'playwright';
const browser = await chromium.launch({ headless: false, args: ['--use-gl=angle', '--enable-gpu'] });
for (const [name, dev] of [['portrait', 'iPhone 13'], ['landscape', 'iPhone 13 landscape']]) {
  const ctx = await browser.newContext({ ...devices[dev] });
  const page = await ctx.newPage();
  await page.goto('https://lukeda.me/rpg/?autostart&hour=11&mute');
  await page.waitForFunction(() => document.getElementById('loading')?.hidden, null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.touchscreen.tap(200, 150); // what does a tap on the world do?
  await page.waitForTimeout(800);
  await page.screenshot({ path: `capture/mobile/${name}-5-ingame.png` });
  await ctx.close();
}
await browser.close();
