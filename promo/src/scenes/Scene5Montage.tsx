import React from 'react';
import { AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FloorShadow } from '../components/Background';
import { BrowserWindow } from '../components/BrowserWindow';
import { Footage } from '../components/Footage';
import { Sfx } from '../components/Sfx';
import { screenH, useLayout } from '../layout';
import { C, SANS } from '../theme';
import { URL_TEXT } from './Scene3Intro';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

type Shot = {
  name: string;
  /** seconds into the recorded clip */
  from: number;
  frames: number;
  /** zoom keyframes [frame within the shot, zoom] and the point that stays put */
  zoom?: [number, number][];
  focus?: [number, number];
};
type Beat = { label: string; sub: string; shots: Shot[] };

// 20 s of real gameplay. Every shot length is a multiple of a beat (15 frames).
// The facts in the captions come from rpg/README.md.
export const BEATS: Beat[] = [
  { label: 'Towns', sub: '39 buildings to walk into', shots: [
    { name: 'town', from: 0.3, frames: 60 },
    // up to the inn's door and inside, on toward the innkeeper
    { name: 'town_door', from: 0.2, frames: 60 },
  ] },
  { label: 'Dungeons', sub: 'Twelve, each with a boss', shots: [
    // into the cave mouth, the fade, The Old Cellar, off into the first room
    { name: 'dungeon_enter', from: 0.3, frames: 75 },
    // the fight in the middle of the room: swings, a roll aside, crossbow bolts
    { name: 'combat', from: 2.3, frames: 60, zoom: [[0, 1.12], [60, 1.25]], focus: [1350, 480] },
  ] },
  { label: 'Quests', sub: '57 of them', shots: [
    { name: 'quests', from: 0.5, frames: 75, zoom: [[0, 1.0], [75, 1.22]], focus: [1180, 470] },
  ] },
  { label: 'Mounts', sub: 'Ride a boar. Fly a roc.', shots: [
    { name: 'mount', from: 1.6, frames: 60 },
    { name: 'fly', from: 4.5, frames: 60 },
  ] },
  { label: 'Loot', sub: 'Legendary gear drops', shots: [
    // the last of the pack falls at 5.3-5.5 s; pickups land at 5.63 s (+2 Gold), 5.83 s (+1 Living Bark), 5.97 s (+2 Wood)
    { name: 'combat', from: 4.6, frames: 75, zoom: [[0, 1.0], [24, 1.0], [34, 1.3], [64, 1.35], [74, 1.45]], focus: [1150, 700] },
    // the game's own legendary item banner
    { name: 'legendary', from: 0.0, frames: 75, zoom: [[0, 1.0], [3, 1.0], [16, 2.1], [62, 2.2], [75, 2.0]], focus: [952, 95] },
  ] },
];

const beatStarts = BEATS.reduce<number[]>((acc, b, i) => [...acc, (acc[i] ?? 0) + b.shots.reduce((s, x) => s + x.frames, 0)], [0]);
export const MONTAGE_FRAMES = beatStarts[beatStarts.length - 1]; // 600

// The loot moments, in frames from the start of the montage
const LOOT_START = beatStarts[4];
const DINGS = [LOOT_START + 31, LOOT_START + 37, LOOT_START + 41];
const LEGENDARY = LOOT_START + 75 + 3;

const zoomAt = (shot: Shot, f: number) => {
  if (!shot.zoom) return 1;
  const xs = shot.zoom.map((k) => k[0]);
  const ys = shot.zoom.map((k) => k[1]);
  return interpolate(f, xs, ys, { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
};

/** One shot, inside its own Sequence so the video and the zoom run on the shot's own frames. */
const ShotView: React.FC<{ shot: Shot }> = ({ shot }) => {
  const f = useCurrentFrame();
  return <Footage name={shot.name} from={shot.from} zoom={zoomAt(shot, f)} focusX={shot.focus?.[0]} focusY={shot.focus?.[1]} />;
};

const SHOTS = BEATS.flatMap((b) => b.shots).reduce<{ shot: Shot; start: number }[]>((acc, shot) => {
  const prev = acc[acc.length - 1];
  return [...acc, { shot, start: prev ? prev.start + prev.shot.frames : 0 }];
}, []);

/**
 * 15-35 s. The core: quick cuts of real gameplay inside the hero screen, a one-word label
 * sliding in beside it. The camera pushes slowly into the screen. Loot is the big beat:
 * zoom into the pickups, a ding, then the legendary banner with a bigger ding.
 */
export const Scene5Montage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = useLayout();
  const h = screenH(L.screenW, L.barH);

  const move = spring({ frame, fps, config: { damping: 22, stiffness: 120 } });
  const x = interpolate(move, [0, 1], [L.homeX, L.montageX]);
  const y = interpolate(move, [0, 1], [L.homeY, L.montageY]);
  // slow push into the screen, plus a small pop at each loot ding
  const pop = [...DINGS, LEGENDARY].reduce((acc, at, i) => {
    const s = frame - at;
    if (s < 0) return acc;
    const strength = i === 3 ? 0.05 : 0.025;
    return acc + strength * Math.exp(-s / 6) * Math.cos(s / 2.2);
  }, 0);
  const push = interpolate(frame, [0, MONTAGE_FRAMES], [1.0, L.square ? 1.04 : 1.07]) + pop;

  const glow = interpolate(frame, [LEGENDARY - 2, LEGENDARY + 4, LEGENDARY + 60], [0, 1, 0.25], clamp);

  return (
    <AbsoluteFill>
      <FloorShadow x={x} y={y + (h / 2) * push + 44} w={L.screenW * 0.95 * push} />
      {/* warm glow behind the screen for the legendary drop: the one moment colour leaks out */}
      <div style={{ position: 'absolute', left: x - L.screenW * 0.7, top: y - h * 0.8, width: L.screenW * 1.4, height: h * 1.6, borderRadius: '50%', background: `radial-gradient(closest-side, ${C.gameGold}66, ${C.gameGold}00)`, opacity: glow, filter: 'blur(20px)' }} />
      <BrowserWindow x={x} y={y} width={L.screenW} barH={L.barH} url={URL_TEXT} scale={push}>
        {SHOTS.map(({ shot, start }) => (
          <Sequence key={`${shot.name}-${start}`} from={start} durationInFrames={shot.frames} layout="none">
            <ShotView shot={shot} />
          </Sequence>
        ))}
      </BrowserWindow>

      {BEATS.map((b, i) => (
        <Sequence key={b.label} from={beatStarts[i]} durationInFrames={beatStarts[i + 1] - beatStarts[i]} layout="none">
          <Label beat={b} index={i} loot={i === BEATS.length - 1} lootDings={[...DINGS, LEGENDARY].map((d) => d - beatStarts[i])} />
          <Sfx at={0} src={i === 0 ? 'whoosh.wav' : 'pop.wav'} volume={i === 0 ? 0.4 : 0.4} />
        </Sequence>
      ))}

      {/* loot sounds: the game's own coin and gem sounds plus a bell */}
      <Sfx at={DINGS[0]} src="coin.wav" volume={0.55} />
      <Sfx at={DINGS[1]} src="item_coins_01.ogg" volume={0.6} />
      <Sfx at={DINGS[2]} src="ding.wav" volume={0.32} />
      <Sfx at={LEGENDARY} src="ding.wav" volume={0.6} frames={60} />
      <Sfx at={LEGENDARY} src="item_gem_04.ogg" volume={0.9} />
      <Sfx at={LEGENDARY - 4} src="whoosh.wav" volume={0.25} />
    </AbsoluteFill>
  );
};

/** One-word label beside (16:9) or under (square) the screen. */
const Label: React.FC<{ beat: Beat; index: number; loot: boolean; lootDings: number[] }> = ({ beat, index, loot, lootDings }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const L = useLayout();
  const s = spring({ frame, fps, config: { damping: 18, stiffness: 200, mass: 0.7 } });
  const subIn = spring({ frame: frame - 5, fps, config: { damping: 18, stiffness: 200, mass: 0.7 } });
  const end = durationInFrames;
  // leave quickly just before the next label (not after the last one, the screen pulls back)
  const out = index === BEATS.length - 1 ? 0 : interpolate(frame, [end - 6, end], [0, 1], clamp);
  const lootPop = loot ? lootDings.reduce((acc, at) => (frame >= at ? acc + 0.09 * Math.exp(-(frame - at) / 5) : acc), 0) : 0;
  const dx = L.square ? 0 : (1 - s) * 90;
  const dy = L.square ? (1 - s) * 40 : 0;
  const align = L.square ? 'center' : 'flex-start';
  const left = L.square ? 0 : L.labelX - 230;
  return (
    <div
      style={{
        position: 'absolute', left, top: L.labelY - L.label * 0.85, width: L.square ? L.W : 540,
        display: 'flex', flexDirection: 'column', alignItems: align, fontFamily: SANS,
        opacity: interpolate(s, [0, 0.5], [0, 1], clamp) * (1 - out),
        transform: `translate(${dx - out * 40}px, ${dy}px)`,
        filter: s < 0.98 || out > 0 ? `blur(${(1 - s) * 14 + out * 10}px)` : undefined,
      }}
    >
      <div style={{ fontSize: L.small * 0.72, fontWeight: 700, color: C.accent, letterSpacing: '0.08em', fontVariantNumeric: 'tabular-nums', marginBottom: 4 }}>
        {String(index + 1).padStart(2, '0')} / {String(BEATS.length).padStart(2, '0')}
      </div>
      <div style={{ fontSize: L.label, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, color: loot ? C.accent : C.ink, transform: `scale(${1 + lootPop})`, transformOrigin: L.square ? '50% 60%' : '0% 60%' }}>
        {beat.label}
      </div>
      <div style={{ fontSize: L.small, fontWeight: 600, color: C.sub, marginTop: 14, opacity: subIn, transform: `translateY(${(1 - subIn) * 12}px)`, letterSpacing: '-0.01em' }}>
        {beat.sub}
      </div>
    </div>
  );
};
