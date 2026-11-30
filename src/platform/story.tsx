import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { theme } from '../theme/theme';
import type { ThemeName } from '../theme/themes';
import { ThemeScope } from '../theme/ThemeScope';
import { ThemeBackdrop } from '../theme/ThemeBackdrop';
import { TitleBlock } from '../components/text/TitleBlock';
import { BigStatement } from '../components/text/BigStatement';
import { KeyPoints } from '../components/text/KeyPoints';
import { Definition } from '../components/text/Definition';
import { Quote } from '../components/text/Quote';
import { ProsCons } from '../components/text/ProsCons';
import { StatCounter } from '../components/data/StatCounter';
import { MultiStat } from '../components/data/MultiStat';
import { BarChart } from '../components/data/BarChart';
import { LineGraph } from '../components/data/LineGraph';
import { DonutRing } from '../components/data/DonutRing';
import { ComparisonTable } from '../components/data/ComparisonTable';
import { ProcessSteps } from '../components/diagrams/ProcessSteps';
import { Timeline } from '../components/diagrams/Timeline';
import { CycleDiagram } from '../components/diagrams/CycleDiagram';
import { Funnel } from '../components/diagrams/Funnel';

/**
 * What a scene says, independent of how it is drawn. Every field is optional: a component uses the ones it needs,
 * so the same content can be shown as a list, a process, a chart or a timeline just by changing the component.
 */
export interface SceneItem {
  title: string;
  detail?: string;
  icon?: string;
  /** A date or label, used by timelines. */
  date?: string;
  /** A number, used by charts, funnels and stats. */
  value?: number;
  suffix?: string;
}
export interface SceneContent {
  kicker?: string;
  headline?: string;
  subtitle?: string;
  /** A phrase inside the headline or quote to emphasise. */
  highlight?: string;
  items?: SceneItem[];
  /** Index of the item to emphasise in a chart. */
  focus?: number;
  /** Text after a number, e.g. "%" or " M". */
  unit?: string;
  stat?: { value: number; prefix?: string; suffix?: string; label: string; delta?: { value: number; label: string } };
  quote?: { text: string; source: string; role?: string };
  define?: { term: string; meaning: string; keyPhrase?: string; example?: string; partOfSpeech?: string };
  pros?: string[];
  cons?: string[];
  table?: { columns: string[]; rows: { label: string; cells: (string | boolean)[] }[]; highlight?: number; tag?: string };
  /** Centre label for a cycle or donut. */
  center?: string;
}

const W = 1920;
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** Highlight cues: item i lights up as the narration reaches it, spread over the scene. */
const cues = (n: number, total: number): { index: number; at: number }[] => {
  const from = Math.min(total * 0.4, 70 + n * 12);
  const span = Math.max(30, total - from - 24);
  return Array.from({ length: n }, (_, i) => ({ index: i, at: Math.round(from + (i / n) * span) }));
};

const Head: React.FC<{ kicker?: string; headline?: string }> = ({ kicker, headline }) => {
  const frame = useCurrentFrame();
  const p = 1 - Math.pow(1 - clamp01((frame - 2) / 18), 3);
  return (
    <div style={{ position: 'absolute', left: theme.grid.marginX, top: 64, right: theme.grid.marginX, opacity: p, transform: `translateY(${(1 - p) * 14}px)` }}>
      {kicker && (
        <div style={{ fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.bold, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.colors.secondary, marginBottom: 6 }}>{kicker}</div>
      )}
      {headline && <div style={{ fontSize: theme.fontSizes.h2, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1, color: theme.colors.text }}>{headline}</div>}
    </div>
  );
};

/** Where a chart or diagram sits below the scene heading. */
const visualBox = () => ({ x: theme.grid.marginX, y: 250, width: theme.grid.contentWidth, height: 740 });
const Place: React.FC<{ box?: { x: number; y: number; width: number; height: number }; children: React.ReactNode }> = ({ box = visualBox(), children }) => (
  <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.width, height: box.height, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
);
const full = () => theme.grid.area(1, 12, 100, 880);

export interface Adapter {
  /** Catalogue id of the component this draws. */
  id: string;
  /** Does this scene's content have what the component needs? */
  fits: (c: SceneContent) => boolean;
  /** Draw it. `total` is the scene length in frames. */
  render: (c: SceneContent, total: number) => React.ReactNode;
  /** Whether the scene heading (kicker + headline) is drawn above it. */
  head: boolean;
}

const items = (c: SceneContent): SceneItem[] => c.items ?? [];
const nums = (c: SceneContent, min: number, max: number): boolean => items(c).filter((i) => typeof i.value === 'number').length >= min && items(c).length <= max;
const count = (c: SceneContent, min: number, max: number): boolean => items(c).length >= min && items(c).length <= max;

export const ADAPTERS: Adapter[] = [
  {
    id: 'title-block', head: false,
    fits: (c) => !!c.headline,
    render: (c) => { const a = full(); return <div style={theme.grid.style(a)}><TitleBlock kicker={c.kicker} headline={c.headline ?? ''} subtitle={c.subtitle} align="center" size="hero" entrance="write" width={a.width} height={a.height} startFrame={6} /></div>; },
  },
  {
    id: 'big-statement', head: false,
    fits: (c) => !!(c.headline || c.subtitle),
    render: (c) => { const a = full(); return <div style={theme.grid.style(a)}><BigStatement text={c.headline ?? c.subtitle ?? ''} highlight={c.highlight} width={a.width} height={a.height} startFrame={8} /></div>; },
  },
  {
    id: 'key-points', head: true,
    fits: (c) => count(c, 2, 6),
    render: (c) => { const b = visualBox(); return <Place><KeyPoints items={items(c).map((i) => ({ text: i.title, detail: i.detail }))} variant="numbered" valign="center" width={b.width * 0.7} height={b.height} startFrame={14} /></Place>; },
  },
  {
    id: 'definition', head: false,
    fits: (c) => !!c.define,
    render: (c) => { const a = theme.grid.area(2, 10, 100, 880); const d = c.define!; return <div style={theme.grid.style(a)}><Definition term={d.term} meaning={d.meaning} keyPhrase={d.keyPhrase} example={d.example} partOfSpeech={d.partOfSpeech} width={a.width} height={a.height} startFrame={8} /></div>; },
  },
  {
    id: 'quote', head: false,
    fits: (c) => !!c.quote,
    render: (c) => { const a = theme.grid.area(2, 10, 100, 880); const q = c.quote!; return <div style={theme.grid.style(a)}><Quote quote={q.text} source={q.source} role={q.role} highlight={c.highlight} width={a.width} height={a.height} startFrame={8} /></div>; },
  },
  {
    id: 'pros-cons', head: true,
    fits: (c) => !!(c.pros?.length && c.cons?.length),
    render: (c) => { const b = visualBox(); return <Place><ProsCons pros={c.pros ?? []} cons={c.cons ?? []} width={b.width} height={b.height} startFrame={14} /></Place>; },
  },
  {
    id: 'stat-counter', head: false,
    fits: (c) => !!c.stat,
    render: (c) => { const s = c.stat!; const a = full(); return <div style={{ ...theme.grid.style(a), display: 'flex', alignItems: 'center', justifyContent: 'center' }}><StatCounter value={s.value} prefix={s.prefix} suffix={s.suffix} label={s.label} delta={s.delta} emphasis="underline" startFrame={10} /></div>; },
  },
  {
    id: 'multi-stat', head: true,
    fits: (c) => nums(c, 2, 4),
    render: (c) => <Place><MultiStat width={theme.grid.contentWidth} startFrame={14} stats={items(c).map((i, k) => ({ value: i.value ?? 0, suffix: i.suffix ?? c.unit, label: i.title, icon: i.icon, highlight: k === (c.focus ?? 0) }))} /></Place>,
  },
  {
    id: 'bar-chart', head: true,
    fits: (c) => nums(c, 2, 8),
    render: (c) => { const b = visualBox(); const f = c.focus ?? items(c).length - 1; return <Place><BarChart width={b.width * 0.8} height={b.height - 20} startFrame={14} data={items(c).map((i, k) => ({ label: i.title, value: i.value ?? 0, highlight: k === f }))} /></Place>; },
  },
  {
    id: 'line-graph', head: true,
    fits: (c) => nums(c, 3, 10),
    render: (c) => { const b = visualBox(); return <Place><LineGraph width={b.width * 0.85} height={b.height - 20} startFrame={14} suffix={c.unit} data={items(c).map((i) => ({ label: i.title, value: i.value ?? 0 }))} /></Place>; },
  },
  {
    id: 'donut-ring', head: true,
    fits: (c) => nums(c, 2, 6),
    render: (c) => <Place><DonutRing size={600} startFrame={14} centerLabel={c.center} data={items(c).map((i) => ({ label: i.title, value: i.value ?? 0 }))} /></Place>,
  },
  {
    id: 'process-steps', head: true,
    fits: (c) => count(c, 3, 6),
    render: (c, total) => { const b = visualBox(); return <Place><ProcessSteps width={b.width} height={b.height - 120} startFrame={14} steps={items(c).map((i) => ({ title: i.title, detail: i.detail, icon: i.icon }))} activeAt={cues(items(c).length, total)} /></Place>; },
  },
  {
    id: 'timeline', head: false,
    fits: (c) => count(c, 3, 6) && items(c).every((i) => !!i.date),
    render: (c, total) => <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: 1080 }}><Timeline kicker={c.kicker} heading={c.headline} width={W} height={1080} startFrame={6} items={items(c).map((i) => ({ date: i.date ?? '', title: i.title, detail: i.detail, icon: i.icon }))} activeAt={cues(items(c).length, total)} /></div>,
  },
  {
    id: 'cycle-diagram', head: true,
    fits: (c) => count(c, 3, 6),
    render: (c, total) => { const b = visualBox(); return <Place><CycleDiagram width={b.width * 0.85} height={b.height} startFrame={14} stages={items(c).map((i) => ({ label: i.title, detail: i.detail, icon: i.icon }))} center={c.center ? { label: c.center } : undefined} activeAt={cues(items(c).length, total)} /></Place>; },
  },
  {
    id: 'funnel', head: true,
    fits: (c) => nums(c, 3, 6),
    render: (c, total) => { const b = visualBox(); return <Place><Funnel width={b.width * 0.8} height={b.height - 60} startFrame={14} stages={items(c).map((i) => ({ label: i.title, value: i.value ?? 0 }))} activeAt={cues(items(c).length, total).slice(1)} /></Place>; },
  },
  {
    id: 'comparison-table', head: true,
    fits: (c) => !!c.table,
    render: (c) => { const t = c.table!; return <Place><ComparisonTable width={theme.grid.spanWidth(10)} startFrame={14} columns={t.columns} rows={t.rows} highlightColumn={t.highlight} highlightTag={t.tag} /></Place>; },
  },
];

export const adapterFor = (id: string | null | undefined): Adapter | undefined => ADAPTERS.find((a) => a.id === id);

export interface StoryProps {
  theme?: ThemeName;
  adapter: string;
  content: SceneContent;
  /** Scene length in frames. */
  total: number;
}

/** One story scene: the chosen component, drawn with the scene's own content, on the themed canvas. */
export const StoryRender: React.FC<StoryProps> = ({ theme: name, adapter, content, total }) => {
  const a = adapterFor(adapter);
  return (
    <ThemeScope name={name}>
      <AbsoluteFill style={{ backgroundColor: theme.colors.background, fontFamily: theme.fonts.body }}>
        <ThemeBackdrop />
        {a?.head && <Head kicker={content.kicker} headline={content.headline} />}
        {a?.render(content, total)}
      </AbsoluteFill>
    </ThemeScope>
  );
};
