import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { colorOf, detailText, DiagramBox, draw, mix, riseAt, svgFill, titleText, useDiagram, type ActiveProps, type DiagramColor } from './shared';

export const manifest: ComponentManifest = {
  name: 'pyramid',
  group: 'diagram',
  oneLine: 'Stacked tiers built bottom-up, each labelled at the side',
  useWhen: 'levels that rest on each other or shrink toward the top (food pyramid, hierarchy of needs)',
  notIf: 'a quantity shrinking through stages → funnel; parent/child structure → tree-diagram',
  slots: ['tiers[{label, detail?, icon?, color?}] (top first)', 'active?', 'activeAt?[{index, at}]'],
  options: { inverted: ['false', 'true'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 4,
  recall: true,
};

export interface PyramidTier {
  label: string;
  detail?: string;
  /** Drawn inside the tier when it is wide enough. */
  icon?: IconName;
  color?: DiagramColor;
}

export interface PyramidProps extends LifecycleProps, ActiveProps {
  /** 3–5 tiers listed from the top down. */
  tiers: PyramidTier[];
  width: number;
  height: number;
  /** Point at the bottom instead of the top. */
  inverted?: boolean;
  stagger?: number;
}

const c = theme.colors;

export const Pyramid: React.FC<PyramidProps> = ({ tiers, width, height, inverted = false, stagger = 12, ...rest }) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  const n = tiers.length;
  if (n === 0) return null;

  const gap = theme.space(1);
  const pw = Math.min(width * 0.5, height * 1.25);
  const cx = pw / 2;
  const tierH = (height - (n - 1) * gap) / n;
  const halfAt = (y: number): number => (pw / 2) * (inverted ? 1 - y / height : y / height);
  const leaderGap = theme.space(1.5);
  const labelX = pw + theme.space(7);
  const labelW = width - labelX;
  // Built from the bottom up.
  const tierAt = (i: number): number => start + 4 + (n - 1 - i) * stagger;
  const iconSize = Math.min(theme.space(6), tierH * 0.5);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {tiers.map((t, i) => {
          const r = riseAt(frame, fps, tierAt(i));
          const w = act.weight(i);
          const y0 = i * (tierH + gap);
          const y1 = y0 + tierH;
          const h0 = halfAt(y0);
          const h1 = halfAt(y1);
          const color = colorOf(t.color, i);
          const fill = mix(mix(color, c.background, 0.25), color, w);
          const ym = (y0 + y1) / 2;
          const lp = linearAt(frame, tierAt(i) + 6, 8);
          return (
            <g key={i} opacity={act.dim(i)}>
              <polygon
                points={`${cx - h0},${y0} ${cx + h0},${y0} ${cx + h1},${y1} ${cx - h1},${y1}`}
                fill={fill}
                stroke={fill}
                strokeWidth={theme.strokeWidth}
                strokeLinejoin={theme.lineJoin}
                opacity={r.opacity}
                transform={`translate(0 ${-r.shift * 50})`}
              />
              <line
                x1={cx + (h0 + h1) / 2 + leaderGap}
                y1={ym}
                x2={labelX - leaderGap}
                y2={ym}
                stroke={mix(c.border, color, 0.4 + 0.6 * w)}
                strokeWidth={theme.strokeWidth / 2}
                strokeLinecap={theme.lineCap}
                {...draw(lp)}
              />
              <circle cx={labelX - leaderGap} cy={ym} r={theme.strokeWidth} fill={color} opacity={lp >= 1 ? 1 : 0} />
            </g>
          );
        })}
      </svg>
      {tiers.map((t, i) => {
        const r = riseAt(frame, fps, tierAt(i));
        const label = riseAt(frame, fps, tierAt(i) + 10);
        const y0 = i * (tierH + gap);
        const midW = halfAt(y0 + tierH / 2) * 2;
        const showIcon = t.icon !== undefined && midW >= iconSize * 2.2;
        return (
          <React.Fragment key={i}>
            {showIcon && t.icon && (
              <div
                style={{
                  position: 'absolute',
                  left: cx - iconSize / 2,
                  top: y0 + tierH / 2 - iconSize / 2 + (n > 1 && midW < iconSize * 3.5 ? (inverted ? -1 : 1) * tierH * 0.12 : 0),
                  width: iconSize,
                  height: iconSize,
                  opacity: r.opacity * act.dim(i),
                  transform: `translateY(${-r.shift * 50}px)`,
                }}
              >
                <Icon name={t.icon} size={iconSize} color={c.onAccent} />
              </div>
            )}
            <div
              style={{
                position: 'absolute',
                left: labelX,
                top: y0 + tierH / 2,
                width: labelW,
                opacity: label.opacity * act.dim(i),
                transform: `translate(${label.shift * 20}px, -50%)`,
              }}
            >
              <div style={{ ...titleText, fontSize: tierH >= theme.space(11) ? theme.fontSizes.body : theme.fontSizes.label }}>{t.label}</div>
              {t.detail && <div style={{ ...detailText, marginTop: theme.space(0.5) }}>{t.detail}</div>}
            </div>
          </React.Fragment>
        );
      })}
    </DiagramBox>
  );
};

export default Pyramid;
