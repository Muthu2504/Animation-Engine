import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { withAlpha } from './helpers';

export const manifest: ComponentManifest = {
  name: 'device-frame',
  group: 'visual',
  oneLine: 'A phone, laptop or browser shell with live screen content and a clicking cursor',
  useWhen: 'showing an app, a website or software: a screen, a flow, where to click',
  notIf: 'a real photo → media-frame; an abstract idea → icon-badge',
  slots: ['screen content', 'url?', 'cursor{from, to, clickAt?}?'],
  options: { device: ['phone', 'laptop', 'browser'], cursor: ['none', 'move-and-click'] },
  stagings: ['all-at-once', 'zoom-into', 'focus-and-fade', 'split-reveal'],
  cost: 3,
  recall: true,
};

export type DeviceKind = 'phone' | 'laptop' | 'browser';

export interface Point {
  x: number;
  y: number;
}

export interface CursorPath {
  /** Start point in screen-space px (0,0 = top-left of the screen area). */
  from: Point;
  /** Point the cursor travels to and clicks. */
  to: Point;
  /** Frames after `startFrame` when the move begins. Default 24. */
  moveAt?: number;
  /** Travel time in frames. Default 24. */
  moveDuration?: number;
  /** Click on arrival? Default true. */
  click?: boolean;
}

export interface ScreenState {
  /** Screen area size in px. */
  width: number;
  height: number;
  /** 0 → 1 once the cursor clicks (eased, ~8 frames). 0 if no click. */
  clicked: number;
  /** Frame (absolute) of the click, or undefined. */
  clickFrame?: number;
}

export interface DeviceFrameProps extends LifecycleProps {
  device?: DeviceKind;
  /** Outer width of the device in px. Height follows the device's aspect. */
  width?: number;
  /** Address bar text (browser and laptop). */
  url?: string;
  cursor?: CursorPath;
  /** Screen content: nodes, or a render function receiving the screen state. */
  children?: React.ReactNode | ((state: ScreenState) => React.ReactNode);
}

/** Outer height for a given device width (useful for layout). */
export const deviceHeight = (device: DeviceKind, width: number): number => {
  switch (device) {
    case 'phone':
      return Math.round(width * 2.05);
    case 'laptop':
      return Math.round(width * 0.66);
    case 'browser':
      return Math.round(width * 0.64);
  }
};

const CursorArrow: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', overflow: 'visible' }}>
    <path
      d="M3 2 L3 19.5 L7.6 15.2 L10.6 22 L13.6 20.7 L10.7 14 L17 14 Z"
      fill={theme.colors.text}
      stroke={theme.colors.background}
      strokeWidth={1.6}
      strokeLinejoin={theme.lineJoin}
    />
  </svg>
);

export const DeviceFrame: React.FC<DeviceFrameProps> = ({
  device = 'browser',
  width = 1100,
  url = 'example.com',
  cursor,
  children,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const enter = progressAt(frame, fps, startFrame, 'snappy');
  const contentIn = progressAt(frame, fps, startFrame + 8, 'smooth');

  const height = deviceHeight(device, width);
  const sw = theme.strokeWidth;

  // ── Geometry per device ────────────────────────────────────────────────
  let screen: { x: number; y: number; w: number; h: number; r: number };
  if (device === 'phone') {
    const bezel = Math.round(width * 0.045);
    screen = { x: bezel, y: bezel, w: width - bezel * 2, h: height - bezel * 2, r: Math.round(width * 0.11) };
  } else if (device === 'laptop') {
    const lidW = width * 0.84;
    const lidX = (width - lidW) / 2;
    const bezel = Math.round(lidW * 0.025);
    const lidH = height * 0.9;
    const bar = Math.round(lidW * 0.038);
    screen = { x: lidX + bezel, y: bezel + bar, w: lidW - bezel * 2, h: lidH - bezel * 2 - bar, r: theme.radius / 2 };
  } else {
    const bar = Math.round(Math.max(56, width * 0.06));
    screen = { x: 0, y: bar, w: width, h: height - bar, r: 0 };
  }

  // ── Cursor ────────────────────────────────────────────────────────────
  let cursorPos: Point | undefined;
  let clicked = 0;
  let clickFrame: number | undefined;
  let press = 0;
  if (cursor) {
    const moveAt = startFrame + (cursor.moveAt ?? 24);
    const dur = cursor.moveDuration ?? 24;
    const m = easeAt(frame, moveAt, dur);
    // Slight arc so the path feels hand-driven.
    const arc = Math.sin(m * Math.PI) * -Math.min(80, Math.abs(cursor.to.x - cursor.from.x) * 0.15);
    cursorPos = {
      x: cursor.from.x + (cursor.to.x - cursor.from.x) * m,
      y: cursor.from.y + (cursor.to.y - cursor.from.y) * m + arc,
    };
    if (cursor.click !== false) {
      clickFrame = moveAt + dur + 3;
      clicked = easeAt(frame, clickFrame, 8);
      const since = frame - clickFrame;
      press = since >= 0 && since < 8 ? Math.sin((since / 8) * Math.PI) : 0;
    }
  }
  const cursorIn = cursor ? linearAt(frame, startFrame + (cursor.moveAt ?? 24) - 8, 8) : 0;

  const state: ScreenState = { width: screen.w, height: screen.h, clicked, clickFrame };
  const content = typeof children === 'function' ? children(state) : children;

  // ── Click ripple ──────────────────────────────────────────────────────
  const ripples =
    cursorPos && clickFrame !== undefined
      ? [0, 6].map((delay) => {
          const t = linearAt(frame, clickFrame! + delay, durations.enter + 4);
          if (t <= 0 || t >= 1) return null;
          const r = 12 + t * 64;
          return (
            <div
              key={delay}
              style={{
                position: 'absolute',
                left: cursor!.to.x - r,
                top: cursor!.to.y - r,
                width: r * 2,
                height: r * 2,
                borderRadius: '50%',
                border: `${sw}px solid ${theme.colors.primary}`,
                background: delay === 0 ? withAlpha(theme.colors.primary, 0.18 * (1 - t)) : undefined,
                opacity: 1 - t,
              }}
            />
          );
        })
      : null;

  const screenLayer = (
    <div
      style={{
        position: 'absolute',
        left: screen.x,
        top: screen.y,
        width: screen.w,
        height: screen.h,
        borderRadius: screen.r,
        overflow: 'hidden',
        background: theme.colors.background,
      }}
    >
      <div style={{ position: 'absolute', inset: 0, opacity: contentIn, transform: `translateY(${(1 - contentIn) * 20}px)` }}>
        {content}
      </div>
      {ripples}
      {cursorPos && (
        <div
          style={{
            position: 'absolute',
            left: cursorPos.x - 6,
            top: cursorPos.y - 4,
            opacity: cursorIn,
            transform: `scale(${1 - press * 0.18})`,
            transformOrigin: '6px 4px',
            filter: `drop-shadow(0 6px 10px ${withAlpha(theme.colors.background, 0.6)})`,
          }}
        >
          <CursorArrow size={Math.round(Math.max(36, width * 0.04))} />
        </div>
      )}
    </div>
  );

  // ── Shells ────────────────────────────────────────────────────────────
  let shell: React.ReactNode;
  if (device === 'phone') {
    const islandW = width * 0.3;
    shell = (
      <>
        {/* Side buttons */}
        <div style={{ position: 'absolute', left: -sw, top: height * 0.2, width: sw * 1.5, height: height * 0.07, borderRadius: sw, background: theme.colors.border }} />
        <div style={{ position: 'absolute', right: -sw, top: height * 0.26, width: sw * 1.5, height: height * 0.11, borderRadius: sw, background: theme.colors.border }} />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: width * 0.16,
            background: `linear-gradient(150deg, ${theme.colors.surfaceRaised}, ${theme.colors.surface} 45%, ${theme.colors.background})`,
            border: `${sw}px solid ${theme.colors.border}`,
            boxShadow: `inset 0 2px 0 ${withAlpha(theme.colors.text, 0.08)}`,
          }}
        />
        {screenLayer}
        <div
          style={{
            position: 'absolute',
            left: (width - islandW) / 2,
            top: screen.y + width * 0.03,
            width: islandW,
            height: width * 0.075,
            borderRadius: width,
            background: theme.colors.background,
            boxShadow: `0 0 0 ${sw / 2}px ${withAlpha(theme.colors.text, 0.04)}`,
          }}
        />
      </>
    );
  } else if (device === 'laptop') {
    const lidW = width * 0.84;
    const lidX = (width - lidW) / 2;
    const lidH = height * 0.9;
    const baseH = height - lidH;
    const bar = screen.y - Math.round(lidW * 0.025);
    shell = (
      <>
        <div
          style={{
            position: 'absolute',
            left: lidX,
            top: 0,
            width: lidW,
            height: lidH,
            borderRadius: `${theme.radius * 2}px ${theme.radius * 2}px ${theme.radius / 2}px ${theme.radius / 2}px`,
            background: `linear-gradient(170deg, ${theme.colors.surfaceRaised}, ${theme.colors.surface})`,
            border: `${sw}px solid ${theme.colors.border}`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: width / 2 - 5,
            top: Math.round(lidW * 0.025) / 2 + 1,
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: theme.colors.background,
            border: `${sw / 2}px solid ${theme.colors.border}`,
          }}
        />
        {/* Address strip inside the lid */}
        <div
          style={{
            position: 'absolute',
            left: screen.x,
            top: screen.y - bar,
            width: screen.w,
            height: bar,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: theme.colors.surface,
            borderBottom: `${sw / 2}px solid ${theme.colors.border}`,
            borderRadius: `${theme.radius / 2}px ${theme.radius / 2}px 0 0`,
            color: theme.colors.textMuted,
            fontFamily: theme.fonts.mono,
            fontSize: theme.fontSizes.caption,
            gap: theme.space(1),
          }}
        >
          <Icon name="lock" size={theme.fontSizes.caption} color={theme.colors.positive} />
          {url}
        </div>
        {screenLayer}
        {/* Base / keyboard deck */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: lidH - sw,
            width,
            height: baseH,
            clipPath: `polygon(2% 0, 98% 0, 100% 70%, 99% 100%, 1% 100%, 0 70%)`,
            background: `linear-gradient(180deg, ${theme.colors.muted}, ${theme.colors.surfaceRaised} 45%, ${theme.colors.surface})`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: width / 2 - width * 0.08,
            top: lidH - sw,
            width: width * 0.16,
            height: baseH * 0.32,
            borderRadius: `0 0 ${theme.radius}px ${theme.radius}px`,
            background: theme.colors.surface,
          }}
        />
      </>
    );
  } else {
    const bar = screen.y;
    const dot = Math.round(bar * 0.24);
    shell = (
      <>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: theme.radius * 1.5,
            background: theme.colors.surface,
            border: `${sw / 2}px solid ${theme.colors.border}`,
            overflow: 'hidden',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width,
            height: bar,
            display: 'flex',
            alignItems: 'center',
            padding: `0 ${theme.space(3)}px`,
            gap: theme.space(1.5),
            boxSizing: 'border-box',
            borderBottom: `${sw / 2}px solid ${theme.colors.border}`,
          }}
        >
          {[theme.colors.secondary, theme.colors.muted, theme.colors.positive].map((c) => (
            <div key={c} style={{ width: dot, height: dot, borderRadius: '50%', background: c }} />
          ))}
          <div
            style={{
              marginLeft: theme.space(3),
              flex: 1,
              maxWidth: width * 0.55,
              height: bar * 0.6,
              borderRadius: bar,
              background: theme.colors.background,
              display: 'flex',
              alignItems: 'center',
              gap: theme.space(1),
              padding: `0 ${theme.space(2)}px`,
              boxSizing: 'border-box',
              color: theme.colors.textMuted,
              fontFamily: theme.fonts.mono,
              fontSize: theme.fontSizes.caption,
            }}
          >
            <Icon name="lock" size={theme.fontSizes.caption} color={theme.colors.positive} />
            {url}
          </div>
        </div>
        <div style={{ position: 'absolute', left: 0, top: 0, width, height, borderRadius: theme.radius * 1.5, overflow: 'hidden' }}>
          {screenLayer}
        </div>
      </>
    );
  }

  return (
    <div style={{ position: 'relative', width, height, perspective: 1600 }}>
      {/* Floor glow for depth */}
      <div
        style={{
          position: 'absolute',
          left: width * 0.1,
          right: width * 0.1,
          bottom: -height * 0.06,
          height: height * 0.16,
          borderRadius: '50%',
          background: `radial-gradient(ellipse, ${withAlpha(theme.colors.primary, 0.3)}, transparent 70%)`,
          opacity: enter * (1 - exit),
          filter: 'blur(8px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: Math.min(1, enter * 1.6) * (1 - exit),
          transform: `translateY(${(1 - enter) * 60 + exit * 12}px) rotateX(${(1 - enter) * 14}deg) scale(${0.94 + 0.06 * enter})`,
          transformOrigin: '50% 100%',
          filter: `drop-shadow(0 24px 40px ${withAlpha(theme.colors.background, 0.85)})`,
        }}
      >
        {shell}
      </div>
    </div>
  );
};

export default DeviceFrame;
