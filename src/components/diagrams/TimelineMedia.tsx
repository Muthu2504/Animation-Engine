import React from 'react';
import { theme } from '../../theme/theme';
import type { LifecycleProps } from '../../motion/motion';
import type { IconName } from '../shared/Icon';
import { mix } from './shared';
import { BarChart, type BarChartProps } from '../data/BarChart';
import { LineGraph, type LineGraphProps } from '../data/LineGraph';
import { DonutRing, type DonutRingProps } from '../data/DonutRing';
import { Gauge, type GaugeProps } from '../data/Gauge';
import { StatCounter, type StatCounterProps } from '../data/StatCounter';

/**
 * What fills the top area of a timeline event card. The default is a picture;
 * anything else swaps in here and plays inside the card.
 *
 * Chart / stat kinds take exactly the props of the real components (minus the
 * size and timing, which the card decides), so `{ kind: 'bar', data: [...] }`
 * behaves like <BarChart data={...} />.
 */
type Life = keyof LifecycleProps;

/** What a `custom` renderer receives. */
export interface TimelineMediaBox {
  /** Usable area inside the card (px, design space). */
  width: number;
  height: number;
  /** Frame (in the composition) at which the media should start animating. Pass it to a component's `startFrame`. */
  startFrame: number;
  /** 0→1: how strongly this event is highlighted right now. */
  highlight: number;
}

export type TimelineMedia =
  | { kind: 'image'; /** Picture URL; omit for a generated picture. */ src?: string; icon?: IconName }
  | { kind: 'text'; text: string; /** Small caps line above the text. */ label?: string; tone?: 'primary' | 'secondary' }
  | ({ kind: 'stat' } & Omit<StatCounterProps, Life>)
  | ({ kind: 'bar' } & Omit<BarChartProps, 'width' | 'height' | Life>)
  | ({ kind: 'line' } & Omit<LineGraphProps, 'width' | 'height' | Life>)
  | ({ kind: 'donut' } & Omit<DonutRingProps, 'size' | Life>)
  | ({ kind: 'gauge' } & Omit<GaugeProps, 'width' | Life>)
  | { kind: 'custom'; render: (box: TimelineMediaBox) => React.ReactNode };

export type TimelineMediaKind = TimelineMedia['kind'];

/** Height of the media area (design px) when the event doesn't set `mediaHeight`. */
export const defaultMediaHeight = (media: TimelineMedia | undefined): number => {
  switch (media?.kind) {
    case 'bar':
    case 'line':
    case 'donut':
    case 'custom':
      return 240;
    case 'gauge':
      return 216;
    default:
      return 176;
  }
};

/** Charts are drawn this much larger than the card area and scaled down, so their labels stay legible. */
const CHART_SCALE = 0.78;

const c = theme.colors;

const Centered: React.FC<{ width: number; height: number; children: React.ReactNode }> = ({ width, height, children }) => (
  <div style={{ width, height, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>{children}</div>
);

/** Renders `children` at 1/scale of its natural size inside a w×h box. */
const Scaled: React.FC<{ width: number; height: number; scale?: number; render: (w: number, h: number) => React.ReactNode }> = ({
  width,
  height,
  scale = CHART_SCALE,
  render,
}) => (
  <div style={{ width, height, position: 'relative' }}>
    <div style={{ position: 'absolute', left: 0, top: 0, width: width / scale, height: height / scale, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
      {render(width / scale, height / scale)}
    </div>
  </div>
);

export interface MediaContentProps {
  media: Exclude<TimelineMedia, { kind: 'image' }>;
  /** Usable area (px). */
  width: number;
  height: number;
  /** Composition frame at which the media starts. */
  startFrame: number;
  /** 0→1 entrance progress (for kinds that don't animate on their own). */
  appear: number;
  highlight: number;
}

/** Everything except the picture, which the timeline draws itself. */
export const MediaContent: React.FC<MediaContentProps> = ({ media, width, height, startFrame, appear, highlight }) => {
  switch (media.kind) {
    case 'text': {
      const len = media.text.length;
      const size = len <= 36 ? 36 : len <= 72 ? 30 : len <= 120 ? 26 : 22;
      const tone = media.tone === 'secondary' ? c.secondary : c.primary;
      return (
        <div
          style={{
            width,
            height,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            opacity: appear,
            transform: `translateY(${(1 - appear) * 14}px)`,
          }}
        >
          {media.label && (
            <div
              style={{
                fontFamily: theme.fonts.mono,
                fontSize: 18,
                fontWeight: theme.fontWeights.medium,
                letterSpacing: theme.letterSpacing.wide,
                textTransform: 'uppercase',
                color: mix(tone, c.text, 0.5),
                marginBottom: 10,
              }}
            >
              {media.label}
            </div>
          )}
          <div style={{ fontFamily: theme.fonts.heading, fontSize: size, fontWeight: theme.fontWeights.bold, lineHeight: 1.25, color: c.text }}>{media.text}</div>
        </div>
      );
    }

    case 'stat': {
      const { kind: _kind, ...p } = media;
      return (
        <Centered width={width} height={height}>
          <StatCounter {...p} size={p.size ?? 'inline'} startFrame={startFrame} />
        </Centered>
      );
    }

    case 'bar': {
      const { kind: _kind, ...p } = media;
      return <Scaled width={width} height={height} render={(w, h) => <BarChart {...p} width={w} height={h} startFrame={startFrame} />} />;
    }

    case 'line': {
      const { kind: _kind, ...p } = media;
      return <Scaled width={width} height={height} render={(w, h) => <LineGraph {...p} width={w} height={h} startFrame={startFrame} />} />;
    }

    case 'donut': {
      const { kind: _kind, ...p } = media;
      const legend = p.legend ?? 'none';
      const size = Math.floor((legend === 'right' ? Math.min(height, width * 0.5) : Math.min(width, legend === 'bottom' ? height * 0.8 : height)) / CHART_SCALE);
      return (
        <Centered width={width} height={height}>
          <div style={{ position: 'relative', width: (legend === 'right' ? size * 1.9 : size) * CHART_SCALE, height: size * CHART_SCALE }}>
            <div style={{ position: 'absolute', left: 0, top: 0, transform: `scale(${CHART_SCALE})`, transformOrigin: '0 0' }}>
              <DonutRing {...p} size={size} legend={legend} startFrame={startFrame} />
            </div>
          </div>
        </Centered>
      );
    }

    case 'gauge': {
      const { kind: _kind, ...p } = media;
      const native = Math.floor(Math.min(width / CHART_SCALE, (height / CHART_SCALE) * 1.7) * 0.9);
      return (
        <Centered width={width} height={height}>
          <div style={{ position: 'relative', width: native * CHART_SCALE, height: height }}>
            <div style={{ position: 'absolute', left: 0, top: 0, transform: `scale(${CHART_SCALE})`, transformOrigin: '0 0' }}>
              <Gauge {...p} width={native} startFrame={startFrame} />
            </div>
          </div>
        </Centered>
      );
    }

    case 'custom':
      return <div style={{ width, height, position: 'relative' }}>{media.render({ width, height, startFrame, highlight })}</div>;
  }
};
