import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { getTheme } from './theme';
import { themes, type ThemeName } from './themes';
import { Backdrop } from '../components/diagrams/TimelineDecor';

/** The backdrop a theme paints behind every screen ('none' = the flat background colour only). */
const backdropFor = (name: string): 'daylight' | 'aurora' | null => {
  const kind = themes[name as ThemeName]?.backdrop;
  return kind === 'daylight' || kind === 'aurora' ? kind : null;
};

/**
 * The active theme's background: for Daylight Clean, the faint blue grid with two soft drifting
 * tints (the same backdrop the timeline uses). Themes without one render `fallback` (default: nothing,
 * so the flat background colour shows). Put it first inside a full-frame container.
 */
export const ThemeBackdrop: React.FC<{ fallback?: React.ReactNode }> = ({ fallback = null }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const kind = backdropFor(getTheme());
  if (!kind) return <>{fallback}</>;
  return <Backdrop kind={kind} width={width} height={height} t={frame / fps} />;
};
