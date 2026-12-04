import React from 'react';
import { AbsoluteFill, OffthreadVideo } from 'remotion';
import { clip } from '../theme';

type Props = {
  name: string;
  /** seconds into the clip where playback starts */
  from: number;
  /** zoom 1 = whole frame; focus is the point (in 1920x1080 source pixels) that stays put */
  zoom?: number;
  focusX?: number;
  focusY?: number;
  style?: React.CSSProperties;
};

/**
 * Real recorded gameplay (public/footage/<name>.mp4, 1920x1080, 30 fps).
 * Zooming moves a camera towards the focus point and stops at the clip's edges.
 */
export const Footage: React.FC<Props> = ({ name, from, zoom = 1, focusX = 960, focusY = 540, style }) => {
  const lim = (c: number) => c * (1 - 1 / Math.max(1, zoom));
  const tx = Math.max(-lim(960), Math.min(lim(960), 960 - focusX));
  const ty = Math.max(-lim(540), Math.min(lim(540), 540 - focusY));
  // translate is in source pixels (percent of the 1920x1080 frame), so it works at any display size
  return (
    <AbsoluteFill style={{ transform: `scale(${zoom}) translate(${(tx / 1920) * 100}%, ${(ty / 1080) * 100}%)`, transformOrigin: '50% 50%', ...style }}>
      <OffthreadVideo src={clip(name)} startFrom={Math.round(from * 30)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </AbsoluteFill>
  );
};
