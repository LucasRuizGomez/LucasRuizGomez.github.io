import React from 'react';

/** A plain pointer; `press` 0..1 squashes it for a click. */
export const Cursor: React.FC<{ x: number; y: number; size?: number; press?: number; opacity?: number }> = ({ x, y, size = 46, press = 0, opacity = 1 }) => (
  <svg
    width={size}
    height={size * 1.4}
    viewBox="0 0 20 28"
    style={{ position: 'absolute', left: x - size * 0.12, top: y - size * 0.06, transform: `scale(${1 - press * 0.16})`, transformOrigin: '10% 5%', opacity, filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.25))' }}
  >
    <path d="M2 1.5 L2 22 L7.2 17.2 L10.6 25.4 L14 24 L10.7 16 L17.6 16 Z" fill="#111" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

/** A small keycap, e.g. "Enter ⏎", that dips when pressed. */
export const KeyCap: React.FC<{ x: number; y: number; label: string; size: number; press?: number; opacity?: number; font: string }> = ({ x, y, label, size, press = 0, opacity = 1, font }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y - size * 0.9,
      height: size * 1.8,
      padding: `0 ${size * 0.7}px`,
      display: 'flex',
      alignItems: 'center',
      borderRadius: size * 0.35,
      background: '#FFFFFF',
      border: '1px solid #DADADF',
      boxShadow: `0 ${(1 - press) * size * 0.18 + 1}px 0 #CFCFD4, 0 ${size * 0.4}px ${size * 0.8}px -${size * 0.3}px rgba(0,0,0,0.18)`,
      transform: `translateY(${press * size * 0.14}px)`,
      fontFamily: font,
      fontSize: size,
      fontWeight: 600,
      color: '#3A3A3F',
      opacity,
      whiteSpace: 'nowrap',
    }}
  >
    {label}
  </div>
);
