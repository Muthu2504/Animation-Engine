/**
 * The palettes a video can be rendered in.
 *
 * A theme changes COLOUR ONLY. The typeface (Inter), 12px radius, 4px stroke,
 * spacing, layouts and motion are identical in every theme, so a component
 * behaves the same everywhere — it just wears different colours.
 *
 * Every theme must fill every token. Rules each palette follows:
 *  - text on background/surface ≥ 7:1 contrast; textMuted ≥ 4.5:1
 *  - `onAccent` is readable on `primary` AND `secondary` fills
 *  - `ink` is readable on bright fills (positive, gold, cyan…) — dark in every theme
 *  - `scrim` fades things into the background (spotlight dimmer)
 */

/**
 * Every ACTIVE theme, in display order. Also feeds the Studio's theme dropdown.
 * Other themes live in `themes.archive.ts` (midnight-tech, playful-pop, neo-retro-print, corporate-light, fintech-premium, blueprint).
 */
export const themeNameList = ['daylight-clean', 'daylight-plain', 'aurora-night', 'aurora-plain'] as const;
export type ThemeName = (typeof themeNameList)[number];

export interface ColorTokens {
  /** Canvas */
  background: string;
  /** Card surface, one step off the canvas */
  surface: string;
  /** Raised surface (card-on-card, focus states) */
  surfaceRaised: string;
  /** Main accent: highlights, active items, key data */
  primary: string;
  /** Contrast accent: second series, warnings, "the other side" */
  secondary: string;
  /** Third categorical colour (violet family): extra chart series, decision nodes, tiers */
  tertiary: string;
  /** Fourth categorical colour (teal family): extra chart series, tiers */
  quaternary: string;
  /** Neutral data / inactive items */
  muted: string;
  /** Lines, dividers, card outlines */
  border: string;
  /** Primary text */
  text: string;
  /** Secondary text: labels, captions, axis text */
  textMuted: string;
  /** Text/icons placed on a primary or secondary fill */
  onAccent: string;
  /** Text/icons placed on a BRIGHT fill (always dark) */
  ink: string;
  /** Positive change, correct, "yes" */
  positive: string;
  /** Negative change, wrong, "no" */
  negative: string;
  /** Translucent overlay that fades everything but the focus (spotlight dimmer) */
  scrim: string;
}

export interface ShadowTokens {
  card: string;
  raised: string;
}

/**
 * A theme's SHAPE and TYPE settings, read live by every component (like the colours).
 * Change these and corner radius, line ends and fonts change everywhere; colours stay separate.
 */
export interface ThemeStyle {
  /** Corner radius for cards, bars, chips and image frames (px). 0 = sharp, 28 = very round. */
  radius: number;
  /** Weight of every line, outline, arrow and connector (px). Playful ~6, default 4, retro ~3. */
  strokeWidth: number;
  /** How every line ends: 'round' (soft), 'square' (blunt, print-like), 'butt' (flat). */
  lineCap: 'round' | 'square' | 'butt';
  /** How lines turn corners: 'round', 'miter' (sharp points) or 'bevel'. */
  lineJoin: 'round' | 'miter' | 'bevel';
  fonts: { heading: string; body: string; mono: string };
  /** Google font families the fonts above need loaded (Inter and JetBrains Mono are always loaded). */
  fontFamilies?: string[];
}

/** The library's original look: 12 px corners, round lines, Inter. */
export const DEFAULT_STYLE: ThemeStyle = {
  radius: 12,
  strokeWidth: 4,
  lineCap: 'round',
  lineJoin: 'round',
  fonts: {
    heading: '"Inter", system-ui, sans-serif',
    body: '"Inter", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, monospace',
  },
};

export interface ThemeDefinition {
  name: ThemeName;
  label: string;
  mode: 'dark' | 'light';
  /**
   * 'all': offered on every composition. 'timeline': only offered on timeline compositions —
   * the palette is available everywhere (so media placed inside timeline cards matches), but only
   * the timeline implements the theme's full look (fonts, shapes, borders, connectors, frames).
   */
  scope: 'all' | 'timeline';
  /**
   * What is painted behind every screen. 'none': the flat background colour only. 'daylight': a faint
   * blue grid and two soft blurred tints (light themes). 'aurora': a dot grid and soft glowing clouds (dark themes).
   */
  backdrop: 'none' | 'daylight' | 'aurora';
  /** Shape and type settings (radius, line ends, fonts). */
  style: ThemeStyle;
  /** One line the LLM reads to choose a theme. */
  oneLine: string;
  useWhen: string;
  colors: ColorTokens;
  shadows: ShadowTokens;
}

const daylightClean: ThemeDefinition = {
  name: 'daylight-clean',
  label: 'Daylight Clean',
  mode: 'light',
  scope: 'all',
  backdrop: 'daylight',
  style: DEFAULT_STYLE,
  oneLine: 'Light theme with a faint blue grid and soft blurred colour shapes behind everything; airy, tidy and modern',
  useWhen: 'business, product, finance and training explainers that need a clean, trustworthy light look',
  colors: {
    background: '#F5F8FC',
    surface: '#FFFFFF',
    surfaceRaised: '#E8EEF7',
    primary: '#1D4ED8',
    secondary: '#CC4A10',
    tertiary: '#7C3AED',
    quaternary: '#0E7490',
    muted: '#94A3B8',
    border: '#DCE4F0',
    text: '#0F172A',
    textMuted: '#475569',
    onAccent: '#FFFFFF',
    ink: '#0F172A',
    positive: '#15803D',
    negative: '#DC2626',
    scrim: 'rgba(245, 248, 252, 0.86)',
  },
  shadows: {
    card: '0 10px 30px rgba(15, 23, 42, 0.10)',
    raised: '0 18px 44px rgba(15, 23, 42, 0.16)',
  },
};

const auroraNight: ThemeDefinition = {
  name: 'aurora-night',
  label: 'Aurora Night',
  mode: 'dark',
  scope: 'all',
  backdrop: 'aurora',
  style: DEFAULT_STYLE,
  oneLine: 'Dark theme with a faint dot grid and soft glowing colour clouds behind everything; sleek, techy and atmospheric',
  useWhen: 'futuristic, science, gaming, AI and late-night creator explainers that need a glowing dark look',
  colors: {
    background: '#0B0B1E',
    surface: '#16162E',
    surfaceRaised: '#20203F',
    primary: '#22D3EE',
    secondary: '#F472B6',
    tertiary: '#A78BFA',
    quaternary: '#60A5FA',
    muted: '#4B5278',
    border: '#2B2B52',
    text: '#F1F5FF',
    textMuted: '#A5ADCF',
    onAccent: '#0B0B1E',
    ink: '#0B0B1E',
    positive: '#4ADE80',
    negative: '#FB7185',
    scrim: 'rgba(11, 11, 30, 0.80)',
  },
  shadows: {
    card: '0 14px 36px rgba(0, 0, 0, 0.50)',
    raised: '0 22px 52px rgba(0, 0, 0, 0.60)',
  },
};

/**
 * A plain variant of a theme: every colour, shadow and text role comes from `base`, so a change to an accent
 * in the base theme reaches the plain one too. Only the background, cards, borders and overlay are its own,
 * and it has no backdrop (flat white or flat black).
 */
const plainOf = (
  base: ThemeDefinition,
  own: Pick<ThemeDefinition, 'name' | 'label' | 'oneLine' | 'useWhen'> & {
    colors: Pick<ColorTokens, 'background' | 'surface' | 'surfaceRaised' | 'border' | 'scrim'>;
  },
): ThemeDefinition => ({
  ...base,
  name: own.name,
  label: own.label,
  oneLine: own.oneLine,
  useWhen: own.useWhen,
  backdrop: 'none',
  colors: { ...base.colors, ...own.colors },
  shadows: { ...base.shadows },
});

export const themes: Record<ThemeName, ThemeDefinition> = {
  // ─── Light ───
  'daylight-clean': daylightClean,
  'daylight-plain': plainOf(daylightClean, {
    name: 'daylight-plain',
    label: 'Daylight Plain',
    oneLine: 'Plain white light theme with no pattern or shapes; same blue and orange accents, clean and minimal',
    useWhen: 'text-heavy or data-heavy explainers where nothing should compete with the content',
    colors: { background: '#FFFFFF', surface: '#F8FAFC', surfaceRaised: '#EEF2F7', border: '#E2E8F0', scrim: 'rgba(255, 255, 255, 0.86)' },
  }),
  // ─── Dark ───
  'aurora-night': auroraNight,
  'aurora-plain': plainOf(auroraNight, {
    name: 'aurora-plain',
    label: 'Aurora Plain',
    oneLine: 'Plain black dark theme with no pattern or glow; same cyan, pink and violet accents, clean and minimal',
    useWhen: 'text-heavy or data-heavy explainers in dark mode where nothing should compete with the content',
    colors: { background: '#000000', surface: '#0F0F1A', surfaceRaised: '#1A1A2B', border: '#262640', scrim: 'rgba(0, 0, 0, 0.80)' },
  }),
};

export const themeNames = Object.keys(themes) as ThemeName[];
export const DEFAULT_THEME: ThemeName = 'daylight-clean';
