// Records real gameplay clips of Hollow Crypt into ../footage/*.webm.
// Gameplay is captured straight from the game's canvas (canvas.captureStream + MediaRecorder),
// so the clips are full 1920x1080 at a high bitrate. The loading clip is a page video,
// because the loading screen is HTML laid over the canvas.
//
//   node capture/record.mjs            # every shot
//   node capture/record.mjs town loot  # some shots
//
// The phone shot plays the touch controls in a landscape phone (emulated, real multi-touch events) and writes
// where each finger was to src/phoneTouches.json, so Scene 6 can draw the fingertips over the clip.
// Until the touch version is deployed, point it at a local build: GAME_URL=http://127.0.0.1:8377/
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
// A key script, as tried out first with capture/plan.mjs: [["wait", ms], ["hold", [keys], ms], ["tap", key]]
async function steps(page, list) {
  for (const [kind, a, b] of list) {
    if (kind === 'wait') await wait(page, a);
    if (kind === 'tap') await tap(page, a, 120);
    if (kind === 'hold') await hold(page, a, b);
  }
}
const swings = (n, gap = 250) => Array.from({ length: n }, () => [['tap', 'Space'], ['wait', gap]]).flat();
// Swing the sword towards a screen point (the hero aims at the mouse).
async function swingAt(page, x, y, times = 1) {
  await page.mouse.move(x, y);
  for (let i = 0; i < times; i++) { await page.keyboard.down('Space'); await wait(page, 90); await page.keyboard.up('Space'); await wait(page, 260); }
}
async function swingAround(page, ms) {
  const t0 = Date.now(); let a = 0;
  while (Date.now() - t0 < ms) { await swingAt(page, CX + Math.cos(a) * 160, CY + Math.sin(a) * 120); a += Math.PI / 3; }
}

// Phone: 844x390 CSS (a current iPhone held sideways), backed at 2x like the game does on phones
const PHONE = { w: 844, h: 390 };
const phoneTouches = [];   // {t: ms since recording began, id, x, y (0..1 of the screen)} or {t, id, up: true}
let recStart = 0;
async function finger(cdp, type, pts) {
  const t = Date.now() - recStart;
  for (const [x, y, id] of pts) phoneTouches.push({ t, id, x: x / PHONE.w, y: y / PHONE.h });
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
}
function fingerUp(id) { phoneTouches.push({ t: Date.now() - recStart, id, up: true }); }

const SHOTS = {
  phone: {
    context: { viewport: { width: PHONE.w, height: PHONE.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    query: 'autostart&kit&hour=10&spawn=hare,boar&mute',
    async run(page) {
      const cdp = await page.context().newCDPSession(page);
      const ATK = [784, 330];   // the attack button (touch.cpp: 14 px from the edges, radius 42)
      let stick = [130, 285];
      await wait(page, 300);
      await finger(cdp, 'touchStart', [[...stick, 1]]);
      // push the stick right and a little down, walk
      for (let i = 1; i <= 6; i++) { stick = [130 + i * 8, 285 + i * 2]; await finger(cdp, 'touchMove', [[...stick, 1]]); await wait(page, 30); }
      await wait(page, 900);
      // right thumb: attack twice while walking
      for (let k = 0; k < 2; k++) {
        await finger(cdp, 'touchStart', [[...stick, 1], [...ATK, 2]]); await wait(page, 140);
        await finger(cdp, 'touchMove', [[...stick, 1]]); fingerUp(2); await wait(page, 380);
      }
      // swing the stick up and around
      for (let i = 1; i <= 8; i++) { stick = [178 - i * 5, 297 - i * 7]; await finger(cdp, 'touchMove', [[...stick, 1]]); await wait(page, 40); }
      await wait(page, 1300);
      for (let i = 1; i <= 6; i++) { stick = [138 - i * 7, 241 + i * 4]; await finger(cdp, 'touchMove', [[...stick, 1]]); await wait(page, 40); }
      await wait(page, 1200);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); fingerUp(1);
      await wait(page, 600);
      fs.writeFileSync('src/phoneTouches.json', JSON.stringify({ w: PHONE.w, h: PHONE.h, touches: phoneTouches }));
    },
  },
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
  // Into the Old Cellar: up into the cave mouth, the fade, then off into the first room (let go of up first, as a
  // player would: a key held through a doorway stops short of the way back out)
  dungeon_enter: {
    query: 'autostart&kit&hour=11&tp=entrance:cellar&mute',
    async run(page) { await steps(page, [['wait', 400], ['hold', ['KeyW'], 1300], ['wait', 150], ['hold', ['KeyS', 'KeyD'], 900], ['hold', ['KeyD'], 900], ['wait', 300]]); },
  },
  // A house: up to the inn's door, inside, and on toward the innkeeper (her "Talk" prompt comes up)
  town_door: {
    query: 'autostart&kit&hour=10&tp=door:gh_inn&mute',
    async run(page) { await steps(page, [['wait', 400], ['hold', ['KeyW'], 1500], ['wait', 1500]]); },
  },
  dungeon: {
    query: 'autostart&kit&map=cellar&mute',
    async run(page) { await wait(page, 600); await hold(page, ['KeyW'], 1500); await hold(page, ['KeyD'], 1500); await hold(page, ['KeyS'], 1200); await hold(page, ['KeyD'], 1500); },
  },
  // A fight in the middle of the cellar's first room: walk down into it with the pack on your heels, swing, roll
  // aside, two crossbow bolts, more swings, roll back, finish them (pickups land at the end)
  combat: {
    query: 'autostart&kit&map=cellar&spawn=stumpling,bandit,stumpling,wolf&mute',
    async run(page) {
      await steps(page, [['wait', 200], ['hold', ['KeyS'], 900], ...swings(3), ['hold', ['ShiftLeft', 'KeyD'], 250], ['wait', 250],
        ['tap', 'KeyK'], ['wait', 350], ['tap', 'KeyK'], ['wait', 350], ...swings(4), ['hold', ['ShiftLeft', 'KeyA'], 250], ['wait', 200], ...swings(4), ['wait', 1500]]);
    },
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
  // Whistle up the boar, then ride south-east and east across open fields, stopping before the stone gate
  mount: {
    query: 'autostart&kit&hour=9&tp=60,150&mute',
    async run(page) { await steps(page, [['wait', 400], ['tap', 'KeyR'], ['wait', 900], ['hold', ['KeyS', 'KeyD'], 1300], ['hold', ['KeyD'], 1900], ['wait', 600]]); },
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
    ...(shot.context ?? { viewport: { width: W, height: H }, deviceScaleFactor: 1 }),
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
    recStart = Date.now();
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
