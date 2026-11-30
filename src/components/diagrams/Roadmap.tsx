import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { clamp, detailText, DiagramBox, draw, hairline, mix, popAt, riseAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from './shared';
import { Token, type Pt } from './paths';

export const manifest: ComponentManifest = {
  name: 'roadmap',
  group: 'diagram',
  oneLine: 'A road that draws itself across the screen with milestone cards popping as a marker drives past',
  useWhen: 'a plan or journey ahead: product roadmap, phases of a project, career path, "where we are going" (3–6 milestones)',
  notIf: 'past dated events → timeline; overlapping tasks with durations → gantt-chart; plain ordered steps → process-steps',
  slots: ['milestones[{date?, title, detail?, icon?}]', 'active?', 'activeAt?[{index, at}]'],
  options: { variant: ['winding', 'zigzag', 'straight'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 5,
  recall: true,
};

export interface RoadmapMilestone {
  date?: string;
  title: string;
  detail?: string;
  icon?: IconName;
}

export interface RoadmapProps extends LifecycleProps, ActiveProps {
  milestones: RoadmapMilestone[];
  width: number;
  height: number;
  variant?: 'winding' | 'zigzag' | 'straight';
  /** Frames the road takes per milestone (fixed, not scene length). */
  pace?: number;
  /** Show the travelling marker. Default true. */
  marker?: boolean;
}

const c = theme.colors;
const SAMPLES = 48;

const cubic = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};

export const Roadmap: React.FC<RoadmapProps> = ({ milestones, width, height, variant = 'winding', pace = 22, marker = true, ...rest }) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  const uid = React.useId().replace(/:/g, '');
  const n = milestones.length;
  if (n === 0) return null;

  const slot = width / n;
  const pinR = milestones.some((m) => m.icon) ? 30 : 18;
  const stem = theme.space(3);
  const roadW = theme.space(5);
  const hasDetail = milestones.some((m) => m.detail);
  const hasDate = milestones.some((m) => m.date);
  const cardEst =
    theme.space(4) +
    (hasDate ? theme.fontSizes.body * theme.lineHeights.snug : 0) +
    theme.fontSizes.label * theme.lineHeights.snug * 1.5 +
    (hasDetail ? theme.fontSizes.caption * theme.lineHeights.snug * 2 + theme.space(0.5) : 0);
  const mid = height / 2;
  const amp = variant === 'straight' ? 0 : clamp(mid - pinR - stem - cardEst, 0, height * 0.24);
  const side = (i: number): number => (i % 2 === 0 ? -1 : 1);

  // Anchors: road enters at the left edge, passes through each milestone, leaves at the right.
  const anchors: Pt[] = [[0, mid], ...milestones.map((_m, i): Pt => [slot * (i + 0.5), mid + side(i) * amp]), [width, mid]];
  const pts: Pt[] = [anchors[0]];
  const anchorIdx: number[] = [0];
  for (let k = 1; k < anchors.length; k++) {
    const a = anchors[k - 1];
    const b = anchors[k];
    const dx = b[0] - a[0];
    for (let s = 1; s <= SAMPLES; s++) {
      const t = s / SAMPLES;
      pts.push(variant === 'winding' ? cubic(a, [a[0] + dx * 0.5, a[1]], [b[0] - dx * 0.5, b[1]], b, t) : [a[0] + dx * t, a[1] + (b[1] - a[1]) * t]);
    }
    anchorIdx.push(pts.length - 1);
  }
  const cum: number[] = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const total = cum[cum.length - 1];
  const at = (len: number): Pt => {
    const L = clamp(len, 0, total);
    let k = 1;
    while (k < cum.length - 1 && cum[k] < L) k++;
    const seg = cum[k] - cum[k - 1] || 1;
    const t = (L - cum[k - 1]) / seg;
    return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * t, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * t];
  };
  const d = pts.map((p, k) => `${k === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');

  const roadStart = start + 6;
  const roadDur = 16 + n * pace;
  const head = linearAt(frame, roadStart, roadDur);
  const frac = (i: number): number => cum[anchorIdx[i + 1]] / total;
  const reachAt = (i: number): number => roadStart + frac(i) * roadDur;
  const headPt = at(head * total);

  const cardW = Math.min(theme.space(46), (variant === 'straight' ? 2 : 1.7) * slot - theme.space(3));

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        <defs>
          <mask id={`${uid}m`} maskUnits="userSpaceOnUse" x={-roadW} y={-roadW} width={width + roadW * 2} height={height + roadW * 2}>
            {/* theme-lint-ok: SVG mask value (white = visible), not a drawn colour */}
            <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={roadW + theme.space(2)} strokeLinecap={theme.lineCap} strokeLinejoin={theme.lineJoin} {...draw(head)} />
          </mask>
        </defs>
        <g mask={`url(#${uid}m)`}>
          <path d={d} fill="none" stroke={c.border} strokeWidth={roadW} strokeLinecap={theme.lineCap} strokeLinejoin={theme.lineJoin} />
          <path d={d} fill="none" stroke={c.surfaceRaised} strokeWidth={roadW - theme.strokeWidth * 2} strokeLinecap={theme.lineCap} strokeLinejoin={theme.lineJoin} />
          <path
            d={d}
            fill="none"
            stroke={withAlpha(c.textMuted, 0.7)}
            strokeWidth={theme.strokeWidth / 2}
            strokeDasharray={`${theme.space(2)} ${theme.space(2)}`}
            strokeLinecap={theme.lineCap}
          />
        </g>
        {milestones.map((_m, i) => {
          const pop = popAt(frame, fps, reachAt(i));
          const card = riseAt(frame, fps, reachAt(i) + 3);
          const w = act.weight(i);
          const [x, y] = anchors[i + 1];
          const s = side(i);
          return (
            <g key={i}>
              {/* Opaque backing so a dimmed pin never shows the road through it. */}
              <circle cx={x} cy={y} r={(pinR + theme.strokeWidth / 2) * pop.scale * (1 + 0.15 * w)} fill={c.background} opacity={pop.opacity} />
              <g opacity={act.dim(i)}>
              <line x1={x} y1={y + s * pinR} x2={x} y2={y + s * (pinR + stem * card.opacity)} stroke={mix(c.border, c.primary, w)} strokeWidth={theme.strokeWidth} opacity={card.opacity} />
              <circle cx={x} cy={y} r={pinR * pop.scale * (1 + 0.15 * w)} fill={mix(c.surface, c.primary, w)} stroke={c.primary} strokeWidth={theme.strokeWidth} opacity={pop.opacity} />
              </g>
            </g>
          );
        })}
        {marker && head > 0 && head < 1 && <Token x={headPt[0]} y={headPt[1]} scale={1.2} opacity={linearAt(frame, roadStart, 4)} />}
        {marker && head >= 1 && <Token x={headPt[0]} y={headPt[1]} scale={1.2} opacity={1 - linearAt(frame, roadStart + roadDur, 8)} />}
      </svg>

      {milestones.map((m, i) => {
        const pop = popAt(frame, fps, reachAt(i));
        const card = riseAt(frame, fps, reachAt(i) + 3);
        const w = act.weight(i);
        const [x, y] = anchors[i + 1];
        const s = side(i);
        const edge = y + s * (pinR + stem);
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: 'absolute',
                left: x - pinR,
                top: y - pinR,
                width: pinR * 2,
                height: pinR * 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: mix(c.text, c.onAccent, w),
                fontFamily: theme.fonts.heading,
                fontSize: theme.fontSizes.caption,
                fontWeight: theme.fontWeights.bold,
                opacity: pop.opacity * act.dim(i),
                transform: `scale(${pop.scale})`,
              }}
            >
              {m.icon ? <Icon name={m.icon} size={pinR} color={mix(c.primary, c.onAccent, w)} /> : pinR >= 24 ? i + 1 : null}
            </div>
            <div
              style={{
                position: 'absolute',
                left: clamp(x - cardW / 2, 0, width - cardW),
                width: cardW,
                ...(s < 0 ? { bottom: height - edge } : { top: edge }),
                opacity: card.opacity * act.dim(i),
                transform: `translateY(${card.shift * 24 * s}px)`,
              }}
            >
              <div
                style={{
                  backgroundColor: mix(c.surface, c.surfaceRaised, w),
                  border: `${hairline()}px solid ${mix(c.border, c.primary, w)}`,
                  borderRadius: theme.radius,
                  padding: `${theme.space(2)}px ${theme.space(2.5)}px`,
                  boxShadow: `${theme.shadows.card}, 0 0 0 ${theme.space(0.75) * w}px ${withAlpha(c.primary, 0.25)}`,
                }}
              >
                {m.date && (
                  <div
                    style={{
                      color: mix(c.primary, c.text, w * 0.3),
                      fontFamily: theme.fonts.heading,
                      fontSize: theme.fontSizes.body,
                      fontWeight: theme.fontWeights.bold,
                      lineHeight: theme.lineHeights.snug,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {m.date}
                  </div>
                )}
                <div style={{ ...titleText }}>{m.title}</div>
                {m.detail && <div style={{ ...detailText, marginTop: theme.space(0.5) }}>{m.detail}</div>}
              </div>
            </div>
          </React.Fragment>
        );
      })}
    </DiagramBox>
  );
};

export default Roadmap;
