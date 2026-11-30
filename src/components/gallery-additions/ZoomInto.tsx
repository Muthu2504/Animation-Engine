import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme, type GridRect } from '../../theme/theme';
import { easeAt, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { clamp01, lerp } from '../focus/util';
import { Icon } from '../shared/Icon';
import { mix, withAlpha } from '../diagrams/shared';

export const manifest: ComponentManifest = {
  name: 'zoom-into',
  group: 'focus',
  oneLine: 'The scene zooms into one element until it fills the frame, and the next scene starts inside it',
  useWhen: 'going from an overview into one part of it ("inside the engine", "zoom into the cell"); a nested story',
  notIf: 'a camera move that stays in the same scene → camera-move; swapping scenes with no spatial link → scene-transition',
  slots: ['children (the scene)', 'target{x,y,width,height}', 'next (the scene inside)', 'at'],
  options: {},
  stagings: ['zoom-into'],
  cost: 2,
  recall: false,
};

export interface ZoomIntoProps extends LifecycleProps {
  /** The first scene. */
  children: React.ReactNode;
  /** The element to zoom into, in canvas coordinates. */
  target: GridRect;
  /** The scene that starts inside the element. */
  next: React.ReactNode;
  /** Frame the zoom starts. */
  at: number;
  /** Frames the zoom takes. */
  duration?: number;
}

export const ZoomInto: React.FC<ZoomIntoProps> = ({ children, target, next, at, duration = 40, startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const W = theme.video.width;
  const H = theme.video.height;
  const e = easeAt(frame, at, duration);
  const S = Math.min(W / target.width, H / target.height);
  const s = lerp(1, S, e);
  const cx = target.x + target.width / 2;
  const cy = target.y + target.height / 2;
  const tx = cx + (W / 2 - cx) * e - s * cx;
  const ty = cy + (H / 2 - cy) * e - s * cy;
  const lock = easeAt(frame, at - 18, 14);
  const handoff = clamp01((e - 0.7) / 0.3);
  const c = theme.colors;
  const accent = c.primary;
  const accent2 = mix(c.primary, c.tertiary, 0.5);
  const pad = theme.space(2);
  const arm = Math.min(target.width, target.height) * 0.14;
  const th = theme.strokeWidth * 2;
  const corner = (k: number): React.CSSProperties => {
    const left = k % 2 === 0;
    const top = k < 2;
    return {
      position: 'absolute',
      width: arm,
      height: arm,
      [left ? 'left' : 'right']: -pad,
      [top ? 'top' : 'bottom']: -pad,
      [top ? 'borderTop' : 'borderBottom']: `${th}px solid ${accent}`,
      [left ? 'borderLeft' : 'borderRight']: `${th}px solid ${accent2}`,
      [top && left ? 'borderTopLeftRadius' : top ? 'borderTopRightRadius' : left ? 'borderBottomLeftRadius' : 'borderBottomRightRadius']: theme.radius,
      filter: `drop-shadow(0 0 ${theme.space(1)}px ${withAlpha(accent, 0.7)})`,
    } as React.CSSProperties;
  };
  const rush = Math.sin(clamp01(e) * Math.PI);
  const pulse = 1 + 0.015 * Math.sin(frame * 0.35);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: (frame < startFrame ? 0 : 1) * (1 - exit) }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${s})`, opacity: 1 - handoff, filter: rush > 0.05 ? `blur(${(rush * 2.5) / s}px)` : undefined }}>
        {children}
        {lock > 0.01 && (
          <>
            <div style={{ position: 'absolute', left: target.x - pad, top: target.y - pad, width: target.width + pad * 2, height: target.height + pad * 2, borderRadius: theme.radius * 1.5, boxShadow: `0 0 0 4000px ${withAlpha(c.text, 0.18 * lock)}`, opacity: 1 - clamp01((e - 0.15) * 4) }} />
            <div style={{ position: 'absolute', left: target.x - pad, top: target.y - pad, width: target.width + pad * 2, height: target.height + pad * 2, opacity: lock * (1 - clamp01((e - 0.25) * 4)), transform: `scale(${(1.1 - 0.1 * lock) * pulse})` }}>
              {[0, 1, 2, 3].map((k) => (
                <div key={k} style={corner(k)} />
              ))}
              <div style={{ position: 'absolute', left: '50%', top: -pad - theme.space(3.5), transform: 'translate(-50%, -100%)', display: 'flex', alignItems: 'center', gap: theme.space(1), padding: `${theme.space(1)}px ${theme.space(2)}px`, borderRadius: 999, backgroundImage: `linear-gradient(135deg, ${accent}, ${accent2})`, color: theme.onFill(accent), boxShadow: theme.shadows.card, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.bold, whiteSpace: 'nowrap' }}>
                <Icon name="scan-search" size={theme.fontSizes.label} color={theme.onFill(accent)} />
                Zoom in
              </div>
            </div>
          </>
        )}
      </div>
      {rush > 0.02 && <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: `radial-gradient(circle at 50% 50%, ${withAlpha(accent, 0)} 38%, ${withAlpha(accent2, 0.3 * rush)} 100%)` }} />}
      {handoff > 0 && (
        <>
          <div style={{ position: 'absolute', inset: 0, opacity: handoff, transform: `scale(${1.06 - 0.06 * handoff})` }}>{next}</div>
          {handoff < 1 && <div style={{ position: 'absolute', left: '50%', top: '50%', width: W * 0.6 * handoff, height: W * 0.6 * handoff, transform: 'translate(-50%, -50%)', borderRadius: '50%', border: `${theme.strokeWidth * 1.5}px solid ${withAlpha(accent, 0.6 * (1 - handoff))}`, boxShadow: `0 0 ${theme.space(6)}px ${withAlpha(accent2, 0.5 * (1 - handoff))}`, pointerEvents: 'none' }} />}
        </>
      )}
    </div>
  );
};

export default ZoomInto;
