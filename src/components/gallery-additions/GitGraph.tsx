import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { DiagramBox, draw, lerp, mix, popAt, riseAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from '../diagrams/shared';
import { edgePill, PathDot, pillBox, toneOf, withWalk } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'git-graph',
  group: 'diagram',
  oneLine: '1–3 coloured branch lanes with commit discs, forks and merges; a HEAD marker walks the history',
  useWhen: 'showing branching, merging or rebasing: how a feature branch leaves main and comes back',
  notIf: 'a plain list of dated events → timeline; a decision path → decision-tree; the stages of a pipeline → process-steps',
  slots: ['branches[] (1–3 names)', 'commits[{label, branch, from?, merge?}] (up to 10, in order)', 'active?', 'activeAt?[{index, at}]'],
  options: {},
  stagings: ['build-up', 'focus-and-fade'],
  cost: '1 per commit',
  recall: true,
};

export interface GitCommit {
  /** Short text under the disc, e.g. "add login". */
  label: string;
  /** Index into `branches`. */
  branch: number;
  /** Index of the commit it grows from. Default: the last commit on the same branch, else the one before it. */
  from?: number;
  /** Index of a second parent: draws a merge into this commit. */
  merge?: number;
}

export interface GitGraphProps extends LifecycleProps, ActiveProps {
  branches: string[];
  commits: GitCommit[];
  width: number;
  height: number;
  /** Frames between one commit and the next. */
  stagger?: number;
}

const c = theme.colors;

export const GitGraph: React.FC<GitGraphProps> = ({ branches, commits, width, height, stagger = 12, ...rest }) => {
  const nC = Math.min(commits.length, 10);
  const { frame, fps, exit, act, start } = useDiagram(withWalk(rest, nC, 3 + nC * stagger + 12, 26));
  const lanes = Math.min(branches.length, 3);
  const cs = commits.slice(0, 10);
  const n = cs.length;
  if (n < 1 || lanes < 1) return null;

  const tagW = Math.min(theme.space(22), width * 0.15);
  const left = tagW + theme.space(8);
  const right = theme.space(5);
  const stepX = n > 1 ? (width - left - right) / (n - 1) : 0;
  const laneGap = Math.min(theme.space(20), (height * 0.55) / Math.max(lanes - 1, 1));
  const laneTop = height / 2 - ((lanes - 1) * laneGap) / 2 - theme.space(3);
  const px = (i: number): number => (n > 1 ? left + stepX * i : (left + width - right) / 2);
  const laneOf = (i: number): number => Math.min(cs[i].branch, lanes - 1);
  const py = (i: number): number => laneTop + laneOf(i) * laneGap;
  const r = theme.space(3);
  const at = (i: number): number => start + 3 + i * stagger;

  const parents = cs.map((cm, i) => {
    const out: number[] = [];
    if (i > 0) {
      let p = cm.from;
      if (p === undefined) {
        for (let k = i - 1; k >= 0; k--) {
          if (cs[k].branch === cm.branch) {
            p = k;
            break;
          }
        }
      }
      out.push(p ?? i - 1);
    }
    if (cm.merge !== undefined && cm.merge >= 0 && cm.merge < i) out.push(cm.merge);
    return out;
  });

  const edges = cs.flatMap((_, i) =>
    parents[i].map((p) => {
      const x1 = px(p);
      const y1 = py(p);
      const x2 = px(i);
      const y2 = py(i);
      const mx = (x1 + x2) / 2;
      const s = Math.sign(y2 - y1);
      const d = y1 === y2 ? `M ${x1 + r} ${y1} L ${x2 - r} ${y2}` : `M ${x1 + r * 0.7} ${y1 + s * r * 0.7} C ${mx} ${y1} ${mx} ${y2} ${x2 - r * 0.7} ${y2 - s * r * 0.7}`;
      return { p, i, d, lane: Math.max(laneOf(p), laneOf(i)) };
    }),
  );

  // HEAD marker glides to the focused commit
  const to = act.to !== undefined && act.to >= 0 && act.to < n ? act.to : undefined;
  const fromIdx = act.from !== undefined && act.from >= 0 && act.from < n ? act.from : to;
  const headX = to === undefined ? 0 : lerp(px(fromIdx ?? to), px(to), act.t);
  const headY = to === undefined ? 0 : lerp(py(fromIdx ?? to), py(to), act.t);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {Array.from({ length: lanes }, (_, l) => {
          if (!cs.some((_, i) => laneOf(i) === l)) return null;
          const y = laneTop + l * laneGap;
          const p = linearAt(frame, start + l * 3, 14);
          return <rect key={l} x={0} y={y - laneGap * 0.4} width={(width - 0) * p} height={laneGap * 0.8} rx={theme.radius} fill={withAlpha(toneOf(l), 0.07)} />;
        })}
        {Array.from({ length: lanes }, (_, l) => {
          const y = laneTop + l * laneGap;
          return <line key={`g${l}`} x1={left - theme.space(2)} y1={y} x2={width - right + theme.space(1)} y2={y} stroke={withAlpha(toneOf(l), 0.3)} strokeWidth={theme.strokeWidth / 2} strokeDasharray={`${theme.strokeWidth * 2} ${theme.strokeWidth * 3}`} strokeLinecap={theme.lineCap} opacity={linearAt(frame, start + 4, 12)} />;
        })}
        {edges.map(({ p, i, d, lane }, k) => {
          const prog = linearAt(frame, at(i) - 6, 12);
          const w = Math.min(1, act.weight(i) + act.weight(p));
          return <path key={k} d={d} fill="none" stroke={toneOf(lane)} strokeWidth={theme.strokeWidth * (1.5 + 0.4 * w)} opacity={0.5 + 0.5 * Math.max(w, 1 - act.any)} strokeLinecap={theme.lineCap} {...draw(prog)} />;
        })}
      </svg>

      {edges.map(({ i, d, lane }, k) => {
        const run = frame - (at(i) + 10);
        if (run <= 0) return null;
        const t = (((run / 46 + k * 0.17) % 1) + 1) % 1;
        return <PathDot key={`dot${k}`} d={d} t={t} tone={toneOf(lane)} size={theme.space(1.25)} opacity={Math.min(1, t * 8, (1 - t) * 8) * 0.9} />;
      })}

      {branches.slice(0, lanes).map((b, l) => {
        const pop = popAt(frame, fps, start + l * 3);
        return (
          <div
            key={l}
            style={{
              ...titleText,
              ...pillBox(toneOf(l)),
              position: 'absolute',
              left: theme.space(1.5),
              top: laneTop + l * laneGap - theme.space(3),
              minWidth: tagW,
              height: theme.space(6),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.space(1),
              padding: `0 ${theme.space(2)}px`,
              fontSize: theme.fontSizes.label,
              fontWeight: theme.fontWeights.bold,
              opacity: pop.opacity,
              transform: `scale(${pop.scale})`,
            }}
          >
            <Icon name="git-branch" size={theme.fontSizes.label} color="currentColor" />
            {b}
          </div>
        );
      })}

      {cs.map((cm, i) => {
        const pop = popAt(frame, fps, at(i));
        const lab = riseAt(frame, fps, at(i) + 4);
        const w = act.weight(i);
        const lane = laneOf(i);
        const tone = toneOf(lane);
        const merge = parents[i].length > 1;
        const fill = mix(merge ? tone : c.surface, tone, w);
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: 'absolute',
                left: px(i) - r,
                top: py(i) - r,
                width: r * 2,
                height: r * 2,
                boxSizing: 'border-box',
                borderRadius: '50%',
                backgroundColor: fill,
                border: `${theme.strokeWidth * 1.2}px solid ${tone}`,
                boxShadow: `${theme.shadows.card}, 0 0 0 ${theme.space(1) * w}px ${withAlpha(tone, 0.3)}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pop.opacity * act.dim(i),
                transform: `scale(${pop.scale * (1 + 0.25 * w)})`,
              }}
            >
              <Icon name={merge ? 'git-merge' : 'git-commit-horizontal'} size={r * 1.2} color={merge || w > 0.5 ? theme.onFill(tone) : tone} />
            </div>
            <div
              style={{
                ...edgePill(tone, w),
                ...(w > 0.5 ? { backgroundColor: tone, borderColor: tone, color: theme.onFill(tone) } : {}),
                position: 'absolute',
                left: px(i),
                top: py(i) + r + theme.space(2),
                transform: `translate(-50%, 0) translateY(${lab.shift * 8}px)`,
                fontSize: theme.fontSizes.caption,
                opacity: lab.opacity * act.dim(i),
              }}
            >
              {cm.label}
            </div>
          </React.Fragment>
        );
      })}

      {to !== undefined && (
        <div
          style={{
            ...titleText,
            ...pillBox(),
            position: 'absolute',
            left: headX,
            top: headY - r * 1.25 - theme.space(1.5),
            transform: 'translate(-50%, -100%)',
            display: 'flex',
            alignItems: 'center',
            gap: theme.space(0.75),
            padding: `${theme.space(0.5)}px ${theme.space(1.5)}px`,
            fontSize: theme.fontSizes.caption,
            fontWeight: theme.fontWeights.bold,
            letterSpacing: theme.letterSpacing.wide,
            color: theme.onFill(c.primary),
            opacity: act.any,
          }}
        >
          <Icon name="map-pin" size={theme.fontSizes.caption} color="currentColor" />
          HEAD
        </div>
      )}
    </DiagramBox>
  );
};

export default GitGraph;
