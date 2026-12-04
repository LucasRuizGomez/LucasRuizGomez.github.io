import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FloorShadow } from '../components/Background';
import { Sfx } from '../components/Sfx';
import { useLayout } from '../layout';
import { SANS } from '../theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * 3-8 s. The painful way: a generic launcher (no real store or brand) crawling through
 * an 80 GB download, then an update prompt on top. Grey, a little sped up, a little absurd.
 * Ends with the window shrinking away.
 */
export const Scene2Painful: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = useLayout();
  const w = L.square ? 900 : 1060;
  const h = w * 0.56;
  const cx = L.W / 2;
  const cy = L.H / 2 + (L.square ? 10 : 10);
  const k = w / 1060; // scale for inner sizes

  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 170 } });
  const leave = spring({ frame: frame - 116, fps, config: { damping: 22, stiffness: 160 } });
  const scale = (0.9 + 0.1 * enter) * (1 - 0.92 * leave);
  const opacity = interpolate(enter, [0, 0.5], [0, 1], clamp) * (1 - interpolate(leave, [0.4, 0.9], [0, 1], clamp));
  const blur = (1 - enter) * 12 + leave * 10;

  // "sped-up" numbers: they update every 3 frames, crawling forward
  const step = Math.floor(frame / 3);
  const pct = 2.0 + step * 0.045 + ((step * 37) % 7) * 0.004;
  const got = (80 * pct) / 100;
  const speeds = ['6.2', '5.8', '1.1', '4.9', '0.4', '6.0', '3.3', '0.9'];
  const speed = speeds[step % speeds.length];
  const minutes = 134 + Math.floor(step * 1.7) + (step % 4) * 3; // the time left goes UP
  const left = `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;

  const modal = spring({ frame: frame - 68, fps, config: { damping: 15, stiffness: 210 } });
  const spinner = (frame * 14) % 360;

  return (
    <AbsoluteFill>
      <FloorShadow x={cx} y={cy + (h / 2) * scale + 40} w={w * 0.9 * scale} opacity={opacity} />
      <div
        style={{
          position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h,
          transform: `scale(${scale}) rotate(${leave * -6}deg)`, opacity, filter: `blur(${blur}px) grayscale(1)`,
          borderRadius: 16 * k, background: '#F4F4F5', border: '1px solid #DEDEE2',
          boxShadow: '0 40px 80px -24px rgba(0,0,0,0.25)', overflow: 'hidden', fontFamily: SANS, color: '#2B2B30',
        }}
      >
        {/* title bar */}
        <div style={{ height: 46 * k, background: '#E6E6E9', display: 'flex', alignItems: 'center', padding: `0 ${18 * k}px`, gap: 10 * k, fontSize: 20 * k, fontWeight: 600, color: '#6A6A70' }}>
          {[0, 1, 2].map((i) => <div key={i} style={{ width: 12 * k, height: 12 * k, borderRadius: '50%', background: '#C9C9CE' }} />)}
          <span style={{ marginLeft: 12 * k }}>Launcher</span>
          <span style={{ marginLeft: 'auto', fontSize: 18 * k }}>Library · Downloads (1)</span>
        </div>
        <div style={{ display: 'flex', gap: 36 * k, padding: 40 * k }}>
          {/* placeholder cover */}
          <div style={{ width: 230 * k, height: 300 * k, borderRadius: 12 * k, flexShrink: 0, background: 'repeating-linear-gradient(135deg, #D6D6DA 0 14px, #CDCDD2 14px 28px)' }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 * k }}>
            <div style={{ fontSize: 28 * k, fontWeight: 600, color: '#6A6A70', display: 'flex', alignItems: 'center', gap: 12 * k }}>
              <svg width={26 * k} height={26 * k} viewBox="0 0 20 20" style={{ transform: `rotate(${spinner}deg)` }}>
                <circle cx="10" cy="10" r="7.5" stroke="#B5B5BA" strokeWidth="2.6" fill="none" strokeDasharray="30 18" />
              </svg>
              Downloading…
            </div>
            <div style={{ fontSize: 96 * k, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1 }}>{pct.toFixed(1)}%</div>
            <div style={{ height: 16 * k, borderRadius: 8 * k, background: '#DCDCE0', overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, height: '100%', background: '#8E8E94' }} />
            </div>
            <div style={{ fontSize: 26 * k, color: '#6A6A70', fontWeight: 500 }}>{got.toFixed(1)} GB of 80.0 GB · {speed} MB/s</div>
            <div style={{ fontSize: 44 * k, fontWeight: 800, marginTop: 10 * k, letterSpacing: '-0.02em' }}>Installing… {left} left</div>
          </div>
        </div>
        {/* update prompt */}
        {frame >= 66 && (
          <AbsoluteFill style={{ background: `rgba(30,30,34,${0.28 * Math.min(1, modal)})`, alignItems: 'center', justifyContent: 'center' }}>
            <div
              style={{
                width: 600 * k, padding: 34 * k, borderRadius: 18 * k, background: '#FFFFFF', boxShadow: '0 30px 60px -10px rgba(0,0,0,0.35)',
                transform: `scale(${0.7 + 0.3 * modal})`, opacity: Math.min(1, modal * 1.5),
              }}
            >
              <div style={{ fontSize: 40 * k, fontWeight: 800, letterSpacing: '-0.02em' }}>Update required</div>
              <div style={{ fontSize: 26 * k, color: '#6A6A70', marginTop: 10 * k, lineHeight: 1.35 }}>A 12.4 GB update must be installed before you can play.</div>
              <div style={{ display: 'flex', gap: 14 * k, marginTop: 26 * k, justifyContent: 'flex-end' }}>
                <div style={{ padding: `${12 * k}px ${24 * k}px`, borderRadius: 10 * k, background: '#EEEEF0', fontSize: 24 * k, fontWeight: 600 }}>Later</div>
                <div style={{ padding: `${12 * k}px ${24 * k}px`, borderRadius: 10 * k, background: '#3A3A3F', color: '#fff', fontSize: 24 * k, fontWeight: 600 }}>Restart &amp; update</div>
              </div>
            </div>
          </AbsoluteFill>
        )}
      </div>
      <Sfx at={0} src="whoosh.wav" volume={0.35} />
      {[12, 24, 36, 48, 60].map((f) => <Sfx key={f} at={f} src="tick.wav" volume={0.35} frames={10} />)}
      <Sfx at={68} src="interface1.wav" volume={0.6} />
      <Sfx at={114} src="whoosh.wav" volume={0.5} />
    </AbsoluteFill>
  );
};
