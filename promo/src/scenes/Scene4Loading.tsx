import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FloorShadow } from '../components/Background';
import { BrowserWindow } from '../components/BrowserWindow';
import { Footage } from '../components/Footage';
import { Sfx } from '../components/Sfx';
import { TextLine } from '../components/TextLine';
import { screenH, useLayout } from '../layout';
import { C, SANS, SCENES } from '../theme';
import { ENTER_PRESS, URL_TEXT } from './Scene3Intro';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// The recorded loading screen fills its bar by ~1.0 s and the title menu is up at ~1.8 s
// (measured on the live site: page load to playable in about 2 s).
const LOAD_START_IN_CLIP = (SCENES.intro.durationInFrames - ENTER_PRESS) / 30; // where Scene 3 left off
const READY_AT = 26; // frames into this scene

/**
 * 12-15 s. The game's real loading screen, then its title menu, inside the hero screen.
 * A small progress pill under the screen counts up fast and lands on "Ready".
 */
export const Scene4Loading: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = useLayout();
  const h = screenH(L.screenW, L.barH);
  const push = interpolate(frame, [0, 90], [1, 1.025]);

  const progress = interpolate(frame, [-((SCENES.intro.durationInFrames - ENTER_PRESS)), READY_AT], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 2.2) });
  const ready = spring({ frame: frame - READY_AT, fps, config: { damping: 14, stiffness: 220 } });
  const pillY = L.homeY + (h / 2) * push + (L.square ? 70 : 72);
  const pillIn = spring({ frame, fps, config: { damping: 20, stiffness: 200 } });
  const pillOut = interpolate(frame, [78, 88], [1, 0], clamp);
  const fs = L.square ? 30 : 32;

  return (
    <AbsoluteFill>
      <FloorShadow x={L.homeX} y={L.homeY + h / 2 + 44} w={L.screenW * 0.95} />
      <TextLine text="Loads in *seconds.*" at={2} exitAt={42} size={L.mid} x={0} y={L.textY} />
      <TextLine text="Runs in your *browser.*" at={46} exitAt={84} size={L.mid} x={0} y={L.textY} />
      <BrowserWindow x={L.homeX} y={L.homeY} width={L.screenW} barH={L.barH} url={URL_TEXT} scale={push}>
        <Footage name="loading" from={LOAD_START_IN_CLIP} />
      </BrowserWindow>

      {/* progress pill */}
      <div
        style={{
          position: 'absolute', left: L.W / 2 - 170, top: pillY - 30, width: 340, height: 60,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14,
          borderRadius: 30, background: '#FFFFFF', border: `1px solid ${C.bezel}`, boxShadow: '0 10px 26px -12px rgba(0,0,0,0.2)',
          fontFamily: SANS, fontSize: fs, fontWeight: 700, color: C.ink,
          opacity: pillIn * pillOut, transform: `translateY(${(1 - pillIn) * 20}px) scale(${1 + 0.06 * Math.sin(Math.min(1, ready) * Math.PI)})`,
        }}
      >
        {frame < READY_AT ? (
          <>
            <div style={{ width: 150, height: 10, borderRadius: 5, background: '#ECECEF', overflow: 'hidden' }}>
              <div style={{ width: `${progress * 100}%`, height: '100%', background: C.accent, borderRadius: 5 }} />
            </div>
            <span style={{ width: 80, fontVariantNumeric: 'tabular-nums' }}>{Math.round(progress * 100)}%</span>
          </>
        ) : (
          <>
            <svg width={30} height={30} viewBox="0 0 24 24" style={{ transform: `scale(${ready})` }}>
              <circle cx="12" cy="12" r="11" fill={C.accent} />
              <path d="M7 12.5l3.2 3.2L17 9" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Ready</span>
          </>
        )}
      </div>

      <Sfx at={2} src="pop.wav" volume={0.35} />
      <Sfx at={READY_AT} src="coin.wav" volume={0.5} />
      <Sfx at={46} src="pop.wav" volume={0.35} />
    </AbsoluteFill>
  );
};
