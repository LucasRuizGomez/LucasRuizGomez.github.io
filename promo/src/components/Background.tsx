import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C } from '../theme';

/** Clean white to very soft grey, the stage for everything. */
export const Background: React.FC = () => (
  <AbsoluteFill style={{ background: `radial-gradient(120% 90% at 50% 30%, ${C.bgTop} 0%, ${C.bgTop} 45%, ${C.bgBottom} 100%)` }} />
);

/** A very soft elliptical shadow on the "floor" under an object. */
export const FloorShadow: React.FC<{ x: number; y: number; w: number; opacity?: number }> = ({ x, y, w, opacity = 1 }) => (
  <div
    style={{
      position: 'absolute',
      left: x - w / 2,
      top: y - w * 0.035,
      width: w,
      height: w * 0.07,
      borderRadius: '50%',
      background: 'radial-gradient(closest-side, rgba(0,0,0,0.16), rgba(0,0,0,0.05) 60%, rgba(0,0,0,0) 100%)',
      filter: 'blur(6px)',
      opacity,
    }}
  />
);
