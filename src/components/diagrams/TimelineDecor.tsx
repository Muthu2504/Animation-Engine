import React from 'react';
import { theme } from '../../theme/theme';
import { withAlpha } from './shared';

/**
 * Decoration pieces for the timeline looks (backdrops, connectors, markers, heading flourishes).
 * Colours are read from the live theme while rendering — never cached.
 */
const c = theme.colors;

const abs: React.CSSProperties = { position: 'absolute' };

// ─── Backdrops ──────────────────────────────────────────────────────────────

const BLOB_RADII = [
  '58% 42% 52% 48% / 46% 56% 44% 54%',
  '44% 56% 46% 54% / 56% 44% 58% 42%',
  '52% 48% 40% 60% / 42% 58% 46% 54%',
];

/** Full-box backdrop: floating colour blobs on cream (pop) or grainy printed paper (paper). */
export const Backdrop: React.FC<{ kind: 'pop' | 'paper' | 'daylight' | 'aurora'; width: number; height: number; t: number }> = ({ kind, width, height, t }) => {
  if (kind === 'daylight') {
    // Pale sky wash with a faint blueprint grid and two soft, slowly drifting tints.
    return (
      <div style={{ ...abs, left: 0, top: 0, width, height, background: c.background, overflow: 'hidden' }}>
        <div
          style={{
            ...abs,
            inset: 0,
            backgroundImage: `linear-gradient(${withAlpha(c.primary, 0.035)} 1px, transparent 1px), linear-gradient(90deg, ${withAlpha(c.primary, 0.035)} 1px, transparent 1px)`,
            backgroundSize: '64px 64px',
            WebkitMaskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, #000 0%, rgba(0,0,0,0.3) 100%)',
            maskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, #000 0%, rgba(0,0,0,0.3) 100%)',
          }}
        />
        <div
          style={{
            ...abs,
            left: -160,
            top: -200,
            width: 720,
            height: 560,
            borderRadius: '50%',
            background: `radial-gradient(closest-side, ${withAlpha(c.primary, 0.07)}, transparent)`,
            transform: `translate(${Math.sin(t * 0.3) * 16}px, ${Math.cos(t * 0.25) * 12}px)`,
          }}
        />
        <div
          style={{
            ...abs,
            right: -200,
            bottom: -240,
            width: 760,
            height: 600,
            borderRadius: '50%',
            background: `radial-gradient(closest-side, ${withAlpha(c.secondary, 0.06)}, transparent)`,
            transform: `translate(${Math.cos(t * 0.28) * 16}px, ${Math.sin(t * 0.22) * 12}px)`,
          }}
        />
      </div>
    );
  }

  if (kind === 'aurora') {
    // Deep night with glowing cyan / pink / violet clouds and a faint dot grid.
    const glows = [
      { x: -220, y: -240, w: 900, h: 620, color: c.primary, a: 0.15 },
      { x: width - 700, y: height - 420, w: 900, h: 620, color: c.secondary, a: 0.12 },
      { x: width * 0.4, y: -300, w: 800, h: 520, color: c.tertiary, a: 0.12 },
    ];
    return (
      <div style={{ ...abs, left: 0, top: 0, width, height, background: c.background, overflow: 'hidden' }}>
        {glows.map((g, i) => (
          <div
            key={i}
            style={{
              ...abs,
              left: g.x,
              top: g.y,
              width: g.w,
              height: g.h,
              borderRadius: '50%',
              background: `radial-gradient(closest-side, ${withAlpha(g.color, g.a)}, transparent)`,
              transform: `translate(${Math.sin(t * 0.35 + i * 1.7) * 26}px, ${Math.cos(t * 0.3 + i * 2.3) * 20}px)`,
            }}
          />
        ))}
        <div
          style={{
            ...abs,
            inset: 0,
            backgroundImage: `radial-gradient(${withAlpha(c.text, 0.07)} 1.5px, transparent 2px)`,
            backgroundSize: '56px 56px',
          }}
        />
      </div>
    );
  }

  if (kind === 'pop') {
    const blobs = [
      { x: -70, y: height - 320, w: 460, h: 400, color: c.primary, a: 0.13 },
      { x: width - 400, y: -100, w: 500, h: 440, color: c.secondary, a: 0.24 },
      { x: width * 0.52, y: height - 170, w: 440, h: 320, color: c.quaternary, a: 0.14 },
      { x: -90, y: -80, w: 360, h: 320, color: c.tertiary, a: 0.1 },
      { x: width - 280, y: height - 290, w: 320, h: 320, color: c.tertiary, a: 0.12 },
    ];
    return (
      <div style={{ ...abs, left: 0, top: 0, width, height, background: c.background, overflow: 'hidden' }}>
        <div
          style={{
            ...abs,
            inset: 0,
            backgroundImage: `radial-gradient(${withAlpha(c.text, 0.09)} 2px, transparent 2.6px)`,
            backgroundSize: '46px 46px',
          }}
        />
        {blobs.map((b, i) => (
          <div
            key={i}
            style={{
              ...abs,
              left: b.x,
              top: b.y,
              width: b.w,
              height: b.h,
              background: withAlpha(b.color, b.a),
              borderRadius: BLOB_RADII[i % BLOB_RADII.length],
              transform: `translate(${Math.sin(t * 0.5 + i * 1.3) * 12}px, ${Math.cos(t * 0.4 + i * 2.1) * 16}px) rotate(${Math.sin(t * 0.3 + i) * 6}deg)`,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div style={{ ...abs, left: 0, top: 0, width, height, background: c.background, overflow: 'hidden' }}>
      {/* paper grain (fixed seed, so every frame is identical) */}
      <svg width={width} height={height} style={{ ...abs, left: 0, top: 0, opacity: 0.16, mixBlendMode: 'multiply' }}>
        <filter id="tl-paper-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#tl-paper-grain)" />
      </svg>
      <div style={{ ...abs, inset: 0, background: `radial-gradient(ellipse at center, transparent 55%, ${withAlpha(c.text, 0.12)} 100%)` }} />
      {/* printed page frame */}
      <div style={{ ...abs, inset: 22, border: `3px solid ${c.text}` }} />
      <div style={{ ...abs, inset: 32, border: `1px solid ${c.text}` }} />
    </div>
  );
};

// ─── Heading flourishes ─────────────────────────────────────────────────────

/** Hand-drawn wavy underline that draws itself. */
export const Squiggle: React.FC<{ x: number; y: number; width: number; progress: number }> = ({ x, y, width, progress }) => {
  const segments = Math.max(2, Math.round(width / 24));
  let d = 'M 0 10 Q 12 -6 24 10';
  for (let i = 1; i < segments; i++) d += ' T ' + (i + 1) * 24 + ' 10';
  return (
    <svg width={segments * 24} height={22} style={{ ...abs, left: x, top: y, overflow: 'visible' }}>
      <path
        d={d}
        fill="none"
        stroke={c.primary}
        strokeWidth={6}
        strokeLinecap={theme.lineCap}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - progress}
        opacity={progress > 0 ? 1 : 0}
      />
    </svg>
  );
};

/** Newspaper masthead rule: one heavy line over one hairline. */
export const DoubleRule: React.FC<{ x: number; y: number; width: number; progress: number }> = ({ x, y, width, progress }) => (
  <div style={{ ...abs, left: x, top: y, width: width * progress, overflow: 'hidden', opacity: progress > 0 ? 1 : 0 }}>
    <div style={{ width, height: 5, background: c.text }} />
    <div style={{ width, height: 2, background: c.text, marginTop: 4 }} />
  </div>
);

// ─── Connectors ─────────────────────────────────────────────────────────────

/** Amplitude of the wavy connector. */
const waveAmp = (slot: number): number => Math.min(16, slot * 0.05);

/**
 * Height of the wave at `x`. It crosses the line exactly at every event position
 * (x0 + slot·(i + ½)), so dots sit on the baseline while the line wiggles between them.
 */
export const waveY = (x: number, x0: number, slot: number): number => waveAmp(slot) * Math.sin((2 * Math.PI * (x - (x0 + slot / 2))) / slot);

const wavePath = (x0: number, xEnd: number, lineY: number, slot: number): string => {
  if (xEnd <= x0) return '';
  let d = `M ${x0} ${lineY + waveY(x0, x0, slot)}`;
  for (let x = x0 + 6; x < xEnd; x += 6) d += ` L ${x} ${lineY + waveY(x, x0, slot)}`;
  return d + ` L ${xEnd} ${lineY + waveY(xEnd, x0, slot)}`;
};

/** Thick wavy connector: a dashed base that draws across, and a solid coloured progress stroke. */
export const WavyLine: React.FC<{
  width: number;
  height: number;
  x0: number;
  head: number;
  progressX: number;
  lineY: number;
  slot: number;
  progressOn: number;
}> = ({ width, height, x0, head, progressX, lineY, slot, progressOn }) => (
  <svg width={width} height={height} style={{ ...abs, left: 0, top: 0, overflow: 'visible' }}>
    <path d={wavePath(x0, x0 + head, lineY, slot)} fill="none" stroke={withAlpha(c.text, 0.24)} strokeWidth={5} strokeLinecap={theme.lineCap} strokeDasharray="14 12" />
    <path
      d={wavePath(x0, progressX, lineY, slot)}
      fill="none"
      stroke={c.primary}
      strokeWidth={9}
      strokeLinecap={theme.lineCap}
      opacity={progressOn}
      style={{ filter: `drop-shadow(0 5px 0 ${withAlpha(c.primary, 0.28)})` }}
    />
  </svg>
);

/** Print-style connector: two thin ink rules, with a thick orange bar (ink outline) as progress. */
export const DoubleLine: React.FC<{ x0: number; head: number; progressX: number; lineY: number; progressOn: number }> = ({ x0, head, progressX, lineY, progressOn }) => (
  <>
    <div style={{ ...abs, left: x0, top: lineY - 6, width: head, height: 2, background: c.text }} />
    <div style={{ ...abs, left: x0, top: lineY + 4, width: head, height: 2, background: c.text }} />
    <div
      style={{
        ...abs,
        left: x0,
        top: lineY,
        width: Math.max(0, progressX - x0),
        height: 9,
        transform: 'translateY(-50%)',
        background: c.primary,
        boxShadow: `0 0 0 2px ${c.text}`,
        opacity: progressOn,
      }}
    />
  </>
);

// ─── End markers ────────────────────────────────────────────────────────────

/** The marker that travels along the line as the highlight moves. */
export const Bead: React.FC<{ kind: 'glow' | 'sun' | 'arrow'; x: number; y: number; opacity: number }> = ({ kind, x, y, opacity }) => {
  if (kind === 'sun') {
    return (
      <div
        style={{
          ...abs,
          left: x,
          top: y,
          width: 32,
          height: 32,
          margin: '-16px 0 0 -16px',
          boxSizing: 'border-box',
          borderRadius: '50%',
          background: c.secondary,
          border: `4px solid ${c.text}`,
          boxShadow: `0 5px 0 ${withAlpha(c.text, 0.2)}`,
          opacity,
        }}
      />
    );
  }
  if (kind === 'arrow') {
    return (
      <svg width={42} height={42} style={{ ...abs, left: x - 16, top: y - 21, overflow: 'visible', opacity }}>
        <polygon points="2,5 38,21 2,37 11,21" fill={c.primary} stroke={c.text} strokeWidth={3} strokeLinejoin="miter" />
      </svg>
    );
  }
  return (
    <div
      style={{
        ...abs,
        left: x,
        top: y,
        width: 22,
        height: 22,
        margin: '-11px 0 0 -11px',
        borderRadius: '50%',
        background: c.onAccent,
        boxShadow: `0 0 0 6px ${withAlpha(c.primary, 0.45)}, 0 0 30px ${withAlpha(c.primary, 0.9)}`,
        opacity,
      }}
    />
  );
};
