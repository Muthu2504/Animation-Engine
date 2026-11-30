import React from 'react';
import { AbsoluteFill, Freeze, Sequence } from 'remotion';
import { theme, getTheme, themeNames, themes, type ThemeName } from '../theme/theme';
import type { PreviewEntry } from './PreviewStage';
import { textPreviews } from './text';
import { dataPreviews } from './data';
import { visualPreviews } from './visual';
import { figuresPreviews } from './figures';
import { relationsPreviews } from './relations';
import { focusPreviews } from './focus';
import { layoutPreviews } from './layout';
import { diagramsPreviews } from './diagrams';
import { uiPreviews } from './ui';
import { ThemeBackdrop } from '../theme/ThemeBackdrop';

/**
 * Theme tour: one swatch sheet, then settled frames of a spread of real components,
 * all rendered in the composition's theme. It doubles as the check that a theme
 * works across the library. To see another theme, change `theme` in the Props panel.
 */

const everyPreview: PreviewEntry[] = [
  ...textPreviews,
  ...dataPreviews,
  ...visualPreviews,
  ...figuresPreviews,
  ...relationsPreviews,
  ...focusPreviews,
  ...layoutPreviews,
  ...diagramsPreviews,
  ...uiPreviews,
];

/** Components chosen to stress every colour role (text, charts, cards, lines, status, code, maps). */
export const TOUR_IDS = [
  'timeline',
  'bar-chart',
  'donut-ring',
  'multi-stat',
  'key-points',
  'quiz-card',
  'process-steps-chevrons',
  'connector',
  'card',
  'code-block',
  'geo-map',
  'spotlight',
  'heatmap-grid',
  'chat-thread',
] as const;

const slides = TOUR_IDS.map((id) => everyPreview.find((e) => e.id === id)).filter((e): e is PreviewEntry => Boolean(e));

/** Frames each slide is held. */
const SEG = 42;

const tokenNotes: Record<string, string> = {
  background: 'canvas',
  surface: 'cards',
  surfaceRaised: 'raised',
  primary: 'accent',
  secondary: 'contrast',
  tertiary: 'violet',
  quaternary: 'teal',
  muted: 'neutral data',
  border: 'lines',
  text: 'text',
  textMuted: 'captions',
  onAccent: 'on accent',
  ink: 'on bright',
  positive: 'positive',
  negative: 'negative',
  scrim: 'dimmer',
};

const SwatchSheet: React.FC = () => {
  const c = theme.colors;
  const def = themes[getTheme()];
  const entries = Object.entries(c);
  return (
    <AbsoluteFill style={{ backgroundColor: c.background, fontFamily: theme.fonts.body, color: c.text }}>
      <ThemeBackdrop />
      <div style={{ position: 'absolute', left: theme.grid.marginX, top: 120 }}>
        <div style={{ fontFamily: theme.fonts.mono, fontSize: theme.fontSizes.label, letterSpacing: theme.letterSpacing.wide, textTransform: 'uppercase', color: c.primary }}>
          Theme · {def.mode}
        </div>
        <div style={{ fontSize: theme.fontSizes.display, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.tight, lineHeight: theme.lineHeights.tight, marginTop: theme.space(1) }}>
          {def.label}
        </div>
        <div style={{ fontSize: theme.fontSizes.h3, color: c.textMuted, marginTop: theme.space(2), maxWidth: 1300, lineHeight: theme.lineHeights.snug }}>
          {def.oneLine}
        </div>
        <div style={{ fontSize: theme.fontSizes.body, color: c.textMuted, marginTop: theme.space(1.5) }}>
          Use for: {def.useWhen}
        </div>
      </div>
      <div style={{ position: 'absolute', left: theme.grid.marginX, top: 560, width: theme.grid.contentWidth, display: 'flex', flexWrap: 'wrap', gap: theme.space(3) }}>
        {entries.map(([name, value]) => (
          <div key={name} style={{ width: 180 }}>
            <div
              style={{
                height: 96,
                borderRadius: theme.radius,
                background: value,
                border: `${theme.strokeWidth / 2}px solid ${c.border}`,
                boxShadow: theme.shadows.card,
              }}
            />
            <div style={{ marginTop: theme.space(1), fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.semibold }}>{name}</div>
            <div style={{ fontSize: theme.fontSizes.caption, color: c.textMuted }}>{tokenNotes[name] ?? ''}</div>
            <div style={{ fontFamily: theme.fonts.mono, fontSize: theme.fontSizes.caption - 2, color: c.textMuted }}>{value.startsWith('rgba') ? 'overlay' : value}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const ThemeTour: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: theme.colors.background }}>
    <Sequence from={0} durationInFrames={SEG}>
      <SwatchSheet />
    </Sequence>
    {slides.map((entry, i) => {
      const Slide = entry.component;
      return (
        <Sequence key={entry.id} from={(i + 1) * SEG} durationInFrames={SEG} name={entry.id}>
          {/* Hold each component at the frame where its animation has settled. */}
          <Freeze frame={Math.floor(entry.durationInFrames * 0.8)}>
            <Slide />
          </Freeze>
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

export const TOUR_FRAMES = (slides.length + 1) * SEG;

const tourFor = (name: ThemeName): PreviewEntry => ({
  id: `theme-${name}`,
  component: ThemeTour,
  durationInFrames: TOUR_FRAMES,
  theme: name,
});

/** Tours are shown for themes that apply to every component; timeline-only themes have their own timeline previews. */
export const themesPreviews: PreviewEntry[] = themeNames.filter((name) => themes[name].scope === 'all').map(tourFor);
