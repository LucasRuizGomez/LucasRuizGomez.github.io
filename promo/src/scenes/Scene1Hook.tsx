import React from 'react';
import { AbsoluteFill } from 'remotion';
import { TextLine } from '../components/TextLine';
import { Sfx } from '../components/Sfx';
import { useLayout } from '../layout';

/** 0-3 s. Text on white: the question, then the catch. */
export const Scene1Hook: React.FC<{ line1?: string; line2?: string }> = ({
  line1 = 'Want an *RPG* tonight?',
  line2 = '…*80 GB* download first?',
}) => {
  const L = useLayout();
  const size = L.square ? L.big * 0.95 : L.big * 1.05;
  return (
    <AbsoluteFill>
      <TextLine text={line1} at={3} exitAt={41} size={size} x={0} y={L.H / 2} maxWidth={L.W} />
      <TextLine text={line2} at={45} exitAt={84} size={size} x={0} y={L.H / 2} maxWidth={L.W} />
      <Sfx at={3} src="pop.wav" volume={0.45} />
      <Sfx at={45} src="pop.wav" volume={0.45} />
    </AbsoluteFill>
  );
};
