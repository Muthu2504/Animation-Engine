/**
 * ARCHIVED THEMES — kept in full, but not active.
 *
 * Nothing imports this file, so these themes do not appear in the Studio's theme
 * dropdown, the J-Themes tours, or the LLM's theme list. They are still
 * type-checked, so they stay valid as the token set evolves.
 *
 * To bring one back (or ask Claude to):
 *   1. Move its entry from `archivedThemes` into `themes` in `./themes.ts`
 *      (change `name: string` there to `name: '<its-name>'`).
 *   2. Add its name to `themeNameList` in `./themes.ts`.
 *   3. Run `npm run typecheck` and `npm run theme:check`.
 *
 * Archived 2026-11-20 at the project owner's request. The four active themes are
 * daylight-clean, daylight-plain, aurora-night and aurora-plain; midnight-tech, playful-pop and
 * neo-retro-print were retired to this file when the set was cut to four.
 */
import { DEFAULT_STYLE, type ThemeDefinition } from './themes';

/** Same shape as an active theme, but the name is free text until it is restored. */
export type ArchivedTheme = Omit<ThemeDefinition, 'name'> & { name: string };

export const archivedThemes: Record<string, ArchivedTheme> = {
  'midnight-tech': {
    name: 'midnight-tech',
    label: 'Midnight Tech',
    mode: 'dark',
    scope: 'all',
    backdrop: 'none',
    style: DEFAULT_STYLE,
    oneLine: 'Dark slate with electric blue and coral accents',
    useWhen: 'software, AI and product explainers; the default look',
    colors: {
      background: '#0F172A',
      surface: '#1E293B',
      surfaceRaised: '#273449',
      primary: '#2F7BFF',
      secondary: '#FF6F59',
      tertiary: '#8676B9',
      quaternary: '#32ABC7',
      muted: '#475569',
      border: '#334155',
      text: '#F8FAFC',
      textMuted: '#94A3B8',
      onAccent: '#FFFFFF',
      ink: '#0F172A',
      positive: '#34D399',
      negative: '#F87171',
      scrim: 'rgba(15, 23, 42, 0.78)',
    },
    shadows: {
      card: '0 12px 32px rgba(0, 0, 0, 0.35)',
      raised: '0 20px 48px rgba(0, 0, 0, 0.45)',
    },
  },

  'playful-pop': {
    name: 'playful-pop',
    label: 'Playful Pop',
    mode: 'light',
    scope: 'all',
    backdrop: 'none',
    style: {
      radius: 28,
      strokeWidth: 6,
      lineCap: 'round',
      lineJoin: 'round',
      fonts: { heading: '"Fredoka", "Nunito", system-ui, sans-serif', body: '"DM Sans", system-ui, sans-serif', mono: DEFAULT_STYLE.fonts.mono },
      fontFamilies: ['Fredoka', 'DM Sans'],
    },
    oneLine: 'Warm cream with coral, sunny yellow, violet and teal; rounded, chunky and friendly',
    useWhen: 'how-to guides, educational topics, consumer apps and social-media explainers',
    colors: {
      background: '#FFFBEB',
      surface: '#FFFFFF',
      surfaceRaised: '#FEF3C7',
      primary: '#F43F5E',
      secondary: '#FBBF24',
      tertiary: '#8B5CF6',
      quaternary: '#06B6D4',
      muted: '#BDB4A6',
      border: '#EADFC2',
      text: '#1E1B4B',
      textMuted: '#5B5780',
      onAccent: '#1E1B4B',
      ink: '#1E1B4B',
      positive: '#16A34A',
      negative: '#DC2626',
      scrim: 'rgba(255, 251, 235, 0.84)',
    },
    shadows: {
      card: '0 8px 0 rgba(30, 27, 75, 0.12)',
      raised: '0 12px 0 rgba(30, 27, 75, 0.16)',
    },
  },

  'neo-retro-print': {
    name: 'neo-retro-print',
    label: 'Neo-Retro Print',
    mode: 'light',
    scope: 'all',
    backdrop: 'none',
    style: {
      radius: 0,
      strokeWidth: 3,
      lineCap: 'square',
      lineJoin: 'miter',
      fonts: { heading: '"Fraunces", Georgia, "Times New Roman", serif', body: '"Fraunces", Georgia, "Times New Roman", serif', mono: DEFAULT_STYLE.fonts.mono },
      fontFamilies: ['Fraunces'],
    },
    oneLine: 'Vintage paper, ink black and burnt orange with mustard and forest green; sharp print style with hard shadows',
    useWhen: 'history, documentaries, cultural deep-dives and bold creator essays',
    colors: {
      background: '#F4EFE6',
      surface: '#FBF7EE',
      surfaceRaised: '#EAE3D2',
      primary: '#EA580C',
      secondary: '#CA8A04',
      tertiary: '#1F4E79',
      quaternary: '#15803D',
      muted: '#B9B09C',
      border: '#CBBFA6',
      text: '#18181B',
      textMuted: '#52525B',
      onAccent: '#18181B',
      ink: '#18181B',
      positive: '#15803D',
      negative: '#B91C1C',
      scrim: 'rgba(244, 239, 230, 0.86)',
    },
    shadows: {
      card: '4px 4px 0 #18181B',
      raised: '6px 6px 0 #18181B',
    },
  },

  'corporate-light': {
    name: 'corporate-light',
    label: 'Corporate Light',
    mode: 'light',
    scope: 'all',
    backdrop: 'none',
    style: DEFAULT_STYLE,
    oneLine: 'Clean light grey and white with navy text, blue and orange accents',
    useWhen: 'business, training, reports and board-style presentations',
    colors: {
      background: '#F1F5F9',
      surface: '#FFFFFF',
      surfaceRaised: '#E8EDF4',
      primary: '#2563EB',
      secondary: '#EA580C',
      tertiary: '#7C3AED',
      quaternary: '#0D9488',
      muted: '#94A3B8',
      border: '#CBD5E1',
      text: '#0F172A',
      textMuted: '#475569',
      onAccent: '#FFFFFF',
      ink: '#0F172A',
      positive: '#059669',
      negative: '#DC2626',
      scrim: 'rgba(241, 245, 249, 0.82)',
    },
    shadows: {
      card: '0 8px 24px rgba(15, 23, 42, 0.10)',
      raised: '0 16px 40px rgba(15, 23, 42, 0.16)',
    },
  },

  'fintech-premium': {
    name: 'fintech-premium',
    label: 'Fintech Premium',
    mode: 'dark',
    scope: 'all',
    backdrop: 'none',
    style: DEFAULT_STYLE,
    oneLine: 'Deep green with emerald and muted gold, numbers-forward',
    useWhen: 'finance, banking, investment and ROI stories',
    colors: {
      background: '#0B1F1A',
      surface: '#12302A',
      surfaceRaised: '#1A4037',
      primary: '#10B981',
      secondary: '#D4A853',
      tertiary: '#A78BFA',
      quaternary: '#22B8CF',
      muted: '#4B6B61',
      border: '#25483E',
      text: '#ECFDF5',
      textMuted: '#8FB5A7',
      onAccent: '#0B1F1A',
      ink: '#0B1F1A',
      positive: '#4ADE80',
      negative: '#F87171',
      scrim: 'rgba(11, 31, 26, 0.78)',
    },
    shadows: {
      card: '0 12px 32px rgba(0, 0, 0, 0.40)',
      raised: '0 20px 48px rgba(0, 0, 0, 0.50)',
    },
  },

  blueprint: {
    name: 'blueprint',
    label: 'Blueprint',
    mode: 'dark',
    scope: 'all',
    backdrop: 'none',
    style: DEFAULT_STYLE,
    oneLine: 'Engineering navy with cyan lines and a soft yellow accent',
    useWhen: 'engineering, systems, infrastructure and technical documentation',
    colors: {
      background: '#0A1F44',
      surface: '#102A5C',
      surfaceRaised: '#173A7A',
      primary: '#22D3EE',
      secondary: '#FACC15',
      tertiary: '#A78BFA',
      quaternary: '#14B8A6',
      muted: '#4B6A9B',
      border: '#27498A',
      text: '#EAF4FF',
      textMuted: '#8FB0E0',
      onAccent: '#0A1F44',
      ink: '#0A1F44',
      positive: '#4ADE80',
      negative: '#FB7185',
      scrim: 'rgba(10, 31, 68, 0.80)',
    },
    shadows: {
      card: '0 12px 32px rgba(2, 10, 30, 0.45)',
      raised: '0 20px 48px rgba(2, 10, 30, 0.55)',
    },
  },
};

/*
 * RETIRED TIMELINE SHOWCASE PREVIEWS (for playful-pop and neo-retro-print).
 * To restore: paste these two components back into src/previews/diagrams.tsx, add
 *   { id: 'timeline-playful-pop', component: TimelinePlayfulPreview, durationInFrames: 405, theme: 'playful-pop', themes: timelineThemes },
 *   { id: 'timeline-neo-retro-print', component: TimelineRetroPreview, durationInFrames: 405, theme: 'neo-retro-print', themes: timelineThemes },
 * to the timeline entries, and bring the two themes back into themes.ts first.

/** Playful Pop look: a how-to for kids and consumers, with mixed media. * /
const TimelinePlayfulPreview: React.FC = () => (
  <PreviewStage manifest={timelineManifest}>
    <Place w={1920} h={1080} x={0} y={0}>
      <Timeline
        kicker="How-to"
        heading="How a seed becomes a tree"
        width={1920}
        height={1080}
        items={[
          { date: 'Day 1', title: 'Plant the seed', detail: 'Press it into moist soil', icon: 'sprout' },
          { date: 'Day 7', title: 'Roots appear', detail: 'Tiny roots reach down for water', icon: 'droplets' },
          {
            date: 'Week 3',
            title: 'First sprout',
            detail: 'A green shoot pushes up',
            media: { kind: 'stat', value: 12, suffix: ' cm', label: 'tall already', delta: { value: 300, label: 'since day 7' } },
          },
          {
            date: 'Month 3',
            title: 'Leaves unfold',
            detail: 'Sunlight turns into food',
            media: {
              kind: 'line',
              suffix: ' cm',
              data: [
                { label: 'W1', value: 0 },
                { label: 'W3', value: 12 },
                { label: 'M2', value: 30 },
                { label: 'M3', value: 58 },
                { label: 'M6', value: 96 },
              ],
            },
          },
          {
            date: 'Year 1',
            title: 'A little tree',
            detail: 'Strong enough to stand alone',
            media: { kind: 'text', label: 'Wow', text: 'From one tiny seed!', tone: 'secondary' },
          },
        ]}
      />
    </Place>
  </PreviewStage>
);

/** Neo-Retro Print look: a history story with printed-photo frames. * /
const TimelineRetroPreview: React.FC = () => (
  <PreviewStage manifest={timelineManifest}>
    <Place w={1920} h={1080} x={0} y={0}>
      <Timeline
        kicker="Print history"
        heading="Five centuries of printing"
        width={1920}
        height={1080}
        items={[
          { date: '1450', title: "Gutenberg's press", detail: 'Movable metal type begins mass printing', icon: 'printer' },
          { date: '1605', title: 'The first newspaper', detail: 'Strasbourg prints a weekly news sheet', icon: 'newspaper' },
          {
            date: '1833',
            title: 'The penny press',
            detail: 'Cheap daily papers reach everyone',
            media: { kind: 'stat', value: 1, suffix: '¢', label: 'per copy' },
          },
          { date: '1969', title: 'ARPANET', detail: 'Computers begin to talk to each other', icon: 'network' },
          { date: '1991', title: 'The Web', detail: 'Print goes online', icon: 'globe' },
        ]}
      />
    </Place>
  </PreviewStage>
);

*/
