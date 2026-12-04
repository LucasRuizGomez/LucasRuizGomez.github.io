import React from 'react';
import { AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FloorShadow } from '../components/Background';
import { BrowserWindow } from '../components/BrowserWindow';
import { Cursor, KeyCap } from '../components/Cursor';
import { Footage } from '../components/Footage';
import { Sfx } from '../components/Sfx';
import { TextLine } from '../components/TextLine';
import { screenH, useLayout } from '../layout';
import { C, DISPLAY, SANS } from '../theme';

export const URL_TEXT = 'lukeda.me/rpg';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Beats inside the scene (frames)
const CLICK_URL = 28;
const TYPE_FROM = 34;
const TYPE_PER_CHAR = 2.2;
const ENTER_SHOW = 70;
export const ENTER_PRESS = 96; // the game starts loading here; Scene 4 continues the same clip

/**
 * 8-12 s. The hero screen drops in with a slight tilt and settles flat. Title card
 * "Hollow Crypt" in the game's own title font. A cursor clicks the URL bar,
 * "lukeda.me/rpg" is typed and Enter is pressed: the real loading screen begins.
 */
export const Scene3Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = useLayout();
  const h = screenH(L.screenW, L.barH);

  const drop = spring({ frame, fps, config: { damping: 19, stiffness: 120, mass: 0.9 } });
  const y = L.homeY - (1 - drop) * L.H * 0.75;
  const tilt = 1 - spring({ frame: frame - 4, fps, config: { damping: 24, stiffness: 70 } });

  const typed = Math.max(0, Math.min(URL_TEXT.length, Math.floor((frame - TYPE_FROM) / TYPE_PER_CHAR)));
  const loading = frame >= ENTER_PRESS;

  // cursor travels from bottom right to the URL field, clicks, then to the Enter key
  const urlX = L.homeX - L.screenW / 2 + L.barH * 2.6 + 30;
  const urlY = L.homeY - h / 2 + L.barH / 2;
  const keyX = urlX + L.screenW * 0.42;
  const cursorIn = spring({ frame: frame - 12, fps, config: { damping: 22, stiffness: 120 } });
  const toKey = spring({ frame: frame - (ENTER_SHOW + 4), fps, config: { damping: 22, stiffness: 140 } });
  const cx = interpolate(cursorIn, [0, 1], [L.W * 0.82, urlX + 60]) + toKey * (keyX + 70 - (urlX + 60));
  const cy = interpolate(cursorIn, [0, 1], [L.H * 0.95, urlY + 6]);
  const press = (at: number) => interpolate(frame, [at - 2, at, at + 5], [0, 1, 0], clamp);
  const keyIn = spring({ frame: frame - ENTER_SHOW, fps, config: { damping: 16, stiffness: 220 } });
  const keyOut = interpolate(frame, [ENTER_PRESS + 6, ENTER_PRESS + 14], [1, 0], clamp);
  const cursorOut = interpolate(frame, [ENTER_PRESS + 6, ENTER_PRESS + 14], [1, 0], clamp);

  const titleSize = L.square ? 118 : 150;

  return (
    <AbsoluteFill>
      <FloorShadow x={L.homeX} y={L.homeY + h / 2 + 44} w={L.screenW * 0.95} opacity={drop} />
      <TextLine text="Hollow *Crypt*" at={8} exitAt={112} size={titleSize} x={0} y={L.textY - (L.square ? 0 : 8)} font={DISPLAY} weight={400} letterSpacing={0.005} stagger={5} />
      <BrowserWindow
        x={L.homeX} y={y} width={L.screenW} barH={L.barH}
        url={loading ? URL_TEXT : URL_TEXT.slice(0, typed)}
        caret={!loading && frame >= CLICK_URL && Math.floor(frame / 8) % 2 === 0}
        focused={!loading && frame >= CLICK_URL}
        rotateX={tilt * 16} rotateY={tilt * -9} scale={0.94 + 0.06 * drop}
        contentBg={loading ? C.gameBg : '#F3F3F5'}
      >
        {!loading && (
          <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontSize: L.screenW * 0.022, fontWeight: 500, color: C.faint }}>
            New tab
          </AbsoluteFill>
        )}
        {loading && (
          <Sequence from={ENTER_PRESS} layout="none">
            <Footage name="loading" from={0} />
          </Sequence>
        )}
      </BrowserWindow>
      <KeyCap x={keyX} y={urlY} label="Enter ⏎" size={L.barH * 0.68} font={SANS} press={press(ENTER_PRESS)} opacity={Math.min(1, keyIn) * keyOut} />
      <Cursor x={cx} y={cy} size={L.square ? 38 : 44} press={Math.max(press(CLICK_URL), press(ENTER_PRESS))} opacity={interpolate(cursorIn, [0, 0.3], [0, 1], clamp) * cursorOut} />

      <Sfx at={0} src="whoosh.wav" volume={0.45} />
      <Sfx at={8} src="pop.wav" volume={0.35} />
      <Sfx at={CLICK_URL} src="click.wav" volume={0.7} frames={10} />
      {Array.from({ length: URL_TEXT.length }, (_, i) => (
        <Sfx key={i} at={Math.round(TYPE_FROM + i * TYPE_PER_CHAR)} src="tick.wav" volume={0.3} frames={6} />
      ))}
      <Sfx at={ENTER_PRESS} src="click.wav" volume={0.9} frames={10} />
      <Sfx at={ENTER_PRESS} src="interface1.wav" volume={0.4} />
    </AbsoluteFill>
  );
};
