import React from 'react';
import { AbsoluteFill } from 'remotion';
import type { ComponentManifest } from '../components/manifest';
import { theme, type ThemeName } from '../theme/theme';
import { ThemeBackdrop } from '../theme/ThemeBackdrop';
import { sceneMode } from './sceneMode';

/**
 * Wraps a component preview: themed canvas + a small metadata strip at the top
 * (name, one-line description, cost) so the preview doubles as documentation.
 */
export const PreviewStage: React.FC<{
  manifest: ComponentManifest;
  children: React.ReactNode;
  /** Hide the metadata strip (e.g. for full-bleed components). */
  bare?: boolean;
  /** In Story Studio, show only the first block (this demo lays out several variants of one component). */
  single?: boolean;
}> = ({ manifest, children, bare = false, single = false }) => (
  <AbsoluteFill
    style={{
      backgroundColor: theme.colors.background,
      fontFamily: theme.fonts.body
    }}
  >
    <ThemeBackdrop />
    {single && sceneMode.on ? React.Children.toArray(children).slice(0, 1) : children}
    {!bare && !sceneMode.on && (
      <div
        style={{
          position: 'absolute',
          left: theme.grid.marginX,
          top: 40,
          display: 'flex',
          alignItems: 'baseline',
          gap: theme.space(2),
          color: theme.colors.textMuted,
          fontSize: theme.fontSizes.caption,
        }}
      >
        <span style={{ fontFamily: theme.fonts.mono, color: theme.colors.primary, fontWeight: theme.fontWeights.medium }}>
          {manifest.name}
        </span>
        <span>{manifest.oneLine}</span>
        <span style={{ fontFamily: theme.fonts.mono }}>· cost {manifest.cost}</span>
      </div>
    )}
  </AbsoluteFill>
);

/** One entry in the Studio sidebar. Preview components take no props. */
export interface PreviewEntry {
  /** Composition id — kebab-case, letters/digits/hyphens only. */
  id: string;
  component: React.FC;
  /** Length in frames @30fps. */
  durationInFrames: number;
  /** Theme the composition opens in (it can be changed in the Studio's Props panel). Default: daylight-clean. */
  theme?: ThemeName;
  /**
   * Themes offered in this composition's Props dropdown. Default: every theme with scope 'all'.
   * Timeline previews list the timeline-only themes too.
   */
  themes?: ThemeName[];
}
