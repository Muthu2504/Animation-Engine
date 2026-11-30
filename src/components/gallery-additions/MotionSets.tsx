/**
 * Stats motion · Steps motion · Interaction kit — Remotion components that host the HTML motion sets in
 * html-templates/variations/{stats-motion, process-steps-motion, interaction-motion}.
 *
 * Every scene there is already a pure function of the frame: build(stage, data) once, then update(frame). So instead
 * of rewriting 21 scenes in React, one host (HtmlMotionScene) builds the scene into a 1920×1080 stage and calls
 * update(frame) on every frame. Colours, fonts, radius and shadows come from the LIVE Remotion theme (as CSS vars),
 * so the scenes follow setTheme() like every other component. Editing a scene in the HTML set updates it here too.
 */
import React, { useLayoutEffect, useRef } from 'react';
import { Sequence, useCurrentFrame } from 'remotion';
import { theme } from '../../theme/theme';
import '../../../html-templates/variations/HTML FILES 1/stats-motion/stats-core.js';
import '../../../html-templates/variations/HTML FILES 1/stats-motion/stats-fx.js';
import '../../../html-templates/variations/HTML FILES 1/process-steps-motion/steps-core.js';
import '../../../html-templates/variations/HTML FILES 1/process-steps-motion/steps-fx.js';
import '../../../html-templates/variations/HTML FILES 1/interaction-motion/interaction-fx.js';
import '../../../html-templates/variations/HTML FILES 1/stats-motion/stats-fx.css';
import '../../../html-templates/variations/HTML FILES 1/process-steps-motion/steps-fx.css';
import '../../../html-templates/variations/HTML FILES 1/interaction-motion/interaction-fx.css';
import './motionSets.css';
import { INTERACTION_VARIANTS, STATS_VARIANTS, STEPS_VARIANTS } from './MotionSets.manifest';

export { statsMotionManifest, stepsMotionManifest, interactionKitManifest, comparisonMotionManifest } from './MotionSets.manifest';

type Engine = 'stats' | 'steps' | 'interaction' | 'comparison';
type Pace = 'relaxed' | 'normal' | 'snappy';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const G = (): any => window as any;
const engineOf = (e: Engine) => {
  const g = G();
  if (e === 'stats') return { V: g.StatsFX.variants, P: g.StatsMotion.PACES, U: g.StatsMotion.U, stats: true };
  const V = e === 'steps' ? g.StepsFX.variants : e === 'interaction' ? g.InteractionFX.variants : g.ComparisonFX.variants;
  return { V, P: g.StepsMotion.PACES, U: null, stats: false };
};

/** Frames a variant needs for n items at a pace (use it for the Sequence / composition length). */
export const motionSetDuration = (engine: Engine, variant: string, n: number, pace: Pace = 'normal'): number => {
  const E = engineOf(engine);
  return E.V[variant].duration(Math.max(1, n), E.P[pace] || E.P.normal);
};

const themeVars = (): React.CSSProperties => {
  const c = theme.colors;
  return {
    '--bg': c.background, '--surface': c.surface, '--raised': c.surfaceRaised, '--primary': c.primary, '--secondary': c.secondary,
    '--tertiary': c.tertiary, '--quaternary': c.quaternary, '--muted': c.muted, '--border': c.border, '--text': c.text,
    '--text-muted': c.textMuted, '--on-accent': c.onAccent, '--ink': c.ink, '--positive': c.positive, '--negative': c.negative,
    '--scrim': c.scrim, '--radius': `${theme.radius}px`, '--font': theme.fonts.body, '--font-heading': theme.fonts.heading,
    '--shadow-card': theme.shadows.card, '--shadow-raised': theme.shadows.raised,
  } as React.CSSProperties;
};

export interface MotionSetProps<V extends string = string> {
  variant: V;
  /** Stats: {label, value, prefix?, suffix?, delta?, deltaLabel?, icon?, highlight?}. Steps / interaction: {title, detail?, icon?}. */
  items: Record<string, unknown>[];
  kicker?: string;
  heading?: string;
  pace?: Pace;
  width?: number;
  height?: number;
  startFrame?: number;
}

const HtmlMotionScene: React.FC<MotionSetProps & { engine: Engine }> = ({ engine, variant, items, kicker = '', heading = '', pace = 'normal', width = 1920, height = 1080, startFrame = 0 }) => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLDivElement>(null);
  const update = useRef<((f: number) => void) | null>(null);
  const key = JSON.stringify([engine, variant, items, kicker, heading, pace]);
  useLayoutEffect(() => {
    const stage = ref.current;
    if (!stage) return;
    stage.innerHTML = '';
    const E = engineOf(engine), v = E.V[variant];
    if (!v) { update.current = null; return; }
    const data = { kicker, heading, items: items.slice(0, v.max || v.maxItems || 6) };
    const o = { P: E.P[pace] || E.P.normal, motion: 'default', order: 'forward' };
    update.current = E.stats ? v.build(stage, data, E.U, o) : v.build(stage, data, o);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useLayoutEffect(() => { update.current?.(Math.max(0, frame - startFrame)); }, [frame, startFrame, key]);
  const s = Math.min(width / 1920, height / 1080);
  const label = { stats: 'Stats', steps: 'Steps', interaction: 'Interaction', comparison: 'Comparison' }[engine];
  // A named block so the scene shows as a row in the Studio timeline (the scene's own timing lives in its engine).
  return (
    <Sequence name={`${label} · ${variant}`} from={startFrame} layout="none">
      <div style={{ position: 'relative', width, height, overflow: 'hidden', ...themeVars() }}>
        <div ref={ref} className="ms-stage" style={{ transform: `scale(${s})` }} />
      </div>
    </Sequence>
  );
};

export const StatsMotion: React.FC<MotionSetProps<(typeof STATS_VARIANTS)[number]>> = (p) => <HtmlMotionScene engine="stats" {...p} />;
export const StepsMotion: React.FC<MotionSetProps<(typeof STEPS_VARIANTS)[number]>> = (p) => <HtmlMotionScene engine="steps" {...p} />;
export const InteractionKit: React.FC<MotionSetProps<(typeof INTERACTION_VARIANTS)[number]>> = (p) => <HtmlMotionScene engine="interaction" {...p} />;
