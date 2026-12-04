// Records real gameplay clips of Hollow Crypt into ../footage/*.webm.
// Gameplay is captured straight from the game's canvas (canvas.captureStream + MediaRecorder),
// so the clips are full 1920x1080 at a high bitrate. The loading clip is a page video,
// because the loading screen is HTML laid over the canvas.
//
//   node capture/record.mjs            # every shot
//   node capture/record.mjs town loot  # some shots
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.GAME_URL || 'https://lukeda.me/rpg/';
const OUT = path.resolve('../footage');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync('capture/shots', { recursive: true });

const ARGS = ['--use-gl=angle', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'];
const W = 1920, H = 1080, CX = W / 2, CY = H / 2;
const wait = (page, ms) => page.waitForTimeout(ms);
async function hold(page, keys, ms) {
  for (const k of keys) await page.keyboard.down(k);
  await wait(page, ms);
  for (const k of [...keys].reverse()) await page.keyboard.up(k);
}
async function tap(page, key, after = 150) { await page.keyboard.press(key); await wait(page, after); }
// Swing the sword towards a screen point (the hero aims at the mouse).
async function swingAt(page, x, y, times = 1) {
  await page.mouse.move(x, y);
  for (let i = 0; i < times; i++) { await page.keyboard.down('Space'); await wait(page, 90); await page.keyboard.up('Space'); await wait(page, 260); }
}
async function swingAround(page, ms) {
  const t0 = Date.now(); let a = 0;
  while (Date.now() - t0 < ms) { await swingAt(page, CX + Math.cos(a) * 160, CY + Math.sin(a) * 120); a += Math.PI / 3; }
}

const SHOTS = {
  // Title menu with the real loading screen before it (page video, not canvas).
  loading: { pageVideo: true, query: '', async run(page) { await wait(page, 7000); } },
  title: { query: '', async run(page) { await page.mouse.move(CX, CY + 200); await wait(page, 6000); } },
  town: {
    query: 'autostart&kit&hour=10&mute',
    async run(page) {
      await wait(page, 800);
      await hold(page, ['KeyS'], 1300); await hold(page, ['KeyD'], 1500); await hold(page, ['KeyW', 'KeyD'], 900);
      await hold(page, ['KeyW'], 1600); await hold(page, ['KeyA'], 1800); await hold(page, ['KeyW', 'KeyA'], 900);
    },
  },
  dungeon_enter: {
    query: 'autostart&kit&hour=11&tp=entrance:cellar&mute',
    async run(page) { await wait(page, 700); await hold(page, ['KeyW'], 2600); await wait(page, 3500); await hold(page, ['KeyW'], 1500); await hold(page, ['KeyD'], 1200); },
  },
  dungeon: {
    query: 'autostart&kit&map=cellar&mute',
    async run(page) { await wait(page, 600); await hold(page, ['KeyW'], 1500); await hold(page, ['KeyD'], 1500); await hold(page, ['KeyS'], 1200); await hold(page, ['KeyD'], 1500); },
  },
  combat: {
    query: 'autostart&kit&map=cellar&spawn=stumpling,bandit,stumpling,wolf&mute',
    async run(page) { await wait(page, 500); await swingAround(page, 6500); await hold(page, ['ShiftLeft', 'KeyD'], 400); await swingAround(page, 3000); },
  },
  loot: {
    query: 'autostart&kit&hour=12&spawn=hare,boar,fox,boar,hare&mute',
    async run(page) {
      await wait(page, 400); await swingAround(page, 5000);
      // walk over whatever fell
      await hold(page, ['KeyD'], 700); await hold(page, ['KeyS'], 700); await hold(page, ['KeyA'], 1300); await hold(page, ['KeyW'], 1300); await hold(page, ['KeyD'], 700);
      await tap(page, 'KeyI', 2500);
    },
  },
  // The kit's legendary sword is announced right as the game starts: record from the first frame.
  legendary: {
    settle: 0,
    query: 'autostart&kit&hour=12&tp=52,150&mute',
    async run(page) { await wait(page, 4500); },
  },
  chest: {
    query: 'autostart&kit&map=cellar&mute',
    async run(page) {
      await wait(page, 600);
      await page.screenshot({ path: 'capture/shots/chest-start.png' });
      await hold(page, ['KeyA'], 260); await hold(page, ['KeyW'], 120);
      await page.screenshot({ path: 'capture/shots/chest-near.png' });
      for (let i = 0; i < 3; i++) await tap(page, 'KeyE', 500);
      await page.screenshot({ path: 'capture/shots/chest-open.png' });
      await wait(page, 1500);
      await page.screenshot({ path: 'capture/shots/chest-after.png' });
      await hold(page, ['KeyS'], 300); await hold(page, ['KeyA'], 300); await wait(page, 1500);
      await page.screenshot({ path: 'capture/shots/chest-end.png' });
    },
  },
  mount: {
    query: 'autostart&kit&hour=9&tp=60,150&mute',
    async run(page) { await wait(page, 500); await tap(page, 'KeyR', 900); await hold(page, ['KeyD'], 2500); await hold(page, ['KeyS', 'KeyD'], 1500); await hold(page, ['KeyD'], 2000); },
  },
  fly: {
    query: 'autostart&kit&fly&hour=17&mute',
    async run(page) { await wait(page, 500); await hold(page, ['KeyD', 'KeyW'], 2500); await hold(page, ['KeyD'], 3000); await hold(page, ['KeyW'], 2000); },
  },
  quests: {
    query: 'autostart&kit&accept=first_blade,camp_stew,cellar_trouble,thin_herd&screen=quests&mute',
    async run(page) { await wait(page, 1200); await page.mouse.move(CX - 300, CY - 100); await tap(page, 'ArrowDown', 1200); await tap(page, 'ArrowDown', 1200); await wait(page, 2500); },
  },
};

async function recordShot(browser, name) {
  const shot = SHOTS[name];
  const ctx = await browser.newContext({
    viewport: { width: W, height: H }, deviceScaleFactor: 1,
    ...(shot.pageVideo ? { recordVideo: { dir: 'capture/tmp', size: { width: W, height: H } } } : {}),
  });
  const page = await ctx.newPage();
  await page.goto(BASE + (shot.query ? '?' + shot.query : ''));
  if (!shot.pageVideo) {
    await page.waitForFunction(() => document.getElementById('loading')?.hidden, null, { timeout: 120000 });
    await wait(page, shot.settle ?? 1500); // let the first frames and any fade settle
    await page.evaluate(() => {
      const stream = document.getElementById('canvas').captureStream(30);
      const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 20_000_000 });
      window.__chunks = []; rec.ondataavailable = (e) => e.data.size && window.__chunks.push(e.data);
      window.__rec = rec; rec.start(250);
    });
  }
  const shotsEvery = setInterval(() => page.screenshot({ path: `capture/shots/${name}-${Date.now() % 100000}.png` }).catch(() => {}), 2500);
  await shot.run(page);
  clearInterval(shotsEvery);
  if (shot.pageVideo) {
    const video = page.video();
    await ctx.close();
    fs.copyFileSync(await video.path(), path.join(OUT, `${name}.webm`));
  } else {
    const b64 = await page.evaluate(() => new Promise((res) => {
      window.__rec.onstop = async () => {
        const buf = await new Blob(window.__chunks, { type: 'video/webm' }).arrayBuffer();
        let s = ''; const u = new Uint8Array(buf);
        for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
        res(btoa(s));
      };
      window.__rec.stop();
    }));
    fs.writeFileSync(path.join(OUT, `${name}.webm`), Buffer.from(b64, 'base64'));
    await ctx.close();
  }
  console.log('recorded', name);
}

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS);
const browser = await chromium.launch({ headless: false, args: ARGS });
for (const n of names) {
  try { await recordShot(browser, n); } catch (e) { console.log('FAILED', n, e.message); }
}
await browser.close();
