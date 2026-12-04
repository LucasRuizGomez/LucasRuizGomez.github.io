# Hollow Crypt promo video

A 45 s promo for [lukeda.me/rpg](https://lukeda.me/rpg/), built in [Remotion](https://remotion.dev).
Output: `../out/hollow-crypt-promo-16x9.mp4` (1920×1080) and `../out/hollow-crypt-promo-1x1.mp4` (1080×1080).

```bash
npm install
npx playwright install chromium
node capture/record.mjs          # record real gameplay into ../footage (headed Chromium, GPU on)
scripts/prep-footage.sh          # ../footage/*.webm -> public/footage/*.mp4 (30 fps, H.264)
python scripts/make-audio.py     # music bed and synthesized SFX -> public/audio
npx remotion studio src/index.ts # preview and tweak
scripts/render.sh                # render both cuts, +faststart, print an ffprobe report
```

The scripts use the full ffmpeg from `pip install imageio-ffmpeg` (Remotion's bundled one lacks most filters).

## Where things are

| File | What it is |
|---|---|
| `src/theme.ts` | Scene timings (frames at 30 fps, 120 BPM, 15 frames a beat), colours, fonts |
| `src/layout.ts` | Positions and sizes for 16:9 and square |
| `src/scenes/Scene1Hook.tsx` … `Scene7Close.tsx` | One component per scene, with its own sound effects |
| `src/scenes/Scene5Montage.tsx` | `BEATS`: the labels, captions and which clip and second each cut uses |
| `src/components/` | Hero browser window, text animation, cursor, footage player, SFX helper |
| `capture/record.mjs` | The shot list: URL switches and key presses for each recorded clip |

Copy that is likely to be changed is in props with defaults: `Scene1Hook` (`line1`, `line2`),
`Scene6Share` (`line`), `Scene7Close` (`url`, `note`).

## Assets

- Gameplay: recorded from the live game with its debug switches (`?autostart&kit&map=cellar…`, see `rpg/README.md`).
- Title font: Pirata One from `rpg/assets/fonts` (SIL OFL). Text font: Inter (Google Fonts, OFL).
- Sounds: `coin.wav`, `item_coins_01.ogg`, `item_gem_04.ogg`, `interface1.wav` are the game's own CC0 effects.
  The music bed, whoosh, click, tick, pop and ding are synthesized by `scripts/make-audio.py`.
