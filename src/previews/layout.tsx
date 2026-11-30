import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { theme } from '../theme/theme';
import { liveArray } from '../theme/live';
import { PreviewStage, type PreviewEntry } from './PreviewStage';
import { sceneMode } from './sceneMode';
import { Icon } from '../components/shared/Icon';
import { withAlpha } from '../components/layout/helpers';
import { Background, manifest as backgroundManifest, type BackgroundIntensity, type BackgroundVariant } from '../components/layout/Background';
import { Card, manifest as cardManifest, type CardEntrance, type CardVariant } from '../components/layout/Card';
import { SplitScreen, manifest as splitScreenManifest } from '../components/layout/SplitScreen';
import { Reveal, manifest as revealManifest, type RevealType } from '../components/layout/Reveal';
import { LowerThird, manifest as lowerThirdManifest, type LowerThirdVariant } from '../components/layout/LowerThird';
import { ChapterCard, manifest as chapterCardManifest } from '../components/layout/ChapterCard';
import { CaptionBar, manifest as captionBarManifest } from '../components/layout/CaptionBar';
import { ProgressTracker, manifest as progressTrackerManifest } from '../components/layout/ProgressTracker';
import { Note, manifest as noteManifest } from '../components/layout/Note';
import { FrameLayout, manifest as frameLayoutManifest, type FrameLayoutName } from '../components/layout/FrameLayout';

const C = theme.colors;
const G = theme.grid;
const { width: W, height: H } = theme.video;

/** Top of the usable stage, below the metadata strip. */
const STAGE_TOP = 140;

/** Small mono tag naming the variant on show. */
const Tag: React.FC<{ children: React.ReactNode; chip?: boolean; style?: React.CSSProperties }> = ({ children, chip = false, style }) => sceneMode.on ? null : (
  <div
    style={{
      fontFamily: theme.fonts.mono,
      fontSize: theme.fontSizes.caption,
      fontWeight: theme.fontWeights.medium,
      color: chip ? C.text : C.textMuted,
      whiteSpace: 'nowrap',
      ...(chip
        ? { padding: `${theme.space(0.75)}px ${theme.space(1.5)}px`, borderRadius: theme.radius, backgroundColor: C.scrim, border: `1px solid ${C.border}` }
        : null),
      ...style,
    }}
  >
    {children}
  </div>
);

/** Name tag for bare (full-canvas) previews, pinned top-left. */
const CornerTag: React.FC<{ name: string; detail: string }> = ({ name, detail }) => (
  <div style={{ position: 'absolute', left: theme.space(5), top: theme.space(4) }}>
    <Tag chip>
      <span style={{ color: C.primary }}>{name}</span> · {detail}
    </Tag>
  </div>
);

/** A scaled-down 1920×1080 canvas, for showing full-canvas variants side by side. */
const MiniCanvas: React.FC<{ width: number; children: React.ReactNode }> = ({ width, children }) => {
  const scale = width / W;
  return (
    <div
      style={{
        position: 'relative',
        width,
        height: H * scale,
        overflow: 'hidden',
        borderRadius: theme.radius,
        border: `1px solid ${C.border}`,
        backgroundColor: C.background,
      }}
    >
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${scale})`, transformOrigin: '0 0' }}>{children}</div>
    </div>
  );
};

const Headline: React.FC<{ kicker: string; title: string; body: string }> = ({ kicker, title, body }) => (
  <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: `0 ${G.marginX}px` }}>
    <div style={{ fontFamily: theme.fonts.mono, fontSize: theme.fontSizes.label, letterSpacing: theme.letterSpacing.wide, textTransform: 'uppercase', color: C.primary }}>{kicker}</div>
    <div
      style={{
        marginTop: theme.space(2),
        fontFamily: theme.fonts.heading,
        fontSize: theme.fontSizes.h1,
        fontWeight: theme.fontWeights.bold,
        lineHeight: theme.lineHeights.tight,
        letterSpacing: theme.letterSpacing.tight,
        color: C.text,
      }}
    >
      {title}
    </div>
    <div style={{ marginTop: theme.space(3), maxWidth: G.spanWidth(10), fontSize: theme.fontSizes.body, lineHeight: theme.lineHeights.normal, color: C.textMuted }}>{body}</div>
  </AbsoluteFill>
);

// ─── background ─────────────────────────────────────────────────────────────

const BG_TILES: { variant: BackgroundVariant; intensity: BackgroundIntensity; grain?: boolean }[] = [
  { variant: 'solid', intensity: 'medium', grain: true },
  { variant: 'mesh-gradient', intensity: 'medium' },
  { variant: 'grid', intensity: 'medium' },
  { variant: 'dots', intensity: 'medium' },
  { variant: 'rays', intensity: 'medium' },
  { variant: 'waves', intensity: 'medium' },
  { variant: 'particles', intensity: 'bold' },
  { variant: 'spotlight-vignette', intensity: 'medium' },
  { variant: 'blueprint', intensity: 'medium' },
];

const BackgroundPreview: React.FC = () => {
  const cols = 3;
  const gapX = G.gutter;
  const gapY = theme.space(2.5);
  const tileW = (G.contentWidth - gapX * (cols - 1)) / cols;
  const tileH = 286;
  return (
    <PreviewStage manifest={backgroundManifest}>
      {BG_TILES.map((tile, i) => (
        <div
          key={tile.variant}
          style={{
            position: 'absolute',
            left: G.marginX + (i % cols) * (tileW + gapX),
            top: 120 + Math.floor(i / cols) * (tileH + gapY),
            width: tileW,
            height: tileH,
            overflow: 'hidden',
            borderRadius: theme.radius,
            border: `1px solid ${C.border}`,
          }}
        >
          <Background variant={tile.variant} intensity={tile.intensity} grain={tile.grain} startFrame={i * 3} />
          <div style={{ position: 'absolute', left: theme.space(1.5), bottom: theme.space(1.5) }}>
            <Tag chip>
              {tile.variant} · {tile.intensity}
              {tile.grain ? ' · grain' : ''}
            </Tag>
          </div>
        </div>
      ))}
    </PreviewStage>
  );
};

const BG_FULL: { variant: BackgroundVariant; intensity: BackgroundIntensity; grain: boolean; kicker: string; title: string; body: string }[] = [
  {
    variant: 'mesh-gradient',
    intensity: 'subtle',
    grain: true,
    kicker: 'Earth science',
    title: 'The Water Cycle',
    body: 'Every drop you drink has been rain, river, ocean and cloud many times before.',
  },
  {
    variant: 'particles',
    intensity: 'subtle',
    grain: false,
    kicker: 'Immunology',
    title: 'How Vaccines Work',
    body: 'A safe rehearsal that teaches your immune system to recognise the real thing.',
  },
  {
    variant: 'blueprint',
    intensity: 'subtle',
    grain: false,
    kicker: 'Networks',
    title: 'How the Internet Works',
    body: 'Your message is cut into packets, routed across the world and rebuilt on arrival.',
  },
];
const BG_FULL_STEP = 70;

const BackgroundFullPreview: React.FC = () => (
  <PreviewStage manifest={backgroundManifest} bare>
    {BG_FULL.map((s, i) => (
      <Sequence key={s.variant} from={i * BG_FULL_STEP} durationInFrames={BG_FULL_STEP} layout="none">
        <Background variant={s.variant} intensity={s.intensity} grain={s.grain} exitFrame={BG_FULL_STEP - 12} />
        <Headline kicker={s.kicker} title={s.title} body={s.body} />
        <CornerTag name="background" detail={`${s.variant} · ${s.intensity}${s.grain ? ' · grain' : ''}`} />
      </Sequence>
    ))}
  </PreviewStage>
);

// ─── card ───────────────────────────────────────────────────────────────────

const CARDS: { variant: CardVariant; entrance: CardEntrance; icon: string; title: string; body: string; color?: 'primary' | 'secondary' | 'positive' }[] = [
  { variant: 'surface', entrance: 'rise', icon: 'globe', title: 'The Internet', body: 'A network of networks that links billions of devices.' },
  { variant: 'outlined', entrance: 'pop', icon: 'package', title: 'Packets', body: 'Data is cut into small pieces that travel separately.' },
  { variant: 'glass', entrance: 'slide', icon: 'router', title: 'Routers', body: 'Each hop passes a packet one step closer to its goal.' },
  { variant: 'accent-top', entrance: 'unfold', icon: 'server', title: 'Servers', body: 'Always-on computers that answer requests for pages.', color: 'secondary' },
  { variant: 'accent-left', entrance: 'flip', icon: 'book-open', title: 'DNS', body: 'The phone book that turns names into addresses.', color: 'positive' },
  { variant: 'elevated', entrance: 'rise', icon: 'shield-check', title: 'TCP', body: 'Checks that every packet arrived and re-sends losses.' },
  { variant: 'ghost', entrance: 'pop', icon: 'wifi', title: 'Up next: Wi-Fi', body: 'How the last few metres travel through the air.', color: 'secondary' },
];

const CardPreview: React.FC = () => {
  const cardW = (G.contentWidth - G.gutter * 3) / 4;
  const cardH = 264;
  const rowPitch = cardH + theme.space(12);
  return (
    <PreviewStage manifest={cardManifest}>
      {CARDS.map((c, i) => {
        const row = i < 4 ? 0 : 1;
        const inRow = row === 0 ? i : i - 4;
        const rowCount = row === 0 ? 4 : 3;
        const rowW = rowCount * cardW + (rowCount - 1) * G.gutter;
        const left = (W - rowW) / 2 + inRow * (cardW + G.gutter);
        const top = STAGE_TOP + theme.space(12) + row * rowPitch;
        return (
          <React.Fragment key={c.variant}>
            {c.variant === 'glass' && (
              <>
                <div style={{ position: 'absolute', left: left - 24, top: top - 28, width: 150, height: 150, borderRadius: 150, backgroundColor: C.primary }} />
                <div style={{ position: 'absolute', left: left + cardW - 120, top: top + cardH - 110, width: 140, height: 140, borderRadius: 140, backgroundColor: C.secondary }} />
              </>
            )}
            <div style={{ position: 'absolute', left, top, width: cardW }}>
              <Card variant={c.variant} entrance={c.entrance} icon={c.icon} title={c.title} color={c.color} height={cardH} startFrame={8 + i * 8} exitFrame={186}>
                <div style={{ color: C.textMuted }}>{c.body}</div>
              </Card>
              <Tag style={{ marginTop: theme.space(2), textAlign: 'center' }}>
                {c.variant} · {c.entrance}
              </Tag>
            </div>
          </React.Fragment>
        );
      })}
    </PreviewStage>
  );
};

// ─── split-screen ───────────────────────────────────────────────────────────

const Side: React.FC<{ icon: string; title: string; body: string; color: string; compact?: boolean }> = ({ icon, title, body, color, compact = false }) => (
  <div style={{ display: 'flex', flexDirection: compact ? 'row' : 'column', alignItems: 'center', gap: theme.space(compact ? 5 : 3), textAlign: compact ? 'left' : 'center' }}>
    <Icon name={icon} size={compact ? 112 : 144} color={color} />
    <div style={{ maxWidth: G.spanWidth(4) }}>
      <div style={{ fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.h2, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.tight, letterSpacing: theme.letterSpacing.tight }}>{title}</div>
      <div style={{ marginTop: theme.space(1.5), fontSize: theme.fontSizes.label, lineHeight: theme.lineHeights.normal, color: C.textMuted }}>{body}</div>
    </div>
  </div>
);

const SPLIT_STEP = 52;
const SPLIT_EXIT = SPLIT_STEP - 13;

const SplitScreenPreview: React.FC = () => (
  <PreviewStage manifest={splitScreenManifest} bare>
    <Sequence from={0} durationInFrames={SPLIT_STEP} layout="none">
      <SplitScreen
        direction="vertical"
        divider="vs-badge"
        labels={['Without a vaccine', 'With a vaccine']}
        colors={['secondary', 'primary']}
        exitFrame={SPLIT_EXIT}
        panels={[
          <Side key="a" icon="bug" title="First meeting" body="The body meets the virus unprepared and needs days to respond." color={C.secondary} />,
          <Side key="b" icon="shield-check" title="Already trained" body="Memory cells recognise the virus and respond within hours." color={C.primary} />,
        ]}
      />
      <CornerTag name="split-screen" detail="vertical · vs-badge" />
    </Sequence>
    <Sequence from={SPLIT_STEP} durationInFrames={SPLIT_STEP} layout="none">
      <SplitScreen
        direction="diagonal"
        divider="line"
        ratio={0.5}
        labels={['1995', 'Today']}
        exitFrame={SPLIT_EXIT}
        panels={[
          <Side key="a" icon="phone" title="Dial-up" body="56 kilobits per second over a phone line." color={C.primary} />,
          <Side key="b" icon="zap" title="Fibre" body="A billion bits per second as pulses of light." color={C.secondary} />,
        ]}
      />
      <CornerTag name="split-screen" detail="diagonal · line" />
    </Sequence>
    <Sequence from={SPLIT_STEP * 2} durationInFrames={SPLIT_STEP} layout="none">
      <SplitScreen
        direction="horizontal"
        divider="zigzag"
        ratio={0.5}
        exitFrame={SPLIT_EXIT}
        panels={[
          <Side key="a" compact icon="sun" title="Evaporation" body="Heat lifts water from the sea into the air." color={C.primary} />,
          <Side key="b" compact icon="cloud-rain" title="Precipitation" body="Cooled vapour falls back as rain or snow." color={C.secondary} />,
        ]}
      />
      <CornerTag name="split-screen" detail="horizontal · zigzag" />
    </Sequence>
    <Sequence from={SPLIT_STEP * 3} durationInFrames={SPLIT_STEP} layout="none">
      <SplitScreen
        direction="vertical"
        divider="gap"
        labels={['Step 1', 'Step 2', 'Step 3']}
        exitFrame={SPLIT_EXIT}
        panels={[
          <Side key="a" icon="keyboard" title="Write" body="You type Python code into a file." color={C.primary} />,
          <Side key="b" icon="cpu" title="Interpret" body="Python reads it line by line." color={C.secondary} />,
          <Side key="c" icon="monitor" title="Run" body="The result appears on screen." color={C.positive} />,
        ]}
      />
      <CornerTag name="split-screen" detail="vertical · 3 panels · gap" />
    </Sequence>
  </PreviewStage>
);

// ─── reveal ─────────────────────────────────────────────────────────────────

const REVEALS: { type: RevealType; icon: string; label: string }[] = [
  { type: 'wipe-right', icon: 'sun', label: 'Evaporation' },
  { type: 'wipe-left', icon: 'cloud', label: 'Condensation' },
  { type: 'wipe-up', icon: 'cloud-rain', label: 'Precipitation' },
  { type: 'wipe-down', icon: 'waves', label: 'Collection' },
  { type: 'circle', icon: 'globe', label: 'The Internet' },
  { type: 'iris', icon: 'router', label: 'Routers' },
  { type: 'diagonal', icon: 'server', label: 'Servers' },
  { type: 'blinds', icon: 'package', label: 'Packets' },
  { type: 'curtain-split', icon: 'syringe', label: 'Vaccine' },
  { type: 'pixelate-in', icon: 'shield-check', label: 'Immunity' },
  { type: 'ink-spread', icon: 'droplets', label: 'Antibodies' },
];

const RevealPreview: React.FC = () => {
  const cols = 4;
  const tileW = (G.contentWidth - G.gutter * (cols - 1)) / cols;
  const tileH = 204;
  const pitch = tileH + theme.space(9.5);
  return (
    <PreviewStage manifest={revealManifest}>
      {REVEALS.map((r, i) => {
        const accent = i % 2 === 0 ? C.primary : C.secondary;
        return (
          <div key={r.type} style={{ position: 'absolute', left: G.marginX + (i % cols) * (tileW + G.gutter), top: STAGE_TOP + theme.space(2) + Math.floor(i / cols) * pitch, width: tileW }}>
            <div style={{ position: 'relative', height: tileH, borderRadius: theme.radius, border: `1px dashed ${C.border}`, boxSizing: 'border-box' }}>
              <Reveal type={r.type} width={tileW} height={tileH} startFrame={10 + i * 4} exitFrame={150 + i * 2} duration={24} style={{ position: 'absolute', left: -1, top: -1 }}>
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: theme.radius,
                    backgroundColor: C.surfaceRaised,
                    backgroundImage: `linear-gradient(135deg, ${withAlpha(accent, 0.55)} 0%, ${withAlpha(accent, 0.12)} 100%)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: theme.space(3),
                    color: C.text,
                    fontFamily: theme.fonts.heading,
                    fontSize: theme.fontSizes.body,
                    fontWeight: theme.fontWeights.semibold,
                  }}
                >
                  <Icon name={r.icon} size={84} color={C.text} />
                  {r.label}
                </div>
              </Reveal>
            </div>
            <Tag style={{ marginTop: theme.space(1.5), textAlign: 'center' }}>{r.type}</Tag>
          </div>
        );
      })}
    </PreviewStage>
  );
};

// ─── lower-third ────────────────────────────────────────────────────────────

const LOWER_THIRDS: { variant: LowerThirdVariant; title: string; subtitle: string; icon: string; bg: BackgroundVariant; color: 'primary' | 'secondary' | 'positive' }[] = [
  { variant: 'bar', title: 'Dr. Maya Rao', subtitle: 'Immunologist, vaccine research', icon: 'syringe', bg: 'mesh-gradient', color: 'primary' },
  { variant: 'boxed', title: 'The Water Cycle', subtitle: 'Stage 2 of 4: condensation', icon: 'cloud', bg: 'waves', color: 'secondary' },
  { variant: 'minimal', title: 'Geneva, Switzerland', subtitle: 'Where the web was born, 1989', icon: 'globe', bg: 'dots', color: 'primary' },
  { variant: 'tag', title: 'Python', subtitle: 'Lesson 4: for loops', icon: 'terminal', bg: 'grid', color: 'positive' },
];

const LowerThirdPreview: React.FC = () => {
  const cellW = (G.contentWidth - G.gutter) / 2;
  const cellH = 396;
  return (
    <PreviewStage manifest={lowerThirdManifest}>
      {LOWER_THIRDS.map((l, i) => (
        <div
          key={l.variant}
          style={{
            position: 'absolute',
            left: G.marginX + (i % 2) * (cellW + G.gutter),
            top: STAGE_TOP + Math.floor(i / 2) * (cellH + theme.space(4)),
            width: cellW,
            height: cellH,
            overflow: 'hidden',
            borderRadius: theme.radius,
            border: `1px solid ${C.border}`,
          }}
        >
          <Background variant={l.bg} intensity="medium" />
          <div style={{ position: 'absolute', right: theme.space(8), top: theme.space(6), opacity: 0.5 }}>
            <Icon name={l.icon} size={200} color={C.muted} />
          </div>
          <div style={{ position: 'absolute', left: theme.space(2), top: theme.space(2) }}>
            <Tag chip>{l.variant}</Tag>
          </div>
          <div style={{ position: 'absolute', left: theme.space(5) - G.marginX, right: 0, bottom: theme.space(5) - G.marginY, top: 0 }}>
            <LowerThird variant={l.variant} title={l.title} subtitle={l.subtitle} color={l.color} startFrame={12 + i * 10} exitFrame={150 + i * 4} />
          </div>
        </div>
      ))}
    </PreviewStage>
  );
};

// ─── chapter-card ───────────────────────────────────────────────────────────

const CHAPTER_STEP = 60;

const ChapterCardPreview: React.FC = () => (
  <PreviewStage manifest={chapterCardManifest} bare>
    <Sequence from={0} durationInFrames={CHAPTER_STEP} layout="none">
      <ChapterCard variant="number-left" number={2} total={5} title="How Vaccines Train Your Body" subtitle="Meet the memory cells that never forget a face." exitFrame={CHAPTER_STEP - 12} />
      <CornerTag name="chapter-card" detail="number-left" />
    </Sequence>
    <Sequence from={CHAPTER_STEP} durationInFrames={CHAPTER_STEP} layout="none">
      <ChapterCard variant="centered" number={3} total={5} kicker="Part" title="Packets on the Move" subtitle="How data finds its way across the internet." color="secondary" exitFrame={CHAPTER_STEP - 12} />
      <CornerTag name="chapter-card" detail="centered" />
    </Sequence>
    <Sequence from={CHAPTER_STEP * 2} durationInFrames={CHAPTER_STEP} layout="none">
      <ChapterCard variant="stripe" number={4} total={5} title="Rain, Rivers and the Return" subtitle="The last leg of the water cycle." exitFrame={CHAPTER_STEP - 12} />
      <CornerTag name="chapter-card" detail="stripe" />
    </Sequence>
  </PreviewStage>
);

// ─── caption-bar ────────────────────────────────────────────────────────────

const CAPTION = 'Water evaporates from the ocean, rises, cools and condenses into tiny droplets that form clouds';
const KARAOKE_WORDS = [
  { text: 'for', frame: 0 },
  { text: 'item', frame: 9 },
  { text: 'in', frame: 22 },
  { text: 'list:', frame: 30 },
  { text: 'runs', frame: 52 },
  { text: 'the', frame: 62 },
  { text: 'block', frame: 68 },
  { text: 'once', frame: 84 },
  { text: 'per', frame: 96 },
  { text: 'item', frame: 104 },
];

const CaptionBarPreview: React.FC = () => {
  const rows: { tag: string; bg: BackgroundVariant; node: React.ReactNode }[] = [
    { tag: 'pill', bg: 'waves', node: <CaptionBar variant="pill" text={CAPTION} framesPerWord={9} startFrame={10} exitFrame={168} anchored={false} /> },
    { tag: 'plain', bg: 'mesh-gradient', node: <CaptionBar variant="plain" text={CAPTION} framesPerWord={9} wordsPerLine={6} color="secondary" startFrame={16} exitFrame={168} anchored={false} /> },
    { tag: 'karaoke · timed words', bg: 'grid', node: <CaptionBar variant="karaoke" words={KARAOKE_WORDS} wordsPerLine={5} startFrame={22} exitFrame={168} anchored={false} /> },
  ];
  const rowH = 250;
  return (
    <PreviewStage manifest={captionBarManifest}>
      {rows.map((r, i) => (
        <div
          key={r.tag}
          style={{
            position: 'absolute',
            left: G.marginX,
            top: STAGE_TOP + i * (rowH + theme.space(3.5)),
            width: G.contentWidth,
            height: rowH,
            overflow: 'hidden',
            borderRadius: theme.radius,
            border: `1px solid ${C.border}`,
          }}
        >
          <Background variant={r.bg} intensity="medium" />
          <div style={{ position: 'absolute', left: theme.space(2), top: theme.space(2) }}>
            <Tag chip>{r.tag}</Tag>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: theme.space(5) }}>{r.node}</div>
        </div>
      ))}
    </PreviewStage>
  );
};

// ─── progress-tracker ───────────────────────────────────────────────────────

const ProgressTrackerPreview: React.FC = () => {
  const rows: { tag: string; node: React.ReactNode }[] = [
    {
      tag: 'segments',
      node: <ProgressTracker variant="segments" steps={['Evaporation', 'Condensation', 'Precipitation', 'Collection']} current={1} currentProgress={0.65} startFrame={10} exitFrame={150} />,
    },
    {
      tag: 'dots',
      node: <ProgressTracker variant="dots" steps={['You type a URL', 'DNS lookup', 'Routing', 'Server replies', 'Page loads']} current={2} color="secondary" startFrame={22} exitFrame={150} />,
    },
    {
      tag: 'steps-text',
      node: <ProgressTracker variant="steps-text" steps={['Variables', 'Loops', 'Functions', 'Classes', 'Modules']} current={2} currentProgress={0.5} color="positive" startFrame={34} exitFrame={150} />,
    },
  ];
  const rowH = 230;
  return (
    <PreviewStage manifest={progressTrackerManifest}>
      {rows.map((r, i) => (
        <div key={r.tag} style={{ position: 'absolute', left: G.marginX, top: STAGE_TOP + theme.space(4) + i * (rowH + theme.space(4)), width: G.contentWidth, height: rowH }}>
          <Tag>{r.tag}</Tag>
          <div style={{ position: 'absolute', left: 0, right: 0, top: theme.space(6), bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.node}</div>
        </div>
      ))}
    </PreviewStage>
  );
};

// ─── note ───────────────────────────────────────────────────────────────────

const NotePreview: React.FC = () => {
  const notes: { tag: string; node: React.ReactNode }[] = [
    { tag: 'sticky', node: <Note variant="sticky" text="Fun fact: a single fluffy cloud can weigh as much as 100 elephants." width={340} startFrame={10} exitFrame={132} /> },
    { tag: 'tag', node: <Note variant="tag" color="primary" icon="terminal" text="print() is a function" startFrame={20} exitFrame={134} /> },
    { tag: 'speech', node: <Note variant="speech" color="positive" text="So the vaccine has no live virus in it?" width={360} startFrame={30} exitFrame={136} /> },
    { tag: 'tape-label', node: <Note variant="tape-label" color="secondary" text="Myth busted" startFrame={40} exitFrame={138} /> },
  ];
  const cols = G.columnsOf(4, STAGE_TOP + theme.space(4), 330);
  const card = G.area(3, 8, 560, 400);
  return (
    <PreviewStage manifest={noteManifest}>
      {notes.map((n, i) => {
        const rect = cols[i];
        if (!rect) return null;
        return (
          <div key={n.tag} style={{ ...G.style(rect), display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{n.node}</div>
            <Tag>{n.tag}</Tag>
          </div>
        );
      })}
      {/* In context: notes stuck on and around a card. */}
      <div style={G.style(card)}>
        <Card variant="surface" icon="cloud-rain" title="Why does it rain?" height={card.height} padding="lg" startFrame={50} exitFrame={140}>
          <div style={{ color: C.textMuted, fontSize: theme.fontSizes.body, maxWidth: G.spanWidth(5) }}>
            Droplets in a cloud bump together and grow. When they get too heavy for the air to hold, they fall.
          </div>
        </Card>
        <div style={{ position: 'absolute', right: -theme.space(9), top: -theme.space(5) }}>
          <Note variant="sticky" color="primary" tilt={5} icon="lightbulb" text="A raindrop is about a million cloud droplets." width={300} startFrame={66} exitFrame={140} />
        </div>
        <div style={{ position: 'absolute', left: theme.space(6), bottom: -theme.space(3) }}>
          <Note variant="tape-label" text="Key idea" startFrame={74} exitFrame={140} />
        </div>
      </div>
    </PreviewStage>
  );
};

// ─── frame-layout ───────────────────────────────────────────────────────────

const LAYOUTS: FrameLayoutName[] = ['hero-left', 'hero-right', 'hero-top', 'columns', 'rows', 'pyramid', 'z', 'feature-grid'];
const SLOT_COLORS = liveArray(() => [C.primary, C.secondary, C.positive, C.textMuted]);

/** Numbered placeholder that fills its slot — sized for the scaled-down canvases. */
const SlotBlock: React.FC<{ index: number }> = ({ index }) => {
  const color = SLOT_COLORS[index % SLOT_COLORS.length] ?? C.primary;
  return (
    <div
      style={{
        flex: 1,
        borderRadius: theme.radius * 2,
        border: `${theme.strokeWidth * 2}px solid ${color}`,
        backgroundColor: withAlpha(color, 0.18),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color,
        fontFamily: theme.fonts.mono,
        fontSize: theme.fontSizes.display,
        fontWeight: theme.fontWeights.bold,
      }}
    >
      {index + 1}
    </div>
  );
};

const FrameLayoutPreview: React.FC = () => {
  const cols = 4;
  const tileW = (G.contentWidth - G.gutter * (cols - 1)) / cols;
  const tileH = (tileW * H) / W;
  const pitch = tileH + theme.space(11);
  const top = STAGE_TOP + (H - STAGE_TOP - pitch * 2) / 2;
  return (
    <PreviewStage manifest={frameLayoutManifest}>
      {LAYOUTS.map((layout, i) => (
        <div key={layout} style={{ position: 'absolute', left: G.marginX + (i % cols) * (tileW + G.gutter), top: top + Math.floor(i / cols) * pitch, width: tileW }}>
          <MiniCanvas width={tileW}>
            <FrameLayout layout={layout} align="stretch" entrance={i % 2 === 0 ? 'rise' : 'slide'} startFrame={10 + i * 6} stagger={6} exitFrame={150}>
              {[0, 1, 2, 3].slice(0, layout === 'rows' ? 3 : 4).map((k) => (
                <SlotBlock key={k} index={k} />
              ))}
            </FrameLayout>
          </MiniCanvas>
          <Tag style={{ marginTop: theme.space(1.5), textAlign: 'center' }}>{layout}</Tag>
        </div>
      ))}
    </PreviewStage>
  );
};

const FrameLayoutHeroPreview: React.FC = () => (
  <PreviewStage manifest={frameLayoutManifest}>
    <FrameLayout layout="hero-left" align="stretch" entrance="slide" top={STAGE_TOP} startFrame={10} stagger={8} exitFrame={138}>
      <Card variant="elevated" padding="lg" height="100%" entrance="rise" startFrame={10}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: theme.space(4), textAlign: 'center' }}>
          <Icon name="droplets" size={220} color={C.primary} />
          <div style={{ fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.h2, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.tight }}>The Water Cycle</div>
          <div style={{ fontSize: theme.fontSizes.body, color: C.textMuted, maxWidth: G.spanWidth(5) }}>The same water has been moving between sea, sky and land for billions of years.</div>
        </div>
      </Card>
      <Card variant="accent-left" icon="sun" title="Evaporation" height="100%" startFrame={18}>
        <div style={{ color: C.textMuted }}>The sun heats the sea and water rises as vapour.</div>
      </Card>
      <Card variant="accent-left" icon="cloud" title="Condensation" color="secondary" height="100%" startFrame={26}>
        <div style={{ color: C.textMuted }}>High up, vapour cools into droplets and forms clouds.</div>
      </Card>
      <Card variant="accent-left" icon="cloud-rain" title="Precipitation" color="positive" height="100%" startFrame={34}>
        <div style={{ color: C.textMuted }}>Droplets grow heavy and fall as rain or snow.</div>
      </Card>
    </FrameLayout>
    <div style={{ position: 'absolute', right: G.marginX, top: 40 }}>
      <Tag>hero-left · 4 children · slide</Tag>
    </div>
  </PreviewStage>
);

import { CardGrid, manifest as cardGridManifest } from '../components/gallery-additions/CardGrid';

const cardKinds = [{ title: 'Mammals', text: 'Warm-blooded, have fur', icon: 'paw-print' }, { title: 'Birds', text: 'Feathers and wings', icon: 'bird' }, { title: 'Reptiles', text: 'Scaly, cold-blooded', icon: 'turtle' }, { title: 'Fish', text: 'Live in water', icon: 'fish' }, { title: 'Insects', text: 'Six legs', icon: 'bug' }];

const CardGridPreview: React.FC = () => (
  <PreviewStage manifest={cardGridManifest}>
    <div style={{ position: 'absolute', left: 96, top: 220, width: 1728, height: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <CardGrid cards={cardKinds} width={1728} height={640} startFrame={6} />
    </div>
  </PreviewStage>
);

const CardGridFeaturePreview: React.FC = () => (
  <PreviewStage manifest={cardGridManifest}>
    <div style={{ position: 'absolute', left: 96, top: 220, width: 1728, height: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <CardGrid layout="feature" cards={cardKinds.slice(0, 4)} width={1728} height={640} startFrame={6} />
    </div>
  </PreviewStage>
);

const CardGridStripPreview: React.FC = () => (
  <PreviewStage manifest={cardGridManifest}>
    <div style={{ position: 'absolute', left: 96, top: 220, width: 1728, height: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <CardGrid layout="strip" cards={cardKinds.slice(0, 3)} width={1728} height={560} startFrame={6} />
    </div>
  </PreviewStage>
);

export const layoutPreviews: PreviewEntry[] = [
  { id: 'card-grid', component: CardGridPreview, durationInFrames: 120 },
  { id: 'card-grid-feature', component: CardGridFeaturePreview, durationInFrames: 120 },
  { id: 'card-grid-strip', component: CardGridStripPreview, durationInFrames: 120 },
  { id: 'background', component: BackgroundPreview, durationInFrames: 180 },
  { id: 'background-full', component: BackgroundFullPreview, durationInFrames: BG_FULL_STEP * BG_FULL.length },
  { id: 'card', component: CardPreview, durationInFrames: 200 },
  { id: 'split-screen', component: SplitScreenPreview, durationInFrames: SPLIT_STEP * 4 },
  { id: 'reveal', component: RevealPreview, durationInFrames: 190 },
  { id: 'lower-third', component: LowerThirdPreview, durationInFrames: 180 },
  { id: 'chapter-card', component: ChapterCardPreview, durationInFrames: CHAPTER_STEP * 3 },
  { id: 'caption-bar', component: CaptionBarPreview, durationInFrames: 180 },
  { id: 'progress-tracker', component: ProgressTrackerPreview, durationInFrames: 165 },
  { id: 'note', component: NotePreview, durationInFrames: 150 },
  { id: 'frame-layout', component: FrameLayoutPreview, durationInFrames: 165 },
  { id: 'frame-layout-hero', component: FrameLayoutHeroPreview, durationInFrames: 150 },
];
