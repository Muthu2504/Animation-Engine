import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { clamp, colorOf, detailText, DiagramBox, draw, mix, riseAt, svgFill, titleText, useDiagram, type ActiveProps, type DiagramColor } from './shared';

export const manifest: ComponentManifest = {
  name: 'layer-stack',
  group: 'diagram',
  oneLine: 'Layers drawn as stacked 3D slabs; the active one lifts out',
  useWhen: 'things built in layers: network stack, soil or atmosphere layers, tech stack, skin',
  notIf: 'levels that shrink toward the top → pyramid; ordered steps in time → process-steps',
  slots: ['layers[{label, detail?, tag?, color?}] (top first)', 'active?', 'activeAt?[{index, at}]'],
  stagings: ['build-up', 'focus-and-fade'],
  cost: 5,
  recall: true,
};

export interface StackLayer {
  label: string;
  detail?: string;
  /** Short marker before the label, e.g. a layer number. */
  tag?: string;
  color?: DiagramColor;
}

export interface LayerStackProps extends LifecycleProps, ActiveProps {
  /** 3–7 layers listed from the top down. */
  layers: StackLayer[];
  width: number;
  height: number;
  stagger?: number;
}

const c = theme.colors;

export const LayerStack: React.FC<LayerStackProps> = ({ layers, width, height, stagger = 8, ...rest }) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  const n = layers.length;
  if (n === 0) return null;

  // Isometric slab: rhombus top (half-width a, half-height b) extruded down by t.
  const lift = theme.space(4);
  const gap = theme.space(1.5);
  const a = Math.min(width * 0.27, theme.space(44));
  const b = a * 0.42;
  const t = clamp((height - lift - 2 * b - (n - 1) * gap) / n, theme.space(2), theme.space(8));
  const pitch = t + gap;
  const totalH = 2 * b + n * t + (n - 1) * gap;
  const top = lift + Math.max(0, (height - lift - totalH) / 2);
  const cx = a + theme.strokeWidth;
  const labelX = cx + a + theme.space(9);
  const labelW = width - labelX;
  const stacked = pitch >= (theme.fontSizes.label + theme.fontSizes.caption) * theme.lineHeights.snug;

  // Bottom layer lands first.
  const layerAt = (i: number): number => start + 4 + (n - 1 - i) * stagger;
  /** The active layer rises half a step and everything above it a full step, opening a gap on both sides. */
  const liftOf = (i: number): number => {
    let below = 0;
    for (let j = i + 1; j < n; j++) below += act.weight(j);
    return -lift * (act.weight(i) * 0.5 + below);
  };

  const order = layers.map((_, i) => i).reverse();

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {order.map((i) => {
          const layer = layers[i];
          const r = riseAt(frame, fps, layerAt(i));
          const w = act.weight(i);
          const y = top + b + i * pitch + liftOf(i) - r.shift * 90;
          const base = colorOf(layer.color, i);
          const color = mix(base, c.background, 0.55 * act.any * (1 - w));
          const edge = mix(color, c.background, 0.6);
          const lp = linearAt(frame, layerAt(i) + 8, 8);
          return (
            <g key={i} opacity={r.opacity}>
              <polygon points={`${cx - a},${y} ${cx},${y + b} ${cx},${y + b + t} ${cx - a},${y + t}`} fill={mix(color, c.background, 0.35)} stroke={edge} strokeWidth={1} strokeLinejoin={theme.lineJoin} />
              <polygon points={`${cx},${y + b} ${cx + a},${y} ${cx + a},${y + t} ${cx},${y + b + t}`} fill={mix(color, c.background, 0.55)} stroke={edge} strokeWidth={1} strokeLinejoin={theme.lineJoin} />
              <polygon points={`${cx},${y - b} ${cx + a},${y} ${cx},${y + b} ${cx - a},${y}`} fill={color} stroke={mix(color, c.text, 0.25)} strokeWidth={1} strokeLinejoin={theme.lineJoin} />
              <line
                x1={cx + a + theme.space(1.5)}
                y1={y + t / 2}
                x2={labelX - theme.space(1.5)}
                y2={y + t / 2}
                stroke={mix(c.border, base, 0.3 + 0.7 * w)}
                strokeWidth={theme.strokeWidth / 2}
                strokeLinecap={theme.lineCap}
                {...draw(lp)}
              />
            </g>
          );
        })}
      </svg>
      {layers.map((layer, i) => {
        const label = riseAt(frame, fps, layerAt(i) + 10);
        const w = act.weight(i);
        const y = top + b + i * pitch + liftOf(i) + t / 2;
        const base = colorOf(layer.color, i);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: labelX,
              top: y,
              width: labelW,
              display: 'flex',
              alignItems: stacked ? 'flex-start' : 'baseline',
              gap: theme.space(1.5),
              opacity: label.opacity * act.dim(i),
              transform: `translate(${label.shift * 20}px, -50%)`,
            }}
          >
            {layer.tag && (
              <span
                style={{
                  color: base,
                  fontFamily: theme.fonts.mono,
                  fontSize: theme.fontSizes.label,
                  fontWeight: theme.fontWeights.bold,
                  lineHeight: theme.lineHeights.snug,
                  flexShrink: 0,
                }}
              >
                {layer.tag}
              </span>
            )}
            <div style={{ display: 'flex', flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'baseline', gap: stacked ? 0 : theme.space(1.5) }}>
              <span style={{ ...titleText, color: mix(c.text, c.onAccent, w) }}>{layer.label}</span>
              {layer.detail && <span style={{ ...detailText }}>{layer.detail}</span>}
            </div>
          </div>
        );
      })}
    </DiagramBox>
  );
};

export default LayerStack;
