import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, lifecycle, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, hash01, withAlpha, type AccentName } from './helpers';
import { StyledIcon, type StyledIconEntrance, type StyledIconStyle } from './StyledIcon';

export const manifest: ComponentManifest = {
  name: 'icon-cluster',
  group: 'visual',
  oneLine: '3–7 icons arranged as a row, arc, orbit, scatter or stack',
  useWhen: 'showing a small set of related things together: ingredients, parts, tools, factors around one idea',
  notIf: 'one thing only → icon-badge; the items have an order or flow → use a relation component',
  slots: ['items[3–7]: {icon, label?}'],
  options: {
    arrangement: ['row', 'arc', 'orbit', 'scatter', 'stack'],
    iconStyle: ['line', 'duotone', 'solid', 'glow', 'outline-badge', 'gradient-tile', 'stamp', 'sticker'],
    color: ['primary', 'secondary'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 2,
  recall: true,
};

export type IconClusterArrangement = 'row' | 'arc' | 'orbit' | 'scatter' | 'stack';

export interface IconClusterItem {
  icon: string;
  label?: string;
}

export interface IconClusterProps extends LifecycleProps {
  /** 3–7 items. In `orbit` the first item sits in the centre. */
  items: IconClusterItem[];
  arrangement?: IconClusterArrangement;
  iconStyle?: StyledIconStyle;
  entrance?: StyledIconEntrance;
  color?: AccentName;
  /** Box the cluster is laid out in (px). */
  width?: number;
  height?: number;
  /** Size of one icon in px. */
  iconSize?: number;
  /** Frames between entrances. */
  stagger?: number;
}

interface Slot {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  z: number;
}

/** Degrees per frame the orbit turns during the hold (one lap ≈ 60 s). */
const ORBIT_SPEED = 0.2;

export const IconCluster: React.FC<IconClusterProps> = ({
  items,
  arrangement = 'row',
  iconStyle = 'outline-badge',
  entrance = 'pop',
  color = 'primary',
  width = 1200,
  height = 420,
  iconSize = 120,
  stagger = durations.stagger,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const list = items.slice(0, 7);
  const n = list.length;
  const accent = accentColor(color);
  const hasLabels = list.some((it) => it.label);
  // Height of one item incl. its label, so labelled icons stay centred as a unit.
  const labelRoom = hasLabels && arrangement !== 'stack' ? theme.space(3) + theme.fontSizes.label * theme.lineHeights.snug : 0;
  const cx = width / 2;
  const cy = height / 2;

  const orbitR = Math.max(0, Math.min(width, height) / 2 - iconSize / 2 - labelRoom / 2);
  const ringIn = progressAt(frame, fps, startFrame + stagger, 'smooth');

  const slot = (i: number): Slot => {
    const t = n > 1 ? i / (n - 1) : 0.5; // 0→1 across the set
    const base: Slot = { x: cx, y: cy - labelRoom / 2, rotate: 0, scale: 1, z: i };
    switch (arrangement) {
      case 'row': {
        const usable = width - iconSize;
        return { ...base, x: iconSize / 2 + usable * t };
      }
      case 'arc': {
        const usable = width - iconSize;
        const rise = Math.max(0, height - iconSize - labelRoom);
        return {
          ...base,
          x: iconSize / 2 + usable * t,
          y: iconSize / 2 + rise * (1 - Math.sin(Math.PI * t)),
          rotate: (t - 0.5) * 16,
        };
      }
      case 'orbit': {
        if (i === 0) return { ...base, y: cy, scale: 1.25, z: n };
        const turn = Math.max(0, frame - startFrame) * ORBIT_SPEED;
        const a = ((-90 + ((i - 1) * 360) / Math.max(1, n - 1) + turn) * Math.PI) / 180;
        return { ...base, x: cx + Math.cos(a) * orbitR, y: cy + Math.sin(a) * orbitR - labelRoom / 2 };
      }
      case 'scatter': {
        const usable = width - iconSize * 1.2;
        const band = Math.max(0, height - iconSize * 1.2 - labelRoom);
        return {
          ...base,
          x: iconSize * 0.6 + usable * t + (hash01(i * 3 + 1) - 0.5) * (usable / Math.max(1, n)) * 0.35,
          y: iconSize * 0.6 + band * (i % 2 === 0 ? 0.12 + hash01(i * 3 + 2) * 0.25 : 0.62 + hash01(i * 3 + 2) * 0.3),
          rotate: (hash01(i * 3 + 3) - 0.5) * 24,
          scale: 0.82 + hash01(i * 3 + 4) * 0.4,
        };
      }
      case 'stack': {
        const mid = (n - 1) / 2;
        const d = i - mid;
        return {
          ...base,
          x: cx + d * iconSize * 0.62,
          y: cy + Math.abs(d) * Math.abs(d) * iconSize * 0.07,
          rotate: d * 7,
          z: Math.round(n - Math.abs(d) * 2), // middle card on top
        };
      }
    }
  };

  return (
    <div style={{ position: 'relative', width, height, opacity: 1 - exit, transform: `translateY(${exit * 12}px)` }}>
      {arrangement === 'orbit' && (
        <div
          style={{
            position: 'absolute',
            left: cx - orbitR,
            top: cy - orbitR,
            width: orbitR * 2,
            height: orbitR * 2,
            boxSizing: 'border-box',
            borderRadius: '50%',
            border: `${theme.strokeWidth / 2}px dashed ${withAlpha(accent, 0.45)}`,
            opacity: ringIn,
            transform: `scale(${0.8 + 0.2 * ringIn})`,
          }}
        />
      )}
      {list.map((item, i) => {
        const s = slot(i);
        const centre = arrangement === 'orbit' && i === 0;
        return (
          <div
            key={`${item.icon}-${i}`}
            style={{
              position: 'absolute',
              left: s.x,
              top: s.y - iconSize / 2,
              width: 0,
              display: 'flex',
              justifyContent: 'center',
              zIndex: s.z,
              transform: `rotate(${s.rotate}deg) scale(${s.scale})`,
              transformOrigin: `0 ${iconSize / 2}px`,
            }}
          >
            <div style={{ flexShrink: 0 }}>
              <StyledIcon
                icon={item.icon}
                label={arrangement === 'stack' ? undefined : item.label}
                style={centre ? 'gradient-tile' : arrangement === 'stack' ? 'gradient-tile' : iconStyle}
                entrance={entrance}
                color={arrangement === 'stack' && i % 2 === 1 ? (color === 'primary' ? 'secondary' : 'primary') : color}
                size={iconSize}
                startFrame={staggerStart(startFrame, i, stagger)}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default IconCluster;
