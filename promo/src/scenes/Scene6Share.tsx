import React from 'react';
import { AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FloorShadow } from '../components/Background';
import { BrowserWindow } from '../components/BrowserWindow';
import { Footage } from '../components/Footage';
import { Sfx } from '../components/Sfx';
import { TextLine } from '../components/TextLine';
import { screenH, useLayout } from '../layout';
import { C, SANS } from '../theme';
import { URL_TEXT } from './Scene3Intro';
import phoneTouches from '../phoneTouches.json';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Link flights (frames within the scene): desktop -> laptop, then desktop -> friend's phone
const FLIGHT_1 = [34, 60] as const;
const FLIGHT_2 = [66, 92] as const;

// The phone plays the real touch build (capture/record.mjs "phone": 844x390 CSS, held sideways). Its clip starts
// PHONE_FROM seconds in at scene frame PHONE_AT, just before the link lands, and ends before the hero walks indoors.
const PHONE_AT = 88;
const PHONE_FROM = 1.1;
type Touch = { t: number; id: number; x?: number; y?: number; up?: boolean };

/** Fingertips over the phone's screen, from the touches logged while the clip was recorded. */
const Fingertips: React.FC<{ w: number; h: number }> = ({ w, h }) => {
  const frame = useCurrentFrame();   // within the phone's Sequence
  const now = (PHONE_FROM + frame / 30) * 1000;
  const last = new Map<number, Touch>();
  for (const t of phoneTouches.touches as Touch[]) if (t.t <= now) last.set(t.id, t);
  const r = h * 0.11;
  return (
    <>
      {[...last.values()].filter((t) => !t.up).map((t) => (
        <div
          key={t.id}
          style={{
            position: 'absolute', left: (t.x ?? 0) * w - r, top: (t.y ?? 0) * h - r, width: r * 2, height: r * 2, borderRadius: '50%',
            background: 'rgba(255,255,255,0.32)', border: `${Math.max(1.5, r * 0.08)}px solid rgba(255,255,255,0.75)`,
            boxShadow: '0 2px 10px rgba(0,0,0,0.25)',
          }}
        />
      ))}
    </>
  );
};

/**
 * 35-40 s. The screen pulls back and becomes a desktop; a laptop and a friend's phone (held sideways,
 * playing the real touch controls) appear around it. A "link" chip flies from the desktop to each, and they light up
 * with the game. Text: "Send a link. ..." (the game is single-player, so the default
 * line does not promise playing together).
 */
export const Scene6Share: React.FC<{ line?: string }> = ({ line = 'Send a *link.* They’re *in.*' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = useLayout();
  const sq = L.square;
  const h = screenH(L.screenW, L.barH);

  // hero: from the montage end state to a smaller "desktop" in the middle
  const back = spring({ frame, fps, config: { damping: 22, stiffness: 95 } });
  const endScale = sq ? 0.44 : 0.56;
  const startScale = sq ? 1.04 : 1.07;
  const deskX = L.W / 2;
  const deskY = sq ? 520 : 520;
  const x = interpolate(back, [0, 1], [L.montageX, deskX]);
  const y = interpolate(back, [0, 1], [L.montageY, deskY]);
  const scale = interpolate(back, [0, 1], [startScale, endScale]);
  const deskW = L.screenW * endScale;
  const deskH = h * endScale;

  // devices
  const laptopIn = spring({ frame: frame - 12, fps, config: { damping: 18, stiffness: 150 } });
  const phoneIn = spring({ frame: frame - 18, fps, config: { damping: 18, stiffness: 150 } });
  const standIn = spring({ frame: frame - 10, fps, config: { damping: 20, stiffness: 150 } });
  const lapW = sq ? 290 : 500;
  const lapH = (lapW * 10) / 16;
  const lapX = sq ? 160 : 350;
  const lapY = sq ? 560 : 560;
  // the phone, held sideways the way the game asks for: a screen the clip's own shape in a thin bezel
  const phW = sq ? 300 : 480;
  const bezelSide = phW * 0.045, bezelTop = phW * 0.03;
  const scrW = phW - bezelSide * 2;
  const scrH = scrW * (phoneTouches.h / phoneTouches.w);
  const phH = scrH + bezelTop * 2;
  const phX = sq ? L.W - 168 : L.W - 320;
  const phY = sq ? 545 : 535;
  const lit1 = interpolate(frame, [FLIGHT_1[1] - 2, FLIGHT_1[1] + 8], [0, 1], clamp);
  const lit2 = interpolate(frame, [FLIGHT_2[1] - 2, FLIGHT_2[1] + 8], [0, 1], clamp);

  const flight = (range: readonly [number, number], tx: number, ty: number) => {
    const t = interpolate(frame, range, [0, 1], { ...clamp, easing: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2) });
    const sx = deskX, sy = deskY - deskH / 2;
    const px = sx + (tx - sx) * t;
    const py = sy + (ty - sy) * t - Math.sin(t * Math.PI) * (sq ? 90 : 110);
    const visible = frame >= range[0] - 4 && frame <= range[1] + 6;
    const s = interpolate(frame, [range[0] - 4, range[0] + 2, range[1], range[1] + 6], [0, 1, 1, 0], clamp);
    return { px, py, visible, s };
  };
  const f1 = flight(FLIGHT_1, lapX, lapY - lapH / 2);
  const f2 = flight(FLIGHT_2, phX, phY - phH / 2);
  const chipSize = sq ? 26 : 30;

  const Chip: React.FC<{ px: number; py: number; s: number }> = ({ px, py, s }) => (
    <div
      style={{
        position: 'absolute', left: px, top: py, transform: `translate(-50%, -50%) scale(${s})`,
        display: 'flex', alignItems: 'center', gap: 10, padding: `${chipSize * 0.45}px ${chipSize * 0.75}px`,
        borderRadius: 999, background: C.ink, color: '#fff', fontFamily: SANS, fontWeight: 700, fontSize: chipSize,
        boxShadow: '0 14px 30px -10px rgba(0,0,0,0.45)', whiteSpace: 'nowrap',
      }}
    >
      <svg width={chipSize} height={chipSize} viewBox="0 0 24 24" fill="none" stroke={C.gameGold} strokeWidth="2.4" strokeLinecap="round">
        <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
        <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
      </svg>
      {URL_TEXT}
    </div>
  );

  const caption = (text: string, cx: number, top: number, o: number) => (
    <div style={{ position: 'absolute', left: cx - 200, width: 400, top, textAlign: 'center', fontFamily: SANS, fontSize: sq ? 26 : 30, fontWeight: 600, color: C.sub, opacity: o }}>{text}</div>
  );

  return (
    <AbsoluteFill>
      <TextLine text={line} at={6} size={sq ? L.mid : L.mid * 1.05} x={0} y={L.textY - (sq ? 10 : 20)} />

      {/* desktop: the hero screen on a stand */}
      <FloorShadow x={x} y={y + (h / 2) * scale + 44 * scale + standIn * 70 * endScale} w={L.screenW * 0.95 * scale} />
      <div style={{ position: 'absolute', left: deskX - 22, top: deskY + deskH / 2 - 4, width: 44, height: 64 * standIn, background: 'linear-gradient(#E9E9EC, #DCDCE0)', opacity: standIn }} />
      <div style={{ position: 'absolute', left: deskX - 95, top: deskY + deskH / 2 + 58 * standIn, width: 190, height: 14, borderRadius: 8, background: '#E3E3E6', opacity: standIn }} />
      <BrowserWindow x={x} y={y} width={L.screenW} barH={L.barH} url={URL_TEXT} scale={scale}>
        <Footage name="fly" from={6.5} />
      </BrowserWindow>
      {caption('Desktop', deskX, deskY + deskH / 2 + 90, standIn)}

      {/* laptop */}
      <div style={{ position: 'absolute', left: lapX - lapW / 2, top: lapY - lapH / 2, width: lapW, height: lapH, transform: `translateY(${(1 - laptopIn) * 60}px) scale(${0.85 + 0.15 * laptopIn})`, opacity: laptopIn }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 14, background: '#FAFAFA', border: `1px solid ${C.bezel}`, boxShadow: '0 30px 50px -20px rgba(0,0,0,0.25)', padding: 10 }}>
          <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 6, overflow: 'hidden', background: '#EDEDF0' }}>
            <div style={{ position: 'absolute', inset: 0, opacity: lit1 }}>
              {/* the boar ride from the moment it starts, done before it reaches the stone gate */}
              <Sequence from={56} layout="none"><Footage name="mount" from={1.4} /></Sequence>
            </div>
          </div>
        </div>
        <div style={{ position: 'absolute', left: -lapW * 0.08, width: lapW * 1.16, top: lapH - 1, height: lapW * 0.045, borderRadius: '0 0 14px 14px', background: 'linear-gradient(#EFEFF2, #DADADE)' }} />
      </div>
      {caption('Laptop', lapX, lapY + lapH / 2 + 46, laptopIn)}

      {/* friend's phone, sideways */}
      <div style={{ position: 'absolute', left: phX - phW / 2, top: phY - phH / 2, width: phW, height: phH, borderRadius: phH * 0.2, background: '#FAFAFA', border: `1px solid ${C.bezel}`, boxShadow: '0 30px 50px -20px rgba(0,0,0,0.25)', padding: `${bezelTop}px ${bezelSide}px`, boxSizing: 'border-box', transform: `translateY(${(1 - phoneIn) * 60}px) scale(${0.85 + 0.15 * phoneIn})`, opacity: phoneIn }}>
        <div style={{ position: 'relative', width: scrW, height: scrH, borderRadius: phH * 0.12, overflow: 'hidden', background: '#EDEDF0' }}>
          <div style={{ position: 'absolute', inset: 0, opacity: lit2 }}>
            <Sequence from={PHONE_AT} layout="none">
              <Footage name="phone" from={PHONE_FROM} />
              <Fingertips w={scrW} h={scrH} />
            </Sequence>
          </div>
        </div>
      </div>
      {caption('A friend’s phone', phX, phY + phH / 2 + 30, phoneIn)}

      {f1.visible && <Chip px={f1.px} py={f1.py} s={f1.s} />}
      {f2.visible && <Chip px={f2.px} py={f2.py} s={f2.s} />}

      <Sfx at={0} src="whoosh.wav" volume={0.4} />
      <Sfx at={6} src="pop.wav" volume={0.35} />
      <Sfx at={FLIGHT_1[0]} src="whoosh.wav" volume={0.35} />
      <Sfx at={FLIGHT_1[1]} src="click.wav" volume={0.7} frames={10} />
      <Sfx at={FLIGHT_2[0]} src="whoosh.wav" volume={0.35} />
      <Sfx at={FLIGHT_2[1]} src="click.wav" volume={0.7} frames={10} />
    </AbsoluteFill>
  );
};
