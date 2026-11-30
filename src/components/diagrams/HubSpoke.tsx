import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { detailText, DiagramBox, draw, hairline, mix, popAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from './shared';

export const manifest: ComponentManifest = {
  name: 'hub-spoke',
  group: 'diagram',
  oneLine: 'One central idea with satellites around it, joined by spokes',
  useWhen: 'one thing has 3–8 parts, causes, uses or examples with no order between them',
  notIf: 'ordered steps → process-steps; nested levels → tree-diagram; free association with sub-points → mind-map',
  slots: ['center{label, icon?}', 'items[{label, detail?, icon?}]', 'active?', 'activeAt?[{index, at}]'],
  options: { layout: ['ring', 'sides', 'half-arc'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 4,
  recall: true,
};

export interface HubItem {
  label: string;
  detail?: string;
  icon?: IconName;
}

export interface HubSpokeProps extends LifecycleProps, ActiveProps {
  center: { label: string; icon?: IconName };
  /** 3–8 satellites. */
  items: HubItem[];
  width: number;
  height: number;
  layout?: 'ring' | 'sides' | 'half-arc';
  stagger?: number;
}

type Pt = [number, number];
const c = theme.colors;

export const HubSpoke: React.FC<HubSpokeProps> = ({ center, items, width, height, layout = 'ring', stagger = 8, ...rest }) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  const n = items.length;
  const hasDetail = items.some((it) => it.detail);
  const satW = Math.min(theme.space(40), width * 0.22);
  const satH = hasDetail ? theme.space(14) : theme.space(10);
  const hubR = Math.min(theme.space(15), height * 0.19);
  const gap = theme.space(1);

  const hub: Pt = layout === 'half-arc' ? [width / 2, height - hubR - theme.strokeWidth] : [width / 2, height / 2];
  const leftCount = Math.ceil(n / 2);

  const satCenter = (i: number): Pt => {
    if (layout === 'sides') {
      const onLeft = i < leftCount;
      const count = onLeft ? leftCount : n - leftCount;
      const j = onLeft ? i : i - leftCount;
      return [onLeft ? satW / 2 : width - satW / 2, ((j + 0.5) * height) / count];
    }
    if (layout === 'half-arc') {
      const pad = 0.12;
      const a = Math.PI + pad + (n === 1 ? 0.5 : i / (n - 1)) * (Math.PI - 2 * pad);
      const ry = hub[1] - satH / 2;
      const rx = Math.min(width / 2 - satW / 2, ry * 2.2);
      return [hub[0] + Math.cos(a) * rx, hub[1] + Math.sin(a) * ry];
    }
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const ry = height / 2 - satH / 2;
    const rx = Math.min(width / 2 - satW / 2, ry * 2.2);
    return [hub[0] + Math.cos(a) * rx, hub[1] + Math.sin(a) * ry];
  };

  /** Spoke geometry: starts on the hub circle, ends on the satellite's box. */
  const spoke = (i: number): string => {
    const [sx, sy] = satCenter(i);
    if (layout === 'sides') {
      const dir = sx < hub[0] ? -1 : 1;
      const ex = sx - dir * (satW / 2 + gap);
      const a = Math.atan2((sy - hub[1]) * 0.55, ex - hub[0]);
      const x0 = hub[0] + Math.cos(a) * (hubR + gap);
      const y0 = hub[1] + Math.sin(a) * (hubR + gap);
      const dx = ex - x0;
      return `M ${x0} ${y0} C ${x0 + dx * 0.45} ${y0}, ${ex - dx * 0.5} ${sy}, ${ex} ${sy}`;
    }
    const dx = sx - hub[0];
    const dy = sy - hub[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    // Distance from the satellite center to its box edge along the spoke.
    const toEdge = Math.min(Math.abs(ux) < 1e-6 ? Infinity : satW / 2 / Math.abs(ux), Math.abs(uy) < 1e-6 ? Infinity : satH / 2 / Math.abs(uy));
    const endLen = len - toEdge - gap;
    return `M ${hub[0] + ux * (hubR + gap)} ${hub[1] + uy * (hubR + gap)} L ${hub[0] + ux * endLen} ${hub[1] + uy * endLen}`;
  };

  const spokeAt = (i: number): number => start + 10 + i * stagger;
  const hubPop = popAt(frame, fps, start);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {items.map((_, i) => {
          const w = act.weight(i);
          return (
            <g key={i} opacity={act.dim(i)}>
              <path d={spoke(i)} fill="none" stroke={mix(c.muted, c.primary, w)} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} {...draw(linearAt(frame, spokeAt(i), 10))} />
            </g>
          );
        })}
        <circle
          cx={hub[0]}
          cy={hub[1]}
          r={hubR * hubPop.scale}
          fill={mix(c.background, c.primary, 0.22)}
          stroke={c.primary}
          strokeWidth={theme.strokeWidth}
          opacity={hubPop.opacity}
        />
      </svg>

      <div
        style={{
          position: 'absolute',
          left: hub[0] - hubR,
          top: hub[1] - hubR,
          width: hubR * 2,
          height: hubR * 2,
          boxSizing: 'border-box',
          padding: theme.space(2),
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.space(1),
          textAlign: 'center',
          opacity: hubPop.opacity,
          transform: `scale(${hubPop.scale})`,
        }}
      >
        {center.icon && <Icon name={center.icon} size={hubR * 0.5} color={c.text} />}
        <div style={{ ...titleText, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.tight }}>{center.label}</div>
      </div>

      {items.map((it, i) => {
        const [sx, sy] = satCenter(i);
        const pop = popAt(frame, fps, spokeAt(i) + 8);
        const w = act.weight(i);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: sx - satW / 2,
              top: sy - satH / 2,
              width: satW,
              height: satH,
              boxSizing: 'border-box',
              padding: `0 ${theme.space(2)}px`,
              display: 'flex',
              alignItems: 'center',
              gap: theme.space(1.5),
              backgroundColor: mix(c.surface, c.surfaceRaised, w),
              border: `${hairline()}px solid ${mix(c.border, c.primary, w)}`,
              borderRadius: theme.radius,
              boxShadow: `${theme.shadows.card}, 0 0 0 ${theme.space(0.75) * w}px ${withAlpha(c.primary, 0.25)}`,
              opacity: pop.opacity * act.dim(i),
              transform: `scale(${pop.scale})`,
            }}
          >
            {it.icon && <Icon name={it.icon} size={theme.space(4.5)} color={mix(c.textMuted, c.primary, 0.5 + 0.5 * w)} style={{ flexShrink: 0 }} />}
            <div style={{ minWidth: 0 }}>
              <div style={{ ...titleText, lineHeight: theme.lineHeights.tight }}>{it.label}</div>
              {it.detail && <div style={{ ...detailText, marginTop: theme.space(0.5) }}>{it.detail}</div>}
            </div>
          </div>
        );
      })}
    </DiagramBox>
  );
};

export default HubSpoke;
