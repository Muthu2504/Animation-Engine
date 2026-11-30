import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../theme/theme';
import { entranceStyle, progressAt } from '../motion/motion';
import { PreviewStage, type PreviewEntry } from './PreviewStage';
import { Icon } from '../components/shared/Icon';
import { Spotlight, manifest as spotlightManifest } from '../components/focus/Spotlight';
import { PulseRing, manifest as pulseRingManifest } from '../components/focus/PulseRing';
import { Loupe, manifest as loupeManifest } from '../components/focus/Loupe';
import { MarkerSweep, manifest as markerSweepManifest } from '../components/focus/MarkerSweep';
import { Strike, manifest as strikeManifest } from '../components/focus/Strike';
import { SceneTransition, manifest as sceneTransitionManifest } from '../components/focus/SceneTransition';
import { Accent, manifest as accentManifest, type AccentType } from '../components/focus/Accent';
import { PacketSend, manifest as packetSendManifest } from '../components/gallery-additions/PacketSend';
import { VisitRing, manifest as visitRingManifest } from '../components/gallery-additions/VisitRing';
import { StatusMark, manifest as statusMarkManifest } from '../components/gallery-additions/StatusMark';
import { Shake, manifest as shakeManifest } from '../components/gallery-additions/Shake';
import { SetText, manifest as setTextManifest } from '../components/gallery-additions/SetText';
import { IconDisc } from '../components/gallery-additions/nodeKit';
import { CloneMerge, manifest as cloneMergeManifest } from '../components/gallery-additions/CloneMerge';
import { Carry, manifest as carryManifest } from '../components/gallery-additions/Carry';
import { ZoomInto, manifest as zoomIntoManifest } from '../components/gallery-additions/ZoomInto';
import {
  DEMO_CARDS,
  DemoCardRow,
  DemoCellDiagram,
  DemoScene,
  DEMO_CELL_SIZE,
  demoCardRects,
  demoIconCenter,
} from '../components/focus/demo';

// ─── spotlight ──────────────────────────────────────────────────────────────

const SpotlightPreview: React.FC = () => {
  const rects = demoCardRects();
  return (
    <PreviewStage manifest={spotlightManifest}>
      <Spotlight
        startFrame={15}
        exitFrame={168}
        ring
        targets={rects.map((rect, i) => ({ rect, at: 15 + i * 38 }))}
      >
        <DemoCardRow />
      </Spotlight>
    </PreviewStage>
  );
};

// ─── pulse-ring ─────────────────────────────────────────────────────────────

const PulseRingPreview: React.FC = () => {
  const rects = demoCardRects();
  const a = demoIconCenter(rects[1]);
  const b = demoIconCenter(rects[3]);
  return (
    <PreviewStage manifest={pulseRingManifest}>
      <DemoCardRow />
      <PulseRing x={a.x} y={a.y} radius={72} startFrame={15} exitFrame={80} />
      <PulseRing x={b.x} y={b.y} radius={72} color="secondary" startFrame={85} />
    </PreviewStage>
  );
};

// ─── loupe ──────────────────────────────────────────────────────────────────

const LoupePreview: React.FC = () => {
  const { width, height } = DEMO_CELL_SIZE;
  return (
    <PreviewStage manifest={loupeManifest}>
      <div style={{ position: 'absolute', left: (theme.video.width - width) / 2, top: 300 }}>
        <Loupe
          width={width}
          height={height}
          zoom={3}
          startFrame={15}
          exitFrame={170}
          targets={[
            { x: 130, y: 250, at: 0 },
            { x: 600, y: 151, at: 70 },
            { x: 835, y: 530, at: 120 },
          ]}
        >
          <DemoCellDiagram />
        </Loupe>
      </div>
      <div
        style={{
          position: 'absolute',
          left: theme.grid.marginX,
          top: 170,
          color: theme.colors.text,
          fontSize: theme.fontSizes.h2,
          fontWeight: theme.fontWeights.bold,
        }}
      >
        Where photosynthesis happens
      </div>
    </PreviewStage>
  );
};

// ─── marker-sweep ───────────────────────────────────────────────────────────

const MarkerSweepPreview: React.FC = () => {
  const area = theme.grid.area(2, 10, 260, 600);
  return (
    <PreviewStage manifest={markerSweepManifest}>
      <div
        style={{
          ...theme.grid.style(area),
          color: theme.colors.text,
          fontSize: theme.fontSizes.h2,
          lineHeight: 1.6,
          fontWeight: theme.fontWeights.medium,
        }}
      >
        Plants turn <MarkerSweep startFrame={20}>sunlight</MarkerSweep> into chemical energy. Water and CO₂ go in, and
        the green pigment <MarkerSweep variant="underline" startFrame={60}>chlorophyll</MarkerSweep> does the catching.
        The result is <MarkerSweep variant="circle-scribble" color="secondary" startFrame={100}>food made from light</MarkerSweep>.
      </div>
    </PreviewStage>
  );
};

// ─── strike ─────────────────────────────────────────────────────────────────

const StrikePreview: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const factIn = progressAt(frame, fps, 105);
  const left = theme.grid.area(1, 6, 240, 640);
  const right = theme.grid.area(7, 6, 240, 640);
  const heading = (label: string, color: string): React.ReactNode => (
    <div
      style={{
        color,
        fontSize: theme.fontSizes.label,
        fontWeight: theme.fontWeights.bold,
        letterSpacing: theme.letterSpacing.wide,
        textTransform: 'uppercase',
        marginBottom: theme.space(4),
      }}
    >
      {label}
    </div>
  );
  const item = (text: string): React.ReactNode => (
    <div style={{ color: theme.colors.text, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.medium, lineHeight: theme.lineHeights.snug }}>
      {text}
    </div>
  );
  return (
    <PreviewStage manifest={strikeManifest}>
      <div style={{ ...theme.grid.style(left), display: 'flex', flexDirection: 'column', gap: theme.space(5) }}>
        {heading('Myths', theme.colors.negative)}
        <Strike startFrame={25}>{item('Plants eat soil to grow')}</Strike>
        <Strike startFrame={55}>{item('Leaves are green for no reason')}</Strike>
        <Strike startFrame={85}>{item('Plants only need water')}</Strike>
      </div>
      <div style={{ ...theme.grid.style(right), display: 'flex', flexDirection: 'column', gap: theme.space(5) }}>
        {heading('Fact', theme.colors.positive)}
        <div
          style={{
            ...entranceStyle('rise', factIn),
            backgroundColor: theme.colors.surface,
            borderRadius: theme.radius,
            padding: theme.space(5),
            boxShadow: theme.shadows.card,
            display: 'flex',
            gap: theme.space(3),
            alignItems: 'center',
          }}
        >
          <Icon name="sun" size={72} color={theme.colors.positive} />
          {item('Plants make their own food from light, water and CO₂')}
        </div>
      </div>
    </PreviewStage>
  );
};

// ─── scene-transition ───────────────────────────────────────────────────────

const SceneTransitionPreview: React.FC = () => {
  const s1 = <DemoScene kicker="Step 1 · wipe →" title="Sunlight hits the leaf" icon="sun" tone="background" />;
  const s2 = <DemoScene kicker="Step 2 · push ←" title="Water rises from the roots" icon="droplet" tone="surface" />;
  const s3 = <DemoScene kicker="Step 3 · zoom-through" title="CO₂ enters through pores" icon="wind" tone="primary" />;
  const s4 = <DemoScene kicker="Inside the chloroplast · iris" title="Light splits water" icon="leaf" tone="background" />;
  const s5 = <DemoScene kicker="Result" title="Glucose: food from light" icon="sparkles" tone="secondary" />;
  return (
    <PreviewStage manifest={sceneTransitionManifest}>
      <SceneTransition
        at={30}
        type="wipe"
        direction="right"
        from={s1}
        to={
          <SceneTransition
            at={75}
            type="push"
            direction="left"
            from={s2}
            to={
              <SceneTransition
                at={120}
                type="zoom-through"
                from={s3}
                to={<SceneTransition at={165} type="iris" color="secondary" origin={{ x: 0.27, y: 0.5 }} from={s4} to={s5} />}
              />
            }
          />
        }
      />
    </PreviewStage>
  );
};

// ─── accent ─────────────────────────────────────────────────────────────────

const ACCENT_CELLS: { type: AccentType; word: string; icon: string }[] = [
  { type: 'pop', word: 'Aha!', icon: 'lightbulb' },
  { type: 'sparkle', word: 'Glucose', icon: 'sparkles' },
  { type: 'shockwave', word: 'Energy', icon: 'zap' },
  { type: 'confetti', word: 'Done!', icon: 'party-popper' },
  { type: 'scribble-underline', word: 'Key idea', icon: 'pen-line' },
];

const AccentPreview: React.FC = () => {
  const count = ACCENT_CELLS.length;
  const gap = theme.grid.gutter;
  const cellW = (theme.grid.contentWidth - gap * (count - 1)) / count;
  const top = 300;
  const cellH = 520;
  return (
    <PreviewStage manifest={accentManifest}>
      {ACCENT_CELLS.map((c, i) => {
        const x = theme.grid.marginX + i * (cellW + gap);
        const cx = x + cellW / 2;
        const iconY = top + 200;
        const wordY = top + 340;
        const fire = 15 + i * 30;
        return (
          <React.Fragment key={c.type}>
            <div
              style={{
                position: 'absolute',
                left: x,
                top,
                width: cellW,
                height: cellH,
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius,
                boxShadow: theme.shadows.card,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  bottom: theme.space(3),
                  width: '100%',
                  textAlign: 'center',
                  fontFamily: theme.fonts.mono,
                  fontSize: theme.fontSizes.caption,
                  color: theme.colors.textMuted,
                }}
              >
                {c.type}
              </div>
            </div>
            <div
              style={{
                position: 'absolute',
                left: cx - 64,
                top: iconY - 64,
                width: 128,
                height: 128,
                borderRadius: '50%',
                backgroundColor: theme.colors.surfaceRaised,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={c.icon} size={64} color={theme.colors.primary} />
            </div>
            <div
              style={{
                position: 'absolute',
                left: x,
                width: cellW,
                top: wordY - theme.fontSizes.h3 / 2,
                textAlign: 'center',
                color: theme.colors.text,
                fontSize: theme.fontSizes.h3,
                fontWeight: theme.fontWeights.bold,
                lineHeight: 1,
              }}
            >
              {c.word}
            </div>
            {c.type === 'scribble-underline' ? (
              <Accent type={c.type} x={cx} y={wordY + theme.fontSizes.h3 * 0.75} size={100} startFrame={fire} />
            ) : (
              <Accent type={c.type} x={cx} y={iconY} size={c.type === 'confetti' ? 90 : 80} startFrame={fire} color={i % 2 ? 'secondary' : 'primary'} />
            )}
          </React.Fragment>
        );
      })}
    </PreviewStage>
  );
};


// ─── story verbs ────────────────────────────────────────────────────────────

const rowRects = demoCardRects();
const iconA = demoIconCenter(rowRects[0]);
const iconB = demoIconCenter(rowRects[1]);
const iconC = demoIconCenter(rowRects[2]);
const iconD = demoIconCenter(rowRects[3]);


// A small client / server pair that gives the packet verbs something to travel between.
const PairNode: React.FC<{ x: number; y: number; icon: string; label: string; tone: string; bad?: boolean }> = ({ x, y, icon, label, tone, bad }) => (
  <div style={{ position: 'absolute', left: x - 130, top: y - 130, width: 260, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(2) }}>
    <IconDisc icon={icon} size={176} tone={bad ? theme.colors.negative : tone} />
    <div style={{ color: theme.colors.text, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.bold }}>{label}</div>
  </div>
);
const pairA = { x: 340, y: 500 };
const pairB = { x: 1580, y: 500 };

const mkPacket = (mode: 'send' | 'fail' | 'wait' | 'stream', label: string, serverBad = false): React.FC => () => (
  <PreviewStage manifest={packetSendManifest}>
    <PairNode x={pairA.x} y={pairA.y} icon="monitor" label="Browser" tone={theme.colors.primary} />
    <PairNode x={pairB.x} y={pairB.y} icon="server" label="Server" tone={theme.colors.secondary} bad={serverBad} />
    <PacketSend from={{ x: pairA.x + 140, y: pairA.y }} to={{ x: pairB.x - 140, y: pairB.y }} mode={mode} label={label} bend={-70} startFrame={15} />
  </PreviewStage>
);
const PacketSendPreview = mkPacket('send', 'POST /login');
const PacketFailPreview = mkPacket('fail', 'POST /login');
const PacketWaitPreview = mkPacket('wait', 'POST /login');
const PacketStreamPreview = mkPacket('stream', 'live feed');

const VisitRingPreview: React.FC = () => (
  <PreviewStage manifest={visitRingManifest}>
    <DemoCardRow />
    <VisitRing
      startFrame={10}
      targets={[iconA, iconB, iconC, iconD].map((p, i) => ({ ...p, at: 10 + i * 45, radius: 76, label: ['Sun', 'Water', 'CO₂', 'Chlorophyll'][i] }))}
    />
  </PreviewStage>
);

const StatusMarkPreview: React.FC = () => (
  <PreviewStage manifest={statusMarkManifest}>
    <DemoCardRow />
    <StatusMark rect={rowRects[0]} status="ok" label="Needed" startFrame={15} />
    <StatusMark rect={rowRects[1]} status="ok" startFrame={40} />
    <StatusMark rect={rowRects[2]} status="fail" label="Not here" startFrame={65} />
  </PreviewStage>
);

const ShakePreview: React.FC = () => (
  <PreviewStage manifest={shakeManifest}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: 900, display: 'flex', flexDirection: 'column', gap: theme.space(3), padding: theme.space(6), backgroundColor: theme.colors.surface, border: `${theme.strokeWidth / 2}px solid ${theme.colors.border}`, borderRadius: theme.radius * 1.5, boxShadow: theme.shadows.card }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(2), color: theme.colors.text, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.h2, fontWeight: theme.fontWeights.bold }}>
          <IconDisc icon="log-in" size={88} tone={theme.colors.primary} /> Sign in
        </div>
        {['you@example.com', '••••••••'].map((t) => (
          <div key={t} style={{ padding: `${theme.space(2)}px ${theme.space(3)}px`, borderRadius: theme.radius, border: `${theme.strokeWidth / 2}px solid ${theme.colors.border}`, color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.body }}>{t}</div>
        ))}
        <Shake at={55} startFrame={10} amplitude={22}>
          <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(1.5), padding: `${theme.space(1.5)}px ${theme.space(3)}px`, borderRadius: theme.radius, backgroundColor: theme.colors.negative, color: theme.colors.onAccent, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.body, fontWeight: theme.fontWeights.bold }}>
            <Icon name="shield-alert" size={36} color={theme.colors.onAccent} /> Wrong password
          </div>
        </Shake>
      </div>
    </div>
  </PreviewStage>
);

const SetTextPreview: React.FC = () => (
  <PreviewStage manifest={setTextManifest}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 320, display: 'flex', justifyContent: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(5), padding: `${theme.space(5)}px ${theme.space(7)}px`, backgroundColor: theme.colors.surface, border: `${theme.strokeWidth / 2}px solid ${theme.colors.border}`, borderRadius: theme.radius * 1.5, boxShadow: theme.shadows.card }}>
        <IconDisc icon="package" size={128} tone={theme.colors.secondary} />
        <div>
          <div style={{ color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label, letterSpacing: theme.letterSpacing.wide, textTransform: 'uppercase', fontWeight: theme.fontWeights.semibold }}>Order #1042</div>
          <SetText size="h2" startFrame={10} changes={[{ text: 'Pending', at: 10 }, { text: 'Paid', at: 60 }, { text: 'Shipped', at: 110 }]} />
        </div>
      </div>
    </div>
  </PreviewStage>
);

const cardAt = (x: number, y: number, icon: string, label: string, tone: string): React.ReactNode => (
  <div key={label + x} style={{ position: 'absolute', left: x - 170, top: y - 130, width: 340, height: 260, boxSizing: 'border-box', paddingTop: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', gap: theme.space(1.5), backgroundColor: theme.colors.surface, border: `${theme.strokeWidth / 2}px solid ${theme.colors.border}`, borderRadius: theme.radius * 1.5, boxShadow: theme.shadows.card }}>
    <IconDisc icon={icon} size={88} tone={tone} />
    <div style={{ color: theme.colors.text, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.body, fontWeight: theme.fontWeights.bold }}>{label}</div>
  </div>
);

const ClonePreview: React.FC = () => (
  <PreviewStage manifest={cloneMergeManifest}>
    {cardAt(960, 330, 'hard-drive', 'Main server', theme.colors.primary)}
    {cardAt(380, 790, 'server', 'Replica A', theme.colors.secondary)}
    {cardAt(960, 790, 'server', 'Replica B', theme.colors.positive)}
    {cardAt(1540, 790, 'server', 'Replica C', theme.colors.tertiary)}
    <CloneMerge startFrame={14} from={[{ x: 960, y: 405 }]} to={[{ x: 380, y: 865 }, { x: 960, y: 865 }, { x: 1540, y: 865 }]} label="config.yaml" icon="file-text" />
  </PreviewStage>
);

const MergePreview: React.FC = () => (
  <PreviewStage manifest={cloneMergeManifest}>
    {cardAt(380, 330, 'git-branch', 'feature/login', theme.colors.secondary)}
    {cardAt(960, 330, 'git-branch', 'feature/search', theme.colors.positive)}
    {cardAt(1540, 330, 'git-branch', 'fix/crash', theme.colors.tertiary)}
    {cardAt(960, 790, 'git-merge', 'main', theme.colors.primary)}
    <CloneMerge startFrame={14} from={[{ x: 380, y: 405 }, { x: 960, y: 405 }, { x: 1540, y: 405 }]} to={[{ x: 960, y: 865 }]} label="changes" icon="git-commit-horizontal" color="secondary" />
  </PreviewStage>
);

const carryFrom = theme.grid.columnsOf(4, 360, 300);
const carryTo = [
  { x: 96, y: 240, width: 800, height: 300 },
  { x: 1024, y: 240, width: 800, height: 300 },
  { x: 96, y: 600, width: 800, height: 300 },
  { x: 1024, y: 600, width: 800, height: 300 },
];
const CarryPreview: React.FC = () => (
  <PreviewStage manifest={carryManifest}>
    <Carry
      startFrame={8}
      at={70}
      items={DEMO_CARDS.map((c, i) => ({ label: c.title, icon: c.icon, from: carryFrom[i], to: carryTo[i] }))}
    />
  </PreviewStage>
);

const ZoomIntoPreview: React.FC = () => (
  <PreviewStage manifest={zoomIntoManifest}>
    <ZoomInto at={40} duration={44} target={rowRects[3]} next={<DemoScene kicker="Inside" title="Chlorophyll captures the light" icon="leaf" tone="surface" />}>
      <DemoCardRow />
    </ZoomInto>
  </PreviewStage>
);

export const focusPreviews: PreviewEntry[] = [
  { id: 'spotlight', component: SpotlightPreview, durationInFrames: 180 },
  { id: 'pulse-ring', component: PulseRingPreview, durationInFrames: 150 },
  { id: 'loupe', component: LoupePreview, durationInFrames: 180 },
  { id: 'marker-sweep', component: MarkerSweepPreview, durationInFrames: 150 },
  { id: 'strike', component: StrikePreview, durationInFrames: 150 },
  { id: 'scene-transition', component: SceneTransitionPreview, durationInFrames: 210 },
  { id: 'accent', component: AccentPreview, durationInFrames: 180 },
  { id: 'packet-send', component: PacketSendPreview, durationInFrames: 120 },
  { id: 'packet-fail', component: PacketFailPreview, durationInFrames: 120 },
  { id: 'packet-wait', component: PacketWaitPreview, durationInFrames: 170 },
  { id: 'packet-stream', component: PacketStreamPreview, durationInFrames: 120 },
  { id: 'visit-ring', component: VisitRingPreview, durationInFrames: 220 },
  { id: 'status-mark', component: StatusMarkPreview, durationInFrames: 150 },
  { id: 'shake', component: ShakePreview, durationInFrames: 110 },
  { id: 'set-text', component: SetTextPreview, durationInFrames: 170 },
  { id: 'clone', component: ClonePreview, durationInFrames: 110 },
  { id: 'merge', component: MergePreview, durationInFrames: 110 },
  { id: 'carry', component: CarryPreview, durationInFrames: 140 },
  { id: 'zoom-into', component: ZoomIntoPreview, durationInFrames: 140 },
];
