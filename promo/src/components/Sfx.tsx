import React from 'react';
import { Audio, Sequence } from 'remotion';
import { sfx } from '../theme';

/** One sound effect at a frame (relative to the enclosing Sequence). */
export const Sfx: React.FC<{ at: number; src: string; volume?: number; frames?: number }> = ({ at, src, volume = 1, frames = 60 }) => (
  <Sequence from={at} durationInFrames={frames} layout="none" name={`sfx ${src}`}>
    <Audio src={sfx(src)} volume={volume} />
  </Sequence>
);
