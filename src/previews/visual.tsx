import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../theme/theme';
import { progressAt, staggerStart } from '../motion/motion';
import { PreviewStage, type PreviewEntry } from './PreviewStage';
import { Icon } from '../components/shared/Icon';
import { IconBadge, manifest as iconBadgeManifest, type IconBadgeProps } from '../components/visual/IconBadge';
import { HeroVisual, manifest as heroVisualManifest } from '../components/visual/HeroVisual';
import { MediaFrame, manifest as mediaFrameManifest } from '../components/visual/MediaFrame';
import { Logo, manifest as logoManifest } from '../components/gallery-additions/Logo';
import {
  DeviceFrame,
  deviceHeight,
  manifest as deviceFrameManifest,
  type ScreenState,
} from '../components/visual/DeviceFrame';
import { withAlpha } from '../components/visual/helpers';
import { SketchIcon, manifest as sketchIconManifest, type SketchIconProps } from '../components/visual/SketchIcon';
import {
  StyledIcon,
  manifest as styledIconManifest,
  type StyledIconEntrance,
  type StyledIconStyle,
} from '../components/visual/StyledIcon';
import {
  IconCluster,
  manifest as iconClusterManifest,
  type IconClusterProps,
} from '../components/visual/IconCluster';
import { IconMorph, manifest as iconMorphManifest, type IconMorphProps } from '../components/visual/IconMorph';
import { AnimatedIcon, manifest as animatedIconManifest, type AnimatedIconName } from '../components/visual/AnimatedIcon';

const c = theme.colors;

/** Small mono tag naming the option combo under each variant. */
const OptionTag: React.FC<{ text: string; opacity?: number }> = ({ text, opacity = 1 }) => (
  <div
    style={{
      fontFamily: theme.fonts.mono,
      fontSize: theme.fontSizes.caption,
      color: c.textMuted,
      opacity,
      textAlign: 'center',
    }}
  >
    {text}
  </div>
);

// ─── icon-badge ─────────────────────────────────────────────────────────────

const badges: (Pick<IconBadgeProps, 'icon' | 'label' | 'shape' | 'style' | 'color'>)[] = [
  { icon: 'sun', label: 'Sunlight', shape: 'circle', style: 'duotone', color: 'primary' },
  { icon: 'battery-charging', label: 'Storage', shape: 'rounded', style: 'duotone', color: 'secondary' },
  { icon: 'zap', label: 'Grid power', shape: 'none', style: 'duotone', color: 'primary' },
  { icon: 'house', label: 'Your home', shape: 'circle', style: 'line', color: 'secondary' },
  { icon: 'leaf', label: 'Clean energy', shape: 'rounded', style: 'line', color: 'primary' },
  { icon: 'factory', label: 'Utility', shape: 'none', style: 'line', color: 'secondary' },
];

const IconBadgePreview: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rows = [grid3(200), grid3(610)];
  return (
    <PreviewStage manifest={iconBadgeManifest}>
      {badges.map((b, i) => {
        const rect = rows[Math.floor(i / 3)][i % 3];
        const start = staggerStart(10, i, 7);
        const exitAt = staggerStart(140, i, 3);
        const tagIn = progressAt(frame, fps, start + 14);
        return (
          <div
            key={b.icon}
            style={{
              ...theme.grid.style(rect),
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.space(3),
            }}
          >
            <IconBadge {...b} startFrame={start} exitFrame={exitAt} />
            <OptionTag
              text={`${b.shape} · ${b.style} · ${b.color}`}
              opacity={tagIn * (frame >= exitAt ? Math.max(0, 1 - (frame - exitAt) / 12) : 1)}
            />
          </div>
        );
      })}
    </PreviewStage>
  );
};

function grid3(y: number) {
  return theme.grid.columnsOf(3, y, 360);
}

// ─── hero-visual ────────────────────────────────────────────────────────────

const HeroVisualPreview: React.FC = () => (
  <PreviewStage manifest={heroVisualManifest}>
    <HeroVisual
      icon="brain"
      kicker="Chapter 2"
      caption="How memory actually works"
      layout="full-bleed"
      kenBurns="zoom-in"
      startFrame={0}
      exitFrame={86}
    />
    <HeroVisual
      icon="rocket"
      kicker="Launch"
      caption="From idea to orbit in 90 days"
      layout="framed"
      kenBurns="pan-left"
      color="secondary"
      startFrame={92}
    />
  </PreviewStage>
);

// ─── media-frame ────────────────────────────────────────────────────────────

const MediaFramePreview: React.FC = () => {
  const cols = theme.grid.columnsOf(3, 170, 820);
  const center: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center' };
  return (
    <PreviewStage manifest={mediaFrameManifest}>
      <div style={{ ...theme.grid.style(cols[0]), ...center }}>
        <MediaFrame frame="polaroid" placeholder="landscape" kenBurns="zoom-in" caption="Lake Bled, 6 am" width={440} height={340} startFrame={8} exitFrame={150} />
      </div>
      <div style={{ ...theme.grid.style(cols[1]), ...center }}>
        <MediaFrame frame="plain" placeholder="dusk" kenBurns="pan-right" caption="The valley at dusk" width={540} height={400} startFrame={16} exitFrame={154} />
      </div>
      <div style={{ ...theme.grid.style(cols[2]), ...center }}>
        <MediaFrame frame="circle" placeholder="night" kenBurns="zoom-out" caption="Field station" width={380} color="secondary" startFrame={24} exitFrame={158} />
      </div>
    </PreviewStage>
  );
};

// ─── device-frame ───────────────────────────────────────────────────────────

/** Phone: a simple to-do app. */
const PhoneApp: React.FC<{ s: ScreenState; startFrame: number }> = ({ s, startFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pad = theme.space(3);
  const tasks = ['Book flights', 'Water the plants', 'Call the bank', 'Draft the report'];
  const doneAt = startFrame + 52;
  const done = progressAt(frame, fps, doneAt, 'bouncy');
  return (
    <div style={{ position: 'absolute', inset: 0, padding: pad, paddingTop: s.width * 0.16, display: 'flex', flexDirection: 'column', gap: theme.space(2), fontFamily: theme.fonts.body, background: `linear-gradient(180deg, ${c.surface}, ${c.background} 40%)` }}>
      <div style={{ position: 'absolute', top: theme.space(2.5), left: pad + theme.space(1), fontSize: theme.fontSizes.caption, color: c.text, fontWeight: theme.fontWeights.semibold }}>9:41</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: theme.fontSizes.caption, color: c.textMuted }}>Tuesday</div>
          <div style={{ fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.bold, color: c.text }}>Today</div>
        </div>
        <div style={{ width: 52, height: 52, borderRadius: '50%', background: c.secondary, display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.onAccent, fontWeight: theme.fontWeights.bold, fontSize: theme.fontSizes.label }}>A</div>
      </div>
      {tasks.map((t, i) => {
        const p = progressAt(frame, fps, staggerStart(startFrame + 14, i, 5), 'snappy');
        const isDone = i === 0 ? done : 0;
        return (
          <div
            key={t}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: theme.space(2),
              padding: `${theme.space(2)}px ${theme.space(2)}px`,
              borderRadius: theme.radius,
              background: c.surfaceRaised,
              boxShadow: theme.shadows.card,
              opacity: p,
              transform: `translateX(${(1 - p) * 40}px)`,
            }}
          >
            <div
              style={{
                width: 34,
                height: 34,
                flexShrink: 0,
                borderRadius: '50%',
                border: `${theme.strokeWidth / 2}px solid ${isDone > 0.5 ? c.positive : c.muted}`,
                background: withAlpha(c.positive, isDone),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div style={{ transform: `scale(${isDone})`, display: 'flex' }}>
                <Icon name="check" size={22} color={c.onAccent} />
              </div>
            </div>
            <div style={{ fontSize: theme.fontSizes.label, color: isDone > 0.5 ? c.textMuted : c.text, textDecoration: isDone > 0.5 ? 'line-through' : 'none' }}>{t}</div>
          </div>
        );
      })}
      <div style={{ flex: 1 }} />
      <div
        style={{
          alignSelf: 'stretch',
          height: 72,
          borderRadius: theme.radius * 1.5,
          background: c.primary,
          color: c.onAccent,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.space(1),
          fontSize: theme.fontSizes.label,
          fontWeight: theme.fontWeights.semibold,
          boxShadow: `0 10px 24px ${withAlpha(c.primary, 0.4)}`,
        }}
      >
        <Icon name="plus" size={26} color={c.onAccent} /> New task
      </div>
    </div>
  );
};

/** Browser: a landing page whose button reacts to the cursor click. */
const LandingPage: React.FC<{ s: ScreenState }> = ({ s }) => {
  const pad = theme.space(6);
  const k = s.clicked;
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: theme.fonts.body, background: `radial-gradient(ellipse at 80% 30%, ${withAlpha(c.primary, 0.18)}, transparent 55%), ${c.background}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(4), padding: `${theme.space(3)}px ${pad}px` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(1.5), color: c.text, fontWeight: theme.fontWeights.bold, fontSize: theme.fontSizes.label }}>
          <div style={{ width: 28, height: 28, borderRadius: theme.radius / 2, background: c.primary }} /> Brightly
        </div>
        <div style={{ flex: 1 }} />
        {['Product', 'Pricing', 'Docs'].map((l) => (
          <div key={l} style={{ color: c.textMuted, fontSize: theme.fontSizes.caption }}>{l}</div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: pad, top: s.height * 0.2, width: s.width * 0.5 }}>
        <div style={{ color: c.text, fontSize: theme.fontSizes.h2, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.tight, letterSpacing: theme.letterSpacing.tight }}>
          Ship faster with fewer meetings
        </div>
        <div style={{ color: c.textMuted, fontSize: theme.fontSizes.label, lineHeight: theme.lineHeights.normal, marginTop: theme.space(2.5) }}>
          Async updates your whole team actually reads.
        </div>
        <div
          style={{
            marginTop: theme.space(4),
            display: 'inline-flex',
            alignItems: 'center',
            gap: theme.space(1.5),
            height: 68,
            padding: `0 ${theme.space(4)}px`,
            borderRadius: theme.radius,
            background: k > 0.5 ? c.positive : c.primary,
            color: c.onAccent,
            fontSize: theme.fontSizes.label,
            fontWeight: theme.fontWeights.semibold,
            boxShadow: `0 12px 28px ${withAlpha(k > 0.5 ? c.positive : c.primary, 0.45)}`,
            transform: `scale(${1 + Math.sin(Math.min(1, k) * Math.PI) * 0.06})`,
          }}
        >
          <Icon name={k > 0.5 ? 'check' : 'arrow-right'} size={26} color={c.onAccent} />
          {k > 0.5 ? "You're in!" : 'Get started'}
        </div>
      </div>
      {/* Product mock card on the right */}
      <div style={{ position: 'absolute', right: pad, top: s.height * 0.2, width: s.width * 0.32, height: s.height * 0.56, borderRadius: theme.radius * 1.5, background: c.surface, boxShadow: theme.shadows.raised, border: `${theme.strokeWidth / 2}px solid ${c.border}`, padding: theme.space(3), boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: theme.space(2) }}>
        <div style={{ color: c.textMuted, fontSize: theme.fontSizes.caption }}>Weekly focus time</div>
        <div style={{ color: c.text, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.bold }}>+38%</div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: theme.space(1.5) }}>
          {[40, 55, 48, 70, 92].map((v, i) => (
            <div key={i} style={{ flex: 1, height: `${v}%`, borderRadius: `${theme.radius / 2}px ${theme.radius / 2}px 0 0`, background: i === 4 ? c.primary : c.muted }} />
          ))}
        </div>
      </div>
    </div>
  );
};

/** Laptop: an analytics dashboard with an Export button that gets clicked. */
const Dashboard: React.FC<{ s: ScreenState; startFrame: number }> = ({ s, startFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pad = theme.space(4);
  const toast = s.clickFrame !== undefined ? progressAt(frame, fps, s.clickFrame + 4, 'bouncy') : 0;
  const kpis = [
    { label: 'Visitors', value: '48.2k', color: c.primary },
    { label: 'Sign-ups', value: '3,914', color: c.secondary },
    { label: 'Conversion', value: '8.1%', color: c.positive },
  ];
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', fontFamily: theme.fonts.body, background: c.background }}>
      <div style={{ width: s.width * 0.09, background: c.surface, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(4), paddingTop: theme.space(4) }}>
        {['layout-dashboard', 'chart-line', 'users', 'settings'].map((n, i) => (
          <Icon key={n} name={n} size={32} color={i === 0 ? c.primary : c.textMuted} />
        ))}
      </div>
      <div style={{ flex: 1, padding: pad, display: 'flex', flexDirection: 'column', gap: theme.space(3) }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ color: c.text, fontSize: theme.fontSizes.body, fontWeight: theme.fontWeights.bold, flex: 1 }}>Overview</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(1), height: 52, padding: `0 ${theme.space(3)}px`, borderRadius: theme.radius, background: s.clicked > 0.5 ? c.primary : c.surfaceRaised, border: `${theme.strokeWidth / 2}px solid ${s.clicked > 0.5 ? c.primary : c.border}`, color: c.text, fontSize: theme.fontSizes.caption, fontWeight: theme.fontWeights.semibold }}>
            <Icon name="download" size={22} color={c.text} /> Export
          </div>
        </div>
        <div style={{ display: 'flex', gap: theme.space(2.5) }}>
          {kpis.map((k, i) => {
            const p = progressAt(frame, fps, staggerStart(startFrame + 14, i, 5), 'snappy');
            return (
              <div key={k.label} style={{ flex: 1, padding: theme.space(2.5), borderRadius: theme.radius, background: c.surface, borderTop: `${theme.strokeWidth}px solid ${k.color}`, boxShadow: theme.shadows.card, opacity: p, transform: `translateY(${(1 - p) * 20}px)` }}>
                <div style={{ color: c.textMuted, fontSize: theme.fontSizes.caption }}>{k.label}</div>
                <div style={{ color: c.text, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.bold }}>{k.value}</div>
              </div>
            );
          })}
        </div>
        <div style={{ flex: 1, borderRadius: theme.radius, background: c.surface, boxShadow: theme.shadows.card, padding: theme.space(2.5), display: 'flex', alignItems: 'flex-end', gap: theme.space(1.5) }}>
          {[30, 42, 38, 55, 50, 64, 60, 72, 68, 85, 80, 96].map((v, i) => {
            const p = progressAt(frame, fps, staggerStart(startFrame + 20, i, 2));
            return <div key={i} style={{ flex: 1, height: `${v * p}%`, borderRadius: `${theme.radius / 2}px ${theme.radius / 2}px 0 0`, background: i === 11 ? c.primary : withAlpha(c.primary, 0.35) }} />;
          })}
        </div>
      </div>
      {toast > 0 && (
        <div style={{ position: 'absolute', right: pad, bottom: pad, display: 'flex', alignItems: 'center', gap: theme.space(1.5), padding: `${theme.space(2)}px ${theme.space(3)}px`, borderRadius: theme.radius, background: c.surfaceRaised, border: `${theme.strokeWidth / 2}px solid ${c.positive}`, boxShadow: theme.shadows.raised, color: c.text, fontSize: theme.fontSizes.label, opacity: Math.min(1, toast * 2), transform: `translateY(${(1 - toast) * 30}px)` }}>
          <Icon name="circle-check" size={28} color={c.positive} /> Report exported
        </div>
      )}
    </div>
  );
};

const DeviceFramePreview: React.FC = () => {
  const phoneW = 380;
  const browserW = 1100;
  const laptopW = 1240;
  const phoneH = deviceHeight('phone', phoneW);
  const browserH = deviceHeight('browser', browserW);
  const laptopH = deviceHeight('laptop', laptopW);
  const gap = theme.space(12);
  const left = (theme.video.width - phoneW - gap - browserW) / 2;
  const top = 150;
  const laptopStart = 108;
  return (
    <PreviewStage manifest={deviceFrameManifest}>
      <div style={{ position: 'absolute', left, top }}>
        <DeviceFrame device="phone" width={phoneW} startFrame={6} exitFrame={96}>
          {(s) => <PhoneApp s={s} startFrame={6} />}
        </DeviceFrame>
      </div>
      <div style={{ position: 'absolute', left: left + phoneW + gap, top: top + (phoneH - browserH) / 2 }}>
        <DeviceFrame
          device="browser"
          width={browserW}
          url="brightly.app"
          startFrame={0}
          exitFrame={100}
          cursor={{ from: { x: 820, y: 560 }, to: { x: 170, y: 368 }, moveAt: 34, moveDuration: 26 }}
        >
          {(s) => <LandingPage s={s} />}
        </DeviceFrame>
      </div>
      <div style={{ position: 'absolute', left: (theme.video.width - laptopW) / 2, top: top + (theme.video.height - top - laptopH) / 2 - theme.space(2) }}>
        <DeviceFrame
          device="laptop"
          width={laptopW}
          url="app.brightly.com/overview"
          startFrame={laptopStart}
          cursor={{ from: { x: 520, y: 520 }, to: { x: 880, y: 64 }, moveAt: 24, moveDuration: 22 }}
        >
          {(s) => <Dashboard s={s} startFrame={laptopStart} />}
        </DeviceFrame>
      </div>
    </PreviewStage>
  );
};

// ─── shared bits for the icon previews ──────────────────────────────────────

/** Tag that fades in at `at` and out at `out` (preview-only chrome). */
const TimedTag: React.FC<{ text: string; at: number; out?: number }> = ({ text, at, out }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tagIn = progressAt(frame, fps, at);
  const tagOut = out !== undefined && frame >= out ? Math.max(0, 1 - (frame - out) / 12) : 1;
  return <OptionTag text={text} opacity={tagIn * tagOut} />;
};

const cellStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.space(3),
};

/** `count` equal cells across the content width (any count, unlike grid.columnsOf). */
const cells = (count: number, y: number, height: number) =>
  Array.from({ length: count }, (_, i) => ({
    x: theme.grid.marginX + (theme.grid.contentWidth / count) * i,
    y,
    width: theme.grid.contentWidth / count,
    height,
  }));

// ─── sketch-icon ────────────────────────────────────────────────────────────

type SketchDemo = Pick<SketchIconProps, 'icon' | 'label' | 'style' | 'fillAfter' | 'pen' | 'erase' | 'boil' | 'color'>;

const sketches: SketchDemo[] = [
  { icon: 'sun', label: 'Sun', style: 'clean', color: 'secondary' },
  { icon: 'heart', label: 'Heart', style: 'clean', fillAfter: true, color: 'negative' },
  { icon: 'rocket', label: 'Rocket', style: 'clean', pen: true, color: 'primary' },
  { icon: 'leaf', label: 'Leaf', style: 'clean', fillAfter: true, pen: true, color: 'positive' },
  { icon: 'lightbulb', label: 'Idea', style: 'clean', erase: true, color: 'text' },
  { icon: 'house', label: 'Home', style: 'sketchy', color: 'primary' },
  { icon: 'brain', label: 'Brain', style: 'sketchy', fillAfter: true, color: 'secondary' },
  { icon: 'bike', label: 'Bike', style: 'sketchy', pen: true, color: 'text' },
  { icon: 'coffee', label: 'Coffee', style: 'sketchy', fillAfter: true, boil: true, color: 'secondary' },
  { icon: 'globe', label: 'World', style: 'sketchy', erase: true, color: 'primary' },
];

const sketchTag = (s: SketchDemo): string =>
  [s.style, s.fillAfter && 'fillAfter', s.pen && 'pen', s.boil && 'boil', s.erase && 'erase'].filter(Boolean).join(' · ');

const SketchIconPreview: React.FC = () => {
  const rows = [cells(5, 140, 410), cells(5, 580, 410)];
  return (
    <PreviewStage manifest={sketchIconManifest}>
      {sketches.map((s, i) => {
        const rect = rows[Math.floor(i / 5)][i % 5];
        const start = staggerStart(6, i, 10);
        const exitAt = staggerStart(176, i, 2);
        return (
          <div key={s.icon} style={{ ...theme.grid.style(rect), ...cellStyle }}>
            <SketchIcon {...s} size={190} drawFrames={42} startFrame={start} exitFrame={exitAt} />
            <TimedTag text={sketchTag(s)} at={start + 10} out={exitAt} />
          </div>
        );
      })}
    </PreviewStage>
  );
};

// ─── styled-icon ────────────────────────────────────────────────────────────

const styledDemos: { style: StyledIconStyle; entrance: StyledIconEntrance; color: 'primary' | 'secondary' }[] = [
  { style: 'line', entrance: 'pop', color: 'primary' },
  { style: 'duotone', entrance: 'spin-in', color: 'secondary' },
  { style: 'solid', entrance: 'drop', color: 'primary' },
  { style: 'glow', entrance: 'draw', color: 'secondary' },
  { style: 'outline-badge', entrance: 'flip', color: 'primary' },
  { style: 'gradient-tile', entrance: 'draw', color: 'primary' },
  { style: 'stamp', entrance: 'pop', color: 'secondary' },
  { style: 'sticker', entrance: 'drop', color: 'primary' },
];

const StyledIconPreview: React.FC = () => {
  const rows = [cells(4, 150, 400), cells(4, 580, 400)];
  return (
    <PreviewStage manifest={styledIconManifest}>
      {styledDemos.map((d, i) => {
        const rect = rows[Math.floor(i / 4)][i % 4];
        const start = staggerStart(8, i, 8);
        const exitAt = staggerStart(128, i, 2);
        return (
          <div key={d.style} style={{ ...theme.grid.style(rect), ...cellStyle, gap: theme.space(4) }}>
            <StyledIcon icon="rocket" {...d} size={210} startFrame={start} exitFrame={exitAt} />
            <TimedTag text={`${d.style} · ${d.entrance}`} at={start + 12} out={exitAt} />
          </div>
        );
      })}
    </PreviewStage>
  );
};

// ─── icon-cluster ───────────────────────────────────────────────────────────

const clusterDemos: { left: number; top: number; tag: string; props: IconClusterProps }[] = [
  {
    left: 96,
    top: 170,
    tag: 'row · outline-badge',
    props: {
      arrangement: 'row',
      width: 860,
      height: 220,
      iconSize: 104,
      items: [
        { icon: 'sun', label: 'Light' },
        { icon: 'droplet', label: 'Water' },
        { icon: 'wind', label: 'Air' },
        { icon: 'sprout', label: 'Soil' },
        { icon: 'thermometer', label: 'Heat' },
      ],
    },
  },
  {
    left: 1040,
    top: 150,
    tag: 'arc · glow · secondary',
    props: {
      arrangement: 'arc',
      iconStyle: 'glow',
      color: 'secondary',
      width: 784,
      height: 270,
      iconSize: 104,
      items: [{ icon: 'moon' }, { icon: 'sunrise' }, { icon: 'sun' }, { icon: 'sunset' }, { icon: 'star' }],
    },
  },
  {
    left: 96,
    top: 520,
    tag: 'orbit · solid (slow turn)',
    props: {
      arrangement: 'orbit',
      iconStyle: 'solid',
      width: 520,
      height: 450,
      iconSize: 88,
      items: [
        { icon: 'globe' },
        { icon: 'satellite' },
        { icon: 'wifi' },
        { icon: 'smartphone' },
        { icon: 'radio-tower' },
        { icon: 'cloud' },
      ],
    },
  },
  {
    left: 690,
    top: 560,
    tag: 'scatter · sticker · secondary',
    props: {
      arrangement: 'scatter',
      iconStyle: 'sticker',
      color: 'secondary',
      entrance: 'drop',
      width: 600,
      height: 380,
      iconSize: 104,
      items: [
        { icon: 'pizza' },
        { icon: 'apple' },
        { icon: 'ice-cream-cone' },
        { icon: 'cherry' },
        { icon: 'croissant' },
        { icon: 'cookie' },
      ],
    },
  },
  {
    left: 1340,
    top: 600,
    tag: 'stack · flip',
    props: {
      arrangement: 'stack',
      entrance: 'flip',
      width: 484,
      height: 300,
      iconSize: 130,
      items: [{ icon: 'music' }, { icon: 'camera' }, { icon: 'gamepad-2' }, { icon: 'book-open' }, { icon: 'palette' }],
    },
  },
];

const IconClusterPreview: React.FC = () => (
  <PreviewStage manifest={iconClusterManifest}>
    {clusterDemos.map((d, i) => {
      const start = staggerStart(8, i, 14);
      const width = d.props.width ?? 0;
      const height = d.props.height ?? 0;
      return (
        <React.Fragment key={d.tag}>
          <div style={{ position: 'absolute', left: d.left, top: d.top }}>
            <IconCluster {...d.props} startFrame={start} exitFrame={190} />
          </div>
          <div style={{ position: 'absolute', left: d.left, top: d.top + height + theme.space(2), width }}>
            <TimedTag text={d.tag} at={start + 16} out={190} />
          </div>
        </React.Fragment>
      );
    })}
  </PreviewStage>
);

// ─── icon-morph ─────────────────────────────────────────────────────────────

const morphDemos: { tag: string; props: Pick<IconMorphProps, 'steps' | 'shape' | 'color'> }[] = [
  {
    tag: 'circle · primary',
    props: {
      shape: 'circle',
      color: 'primary',
      steps: [
        { icon: 'bean', label: 'Seed' },
        { icon: 'sprout', at: 58, label: 'Sprout' },
        { icon: 'tree-deciduous', at: 108, label: 'Tree' },
      ],
    },
  },
  {
    tag: 'rounded · secondary',
    props: {
      shape: 'rounded',
      color: 'secondary',
      steps: [
        { icon: 'cloud-rain', label: 'Rain' },
        { icon: 'cloud-sun', at: 68, label: 'Clearing' },
        { icon: 'sun', at: 118, label: 'Sunshine' },
      ],
    },
  },
  {
    tag: 'none · primary',
    props: {
      shape: 'none',
      color: 'primary',
      steps: [
        { icon: 'egg', label: 'Egg' },
        { icon: 'bird', at: 88, label: 'Bird' },
      ],
    },
  },
];

const IconMorphPreview: React.FC = () => {
  const cols = theme.grid.columnsOf(3, 190, 760);
  return (
    <PreviewStage manifest={iconMorphManifest}>
      {morphDemos.map((d, i) => {
        const start = staggerStart(8, i, 8);
        return (
          <div key={d.tag} style={{ ...theme.grid.style(cols[i]), ...cellStyle, gap: theme.space(5) }}>
            <IconMorph {...d.props} size={260} startFrame={start} exitFrame={164} />
            <TimedTag text={d.tag} at={start + 12} out={164} />
          </div>
        );
      })}
    </PreviewStage>
  );
};

// ─── animated-icon ──────────────────────────────────────────────────────────

const animatedNames: AnimatedIconName[] = [
  'sun-rays',
  'heartbeat',
  'loading-ring',
  'wifi-signal',
  'battery-charge',
  'clock-hands',
  'rain-cloud',
  'gear-spin',
];

const AnimatedIconPreview: React.FC = () => {
  const rows = [cells(4, 150, 400), cells(4, 580, 400)];
  return (
    <PreviewStage manifest={animatedIconManifest}>
      {animatedNames.map((name, i) => {
        const rect = rows[Math.floor(i / 4)][i % 4];
        const start = staggerStart(6, i, 5);
        const tone = i % 2 === 0 ? 'secondary' : 'primary';
        return (
          <div key={name} style={{ ...theme.grid.style(rect), ...cellStyle, gap: theme.space(4) }}>
            <AnimatedIcon name={name} color={tone} size={210} startFrame={start} exitFrame={166} />
            <TimedTag text={`${name} · ${tone}`} at={start + 10} out={166} />
          </div>
        );
      })}
    </PreviewStage>
  );
};

const LogoPreview: React.FC = () => (
  <PreviewStage manifest={logoManifest}>
    <div style={{ position: 'absolute', left: 96, top: 220, width: 1728, height: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 120 }}>
      <Logo name="Acme" icon="zap" size="lg" caption="Payments" startFrame={6} />
      <Logo name="Northwind" icon="compass" size="lg" startFrame={14} />
      <Logo name="Globex" icon="globe" size="lg" startFrame={22} />
    </div>
  </PreviewStage>
);

export const visualPreviews: PreviewEntry[] = [
  { id: 'logo', component: LogoPreview, durationInFrames: 90 },
  { id: 'icon-badge', component: IconBadgePreview, durationInFrames: 165 },
  { id: 'hero-visual', component: HeroVisualPreview, durationInFrames: 180 },
  { id: 'media-frame', component: MediaFramePreview, durationInFrames: 175 },
  { id: 'device-frame', component: DeviceFramePreview, durationInFrames: 180 },
  { id: 'sketch-icon', component: SketchIconPreview, durationInFrames: 210 },
  { id: 'styled-icon', component: StyledIconPreview, durationInFrames: 150 },
  { id: 'icon-cluster', component: IconClusterPreview, durationInFrames: 210 },
  { id: 'icon-morph', component: IconMorphPreview, durationInFrames: 180 },
  { id: 'animated-icon', component: AnimatedIconPreview, durationInFrames: 180 },
];
