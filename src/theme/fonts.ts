// Loads the theme's typefaces so renders look identical on every machine.
// Import this module once (Root.tsx does) before any component renders text.
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';
import { loadFont as loadFredoka } from '@remotion/google-fonts/Fredoka';
import { loadFont as loadDMSans } from '@remotion/google-fonts/DMSans';
import { loadFont as loadFraunces } from '@remotion/google-fonts/Fraunces';

export const inter = loadInter('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin', 'latin-ext', 'greek'],
});

export const jetBrainsMono = loadJetBrainsMono('normal', {
  weights: ['400', '500'],
  subsets: ['latin', 'latin-ext', 'greek'],
});

/** Extra families a theme may ask for (ThemeStyle.fontFamilies). Add a loader here to support a new one. */
const extraLoaders: Record<string, () => void> = {
  Fredoka: () => loadFredoka('normal', { weights: ['500', '600', '700'], subsets: ['latin'] }),
  'DM Sans': () => loadDMSans('normal', { weights: ['400', '500', '700'], subsets: ['latin'] }),
  Fraunces: () => loadFraunces('normal', { weights: ['400', '700', '800'], subsets: ['latin'] }),
};
const loadedFamilies = new Set<string>();

/** Load the extra fonts a theme needs, once. Safe to call while rendering. */
export const ensureThemeFonts = (families: string[] = []): void => {
  for (const family of families) {
    if (loadedFamilies.has(family)) continue;
    loadedFamilies.add(family);
    extraLoaders[family]?.();
  }
};
