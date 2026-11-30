/**
 * Connector scenes — a template with six variations, built ONLY from existing components:
 * DemoNode, Connector, BranchConnector, FlowLine, LinkLabel, CycleArrows (relations/) and PacketSend (gallery-additions/).
 * Each variant owns one connection motion (see html-templates/variations/MOTION-LEDGER.md):
 *   chain      — relay: each link draws only once the previous node has landed (glow line, no packets)
 *   fanout     — broadcast: one hub fans out to many, packets leave together
 *   fanin      — converge: many sources join into one result
 *   stream     — live system: particles flow continuously along angular routes
 *   roundtrip  — request & response: a packet hops out node by node, then the answer hops back
 *   cycle      — loop: a ring of arrows chases round, highlighting each stage
 * Items: {title, detail?, icon} — title = node label, detail = what travels on the link out of that node.
 */
import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { theme } from '../../theme/theme';
import type { ComponentManifest } from '../manifest';
import { Connector } from '../relations/Connector';
import { BranchConnector } from '../relations/BranchConnector';
import { FlowLine } from '../relations/FlowLine';
import { LinkLabel } from '../relations/LinkLabel';
import { CycleArrows } from '../relations/CycleArrows';
import { DemoNode } from '../relations/DemoNode';
import type { Tone } from '../relations/geometry';
import { PacketSend } from './PacketSend';

export const CONNECTOR_VARIANTS = ['chain', 'fanout', 'fanin', 'stream', 'roundtrip', 'cycle'] as const;
export type ConnectorVariant = (typeof CONNECTOR_VARIANTS)[number];

export const manifest: ComponentManifest = {
  name: 'connector-scene',
  group: 'relation',
  oneLine: 'A full scene of nodes and the links between them: relay chain, fan-out, fan-in, live stream, request & response, or loop',
  useWhen: 'the point is how things connect or what passes between them (data, money, messages, cause and effect)',
  notIf: 'one single arrow → connector; ordered steps with text per step → steps-motion / process-steps',
  slots: ['items[{title, detail?, icon}]', 'kicker?', 'heading?', 'centerLabel? (cycle)'],
  options: { variant: [...CONNECTOR_VARIANTS] },
  stagings: ['build-up'],
  cost: 4,
  recall: true,
};

export interface ConnectorItem { title: string; detail?: string; icon: string }
export interface ConnectorSceneProps {
  variant: ConnectorVariant;
  items: ConnectorItem[];
  kicker?: string;
  heading?: string;
  centerLabel?: string;
  startFrame?: number;
}

const TONES: Tone[] = ['primary', 'secondary', 'positive', 'neutral', 'primary', 'secondary'];
const BEAT = 45;
const NW = 220;                                             // DemoNode stack width

/** Frames each variant needs for n items. */
export const connectorSceneDuration = (variant: ConnectorVariant, n: number): number => {
  const m = Math.max(1, n - 1);
  switch (variant) {
    case 'chain': return 10 + m * BEAT + 100;
    case 'fanout': return 25 + 30 + m * 10 + 130;
    case 'fanin': return 20 + m * 8 + 40 + 130;
    case 'stream': return 10 + n * 12 + 170;
    case 'roundtrip': return 15 + m * 36 * 2 + 120;
    default: return 30 + n * 30 + 150;
  }
};

const Head: React.FC<{ kicker?: string; heading?: string; at: number }> = ({ kicker, heading, at }) => {
  const p = interpolate(useCurrentFrame(), [at + 2, at + 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (!kicker && !heading) return null;
  return (
    <div style={{ position: 'absolute', left: 96, top: 64, opacity: p, transform: `translateY(${(1 - p) * 14}px)` }}>
      <div style={{ fontFamily: theme.fonts.body, fontSize: 24, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', color: theme.colors.secondary }}>{kicker}</div>
      <div style={{ fontFamily: theme.fonts.heading, fontSize: 56, fontWeight: 800, letterSpacing: '-.02em', color: theme.colors.text }}>{heading}</div>
    </div>
  );
};

const rowXs = (n: number, x0 = 260, x1 = 1660): number[] => Array.from({ length: n }, (_, i) => (n > 1 ? x0 + (i * (x1 - x0)) / (n - 1) : 960));
const spreadYs = (n: number, y0 = 330, y1 = 930): number[] => Array.from({ length: n }, (_, i) => (n > 1 ? y0 + (i * (y1 - y0)) / (n - 1) : 630));

export const ConnectorScene: React.FC<ConnectorSceneProps> = ({ variant, items, kicker, heading, centerLabel, startFrame = 0 }) => {
  const at = (f: number): number => startFrame + f;
  const n = items.length;
  const head = <Head kicker={kicker} heading={heading} at={startFrame} />;
  if (n === 0) return head;

  // ── relay chain: link i draws once node i has landed; node i+1 lands when the link arrives ──
  if (variant === 'chain') {
    const xs = rowXs(Math.min(n, 5)), Y = 620;
    return (
      <>
        {head}
        {xs.slice(0, -1).map((x, i) => (
          <React.Fragment key={`l${i}`}>
            <Connector from={{ x: x + NW / 2 + 12, y: Y }} to={{ x: xs[i + 1] - NW / 2 - 12, y: Y }} shape="curve" bend={i % 2 ? 0.28 : -0.28} style="glow" tone={TONES[i]} toneTo={TONES[i + 1]} drawFrames={24} startFrame={at(14 + i * BEAT)} />
            {items[i].detail && <LinkLabel text={items[i].detail!} x={(x + xs[i + 1]) / 2} y={Y + (i % 2 ? 92 : -92)} tone={TONES[i]} startFrame={at(30 + i * BEAT)} />}
          </React.Fragment>
        ))}
        {xs.map((x, i) => <DemoNode key={i} x={x} y={Y} icon={items[i].icon} label={items[i].title} tone={TONES[i]} startFrame={at(i === 0 ? 6 : 36 + (i - 1) * BEAT)} />)}
      </>
    );
  }

  // ── broadcast / converge: BranchConnector from one hub to many ──
  if (variant === 'fanout' || variant === 'fanin') {
    const out = variant === 'fanout';
    const hubItem = out ? items[0] : items[n - 1];
    const many = out ? items.slice(1) : items.slice(0, -1);
    const ys = spreadYs(many.length);
    const HUB = { x: out ? 430 : 1490, y: 630 }, MX = out ? 1420 : 500, RW = 330;
    const drawAt = out ? at(24) : at(20 + many.length * 8);
    return (
      <>
        {head}
        <BranchConnector
          hub={{ x: HUB.x + (out ? NW / 2 + 14 : -NW / 2 - 14), y: HUB.y }}
          ends={ys.map((y) => ({ x: MX + (out ? -RW / 2 - 14 : RW / 2 + 14), y }))}
          mode={out ? 'fan-out' : 'fan-in'} orientation="horizontal" branchTones={many.map((_, j) => TONES[(j + 1) % TONES.length])}
          packet stagger={out ? 6 : 4} drawFrames={30} startFrame={drawAt}
        />
        <DemoNode x={HUB.x} y={HUB.y} icon={hubItem.icon} label={hubItem.title} tone="primary" width={240} startFrame={out ? at(8) : drawAt + 34} />
        {many.map((it, j) => <DemoNode key={j} x={MX} y={ys[j]} icon={it.icon} label={it.title} tone={TONES[(j + 1) % TONES.length]} layout="row" width={RW} startFrame={out ? drawAt + 22 + j * 10 : at(12 + j * 8)} />)}
        {hubItem.detail && <LinkLabel text={hubItem.detail} x={(HUB.x + MX) / 2} y={HUB.y - 0} tone="primary" startFrame={out ? drawAt + 40 : drawAt + 50} />}
      </>
    );
  }

  // ── live system: continuous particle flow on angular routes between zig-zag nodes ──
  if (variant === 'stream') {
    const xs = rowXs(Math.min(n, 6), 300, 1620), ys = xs.map((_, i) => (i % 2 ? 440 : 800));
    return (
      <>
        {head}
        {xs.slice(0, -1).map((x, i) => {
          const mx = (x + xs[i + 1]) / 2;
          return (
            <React.Fragment key={`f${i}`}>
              <FlowLine points={[{ x, y: ys[i] }, { x: mx, y: ys[i] }, { x: mx, y: ys[i + 1] }, { x: xs[i + 1], y: ys[i + 1] }]} path="angular" variant="particles" density="medium" speed="normal" tone={TONES[i]} track startFrame={at(14 + i * 12)} />
              {items[i].detail && <LinkLabel text={items[i].detail!} x={mx} y={(ys[i] + ys[i + 1]) / 2} tone={TONES[i]} startFrame={at(40 + i * 12)} />}
            </React.Fragment>
          );
        })}
        {xs.map((x, i) => <DemoNode key={i} x={x} y={ys[i]} icon={items[i].icon} label={items[i].title} tone={TONES[i]} startFrame={at(6 + i * 12)} />)}
      </>
    );
  }

  // ── request & response: a packet hops out node by node, then the answer hops back ──
  if (variant === 'roundtrip') {
    const xs = rowXs(Math.min(n, 5)), Y = 620, HOP = 36, m = xs.length - 1;
    const backAt = (j: number): number => at(15 + m * HOP + 20 + j * HOP);
    return (
      <>
        {head}
        {xs.map((x, i) => <DemoNode key={i} x={x} y={Y} icon={items[i].icon} label={items[i].title} tone={TONES[i]} startFrame={at(4 + i * 5)} />)}
        {xs.slice(0, -1).map((x, i) => (
          <PacketSend key={`o${i}`} from={{ x: x + NW / 2 + 10, y: Y - 30 }} to={{ x: xs[i + 1] - NW / 2 - 10, y: Y - 30 }} bend={-60} label={items[i].detail} icon={items[i].icon} color="primary" startFrame={at(15 + i * HOP)} />
        ))}
        {xs.slice(0, -1).map((_, j) => {
          const i = m - j;                                                       // back: last → first
          return <PacketSend key={`b${j}`} from={{ x: xs[i] - NW / 2 - 10, y: Y + 30 }} to={{ x: xs[i - 1] + NW / 2 + 10, y: Y + 30 }} bend={-60} icon="check" color="positive" startFrame={backAt(j)} />;
        })}
      </>
    );
  }

  // ── loop: chasing ring of arrows, each stage highlighted in turn ──
  return (
    <>
      {head}
      <CycleArrows cx={960} cy={620} radius={300} segments={Math.min(n, 6)} labels={items.slice(0, 6).map((it) => it.title)} centerLabel={centerLabel} tones={TONES} motion="highlight" weight="bold" drawFrames={30} stagger={8} highlightFrames={30} startFrame={at(12)} />
    </>
  );
};

export default ConnectorScene;
