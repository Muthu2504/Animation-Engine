import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { theme } from '../theme/theme';
import type { ComponentManifest } from '../components/manifest';
import { PreviewStage, type PreviewEntry } from './PreviewStage';
import { Icon } from '../components/shared/Icon';
import { Card } from '../components/layout/Card';
import { IconBadge } from '../components/visual/IconBadge';
import { TitleBlock } from '../components/text/TitleBlock';
import { CameraMove, manifest as cameraMoveManifest } from '../components/camera/CameraMove';
import { CameraTilt3D, manifest as cameraTiltManifest } from '../components/camera/CameraTilt3D';
import { RackFocus, manifest as rackFocusManifest } from '../components/camera/RackFocus';
import { ParallaxScene, manifest as parallaxManifest } from '../components/camera/ParallaxScene';
import { Emphasis, manifest as emphasisManifest, type EmphasisEffect } from '../components/camera/Emphasis';
import { ShapeMorph, manifest as shapeMorphManifest } from '../components/camera/ShapeMorph';
import { SceneTransition, manifest as sceneTransitionManifest } from '../components/focus/SceneTransition';
import { DemoScene } from '../components/focus/demo';
import { DemoDashboard, InternetWorld, WORLD, WorldFarLayer, WorldNearLayer, nodeCenter } from '../components/camera/demoWorld';

const C = theme.colors;

/** Small identifying tag for full-bleed (bare) previews. */
const PreviewTag: React.FC<{ manifest: ComponentManifest; extra?: string }> = ({ manifest, extra }) => (
  <div
    style={{
      position: 'absolute',
      left: theme.space(4),
      top: theme.space(4),
      display: 'flex',
      alignItems: 'center',
      gap: theme.space(1.5),
      padding: `${theme.space(1)}px ${theme.space(2)}px`,
      borderRadius: theme.radius,
      backgroundColor: C.scrim,
      border: `2px solid ${C.border}`,
      fontSize: theme.fontSizes.caption,
      color: C.textMuted,
      fontFamily: theme.fonts.body,
    }}
  >
    <span style={{ fontFamily: theme.fonts.mono, color: C.primary, fontWeight: theme.fontWeights.medium }}>{manifest.name}</span>
    {extra && <span style={{ fontFamily: theme.fonts.mono, color: C.text }}>{extra}</span>}
  </div>
);

// ─── camera-move ────────────────────────────────────────────────────────────

const CameraMovePreview: React.FC = () => {
  const frame = useCurrentFrame();
  const laptop = nodeCenter('laptop');
  const router = nodeCenter('router');
  const isp = nodeCenter('isp');
  const dns = nodeCenter('dns');
  const dc = nodeCenter('dc');
  const beats: [number, string][] = [
    [0, 'wide'],
    [45, 'push in → laptop'],
    [88, 'pan → router'],
    [128, 'pull back → ISP + DNS'],
    [170, 'snap → data centre'],
    [208, 'back to wide'],
  ];
  const beat = [...beats].reverse().find(([f]) => frame >= f)?.[1];
  return (
    <PreviewStage manifest={cameraMoveManifest} bare>
      <CameraMove
        worldWidth={WORLD.width}
        worldHeight={WORLD.height}
        drift
        keys={[
          { at: 0, x: WORLD.width / 2, y: WORLD.height / 2, zoom: 0.5 },
          { at: 45, x: laptop.x + 120, y: laptop.y - 60, zoom: 1.2 },
          { at: 88, x: router.x, y: router.y + 40, zoom: 1.3, rotate: 1.5 },
          { at: 128, x: (isp.x + dns.x) / 2 + 100, y: (isp.y + dns.y) / 2, zoom: 0.85, rotate: -1.5 },
          { at: 170, x: dc.x, y: dc.y, zoom: 1.35, travel: 24, easing: 'snappy' },
          { at: 208, x: WORLD.width / 2, y: WORLD.height / 2, zoom: 0.5, travel: 30 },
        ]}
        layers={[
          { depth: 0.6, content: <WorldFarLayer /> },
          { depth: 1.5, content: <WorldNearLayer /> },
        ]}
      >
        <InternetWorld />
      </CameraMove>
      <PreviewTag manifest={cameraMoveManifest} extra={beat} />
    </PreviewStage>
  );
};

// ─── camera-tilt-3d ─────────────────────────────────────────────────────────

const CameraTiltPreview: React.FC = () => (
  <PreviewStage manifest={cameraTiltManifest} bare>
    <CameraTilt3D
      entrance="tilt-up"
      pose={{ rotateX: 16, rotateY: -20, zoom: 0.74 }}
      orbit={6}
      orbitPeriod={150}
      keys={[{ at: 150, rotateX: 0, rotateY: 0, zoom: 0.9, travel: 40 }]}
      startFrame={6}
    >
      <DemoDashboard />
    </CameraTilt3D>
    <PreviewTag manifest={cameraTiltManifest} extra="tilt-up → orbit → face camera" />
  </PreviewStage>
);

// ─── rack-focus ─────────────────────────────────────────────────────────────

const RackBackground: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.background }}>
    {/* rows of servers far away */}
    <div style={{ position: 'absolute', left: 820, top: 150, display: 'grid', gridTemplateColumns: 'repeat(6, 140px)', gap: 24 }}>
      {Array.from({ length: 18 }, (_, i) => (
        <div
          key={i}
          style={{
            height: 150,
            borderRadius: theme.radius,
            backgroundColor: C.surface,
            border: `2px solid ${C.border}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
          }}
        >
          <Icon name="server" size={56} color={i % 5 === 2 ? C.positive : C.muted} />
          <div style={{ display: 'flex', gap: 6 }}>
            {[0, 1, 2].map((k) => (
              <div key={k} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: (i + k) % 3 === 0 ? C.positive : C.border }} />
            ))}
          </div>
        </div>
      ))}
    </div>
    <div style={{ position: 'absolute', left: 820, top: 712, color: C.textMuted, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.semibold }}>
      Data centre · 1,200 km away
    </div>
  </AbsoluteFill>
);

const RackMid: React.FC = () => (
  <div style={{ position: 'absolute', left: 520, top: 430 }}>
    <Card title="Wi-Fi router" icon="wifi" variant="elevated" width={560} padding="lg">
      <div style={{ color: C.textMuted, fontSize: theme.fontSizes.body }}>Bundles your request into packets</div>
    </Card>
  </div>
);

const RackFront: React.FC = () => (
  <>
    <div
      style={{
        position: 'absolute',
        left: -60,
        bottom: -120,
        width: 640,
        height: 520,
        borderRadius: theme.radius * 3,
        backgroundColor: C.surfaceRaised,
        border: `${theme.strokeWidth}px solid ${C.primary}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: theme.space(2),
        boxShadow: theme.shadows.raised,
      }}
    >
      <Icon name="laptop" size={200} color={C.primary} />
      <div style={{ color: C.text, fontSize: theme.fontSizes.h2, fontWeight: theme.fontWeights.bold, marginBottom: 100 }}>You</div>
    </div>
  </>
);

const RackFocusPreview: React.FC = () => {
  const frame = useCurrentFrame();
  const label = frame < 55 ? 'focus: foreground' : frame < 115 ? 'focus: mid' : frame < 170 ? 'focus: background' : 'focus: foreground';
  return (
    <PreviewStage manifest={rackFocusManifest} bare>
      <RackFocus
        layers={[
          { name: 'background', content: <RackBackground /> },
          { name: 'mid', content: <RackMid /> },
          { name: 'foreground', content: <RackFront /> },
        ]}
        focus={[
          { at: 0, layer: 'foreground' },
          { at: 50, layer: 'mid' },
          { at: 110, layer: 'background' },
          { at: 165, layer: 'foreground', travel: 18 },
        ]}
      />
      <PreviewTag manifest={rackFocusManifest} extra={label} />
    </PreviewStage>
  );
};

// ─── parallax-scene ─────────────────────────────────────────────────────────

const ParallaxPreview: React.FC = () => (
  <PreviewStage manifest={parallaxManifest} bare>
    <ParallaxScene scene="hills" speed={1.4}>
      <div style={{ position: 'absolute', left: theme.grid.marginX, top: 170 }}>
        <TitleBlock
          kicker="Chapter 3"
          headline="A raindrop's long journey"
          subtitle="From the clouds, over the hills, and back to the sea"
          width={1300}
          height={360}
          startFrame={12}
        />
      </div>
    </ParallaxScene>
    <PreviewTag manifest={parallaxManifest} extra="scene: hills" />
  </PreviewStage>
);

// ─── emphasis ───────────────────────────────────────────────────────────────

const EMPHASIS_CELLS: { effect: EmphasisEffect; icon: string; label: string; color: 'primary' | 'secondary' | 'positive' }[] = [
  { effect: 'pulse', icon: 'bell', label: 'pulse', color: 'primary' },
  { effect: 'wiggle', icon: 'hand', label: 'wiggle', color: 'secondary' },
  { effect: 'shake', icon: 'triangle-alert', label: 'shake', color: 'secondary' },
  { effect: 'glow', icon: 'lightbulb', label: 'glow', color: 'primary' },
  { effect: 'bounce', icon: 'volleyball', label: 'bounce', color: 'secondary' },
  { effect: 'jelly', icon: 'droplet', label: 'jelly', color: 'primary' },
  { effect: 'tada', icon: 'trophy', label: 'tada', color: 'positive' },
  { effect: 'heartbeat', icon: 'heart', label: 'heartbeat', color: 'secondary' },
  { effect: 'float', icon: 'cloud', label: 'float', color: 'primary' },
];

const EmphasisPreview: React.FC = () => {
  const cols = 3;
  const cellW = 480;
  const cellH = 290;
  const left = (1920 - cols * cellW) / 2;
  const top = 160;
  return (
    <PreviewStage manifest={emphasisManifest}>
      {EMPHASIS_CELLS.map((c, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        return (
          <div
            key={c.effect}
            style={{ position: 'absolute', left: left + col * cellW, top: top + row * cellH, width: cellW, height: cellH, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: theme.space(2) }}
          >
            <Emphasis effect={c.effect} startFrame={30 + i * 6} repeatEvery={c.effect === 'float' ? undefined : 70} color={c.color}>
              <IconBadge icon={c.icon} color={c.color === 'secondary' ? 'secondary' : 'primary'} size={150} startFrame={i * 3} />
            </Emphasis>
            <div style={{ fontFamily: theme.fonts.mono, color: C.textMuted, fontSize: theme.fontSizes.label }}>{c.label}</div>
          </div>
        );
      })}
    </PreviewStage>
  );
};

// ─── shape-morph ────────────────────────────────────────────────────────────

const ShapeMorphPreview: React.FC = () => (
  <PreviewStage manifest={shapeMorphManifest}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', color: C.textMuted, fontSize: theme.fontSizes.body }}>
      How a startup idea grows up
    </div>
    <div style={{ position: 'absolute', left: (1920 - 400) / 2, top: 260 }}>
      <ShapeMorph
        size={400}
        startFrame={6}
        steps={[
          { shape: 'blob', at: 0, color: 'secondary', label: 'A fuzzy idea' },
          { shape: 'square', at: 40, color: 'primary', label: 'A solid plan' },
          { shape: 'triangle', at: 75, color: 'primary', label: 'A clear direction' },
          { shape: 'bolt', at: 110, color: 'secondary', label: 'Launch!' },
          { shape: 'star', at: 145, color: 'positive', label: 'A hit product' },
          { shape: 'heart', at: 180, color: 'secondary', label: 'Loved by users' },
        ]}
      />
    </div>
  </PreviewStage>
);

// ─── scene-transition (new types) ───────────────────────────────────────────

const SceneTransitionMorePreview: React.FC = () => {
  const s1 = <DemoScene kicker="whip-pan ←" title="Your request leaves home" icon="wifi" tone="background" />;
  const s2 = <DemoScene kicker="split · 3 panels" title="It crosses the ocean" icon="globe" tone="surface" />;
  const s3 = <DemoScene kicker="morph · from the icon" title="A server answers" icon="server" tone="background" />;
  const s4 = <DemoScene kicker="Result" title="The page appears" icon="sparkles" tone="secondary" />;
  // DemoScene's icon disc: left padding = marginX + space(8), 280px, vertically centred.
  const disc = { x: theme.grid.marginX + theme.space(8), y: (1080 - 280) / 2, width: 280, height: 280 };
  return (
    <PreviewStage manifest={sceneTransitionManifest}>
      <SceneTransition
        at={30}
        type="whip-pan"
        direction="left"
        from={s1}
        to={
          <SceneTransition
            at={85}
            type="split"
            panels={3}
            direction="right"
            from={s2}
            to={<SceneTransition at={145} type="morph" morphShape="circle" fromRect={disc} color="secondary" from={s3} to={s4} />}
          />
        }
      />
    </PreviewStage>
  );
};

export const cameraPreviews: PreviewEntry[] = [
  { id: 'camera-move', component: CameraMovePreview, durationInFrames: 240 },
  { id: 'camera-tilt-3d', component: CameraTiltPreview, durationInFrames: 210 },
  { id: 'rack-focus', component: RackFocusPreview, durationInFrames: 210 },
  { id: 'parallax-scene', component: ParallaxPreview, durationInFrames: 180 },
  { id: 'emphasis', component: EmphasisPreview, durationInFrames: 210 },
  { id: 'shape-morph', component: ShapeMorphPreview, durationInFrames: 220 },
  { id: 'scene-transition-more', component: SceneTransitionMorePreview, durationInFrames: 210 },
];
