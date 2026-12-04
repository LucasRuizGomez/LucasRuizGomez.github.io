import { loadFont } from '@remotion/google-fonts/Inter';
import { staticFile } from 'remotion';

export const FPS = 30;
export const BEAT = 15; // 120 BPM: one beat is 15 frames. Every cut sits on a multiple of this.

// Scene boundaries in frames (30 fps). Total 1350 = 45 s.
export const SCENES = {
  hook: { from: 0, durationInFrames: 90 },        // 0-3 s
  painful: { from: 90, durationInFrames: 150 },   // 3-8 s
  intro: { from: 240, durationInFrames: 120 },    // 8-12 s
  loading: { from: 360, durationInFrames: 90 },   // 12-15 s
  montage: { from: 450, durationInFrames: 600 },  // 15-35 s
  share: { from: 1050, durationInFrames: 150 },   // 35-40 s
  close: { from: 1200, durationInFrames: 150 },   // 40-45 s
} as const;
export const TOTAL_FRAMES = 1350;

// Colours pulled from the running game (rpg/web/shell.html, computed styles):
// page #0b0a10, loading bar #f2d27a, loading text #a9a1bf, bar track #241f33.
// The game's gold is too pale for text on white (1.4:1), so the accent is the same hue, deepened.
export const C = {
  ink: '#111111',
  sub: '#6B6B70',
  faint: '#A6A6AB',
  bgTop: '#FFFFFF',
  bgBottom: '#F5F5F5',
  bezel: '#E4E4E7',
  chrome: '#FAFAFA',
  urlField: '#F0F0F2',
  accent: '#B07D12',      // game gold #f2d27a, darkened for contrast on white (3.6:1, large text)
  gameGold: '#F2D27A',
  gameBg: '#0B0A10',
  gameText: '#A9A1BF',
  gameTrack: '#241F33',
};

const inter = loadFont('normal', { weights: ['500', '600', '800', '900'], subsets: ['latin'] });
export const SANS = inter.fontFamily;

// The game's own title font (rpg/assets/fonts, SIL OFL).
export const DISPLAY = 'Pirata One';
export const displayFontFace = `@font-face { font-family: 'Pirata One'; src: url('${staticFile('fonts/PirataOne-Regular.ttf')}') format('truetype'); }`;

export const clip = (name: string) => staticFile(`footage/${name}.mp4`);
export const sfx = (name: string) => staticFile(`audio/${name}`);
