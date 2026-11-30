/**
 * Manifests for the three motion-set components (kept apart from MotionSets.tsx so the catalogue can be read
 * without loading the browser-only scene engines).
 */
import type { ComponentManifest } from '../manifest';

export const STATS_VARIANTS = ['tape', 'swarm', 'tubes', 'bubbles', 'scale', 'comet', 'odometer'] as const;
export const STEPS_VARIANTS = ['morph', 'deck', 'accordion', 'orbit', 'stack', 'domino', 'path', 'dolly', 'rail'] as const;
export const COMPARISON_VARIANTS = ['split', 'columns', 'balance', 'flip', 'versus'] as const;
export const INTERACTION_VARIANTS = ['click', 'drag', 'prompt', 'toggle', 'touch'] as const;

export const statsMotionManifest: ComponentManifest = {
  name: 'stats-motion',
  group: 'data',
  oneLine: 'A full stat scene with its own motion idea per variant: tape measure, unit swarm, liquid tubes, bubbles, scale zoom, comet line, odometer',
  useWhen: 'two to six numbers carry the point (growth, share, change over time) and the scene should feel crafted, not like a chart',
  notIf: 'one number in a corner → stat-counter; exact axes and many series → bar-chart / line-graph',
  slots: ['items[{label, value, prefix?, suffix?, delta?, deltaLabel?, icon?, highlight?}]', 'kicker?', 'heading?'],
  options: { variant: [...STATS_VARIANTS], pace: ['relaxed', 'normal', 'snappy'] },
  stagings: ['build-up'],
  cost: 4,
  recall: true,
};

export const stepsMotionManifest: ComponentManifest = {
  name: 'steps-motion',
  group: 'diagram',
  oneLine: 'A full process scene with its own motion idea per variant: morph relay, card deck, accordion, orbit, block stack, domino chain, path walker, dolly pan, number rail',
  useWhen: 'explaining 3–6 ordered steps where each step gets its own beat of narration',
  notIf: 'a static overview of all steps at once → process-steps; branching → flowchart',
  slots: ['items[{title, detail?, icon?}]', 'kicker?', 'heading?'],
  options: { variant: [...STEPS_VARIANTS], pace: ['relaxed', 'normal', 'snappy'] },
  stagings: ['build-up'],
  cost: 4,
  recall: true,
};

export const interactionKitManifest: ComponentManifest = {
  name: 'interaction-kit',
  group: 'ui',
  oneLine: 'Shows a person using a product: cursor click, drag & drop, typing a prompt and sending, flipping toggles, touch & swipe',
  useWhen: 'a product tour or how-to where the viewer should see the action being done, one action per beat',
  notIf: 'only the result matters, not the action → notification / state-chip; code or commands → terminal',
  slots: ['items[{title (control label), detail (text it types or shows), icon?}]', 'kicker?', 'heading?'],
  options: { variant: [...INTERACTION_VARIANTS], pace: ['relaxed', 'normal', 'snappy'] },
  stagings: ['build-up'],
  cost: 4,
  recall: false,
};

export const comparisonMotionManifest: ComponentManifest = {
  name: 'comparison-motion',
  group: 'diagram',
  oneLine: 'Before vs after / problem vs solution, five ways: slider split, verdict columns, balance scale, flip cards, versus clash',
  useWhen: 'two options or a before/after are compared point by point and the right side should win',
  notIf: 'a neutral table of many options → comparison-table; a single before/after image → before-after',
  slots: ['sides[left name, right name]', 'rows[{left, right, icon?}] (max 5)', 'kicker?', 'heading?'],
  options: { variant: [...COMPARISON_VARIANTS], pace: ['relaxed', 'normal', 'snappy'] },
  stagings: ['split-reveal', 'build-up'],
  cost: 4,
  recall: true,
};
