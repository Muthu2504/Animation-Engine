import React from 'react';
import * as Lucide from 'lucide-react';
import { icons, type LucideIcon, type LucideProps } from 'lucide-react';
import { theme } from '../../theme/theme';

/** "arrow-right" | "ArrowRight" | "arrowRight" → "ArrowRight" */
const toPascal = (name: string): string =>
  name
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

const isIconComponent = (v: unknown): v is LucideIcon =>
  v != null && (typeof v === 'object' || typeof v === 'function') && 'displayName' in (v as object);

/**
 * Lucide's `icons` map omits some icons that the package still exports by name
 * (e.g. `Waves`, which is an alias), so fall back to the named exports.
 */
const resolveIcon = (name: string): LucideIcon | undefined => {
  const key = toPascal(name);
  const fromMap = (icons as Record<string, LucideIcon | undefined>)[key];
  if (fromMap) return fromMap;
  const fromExports = (Lucide as Record<string, unknown>)[key];
  return isIconComponent(fromExports) ? fromExports : undefined;
};

export type IconName = string;

export interface IconProps extends Omit<LucideProps, 'ref'> {
  /** Lucide icon name in kebab-case ("droplet", "arrow-right") or PascalCase. */
  name: IconName;
  size?: number;
  color?: string;
}

/**
 * Theme-consistent icon. Uses the uniform theme stroke (absolute px, so every
 * icon has the same line weight at any size). Unknown names render a
 * circle-question-mark icon instead of crashing the render.
 */
export const Icon: React.FC<IconProps> = ({ name, size = 64, color = theme.colors.text, ...rest }) => {
  const Cmp = resolveIcon(name) ?? icons.CircleQuestionMark;
  return <Cmp size={size} color={color} strokeWidth={theme.strokeWidth} absoluteStrokeWidth {...rest} />;
};

export const hasIcon = (name: string): boolean => resolveIcon(name) !== undefined;
