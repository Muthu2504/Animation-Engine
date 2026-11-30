import React from 'react';
import { getTheme, setTheme, type ThemeName } from './theme';
import { themes } from './themes';
import { ensureThemeFonts } from './fonts';

/**
 * Renders its children in the given theme. `setTheme` runs while this component
 * renders — before any child — so every child reads the right palette. It is
 * idempotent and deterministic for a given name, so repeated renders are safe.
 */
export const ThemeScope: React.FC<{ name?: ThemeName | string; children: React.ReactNode }> = ({ name, children }) => {
  setTheme(name);
  ensureThemeFonts(themes[getTheme()].style.fontFamilies);
  return <>{children}</>;
};

/** Props every themed composition accepts. */
export interface ThemedProps {
  theme?: ThemeName;
}

/** Wrap a zero-prop composition so it accepts a `theme` prop (editable in Remotion Studio). */
export const withTheme = (Component: React.ComponentType): React.FC<ThemedProps> => {
  const Themed: React.FC<ThemedProps> = ({ theme }) => (
    <ThemeScope name={theme}>
      <Component />
    </ThemeScope>
  );
  Themed.displayName = `Themed(${Component.displayName ?? Component.name ?? 'Composition'})`;
  return Themed;
};
