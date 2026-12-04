import React from 'react';
import { C, SANS } from '../theme';
import { screenH } from '../layout';

type Props = {
  /** centre of the window */
  x: number;
  y: number;
  width: number;
  barH: number;
  url?: string;
  /** show a blinking caret after the URL */
  caret?: boolean;
  /** highlight the URL field (focused) */
  focused?: boolean;
  scale?: number;
  rotateX?: number;
  rotateY?: number;
  opacity?: number;
  blur?: number;
  /** extra filter on the content only (e.g. grayscale) */
  contentFilter?: string;
  contentBg?: string;
  children?: React.ReactNode;
};

/**
 * The hero: a minimal browser window with a thin light-grey bezel and a soft shadow.
 * Content (game footage) fills a 16:9 area under the bar.
 */
export const BrowserWindow: React.FC<Props> = ({
  x, y, width, barH, url = '', caret = false, focused = false,
  scale = 1, rotateX = 0, rotateY = 0, opacity = 1, blur = 0, contentFilter, contentBg = C.gameBg, children,
}) => {
  const h = screenH(width, barH);
  const radius = Math.round(width * 0.014);
  const fs = Math.round(barH * 0.42);
  return (
    <div
      style={{
        position: 'absolute',
        left: x - width / 2,
        top: y - h / 2,
        width,
        height: h,
        transform: `perspective(2200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${scale})`,
        transformOrigin: '50% 50%',
        opacity,
        filter: blur ? `blur(${blur}px)` : undefined,
        borderRadius: radius,
        background: C.chrome,
        border: `1px solid ${C.bezel}`,
        boxShadow: '0 50px 90px -20px rgba(0,0,0,0.22), 0 18px 36px -12px rgba(0,0,0,0.12), 0 2px 6px rgba(0,0,0,0.04)',
        overflow: 'hidden',
      }}
    >
      {/* bar */}
      <div style={{ height: barH, display: 'flex', alignItems: 'center', padding: `0 ${barH * 0.45}px`, gap: barH * 0.18, borderBottom: `1px solid ${C.bezel}` }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: barH * 0.26, height: barH * 0.26, borderRadius: '50%', background: '#DCDCE0' }} />
        ))}
        <div
          style={{
            marginLeft: barH * 0.5,
            flex: 1,
            maxWidth: width * 0.56,
            height: barH * 0.64,
            borderRadius: barH * 0.32,
            background: focused ? '#FFFFFF' : C.urlField,
            boxShadow: focused ? `0 0 0 2px rgba(176,125,18,0.35)` : undefined,
            display: 'flex',
            alignItems: 'center',
            padding: `0 ${barH * 0.35}px`,
            gap: barH * 0.2,
            fontFamily: SANS,
            fontSize: fs,
            fontWeight: 500,
            color: '#3A3A3F',
            whiteSpace: 'nowrap',
          }}
        >
          <svg width={fs * 0.8} height={fs * 0.9} viewBox="0 0 10 12" style={{ flexShrink: 0 }}>
            <rect x="1" y="5" width="8" height="6.5" rx="1.4" fill="#8E8E93" />
            <path d="M3 5V3.6a2 2 0 0 1 4 0V5" stroke="#8E8E93" strokeWidth="1.3" fill="none" />
          </svg>
          <span>{url}</span>
          {caret && <span style={{ width: 2, height: fs * 1.1, background: '#3A3A3F', marginLeft: -barH * 0.15 }} />}
        </div>
      </div>
      {/* content */}
      <div style={{ position: 'relative', width, height: (width * 9) / 16, background: contentBg, overflow: 'hidden', filter: contentFilter }}>
        {children}
      </div>
    </div>
  );
};
