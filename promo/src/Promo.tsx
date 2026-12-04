import React from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence } from 'remotion';
import { Background } from './components/Background';
import { Scene1Hook } from './scenes/Scene1Hook';
import { Scene2Painful } from './scenes/Scene2Painful';
import { Scene3Intro } from './scenes/Scene3Intro';
import { Scene4Loading } from './scenes/Scene4Loading';
import { Scene5Montage } from './scenes/Scene5Montage';
import { Scene6Share } from './scenes/Scene6Share';
import { Scene7Close } from './scenes/Scene7Close';
import { displayFontFace, SCENES, sfx } from './theme';

/** The whole promo. Works at 1920x1080 and 1080x1080: the layout adapts (src/layout.ts). */
export const Promo: React.FC = () => (
  <AbsoluteFill>
    <style>{displayFontFace}</style>
    <Background />
    <Sequence name="1 Hook" {...SCENES.hook}><Scene1Hook /></Sequence>
    <Sequence name="2 Painful way" {...SCENES.painful}><Scene2Painful /></Sequence>
    <Sequence name="3 Hollow Crypt" {...SCENES.intro}><Scene3Intro /></Sequence>
    <Sequence name="4 Loading" {...SCENES.loading}><Scene4Loading /></Sequence>
    <Sequence name="5 Montage" {...SCENES.montage}><Scene5Montage /></Sequence>
    <Sequence name="6 Share" {...SCENES.share}><Scene6Share /></Sequence>
    <Sequence name="7 Close" {...SCENES.close}><Scene7Close /></Sequence>
    {/* light music bed, 120 BPM, made by scripts/make-audio.py */}
    <Audio src={sfx('music.wav')} volume={(f) => interpolate(f, [0, 450, 460, 1050], [0.5, 0.5, 0.62, 0.62], { extrapolateRight: 'clamp' })} />
  </AbsoluteFill>
);
