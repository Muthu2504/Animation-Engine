/**
 * Demo scenes used only by the camera previews, so each camera has something
 * recognisable to move over. Not part of the component library (no manifest).
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { theme } from '../../theme/theme';
import { Icon } from '../shared/Icon';
import { Card } from '../layout/Card';
import { Connector } from '../relations/Connector';
import { BarChart } from '../data/BarChart';
import { seededRandom, withAlpha } from './cameraKit';

const C = theme.colors;

// ─── "How a web page reaches you" — a 3840 × 2160 world ─────────────────────

export const WORLD = { width: 3840, height: 2160 };

export interface WorldNode {
  id: string;
  icon: string;
  title: string;
  note: string;
  x: number;
  y: number;
  color?: 'primary' | 'secondary' | 'positive';
}

const NODE_W = 520;
const NODE_H = 250;

export const WORLD_NODES: WorldNode[] = [
  { id: 'laptop', icon: 'laptop', title: 'Your laptop', note: 'You type example.com', x: 240, y: 760 },
  { id: 'router', icon: 'wifi', title: 'Wi-Fi router', note: 'Sends the request out of your home', x: 980, y: 300 },
  { id: 'isp', icon: 'radio-tower', title: 'Internet provider', note: 'Your gateway to the wider internet', x: 1700, y: 820 },
  { id: 'dns', icon: 'book-open', title: 'DNS server', note: 'Looks up the address: 93.184.216.34', x: 1700, y: 1480, color: 'secondary' },
  { id: 'cable', icon: 'globe', title: 'Undersea cables', note: 'Light pulses cross the ocean', x: 2480, y: 300 },
  { id: 'dc', icon: 'server', title: 'Data centre', note: 'The server sends the page back', x: 3080, y: 1000, color: 'positive' },
];

export const nodeCenter = (id: string): { x: number; y: number } => {
  const n = WORLD_NODES.find((m) => m.id === id) ?? WORLD_NODES[0];
  return { x: n.x + NODE_W / 2, y: n.y + NODE_H / 2 };
};

const edge = (id: string, side: 'l' | 'r' | 't' | 'b'): { x: number; y: number } => {
  const n = WORLD_NODES.find((m) => m.id === id) ?? WORLD_NODES[0];
  switch (side) {
    case 'l':
      return { x: n.x - 12, y: n.y + NODE_H / 2 };
    case 'r':
      return { x: n.x + NODE_W + 12, y: n.y + NODE_H / 2 };
    case 't':
      return { x: n.x + NODE_W / 2, y: n.y - 12 };
    case 'b':
      return { x: n.x + NODE_W / 2, y: n.y + NODE_H + 12 };
  }
};

export const InternetWorld: React.FC = () => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: WORLD.width, height: WORLD.height }}>
    {/* dotted grid paper */}
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: C.background,
        backgroundImage: `radial-gradient(${withAlpha(C.muted, 0.55)} 2px, transparent 2.5px)`,
        backgroundSize: '48px 48px',
      }}
    />
    {/* soft zones */}
    {[
      { x: 120, y: 250, w: 1480, h: 910, label: 'YOUR HOME' },
      { x: 2940, y: 760, w: 820, h: 760, label: 'THE WEBSITE' },
    ].map((z) => (
      <div
        key={z.label}
        style={{
          position: 'absolute',
          left: z.x,
          top: z.y,
          width: z.w,
          height: z.h,
          borderRadius: theme.radius * 3,
          border: `2px dashed ${C.border}`,
          backgroundColor: withAlpha(C.surface, 0.35),
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: theme.space(4),
            bottom: theme.space(3),
            color: C.textMuted,
            fontFamily: theme.fonts.body,
            fontSize: theme.fontSizes.label,
            fontWeight: theme.fontWeights.semibold,
            letterSpacing: theme.letterSpacing.wide,
          }}
        >
          {z.label}
        </div>
      </div>
    ))}
    {/* title */}
    <div
      style={{
        position: 'absolute',
        left: WORLD.width / 2 - 1300,
        top: 80,
        color: C.text,
        fontFamily: theme.fonts.heading,
        fontSize: theme.fontSizes.display * 1.4,
        fontWeight: theme.fontWeights.bold,
        letterSpacing: theme.letterSpacing.tight,
        lineHeight: theme.lineHeights.tight,
        width: 2600,
        textAlign: 'center',
      }}
    >
      How a web page reaches you
    </div>
    {/* connections */}
    <Connector from={edge('laptop', 't')} to={edge('router', 'l')} shape="curve" bend={-0.25} packet={{ count: 2, periodFrames: 40 }} label="request" startFrame={8} />
    <Connector from={edge('router', 'r')} to={edge('isp', 't')} shape="curve" bend={-0.25} packet={{ count: 2, periodFrames: 40 }} startFrame={12} />
    <Connector from={edge('isp', 'b')} to={edge('dns', 't')} style="dashed" tone="secondary" startHead="arrow" label="where is example.com?" startFrame={16} />
    <Connector from={edge('isp', 'r')} to={edge('cable', 'l')} shape="curve" bend={0.2} packet={{ count: 3, periodFrames: 36 }} startFrame={16} />
    <Connector from={edge('cable', 'r')} to={edge('dc', 't')} shape="curve" bend={-0.3} packet={{ count: 3, periodFrames: 36 }} startFrame={20} />
    <Connector
      from={edge('dc', 'b')}
      to={edge('laptop', 'b')}
      shape="arc-over"
      bend={-0.3}
      startFrame={26}
      tone="positive"
      style="glow"
      packet={{ count: 4, periodFrames: 70, tone: 'positive' }}
      label="the page comes back"
      labelTone="positive"
    />
    {/* nodes */}
    {WORLD_NODES.map((n, i) => (
      <div key={n.id} style={{ position: 'absolute', left: n.x, top: n.y }}>
        <Card title={n.title} icon={n.icon} variant="accent-top" color={n.color ?? 'primary'} width={NODE_W} height={NODE_H} padding="md" startFrame={i * 4}>
          <div style={{ color: C.textMuted, fontSize: theme.fontSizes.body }}>{n.note}</div>
        </Card>
      </div>
    ))}
  </div>
);

/** Far parallax layer: faint network dots well beyond the world edges. */
export const WorldFarLayer: React.FC = () => {
  const rand = seededRandom(42);
  const dots = Array.from({ length: 70 }, () => ({ x: -800 + rand() * 5400, y: -600 + rand() * 3400, r: 6 + rand() * 18 }));
  return (
    <svg width={5400} height={3400} style={{ position: 'absolute', left: -800, top: -600, overflow: 'visible' }}>
      {dots.map((d, i) => (
        <circle key={i} cx={d.x + 800} cy={d.y + 600} r={d.r} fill="none" stroke={withAlpha(C.primary, 0.25)} strokeWidth={theme.strokeWidth} />
      ))}
    </svg>
  );
};

/** Near parallax layer: big soft bokeh discs drifting in front. */
export const WorldNearLayer: React.FC = () => {
  const rand = seededRandom(7);
  const dots = Array.from({ length: 14 }, () => ({ x: rand() * 3840, y: rand() * 2160, r: 30 + rand() * 60 }));
  return (
    <>
      {dots.map((d, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: d.x - d.r,
            top: d.y - d.r,
            width: d.r * 2,
            height: d.r * 2,
            borderRadius: '50%',
            backgroundColor: withAlpha(i % 3 === 0 ? C.secondary : C.primary, 0.12),
            filter: 'blur(6px)',
          }}
        />
      ))}
    </>
  );
};

// ─── A 1920 × 1080 analytics dashboard (for camera-tilt-3d) ─────────────────

const Stat: React.FC<{ icon: string; label: string; value: string; delta: string; up: boolean }> = ({ icon, label, value, delta, up }) => (
  <div
    style={{
      flex: 1,
      backgroundColor: C.surface,
      border: `2px solid ${C.border}`,
      borderRadius: theme.radius,
      padding: theme.space(4),
      display: 'flex',
      flexDirection: 'column',
      gap: theme.space(1),
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(1.5), color: C.textMuted, fontSize: theme.fontSizes.label }}>
      <Icon name={icon} size={28} color={C.primary} />
      {label}
    </div>
    <div style={{ color: C.text, fontSize: theme.fontSizes.h2, fontWeight: theme.fontWeights.bold, fontFamily: theme.fonts.heading }}>{value}</div>
    <div style={{ color: up ? C.positive : C.negative, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.semibold }}>{delta}</div>
  </div>
);

export const DemoDashboard: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.background, padding: theme.space(8), boxSizing: 'border-box', fontFamily: theme.fonts.body, gap: theme.space(4), display: 'flex', flexDirection: 'column' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(2) }}>
        <div style={{ width: 56, height: 56, borderRadius: theme.radius, backgroundColor: C.primary, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="activity" size={32} color={C.onAccent} />
        </div>
        <div style={{ color: C.text, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.bold, fontFamily: theme.fonts.heading }}>Website traffic</div>
      </div>
      <div style={{ color: C.textMuted, fontSize: theme.fontSizes.label, border: `2px solid ${C.border}`, borderRadius: theme.radius, padding: `${theme.space(1)}px ${theme.space(2)}px` }}>
        Last 7 days
      </div>
    </div>
    <div style={{ display: 'flex', gap: theme.space(3) }}>
      <Stat icon="users" label="Visitors" value="48,210" delta="▲ 12% vs last week" up />
      <Stat icon="timer" label="Avg. load time" value="1.4 s" delta="▼ 0.3 s faster" up />
      <Stat icon="mouse-pointer-click" label="Bounce rate" value="38%" delta="▲ 4% — check mobile" up={false} />
    </div>
    <div style={{ flex: 1, backgroundColor: C.surface, border: `2px solid ${C.border}`, borderRadius: theme.radius, padding: theme.space(4), position: 'relative' }}>
      <div style={{ color: C.text, fontSize: theme.fontSizes.body, fontWeight: theme.fontWeights.semibold }}>Visitors per day (thousands)</div>
      <div style={{ position: 'absolute', left: theme.space(6), top: theme.space(12) }}>
        <BarChart
          width={1600}
          height={440}
          startFrame={30}
          data={[
            { label: 'Mon', value: 5.1 },
            { label: 'Tue', value: 6.4 },
            { label: 'Wed', value: 7.2 },
            { label: 'Thu', value: 6.8 },
            { label: 'Fri', value: 9.6, highlight: true },
            { label: 'Sat', value: 7.0 },
            { label: 'Sun', value: 6.1 },
          ]}
        />
      </div>
    </div>
  </AbsoluteFill>
);
