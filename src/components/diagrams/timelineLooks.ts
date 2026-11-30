/**
 * Timeline looks — the full visual treatment of the timeline for a theme:
 * fonts, shapes, borders, shadows, connector style, image frames and decoration.
 *
 * Only the timeline implements these. The look is picked from the active theme
 * (see `lookFor`): `daylight-clean` / `daylight-plain` and `aurora-night` / `aurora-plain` each get their own
 * (the plain ones are the same look without the backdrop). The `playful-pop` and `neo-retro-print` looks are
 * kept for the retired themes of those names (see themes.archive.ts); any other theme gets the classic look.
 *
 * A look holds NO colours — colours always come from the theme at render time,
 * so a look can never freeze on the wrong palette.
 */
import { loadFont as loadFredoka } from '@remotion/google-fonts/Fredoka';
import { loadFont as loadDMSans } from '@remotion/google-fonts/DMSans';
import { loadFont as loadFraunces } from '@remotion/google-fonts/Fraunces';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';
import { theme } from '../../theme/theme';

export type TimelineLookId = 'classic' | 'playful-pop' | 'neo-retro-print' | 'daylight-clean' | 'aurora-night';
export type AccentRole = 'primary' | 'secondary' | 'tertiary' | 'quaternary';

export interface TimelineLook {
  id: TimelineLookId;
  fonts: { heading: string; body: string; mono: string };
  weights: { heading: number; title: number; date: number; body: number };
  headingSize: number;
  /** How the small line above the heading is drawn. */
  kicker: 'caps' | 'pill' | 'mono';
  /** Decoration under the heading. */
  headDecor: 'none' | 'squiggle' | 'double-rule';
  /** Extra vertical room the heading decoration needs (design px). */
  headExtra: number;
  backdrop: 'none' | 'pop' | 'paper' | 'daylight' | 'aurora';
  /** The connector the events sit on. */
  line: 'ribbon' | 'wavy' | 'double';
  dot: 'ring' | 'sticker' | 'diamond';
  /** Dot radius (design px): used to place stems and dates. */
  dotR: number;
  stem: 'solid' | 'dashed' | 'dotted';
  date: 'plain' | 'pill' | 'stamp';
  /** Height reserved for the date label. */
  dateBox: number;
  card: {
    radius: number;
    border: number;
    /** soft: blurred drop shadow · accent: flat coloured offset · ink: hard black offset */
    shadow: 'soft' | 'accent' | 'ink';
    /** Alternating tilt in degrees (cards above lean one way, below the other). */
    tilt: number;
    /** A strip of tape across the top corner (cut-out look). */
    tape: boolean;
    /** Inset between the card edge and its media (0 = full-bleed). */
    pad: number;
    /** Padding of the text area: [vertical, horizontal]. */
    body: [number, number];
  };
  /** bleed: full-width image · blob: organic mask · framed: inset, ink-bordered print. */
  media: 'bleed' | 'blob' | 'framed';
  /** Colours cycled per event (event i uses accents[i % length]). */
  accents: AccentRole[];
}

/** The theme's fonts, read live (a theme can change them). */
const liveFonts = {
  get heading() { return theme.fonts.heading; },
  get body() { return theme.fonts.body; },
  get mono() { return theme.fonts.mono; },
};

export const looks: Record<TimelineLookId, TimelineLook> = {
  classic: {
    id: 'classic',
    fonts: liveFonts,
    weights: { heading: 700, title: 700, date: 700, body: 400 },
    headingSize: 64,
    kicker: 'caps',
    headDecor: 'none',
    headExtra: 0,
    backdrop: 'none',
    line: 'ribbon',
    dot: 'ring',
    dotR: 18,
    stem: 'solid',
    date: 'plain',
    dateBox: 40,
    card: { get radius() { return theme.radius; }, border: 2, shadow: 'soft', tilt: 0, tape: false, pad: 0, body: [18, 22] },
    media: 'bleed',
    accents: ['primary'],
  },

  // Warm cream, coral/yellow/violet/teal. Rounded, chunky, friendly.
  'playful-pop': {
    id: 'playful-pop',
    fonts: {
      heading: '"Fredoka", "Nunito", system-ui, sans-serif',
      body: '"DM Sans", system-ui, sans-serif',
      get mono() { return theme.fonts.mono; },
    },
    weights: { heading: 700, title: 600, date: 600, body: 400 },
    headingSize: 68,
    kicker: 'pill',
    headDecor: 'squiggle',
    headExtra: 24,
    backdrop: 'pop',
    line: 'wavy',
    dot: 'sticker',
    dotR: 23,
    stem: 'dashed',
    date: 'pill',
    dateBox: 54,
    card: { radius: 28, border: 4, shadow: 'accent', tilt: 1.4, tape: false, pad: 14, body: [14, 22] },
    media: 'blob',
    accents: ['primary', 'quaternary', 'secondary', 'tertiary'],
  },

  // Vintage paper, ink black, burnt orange. Sharp corners, hard shadows, print details.
  'neo-retro-print': {
    id: 'neo-retro-print',
    fonts: {
      heading: '"Fraunces", Georgia, "Times New Roman", serif',
      body: '"Fraunces", Georgia, "Times New Roman", serif',
      get mono() { return theme.fonts.mono; },
    },
    weights: { heading: 800, title: 700, date: 700, body: 400 },
    headingSize: 70,
    kicker: 'mono',
    headDecor: 'double-rule',
    headExtra: 26,
    backdrop: 'paper',
    line: 'double',
    dot: 'diamond',
    dotR: 22,
    stem: 'dotted',
    date: 'stamp',
    dateBox: 54,
    card: { radius: 0, border: 3, shadow: 'ink', tilt: 0.7, tape: true, pad: 12, body: [14, 20] },
    media: 'framed',
    accents: ['primary', 'secondary', 'quaternary', 'tertiary'],
  },

  // Bright white and pale sky. Airy, tidy, soft shadows, light grid backdrop.
  'daylight-clean': {
    id: 'daylight-clean',
    fonts: liveFonts,
    weights: { heading: 700, title: 700, date: 700, body: 400 },
    headingSize: 66,
    kicker: 'pill',
    headDecor: 'none',
    headExtra: 0,
    backdrop: 'daylight',
    line: 'ribbon',
    dot: 'ring',
    dotR: 19,
    stem: 'solid',
    date: 'plain',
    dateBox: 40,
    card: { radius: 22, border: 2, shadow: 'soft', tilt: 0, tape: false, pad: 10, body: [16, 22] },
    media: 'bleed',
    accents: ['primary', 'secondary', 'quaternary', 'tertiary'],
  },

  // Deep indigo-black with glowing cyan and pink. Sleek, techy, glow backdrop.
  'aurora-night': {
    id: 'aurora-night',
    fonts: liveFonts,
    weights: { heading: 700, title: 700, date: 700, body: 400 },
    headingSize: 66,
    kicker: 'mono',
    headDecor: 'none',
    headExtra: 0,
    backdrop: 'aurora',
    line: 'ribbon',
    dot: 'ring',
    dotR: 19,
    stem: 'dashed',
    date: 'plain',
    dateBox: 40,
    card: { radius: 18, border: 2, shadow: 'soft', tilt: 0, tape: false, pad: 0, body: [18, 22] },
    media: 'bleed',
    accents: ['primary', 'secondary', 'tertiary', 'quaternary'],
  },
};

/** Which look a theme uses. Themes without their own look get the classic one. */
export const lookFor = (themeName: string): TimelineLook => {
  if (themeName === 'playful-pop') return looks['playful-pop'];
  if (themeName === 'neo-retro-print') return looks['neo-retro-print'];
  if (themeName === 'daylight-clean') return looks['daylight-clean'];
  if (themeName === 'daylight-plain') return { ...looks['daylight-clean'], backdrop: 'none' };
  if (themeName === 'aurora-night') return looks['aurora-night'];
  if (themeName === 'aurora-plain') return { ...looks['aurora-night'], backdrop: 'none' };
  return looks.classic;
};

const loaded = new Set<TimelineLookId>();

/**
 * Load the web fonts a look needs — only when that look is actually used, so
 * other compositions don't pay for them. Idempotent; safe to call while rendering.
 */
export const ensureLookFonts = (id: TimelineLookId): void => {
  if (id === 'classic' || loaded.has(id)) return;
  loaded.add(id);
  if (id === 'playful-pop') {
    loadFredoka('normal', { weights: ['500', '600', '700'], subsets: ['latin'] });
    loadDMSans('normal', { weights: ['400', '500', '700'], subsets: ['latin'] });
  } else if (id === 'daylight-clean' || id === 'aurora-night') {
    return; // uses the library's Inter, already loaded
  } else {
    loadFraunces('normal', { weights: ['400', '700', '800'], subsets: ['latin'] });
    loadJetBrainsMono('normal', { weights: ['500', '700'], subsets: ['latin'] });
  }
};
