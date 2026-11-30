import React from 'react';
import { theme } from '../theme/theme';
import { PreviewStage, type PreviewEntry } from './PreviewStage';
import { sceneMode } from './sceneMode';
import { Icon } from '../components/shared/Icon';
import { DemoNode } from '../components/relations/DemoNode';
import { withAlpha } from '../components/relations/geometry';
import { Connector, manifest as connectorManifest } from '../components/relations/Connector';
import { StepNode, manifest as stepNodeManifest } from '../components/relations/StepNode';
import { GroupBracket, manifest as groupBracketManifest } from '../components/relations/GroupBracket';
import { LinkLabel, manifest as linkLabelManifest } from '../components/relations/LinkLabel';
import { CalloutLabel, manifest as calloutLabelManifest } from '../components/relations/CalloutLabel';
import type { ConnectorProps } from '../components/relations/Connector';
import { BlockArrow, manifest as blockArrowManifest, type BlockArrowKind } from '../components/relations/BlockArrow';
import { FlowLine, manifest as flowLineManifest } from '../components/relations/FlowLine';
import { BranchConnector, manifest as branchConnectorManifest } from '../components/relations/BranchConnector';
import { CycleArrows, manifest as cycleArrowsManifest } from '../components/relations/CycleArrows';
import { HandDrawnPointer, manifest as handDrawnPointerManifest } from '../components/relations/HandDrawnPointer';
import { DimensionLine, manifest as dimensionLineManifest } from '../components/relations/DimensionLine';
import type { ComponentManifest } from '../components/manifest';

// ─── connector: photosynthesis inputs → leaf → outputs ──────────────────────

const ConnectorPreview: React.FC = () => {
  const inX = 380;
  const leaf = { x: 960, y: 590 };
  const outX = 1540;
  const half = 110; // DemoNode half-width
  const gap = theme.space(2);
  return (
    <PreviewStage manifest={connectorManifest}>
      <DemoNode x={inX} y={330} icon="sun" label="Sunlight" tone="secondary" startFrame={4} />
      <DemoNode x={inX} y={590} icon="droplet" label="Water" startFrame={9} />
      <DemoNode x={inX} y={850} icon="wind" label="CO₂" tone="neutral" startFrame={14} />
      <DemoNode x={leaf.x} y={leaf.y} icon="leaf" label="Leaf" tone="positive" width={240} startFrame={20} />
      <DemoNode x={outX} y={430} icon="candy" label="Glucose" tone="positive" startFrame={78} />
      <DemoNode x={outX} y={750} icon="wind" label="Oxygen" tone="positive" startFrame={84} />

      <Connector
        from={{ x: inX + half + gap, y: 330 }}
        to={{ x: leaf.x - 120 - gap, y: leaf.y - 50 }}
        shape="curve"
        bend={0.1}
        tone="secondary"
        packet={{ count: 2, periodFrames: 50 }}
        startFrame={30}
      />
      <Connector
        from={{ x: inX + half + gap, y: 590 }}
        to={{ x: leaf.x - 120 - gap, y: leaf.y }}
        packet={{ count: 3, periodFrames: 60 }}
        startFrame={36}
      />
      <Connector
        from={{ x: inX + half + gap, y: 850 }}
        to={{ x: leaf.x - 120 - gap, y: leaf.y + 50 }}
        shape="elbow"
        style="dashed"
        tone="neutral"
        packet
        startFrame={42}
      />
      <Connector
        from={{ x: leaf.x + 120 + gap, y: leaf.y - 30 }}
        to={{ x: outX - half - gap, y: 430 }}
        shape="curve"
        bend={0.1}
        style="sketchy"
        tone="positive"
        label="converts to"
        labelAlongLine
        startFrame={70}
        seed={3}
      />
      <Connector
        from={{ x: leaf.x + 120 + gap, y: leaf.y + 30 }}
        to={{ x: outX - half - gap, y: 750 }}
        shape="curve"
        bend={-0.1}
        style="sketchy"
        tone="positive"
        head="dot"
        startFrame={78}
        seed={11}
      />
    </PreviewStage>
  );
};

// ─── step-node: an HTTP request, step by step ───────────────────────────────

const StepNodePreview: React.FC = () => {
  const xs = [360, 760, 1160, 1560];
  const y = 440;
  const size = 112;
  const steps = ['DNS lookup', 'TCP handshake', 'Send request', 'Get response'];
  // Step i becomes active at activeAt[i], done 25 frames later (except the last).
  const activeAt = [32, 62, 92, 122];
  return (
    <PreviewStage manifest={stepNodeManifest}>
      {xs.slice(0, -1).map((x, i) => (
        <Connector
          key={i}
          from={{ x: x + size / 2 + theme.space(3), y }}
          to={{ x: xs[i + 1] - size / 2 - theme.space(3), y }}
          tone="muted"
          head="none"
          packet={{ count: 1, periodFrames: 30, tone: 'primary' }}
          drawFrames={18}
          startFrame={activeAt[i] + 12}
        />
      ))}
      {steps.map((label, i) => (
        <StepNode
          key={label}
          number={i + 1}
          label={label}
          size={size}
          shape={i === 3 ? 'rounded' : 'circle'}
          x={xs[i]}
          y={y}
          startFrame={6 + i * 5}
          activeFrame={activeAt[i]}
          doneFrame={i < 3 ? activeAt[i] + 26 : undefined}
        />
      ))}
      <DemoNode x={360} y={780} icon="laptop" label="Client" layout="row" width={240} startFrame={20} />
      <DemoNode x={1560} y={780} icon="server" label="Server" layout="row" width={240} startFrame={24} />
      <Connector
        from={{ x: 360 + 120 + theme.space(2), y: 780 }}
        to={{ x: 1560 - 120 - theme.space(2), y: 780 }}
        style="dashed"
        tone="neutral"
        label="HTTPS"
        labelTone="neutral"
        startFrame={28}
        drawFrames={30}
      />
    </PreviewStage>
  );
};

// ─── group-bracket: the water cycle ─────────────────────────────────────────

const GroupBracketPreview: React.FC = () => {
  const xs = [400, 740, 1180, 1520];
  const y = 500;
  const w = 240;
  const pad = theme.space(3);
  const h = 168;
  const items = [
    { icon: 'sun', label: 'Evaporation', tone: 'secondary' as const },
    { icon: 'cloud', label: 'Condensation', tone: 'neutral' as const },
    { icon: 'cloud-rain', label: 'Precipitation', tone: 'primary' as const },
    { icon: 'droplets', label: 'Collection', tone: 'primary' as const },
  ];
  return (
    <PreviewStage manifest={groupBracketManifest}>
      {items.map((it, i) => (
        <DemoNode key={it.label} x={xs[i]} y={y} icon={it.icon} label={it.label} tone={it.tone} width={w} startFrame={4 + i * 5} />
      ))}
      {xs.slice(0, -1).map((x, i) => (
        <Connector
          key={i}
          // The middle arrow runs between the two group outlines, not into them.
          from={{ x: x + w / 2 + (i === 1 ? pad : 0) + theme.space(1.5), y }}
          to={{ x: xs[i + 1] - w / 2 - (i === 1 ? pad : 0) - theme.space(1.5), y }}
          tone="neutral"
          drawFrames={12}
          startFrame={24 + i * 6}
        />
      ))}
      <GroupBracket
        style="tint"
        x={xs[0] - w / 2}
        y={y - h / 2}
        width={xs[1] - xs[0] + w}
        height={h}
        label="Water rises"
        tone="secondary"
        startFrame={50}
      />
      <GroupBracket
        style="dashed-box"
        x={xs[2] - w / 2}
        y={y - h / 2}
        width={xs[3] - xs[2] + w}
        height={h}
        label="Water falls"
        tone="primary"
        startFrame={62}
      />
      <GroupBracket
        style="brace"
        side="bottom"
        x={xs[0] - w / 2}
        y={y - h / 2}
        width={xs[3] - xs[0] + w}
        height={h + theme.space(3)}
        padding={theme.space(5)}
        label="The water cycle"
        tone="neutral"
        startFrame={80}
      />
    </PreviewStage>
  );
};

// ─── link-label: naming the links in an HTTP request ───────────────────────

const LinkLabelPreview: React.FC = () => {
  const client = { x: 380, y: 420 };
  const server = { x: 1540, y: 420 };
  const cache = { x: 960, y: 840 };
  const half = 120;
  const gap = theme.space(2);
  const reqY = client.y - 30;
  return (
    <PreviewStage manifest={linkLabelManifest}>
      <DemoNode {...client} icon="laptop" label="Client" width={240} startFrame={4} />
      <DemoNode {...server} icon="server" label="Server" width={240} startFrame={9} />
      <DemoNode {...cache} icon="database" label="Cache" tone="secondary" width={240} startFrame={14} />

      <Connector
        from={{ x: client.x + half + gap, y: reqY }}
        to={{ x: server.x - half - gap, y: reqY }}
        packet
        startFrame={22}
      />
      {/* Standalone link-label, placed on the connector midpoint */}
      <LinkLabel text="GET /index.html" x={(client.x + server.x) / 2} y={reqY} startFrame={44} />

      <Connector
        from={{ x: server.x - half - gap, y: client.y + 40 }}
        to={{ x: client.x + half + gap, y: client.y + 40 }}
        shape="curve"
        bend={-0.06}
        style="dashed"
        tone="positive"
        label="200 OK"
        startFrame={86}
      />
      <Connector
        from={{ x: server.x - 40, y: server.y + 84 + gap }}
        to={{ x: cache.x + half + gap, y: cache.y - 20 }}
        tone="secondary"
        label="checks cache"
        labelAlongLine
        startFrame={56}
      />
    </PreviewStage>
  );
};

// ─── callout-label: parts of a leaf ─────────────────────────────────────────

const CalloutLabelPreview: React.FC = () => {
  const size = 540;
  const cx = 960;
  const cy = 610;
  // Map Lucide's 24-unit leaf coordinates into canvas px.
  const p = (ux: number, uy: number) => ({ x: cx - size / 2 + (ux / 24) * size, y: cy - size / 2 + (uy / 24) * size });
  return (
    <PreviewStage manifest={calloutLabelManifest}>
      <div
        style={{
          position: 'absolute',
          left: cx - size / 2,
          top: cy - size / 2,
          width: size,
          height: size,
        }}
      >
        <Icon name="leaf" size={size} color={theme.colors.positive} fill={withAlpha(theme.colors.positive, 0.14)} />
      </div>
      <CalloutLabel target={p(16.5, 9)} text="Chloroplasts" detail="capture sunlight" startFrame={12} />
      <CalloutLabel target={p(8.6, 15.1)} text="Veins" detail="carry water in" side="left" startFrame={30} />
      <CalloutLabel target={p(14.5, 16.5)} text="Stomata" detail="let CO₂ in, O₂ out" rise={88} tone="secondary" startFrame={48} />
      <CalloutLabel target={p(3.33, 17.1)} text="Stem" detail="holds the leaf" side="left" rise={60} lineStyle="dashed" tone="neutral" startFrame={66} />
    </PreviewStage>
  );
};

// ─── Shared bits for the arrow-library previews ─────────────────────────────

/** Small mono tag naming a variation (the smallest allowed type size). */
const Tag: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({ x, y, children }) => sceneMode.on ? null : (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      transform: 'translate(-50%, -50%)',
      fontFamily: theme.fonts.mono,
      fontSize: theme.fontSizes.caption,
      color: theme.colors.textMuted,
      whiteSpace: 'nowrap',
    }}
  >
    {children}
  </div>
);

/** Uppercase kicker that titles a row of variations. */
const Kicker: React.FC<{ y: number; children: React.ReactNode }> = ({ y, children }) => (
  <div
    style={{
      position: 'absolute',
      left: theme.grid.marginX,
      top: y,
      display: 'flex',
      alignItems: 'center',
      gap: theme.space(2),
      width: theme.grid.contentWidth,
      fontFamily: theme.fonts.body,
      fontSize: theme.fontSizes.caption,
      fontWeight: theme.fontWeights.semibold,
      letterSpacing: theme.letterSpacing.wide,
      textTransform: 'uppercase',
      color: theme.colors.text,
      whiteSpace: 'nowrap',
    }}
  >
    {children}
    <div style={{ flex: 1, height: theme.strokeWidth / 2, background: theme.colors.border }} />
  </div>
);

// ─── connector-gallery: every head, line style and shape side by side ───────

const galleryManifest: ComponentManifest = {
  ...connectorManifest,
  name: 'connector-gallery',
  oneLine: 'Every connector head, line style and shape, side by side',
};

const ConnectorGalleryPreview: React.FC = () => {
  const left = theme.grid.marginX;
  const full = theme.grid.contentWidth;
  const cellX = (i: number, count: number): number => left + (full / count) * (i + 0.5);

  const heads: { tag: string; props: Partial<ConnectorProps> }[] = [
    { tag: 'arrow', props: { endHead: 'arrow' } },
    { tag: 'triangle', props: { endHead: 'triangle' } },
    { tag: 'barbed', props: { endHead: 'barbed' } },
    { tag: 'circle', props: { endHead: 'circle' } },
    { tag: 'diamond', props: { endHead: 'diamond' } },
    { tag: 'bar', props: { endHead: 'bar' } },
    { tag: 'none', props: { endHead: 'none' } },
    { tag: 'start + end', props: { startHead: 'arrow', endHead: 'arrow' } },
  ];
  const styles: ConnectorProps['style'][] = ['solid', 'dashed', 'dotted', 'sketchy', 'double', 'thick-taper', 'gradient', 'glow'];
  // Each shape gets from/to offsets (relative to its cell centre) that show it off.
  const shapes: { shape: NonNullable<ConnectorProps['shape']>; a: [number, number]; b: [number, number]; props?: Partial<ConnectorProps> }[] = [
    { shape: 'straight', a: [-125, 0], b: [125, 0] },
    { shape: 'curve', a: [-125, 30], b: [125, 30], props: { bend: -0.2 } },
    { shape: 'elbow', a: [-125, -55], b: [125, 55] },
    { shape: 's-curve', a: [-125, 55], b: [125, -55] },
    { shape: 'arc-over', a: [-125, 60], b: [125, 60], props: { bend: 0.45 } },
    { shape: 'loop', a: [-32, 46], b: [32, 46], props: { loopSize: 120 } },
    { shape: 'spiral-in', a: [-92, 0], b: [0, 0], props: { turns: 1.75 } },
    { shape: 'zigzag', a: [-125, 0], b: [125, 0] },
    { shape: 'wavy', a: [-125, 0], b: [125, 0] },
    { shape: 'step', a: [-125, 60], b: [125, -60] },
  ];

  const headY = 196;
  const styleY = 366;
  const shapeY = [590, 862];
  const span = 78; // half-length of the sample line in the head/style rows

  return (
    <PreviewStage manifest={galleryManifest}>
      <Kicker y={118}>startHead / endHead</Kicker>
      {heads.map((h, i) => {
        const x = cellX(i, heads.length);
        return (
          <React.Fragment key={h.tag}>
            <Connector from={{ x: x - span, y: headY }} to={{ x: x + span, y: headY }} drawFrames={16} startFrame={6 + i * 2} {...h.props} />
            <Tag x={x} y={headY + 42}>{h.tag}</Tag>
          </React.Fragment>
        );
      })}

      <Kicker y={288}>style</Kicker>
      {styles.map((s, i) => {
        const x = cellX(i, styles.length);
        return (
          <React.Fragment key={s}>
            <Connector from={{ x: x - span, y: styleY }} to={{ x: x + span, y: styleY }} style={s} drawFrames={16} startFrame={24 + i * 2} seed={3 + i} />
            <Tag x={x} y={styleY + 42}>{s}</Tag>
          </React.Fragment>
        );
      })}

      <Kicker y={458}>shape</Kicker>
      {shapes.map((s, i) => {
        const x = cellX(i % 5, 5);
        const y = shapeY[Math.floor(i / 5)];
        return (
          <React.Fragment key={s.shape}>
            {s.shape === 'loop' && (
              <div
                style={{
                  position: 'absolute',
                  left: x - 70,
                  top: y + 52,
                  width: 140,
                  height: 44,
                  boxSizing: 'border-box',
                  background: theme.colors.surface,
                  border: `${theme.strokeWidth / 2}px solid ${theme.colors.border}`,
                  borderRadius: theme.radius,
                }}
              />
            )}
            <Connector
              from={{ x: x + s.a[0], y: y + s.a[1] }}
              to={{ x: x + s.b[0], y: y + s.b[1] }}
              shape={s.shape}
              tone="secondary"
              drawFrames={22}
              startFrame={42 + i * 3}
              {...s.props}
            />
            <Tag x={x} y={y + 122}>{s.shape}</Tag>
          </React.Fragment>
        );
      })}
    </PreviewStage>
  );
};

// ─── block-arrow: three hero arrows + the rest of the family ────────────────

const BlockArrowPreview: React.FC = () => {
  const small: { kind: BlockArrowKind; tone?: 'primary' | 'secondary' | 'positive' | 'negative' | 'neutral'; variant?: 'solid' | 'soft' | 'outline' }[] = [
    { kind: 'left', tone: 'neutral' },
    { kind: 'up', tone: 'positive' },
    { kind: 'down', tone: 'negative' },
    { kind: 'double-chevron', tone: 'primary' },
    { kind: 'u-turn', tone: 'secondary' },
    { kind: 'curved', tone: 'primary', variant: 'soft' },
    { kind: 'split', tone: 'primary' },
    { kind: 'merge', tone: 'secondary' },
    { kind: 'expand', tone: 'positive', variant: 'outline' },
    { kind: 'compress', tone: 'neutral' },
  ];
  const left = theme.grid.marginX;
  const cell = theme.grid.contentWidth / small.length;
  return (
    <PreviewStage manifest={blockArrowManifest}>
      <BlockArrow kind="right" x={400} y={340} size={420} label="Leads to" startFrame={6} />
      <Tag x={400} y={500}>right</Tag>
      <BlockArrow kind="circular-refresh" x={960} y={330} size={300} tone="secondary" label="Repeat" startFrame={16} />
      <Tag x={960} y={500}>circular-refresh</Tag>
      <BlockArrow kind="chevron" x={1520} y={340} size={380} tone="positive" variant="soft" label="Step 2" startFrame={26} />
      <Tag x={1520} y={500}>chevron</Tag>

      {small.map((s, i) => {
        const x = left + cell * (i + 0.5);
        return (
          <React.Fragment key={s.kind}>
            <BlockArrow kind={s.kind} x={x} y={740} size={124} tone={s.tone} variant={s.variant} startFrame={44 + i * 5} />
            <Tag x={x} y={870}>{s.kind}</Tag>
          </React.Fragment>
        );
      })}
    </PreviewStage>
  );
};

// ─── flow-line: three kinds of "something is moving" ────────────────────────

const FlowLinePreview: React.FC = () => {
  const inX = 330;
  const outX = 1590;
  const a = inX + 110 + theme.space(2);
  const b = outX - 110 - theme.space(2);
  const rows = [300, 570, 840];
  return (
    <PreviewStage manifest={flowLineManifest}>
      <DemoNode x={inX} y={rows[0]} icon="factory" label="Power plant" tone="secondary" startFrame={4} />
      <DemoNode x={outX} y={rows[0]} icon="lightbulb" label="Home" tone="secondary" startFrame={8} />
      <FlowLine
        points={[{ x: a, y: rows[0] - 30 }, { x: 820, y: rows[0] - 30 }, { x: 1100, y: rows[0] + 30 }, { x: b, y: rows[0] + 30 }]}
        path="angular"
        variant="dashes"
        speed="fast"
        tone="secondary"
        startFrame={14}
      />
      <Tag x={960} y={rows[0] + 78}>dashes · fast</Tag>

      <DemoNode x={inX} y={rows[1]} icon="droplets" label="Reservoir" startFrame={12} />
      <DemoNode x={outX} y={rows[1]} icon="shower-head" label="Tap" startFrame={16} />
      <FlowLine
        points={[{ x: a, y: rows[1] }, { x: 800, y: rows[1] - 44 }, { x: 1120, y: rows[1] + 44 }, { x: b, y: rows[1] }]}
        variant="particles"
        density="high"
        startFrame={22}
      />
      <Tag x={960} y={rows[1] + 78}>particles · high density</Tag>

      <DemoNode x={inX} y={rows[2]} icon="server" label="Server" tone="positive" startFrame={20} />
      <DemoNode x={outX} y={rows[2]} icon="smartphone" label="Phone" tone="positive" startFrame={24} />
      <FlowLine
        points={[{ x: a, y: rows[2] }, { x: 960, y: rows[2] - 50 }, { x: b, y: rows[2] }]}
        variant="pulse"
        tone="positive"
        startFrame={30}
      />
      <Tag x={960} y={rows[2] + 50}>pulse</Tag>
    </PreviewStage>
  );
};

// ─── branch-connector: the four styles, fan-out on top, fan-in below ────────

const BranchConnectorPreview: React.FC = () => {
  const w = 210; // DemoNode width (row layout)
  const gap = theme.space(2);
  const ys = (cy: number): number[] => [cy - 126, cy, cy + 126];
  const quad = (
    ox: number,
    cy: number,
    hub: { icon: string; label: string },
    leaves: { icon: string; label: string }[],
    fanIn: boolean,
    start: number,
    tone: 'primary' | 'secondary' | 'positive' | 'neutral',
  ) => {
    const hubX = fanIn ? ox + 640 : ox + 105;
    const endX = fanIn ? ox + 105 : ox + 640;
    return {
      hubPt: { x: hubX + (fanIn ? -1 : 1) * (w / 2 + gap), y: cy },
      endPts: ys(cy).map((y) => ({ x: endX + (fanIn ? 1 : -1) * (w / 2 + gap), y })),
      nodes: (
        <>
          <DemoNode x={hubX} y={cy} icon={hub.icon} label={hub.label} layout="row" width={w} tone={tone} startFrame={fanIn ? start + 14 : start} />
          {leaves.map((l, i) => (
            <DemoNode key={l.label} x={endX} y={ys(cy)[i]} icon={l.icon} label={l.label} layout="row" width={w} tone="neutral" startFrame={fanIn ? start + i * 4 : start + 14 + i * 5} />
          ))}
        </>
      ),
    };
  };
  const colA = theme.grid.marginX + 20;
  const colB = 1000;
  const q1 = quad(colA, 340, { icon: 'router', label: 'Router' }, [{ icon: 'laptop', label: 'Laptop' }, { icon: 'smartphone', label: 'Phone' }, { icon: 'tv', label: 'TV' }], false, 4, 'primary');
  const q2 = quad(colB, 340, { icon: 'zap', label: 'Power' }, [{ icon: 'lightbulb', label: 'Lights' }, { icon: 'fan', label: 'Fan' }, { icon: 'refrigerator', label: 'Fridge' }], false, 14, 'secondary');
  const q3 = quad(colA, 790, { icon: 'file-text', label: 'Report' }, [{ icon: 'database', label: 'Sales' }, { icon: 'users', label: 'Surveys' }, { icon: 'globe', label: 'Web' }], true, 60, 'positive');
  const q4 = quad(colB, 790, { icon: 'cookie', label: 'Dough' }, [{ icon: 'wheat', label: 'Flour' }, { icon: 'egg', label: 'Eggs' }, { icon: 'milk', label: 'Milk' }], true, 72, 'primary');
  return (
    <PreviewStage manifest={branchConnectorManifest}>
      {q1.nodes}
      {q2.nodes}
      {q3.nodes}
      {q4.nodes}
      <BranchConnector hub={q1.hubPt} ends={q1.endPts} style="tree" packet startFrame={22} />
      <BranchConnector hub={q2.hubPt} ends={q2.endPts} style="bus" tone="secondary" head="triangle" startFrame={32} />
      <BranchConnector hub={q3.hubPt} ends={q3.endPts} mode="fan-in" style="radial" tone="positive" startFrame={76} />
      <BranchConnector hub={q4.hubPt} ends={q4.endPts} mode="fan-in" style="curved-fan" branchTones={['secondary', 'primary', 'positive']} packet startFrame={88} />
      <Tag x={colA + 372} y={548}>tree · fan-out · packet</Tag>
      <Tag x={colB + 372} y={548}>bus · fan-out</Tag>
      <Tag x={colA + 372} y={998}>radial · fan-in</Tag>
      <Tag x={colB + 372} y={998}>curved-fan · fan-in · packet</Tag>
    </PreviewStage>
  );
};

// ─── cycle-arrows: three loops ──────────────────────────────────────────────

const CycleArrowsPreview: React.FC = () => (
  <PreviewStage manifest={cycleArrowsManifest}>
    <CycleArrows
      cx={400}
      cy={580}
      radius={170}
      labels={['Evaporation', 'Condensation', 'Precipitation', 'Collection']}
      centerLabel="Water cycle"
      motion="highlight"
      startAngle={-90}
      startFrame={8}
    />
    <Tag x={400} y={960}>4 · bold · highlight</Tag>

    <CycleArrows
      cx={1010}
      cy={580}
      radius={150}
      labels={['Build', 'Measure', 'Learn']}
      tones={['primary', 'secondary', 'positive']}
      weight="line"
      motion="rotate"
      startFrame={20}
    />
    <Tag x={1010} y={960}>3 · line · rotate</Tag>

    <CycleArrows
      cx={1540}
      cy={580}
      radius={120}
      labels={['Charge', 'Use']}
      tones={['positive', 'secondary']}
      centerLabel="Battery"
      startAngle={-90}
      startFrame={32}
    />
    <Tag x={1540} y={960}>2 · bold · none</Tag>
  </PreviewStage>
);

// ─── hand-drawn-pointer: scribbled notes on a bar chart ─────────────────────

const HandDrawnPointerPreview: React.FC = () => {
  const baseY = 900;
  const barW = 112;
  const bars = [
    { h: 210, label: 'Jan' },
    { h: 330, label: 'Feb' },
    { h: 150, label: 'Mar' },
    { h: 470, label: 'Apr' },
    { h: 400, label: 'May' },
  ];
  const barX = (i: number): number => 620 + i * (barW + 56);
  const top = (i: number) => ({ x: barX(i) + barW / 2, y: baseY - bars[i].h });
  return (
    <PreviewStage manifest={handDrawnPointerManifest}>
      {bars.map((bar, i) => (
        <React.Fragment key={bar.label}>
          <div
            style={{
              position: 'absolute',
              left: barX(i),
              top: baseY - bar.h,
              width: barW,
              height: bar.h,
              background: i === 3 ? theme.colors.primary : theme.colors.muted,
              borderRadius: `${theme.radius}px ${theme.radius}px 0 0`,
            }}
          />
          <Tag x={barX(i) + barW / 2} y={baseY + 30}>{bar.label}</Tag>
        </React.Fragment>
      ))}
      <div
        style={{
          position: 'absolute',
          left: 590,
          top: baseY,
          width: 5 * barW + 4 * 56 + 60,
          height: theme.strokeWidth / 2,
          background: theme.colors.border,
        }}
      />
      <HandDrawnPointer
        kind="curly"
        from={{ x: 1560, y: 250 }}
        to={{ x: top(3).x + 20, y: top(3).y - 18 }}
        side="right"
        note="Best month!"
        startFrame={14}
      />
      <HandDrawnPointer
        kind="loop"
        from={{ x: 930, y: 250 }}
        to={{ x: top(2).x, y: top(2).y - 18 }}
        side="right"
        note="why the dip?"
        tone="positive"
        noteRotation={3}
        seed={9}
        startFrame={44}
      />
      <HandDrawnPointer
        kind="squiggle"
        from={{ x: 300, y: 760 }}
        to={{ x: barX(0) - 16, y: baseY - 100 }}
        note="start here"
        tone="neutral"
        noteRotation={-6}
        seed={21}
        startFrame={74}
      />
    </PreviewStage>
  );
};

// ─── dimension-line: sizes of a box, and "twice as wide" ────────────────────

const DimensionLinePreview: React.FC = () => {
  const box = { x: 250, y: 380, w: 520, h: 300 };
  const small = { x: 1140, y: 640, r: 80 };
  const big = { x: 1520, y: 560, r: 160 };
  const outline = (color: string): React.CSSProperties => ({
    position: 'absolute',
    boxSizing: 'border-box',
    background: withAlpha(color, 0.12),
    border: `${theme.strokeWidth / 2}px solid ${color}`,
  });
  return (
    <PreviewStage manifest={dimensionLineManifest}>
      <div style={{ ...outline(theme.colors.primary), left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: theme.radius }} />
      <DimensionLine
        from={{ x: box.x, y: box.y + box.h }}
        to={{ x: box.x + box.w, y: box.y + box.h }}
        offset={-64}
        label="24 cm"
        startFrame={14}
      />
      <DimensionLine
        from={{ x: box.x + box.w, y: box.y }}
        to={{ x: box.x + box.w, y: box.y + box.h }}
        offset={64}
        ends="arrow"
        label="14 cm"
        startFrame={30}
      />
      <Tag x={box.x + box.w / 2} y={900}>ends: tick · ends: arrow · offset</Tag>

      {[small, big].map((c, i) => (
        <div
          key={i}
          style={{
            ...outline(i === 0 ? theme.colors.textMuted : theme.colors.secondary),
            left: c.x - c.r,
            top: c.y - c.r,
            width: c.r * 2,
            height: c.r * 2,
            borderRadius: '50%',
          }}
        />
      ))}
      <DimensionLine
        from={{ x: small.x - small.r, y: small.y }}
        to={{ x: small.x + small.r, y: small.y }}
        ends="dot"
        labelPosition="above"
        lineStyle="dashed"
        label="1x"
        startFrame={48}
      />
      <DimensionLine
        from={{ x: big.x - big.r, y: big.y }}
        to={{ x: big.x + big.r, y: big.y }}
        ends="dot"
        labelPosition="above"
        lineStyle="dashed"
        tone="secondary"
        label="2x"
        startFrame={60}
      />
      <DimensionLine
        from={{ x: small.x + small.r, y: 770 }}
        to={{ x: big.x - big.r, y: 770 }}
        labelPosition="below"
        tone="primary"
        label="gap 140 px"
        startFrame={74}
      />
      <Tag x={1330} y={900}>ends: dot · label above / below</Tag>
    </PreviewStage>
  );
};

export const relationsPreviews: PreviewEntry[] = [
  { id: 'connector', component: ConnectorPreview, durationInFrames: 150 },
  { id: 'step-node', component: StepNodePreview, durationInFrames: 180 },
  { id: 'group-bracket', component: GroupBracketPreview, durationInFrames: 130 },
  { id: 'link-label', component: LinkLabelPreview, durationInFrames: 150 },
  { id: 'callout-label', component: CalloutLabelPreview, durationInFrames: 120 },
  { id: 'connector-gallery', component: ConnectorGalleryPreview, durationInFrames: 150 },
  { id: 'block-arrow', component: BlockArrowPreview, durationInFrames: 150 },
  { id: 'flow-line', component: FlowLinePreview, durationInFrames: 180 },
  { id: 'branch-connector', component: BranchConnectorPreview, durationInFrames: 210 },
  { id: 'cycle-arrows', component: CycleArrowsPreview, durationInFrames: 210 },
  { id: 'hand-drawn-pointer', component: HandDrawnPointerPreview, durationInFrames: 150 },
  { id: 'dimension-line', component: DimensionLinePreview, durationInFrames: 130 },
];
