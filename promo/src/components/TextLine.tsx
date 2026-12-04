import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, SANS } from '../theme';

type Props = {
  /** Words; wrap the highlighted one in asterisks: "Want an *RPG* tonight?" */
  text: string;
  /** frame (relative to the enclosing Sequence) the first word starts */
  at: number;
  /** frame the line leaves (optional) */
  exitAt?: number;
  size: number;
  x: number;
  y: number;
  color?: string;
  weight?: number;
  font?: string;
  /** frames between words */
  stagger?: number;
  letterSpacing?: number;
  align?: 'center' | 'left';
  maxWidth?: number;
};

/** Big, short, bold: each word scales and un-blurs in on an ease-out spring. */
export const TextLine: React.FC<Props> = ({
  text, at, exitAt, size, x, y, color = C.ink, weight = 800, font = SANS, stagger = 3, letterSpacing = -0.035, align = 'center', maxWidth,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(' ');
  const out = exitAt === undefined ? 0 : interpolate(frame, [exitAt, exitAt + 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (frame < at - 1 || out >= 1) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: align === 'center' ? 0 : x,
        width: align === 'center' ? '100%' : maxWidth,
        top: y - size * 0.62,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        columnGap: size * 0.26,
        fontFamily: font,
        fontWeight: weight,
        fontSize: size,
        lineHeight: 1.18,
        letterSpacing: `${letterSpacing}em`,
        color,
        opacity: 1 - out,
        transform: `translateY(${-out * size * 0.25}px)`,
        filter: out ? `blur(${out * 10}px)` : undefined,
      }}
    >
      {words.map((raw, i) => {
        const hi = raw.startsWith('*');
        const word = raw.replace(/\*/g, '');
        const s = spring({ frame: frame - at - i * stagger, fps, config: { damping: 17, stiffness: 190, mass: 0.7 } });
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              color: hi ? C.accent : undefined,
              opacity: interpolate(s, [0, 0.6], [0, 1], { extrapolateRight: 'clamp' }),
              transform: `translateY(${(1 - s) * size * 0.28}px) scale(${0.86 + 0.14 * s})`,
              filter: s < 0.99 ? `blur(${(1 - s) * 14}px)` : undefined,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};
