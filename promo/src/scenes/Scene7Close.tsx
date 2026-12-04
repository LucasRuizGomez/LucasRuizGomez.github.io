import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../components/Sfx';
import { TextLine } from '../components/TextLine';
import { useLayout } from '../layout';
import { C, SANS } from '../theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const URL_AT = 58; // the URL is on screen from here to the last frame (>= 3 s)

/** 40-45 s. "A full RPG. Zero downloads." then the URL, big and centred, held to the end. */
export const Scene7Close: React.FC<{ url?: string; note?: string }> = ({ url = 'lukeda.me/rpg', note = 'Free · No install · Plays in your browser' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = useLayout();
  const sq = L.square;
  const size = sq ? L.big * 0.95 : L.big * 1.05;
  const gap = size * 0.62;

  const u = spring({ frame: frame - URL_AT, fps, config: { damping: 18, stiffness: 160, mass: 0.8 } });
  const noteIn = spring({ frame: frame - (URL_AT + 12), fps, config: { damping: 20, stiffness: 180 } });
  const urlSize = sq ? 112 : 150;
  const [host, path] = [url.slice(0, url.lastIndexOf('/') + 1), url.slice(url.lastIndexOf('/') + 1)];

  return (
    <AbsoluteFill>
      <TextLine text="A full *RPG.*" at={2} exitAt={50} size={size} x={0} y={L.H / 2 - gap} />
      <TextLine text="*Zero* downloads." at={12} exitAt={52} size={size} x={0} y={L.H / 2 + gap} />

      {frame >= URL_AT - 1 && (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: sq ? 34 : 40 }}>
          <div
            style={{
              display: 'flex', alignItems: 'center', gap: urlSize * 0.22,
              padding: `${urlSize * 0.2}px ${urlSize * 0.42}px`, borderRadius: 999,
              background: '#FFFFFF', border: `1px solid ${C.bezel}`,
              boxShadow: '0 40px 80px -30px rgba(0,0,0,0.22), 0 10px 24px -12px rgba(0,0,0,0.12)',
              opacity: interpolate(u, [0, 0.5], [0, 1], clamp),
              transform: `scale(${0.82 + 0.18 * u})`,
              filter: u < 0.98 ? `blur(${(1 - u) * 16}px)` : undefined,
            }}
          >
            <svg width={urlSize * 0.34} height={urlSize * 0.4} viewBox="0 0 10 12">
              <rect x="1" y="5" width="8" height="6.5" rx="1.4" fill="#8E8E93" />
              <path d="M3 5V3.6a2 2 0 0 1 4 0V5" stroke="#8E8E93" strokeWidth="1.3" fill="none" />
            </svg>
            <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: urlSize, letterSpacing: '-0.045em', color: C.ink, lineHeight: 1.05 }}>
              {host}<span style={{ color: C.accent }}>{path}</span>
            </span>
          </div>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: sq ? 36 : 42, color: C.sub, opacity: noteIn, transform: `translateY(${(1 - noteIn) * 14}px)` }}>{note}</div>
        </AbsoluteFill>
      )}

      <Sfx at={2} src="pop.wav" volume={0.35} />
      <Sfx at={12} src="pop.wav" volume={0.35} />
      <Sfx at={URL_AT - 4} src="whoosh.wav" volume={0.3} />
      <Sfx at={URL_AT} src="ding.wav" volume={0.22} frames={60} />
    </AbsoluteFill>
  );
};
