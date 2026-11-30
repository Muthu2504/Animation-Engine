import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme, type GridRect } from '../../theme/theme';
import { durations, easeAt, entranceStyle, progressAt, staggerStart, type Entrance, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';

export const manifest: ComponentManifest = {
  name: 'frame-layout',
  group: 'layout',
  oneLine: 'Slot arrangement that places 1–4 children on the 12-column grid with a staggered entrance',
  useWhen: 'a scene combines several components and needs a proven arrangement instead of hand-placed boxes',
  notIf: 'two opposing sides with a divider → split-screen; a single component → place it directly',
  slots: ['children[1–4]'],
  options: {
    layout: ['hero-left', 'hero-right', 'hero-top', 'columns', 'rows', 'pyramid', 'z', 'feature-grid'],
    entrance: ['rise', 'fade', 'pop', 'slide'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 0,
  recall: false,
};

export type FrameLayoutName = 'hero-left' | 'hero-right' | 'hero-top' | 'columns' | 'rows' | 'pyramid' | 'z' | 'feature-grid';

export interface FrameLayoutProps extends LifecycleProps {
  /** 1–4 children; each fills its slot (slots are flex boxes that center their child). */
  children: React.ReactNode;
  layout?: FrameLayoutName;
  entrance?: 'rise' | 'fade' | 'pop' | 'slide';
  /** Top of the arrangement in px (default: the grid's top margin). Use to leave room for a title. */
  top?: number;
  /** Height of the arrangement in px (default: down to the bottom margin). */
  height?: number;
  /** Frames between one slot's entrance and the next. */
  stagger?: number;
  /** How a child sits in its slot. `stretch` makes it fill the slot. */
  align?: 'center' | 'stretch';
}

const G = theme.grid;

/** Split a vertical band into `count` equal rows separated by the gutter. */
const rowBands = (top: number, height: number, count: number): { y: number; h: number }[] => {
  const h = (height - G.gutter * (count - 1)) / count;
  return Array.from({ length: count }, (_, i) => ({ y: top + i * (h + G.gutter), h }));
};

/** `count` equal columns across the 12-col grid (count ∈ 1, 2, 3, 4). */
const equalColumns = (count: number, y: number, h: number): GridRect[] => {
  const span = G.columns / count;
  return Array.from({ length: count }, (_, i) => G.area(1 + i * span, span, y, h));
};

/**
 * Slot rectangles for a layout. Pure — also usable by scenes that want the
 * rects without the wrapper.
 */
export const frameSlots = (layout: FrameLayoutName, count: number, top: number = G.marginY, height: number = G.contentHeight): GridRect[] => {
  const n = Math.max(1, Math.min(4, count));
  if (n === 1) return [G.area(1, 12, top, height)];
  const rest = n - 1;

  switch (layout) {
    case 'hero-left':
      return [G.area(1, 7, top, height), ...rowBands(top, height, rest).map((b) => G.area(8, 5, b.y, b.h))];
    case 'hero-right':
      return [G.area(6, 7, top, height), ...rowBands(top, height, rest).map((b) => G.area(1, 5, b.y, b.h))];
    case 'hero-top': {
      const heroH = (height - G.gutter) * 0.58;
      const y2 = top + heroH + G.gutter;
      return [G.area(1, 12, top, heroH), ...equalColumns(rest, y2, height - heroH - G.gutter)];
    }
    case 'columns':
      return equalColumns(n, top, height);
    case 'rows':
      return rowBands(top, height, n).map((b) => G.area(1, 12, b.y, b.h));
    case 'pyramid': {
      const [a, b] = rowBands(top, height, 2);
      if (!a || !b) return [];
      const apexSpan = n === 2 ? 6 : 12 / rest;
      const base = n === 2 ? [G.area(4, 6, b.y, b.h)] : equalColumns(rest, b.y, b.h);
      return [G.area(1 + (12 - apexSpan) / 2, apexSpan, a.y, a.h), ...base];
    }
    case 'z': {
      const [a, b] = rowBands(top, height, 2);
      if (!a || !b) return [];
      if (n === 2) return [G.area(1, 7, a.y, a.h), G.area(6, 7, b.y, b.h)];
      if (n === 3) return [G.area(1, 7, a.y, a.h), G.area(8, 5, a.y, a.h), G.area(1, 12, b.y, b.h)];
      return [G.area(1, 7, a.y, a.h), G.area(8, 5, a.y, a.h), G.area(1, 5, b.y, b.h), G.area(6, 7, b.y, b.h)];
    }
    case 'feature-grid': {
      if (n < 4) return equalColumns(n, top, height);
      const [a, b] = rowBands(top, height, 2);
      if (!a || !b) return [];
      return [G.area(1, 6, a.y, a.h), G.area(7, 6, a.y, a.h), G.area(1, 6, b.y, b.h), G.area(7, 6, b.y, b.h)];
    }
  }
};

/** Side each slot slides in from for the `slide` entrance. */
const slideFrom = (rect: GridRect): Entrance => (rect.x + rect.width / 2 < theme.video.width / 2 ? 'slide-right' : 'slide-left');

export const FrameLayout: React.FC<FrameLayoutProps> = ({
  children,
  layout = 'hero-left',
  entrance = 'rise',
  top = G.marginY,
  height = G.marginY + G.contentHeight - top,
  stagger = durations.stagger,
  align = 'center',
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = React.Children.toArray(children).slice(0, 4);
  const slots = frameSlots(layout, items.length, top, height);
  const x = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);

  return (
    <>
      {items.map((child, i) => {
        const rect = slots[i];
        if (!rect) return null;
        const p = progressAt(frame, fps, staggerStart(startFrame, i, stagger), entrance === 'pop' ? 'snappy' : 'smooth');
        const kind: Entrance = entrance === 'slide' ? slideFrom(rect) : entrance;
        return (
          <div
            key={i}
            style={{
              ...G.style(rect),
              display: 'flex',
              flexDirection: 'column',
              alignItems: align === 'stretch' ? 'stretch' : 'center',
              justifyContent: align === 'stretch' ? 'stretch' : 'center',
              ...entranceStyle(kind, p, x),
            }}
          >
            {child}
          </div>
        );
      })}
    </>
  );
};

export default FrameLayout;
