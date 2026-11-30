import React from 'react';
import { Img } from 'remotion';
import { getTheme, theme } from '../../theme/theme';
import { liveArray } from '../../theme/live';
import { staggerRank, type LifecycleProps, type StaggerOrder } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { DiagramBox, clamp, diagramColors, lerp, mix, useDiagram, withAlpha, type ActiveProps } from './shared';
import { MediaContent, defaultMediaHeight, type TimelineMedia } from './TimelineMedia';
import { ensureLookFonts, lookFor } from './timelineLooks';
import { Backdrop, Bead, DoubleLine, DoubleRule, Squiggle, WavyLine, waveY } from './TimelineDecor';
import { TimelineCamera, TimelineFilmstrip, TimelineVertical } from './TimelineScenes';

export type { TimelineMedia, TimelineMediaBox, TimelineMediaKind } from './TimelineMedia';

export const manifest: ComponentManifest = {
  name: 'timeline',
  group: 'diagram',
  oneLine: 'Dated events on a ribbon; each card holds a picture, text, stat, chart or any element',
  useWhen: 'telling history or a sequence of dated milestones (3–8 events); pick media per event: image for visuals, text for a key sentence, stat/bar/line/donut/gauge for numbers',
  notIf: 'steps without dates → process-steps; a repeating loop → cycle-diagram; a journey ahead → roadmap',
  slots: [
    'items[{date, title, detail?, media?, mediaHeight?, image?, icon?}]',
    'media: {kind:"image", src?, icon?} | {kind:"text", text, label?} | {kind:"stat", value, suffix?, label?} | {kind:"bar"|"line"|"donut"|"gauge", …chart props} | {kind:"custom", render}',
    'kicker?',
    'heading?',
    'active?',
    'activeAt?[{index, at}]',
  ],
  options: {
    layout: ['ribbon', 'camera', 'filmstrip', 'vertical'],
    cardSide: ['alternate', 'above', 'below'],
    entrance: ['default', 'from-left', 'from-right', 'from-top', 'from-bottom', 'pop', 'slam', 'fade'],
    order: ['forward', 'reverse', 'centre', 'together'],
    focus: ['auto-pass', 'narration-synced', 'none'],
    media: ['image', 'text', 'stat', 'bar', 'line', 'donut', 'gauge', 'custom'],
  },
  stagings: ['build-up', 'focus-and-fade'],
  cost: '3 per event (+1 heading, +1 chart)',
  recall: true,
};

export interface TimelineItem {
  date: string;
  title: string;
  /** One or two short lines under the title. */
  detail?: string;
  /**
   * What fills the top of the card: a picture (default), text, a stat, a chart or any element.
   * Omit it to use `image` / `icon` below.
   */
  media?: TimelineMedia;
  /** Height of the media area in px (design space). Defaults to 176 for pictures/text/stats, 240 for charts. */
  mediaHeight?: number;
  /** Shortcut for `media: { kind: 'image', src }`. Without one, a generated gradient picture is drawn. */
  image?: string;
  /** Shortcut for the icon drawn on the generated picture. */
  icon?: IconName;
}

export type TimelineLayout = 'ribbon' | 'camera' | 'filmstrip' | 'vertical';
/** How an event's card arrives on the ribbon layout. 'default' is the card rising from the line. */
export type TimelineEntrance = 'default' | 'from-left' | 'from-right' | 'from-top' | 'from-bottom' | 'pop' | 'slam' | 'fade';

export interface TimelineProps extends LifecycleProps, ActiveProps {
  items: TimelineItem[];
  width: number;
  height: number;
  /**
   * ribbon: dated cards on a line (default). camera: a vertical track the camera glides down, one event at a time.
   * filmstrip: full-bleed chapters with the timeline as a bar at the bottom. Camera and filmstrip use image, title,
   * detail and date only (no card media).
   */
  layout?: TimelineLayout;
  /** Ribbon: cards alternate above and below the line (default), or all sit on one side (best for up to 5 events). */
  cardSide?: 'alternate' | 'above' | 'below';
  /** Ribbon only: how each card arrives. */
  entrance?: TimelineEntrance;
  /** Ribbon only: which event arrives first. */
  order?: StaggerOrder;
  /** Camera and filmstrip: speed multiplier on the time spent per event (1 = normal, above 1 = slower). */
  pace?: number;
  /** Small caps line above the heading. */
  kicker?: string;
  heading?: string;
  /** Frames between one event appearing and the next (default 17 ≈ 0.55 s). */
  stagger?: number;
  /**
   * After the build-up, a highlight walks the line event by event on its own.
   * Ignored when `active` / `activeAt` are given (the narration drives the highlight then).
   */
  autoFocus?: boolean;
  /** Frames the automatic highlight stays on each event (default 45 = 1.5 s). */
  focusFrames?: number;
  /**
   * Cinematic motion (default on): exponential-out entrances with overshoot, masked text rises with a little
   * shutter blur, a slow ambient drift with background parallax, and a gentle idle breath on the dots.
   */
  cinematic?: boolean;
}

const c = theme.colors;

// ─── Easing (same curves as the HTML ribbon-draw template) ──────────────────

const prog = (t: number, start: number, dur: number): number => clamp((t - start) / dur, 0, 1);
const outCubic = (k: number): number => 1 - Math.pow(1 - k, 3);
const inOutCubic = (k: number): number => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const outExpo = (k: number): number => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
const outBack = (k: number): number => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};
/** Rises over `ramp` at `start`, falls over `ramp` ending at `end`. */
const windowAt = (t: number, start: number, end: number, ramp = 0.35): number =>
  inOutCubic(prog(t, start, ramp)) * (1 - inOutCubic(prog(t, end - ramp, ramp)));

// ─── Generated picture for events without an image ──────────────────────────

const palettes: readonly [string, string][] = liveArray<[string, string]>(() => [
  [c.primary, diagramColors.violet],
  [c.secondary, diagramColors.violet],
  [c.positive, diagramColors.teal],
  [diagramColors.violet, c.secondary],
  [diagramColors.teal, c.primary],
  [c.secondary, c.primary],
]);

export const placeholder = (i: number): string => {
  const [a, b] = palettes[i % palettes.length];
  const r = (n: number): number => (Math.sin((i + 1) * 9301 + n * 49297) + 1) / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
    <radialGradient id="s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${c.onAccent}" stop-opacity=".55"/><stop offset="1" stop-color="${c.onAccent}" stop-opacity="0"/></radialGradient></defs>
    <rect width="1600" height="1000" fill="url(#g)"/>
    <circle cx="${300 + r(1) * 1000}" cy="${180 + r(2) * 260}" r="${140 + r(3) * 120}" fill="url(#s)"/>
    <path d="M0 760 L${260 + r(4) * 200} ${430 + r(5) * 120} L${700 + r(6) * 160} 720 L${1000 + r(7) * 160} ${380 + r(8) * 140} L1600 700 L1600 1000 L0 1000Z" fill="${c.background}" opacity=".35"/>
    <path d="M0 860 L${420 + r(9) * 200} 620 L${900 + r(10) * 200} 840 L1600 600 L1600 1000 L0 1000Z" fill="${c.background}" opacity=".5"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

// ─── Layout constants (design space; scaled to fit the box) ─────────────────

const REF_W = 1920;
const MARGIN_X = 120;
const CARD_EDGE = 40;
const STEM = 56;
const IMG_H = 176;
const LINE_H = 6;
/** Padding around text / stat / chart media inside the card. */
const MEDIA_PAD = 16;
/** Organic masks for pictures in the blob look (cycled per event). */
const MEDIA_BLOBS = ['58% 42% 52% 48% / 46% 56% 44% 54%', '44% 56% 46% 54% / 56% 44% 58% 42%', '52% 48% 40% 60% / 42% 58% 46% 54%'];

const TimelineRibbon: React.FC<TimelineProps> = ({
  items,
  width,
  height,
  kicker,
  heading,
  stagger = 17,
  autoFocus = true,
  focusFrames = 45,
  cinematic = true,
  entrance = 'default',
  order = 'forward',
  cardSide = 'alternate',
  // layout / pace belong to the wrapper below
  layout: _layout,
  pace: _pace,
  ...rest
}) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  // The look comes from the active theme (classic unless the theme has its own).
  const look = lookFor(getTheme());
  ensureLookFonts(look.id);
  const n = items.length;
  if (n === 0) return null;

  // Everything is laid out in a design space ≥ 1920 wide, then scaled to the box.
  const hasHead = Boolean(kicker || heading);
  // Taller media (charts) needs more room above and below the line.
  const mediaHeightOf = (it: TimelineItem): number => it.mediaHeight ?? defaultMediaHeight(it.media);
  const extra = Math.max(0, Math.max(...items.map(mediaHeightOf)) - IMG_H) + look.card.pad * 2;
  const headExtra = hasHead ? look.headExtra : 0;
  const REF_H = (hasHead ? 1080 : 880) + 2 * extra + headExtra;
  const k = Math.min(width / REF_W, height / REF_H);
  const RW = width / k;
  const RH = height / k;
  const oy = (RH - REF_H) / 2;

  const X0 = MARGIN_X;
  const X1 = RW - MARGIN_X;
  const LEN = X1 - X0;
  const LINE_Y = (hasHead ? 610 + extra + headExtra : REF_H / 2) + oy;
  const slot = LEN / n;
  const pos = (i: number): number => X0 + slot * (i + 0.5);
  const cardW = Math.min(420, Math.max(240, (n > 1 ? (cardSide === 'alternate' ? 2 : 1) * slot : LEN) - 48));
  /** −1: card above the line, +1: below. */
  const sideOf = (i: number): number => (cardSide === 'above' ? -1 : cardSide === 'below' ? 1 : i % 2 === 0 ? -1 : 1);

  // Timing in seconds from the component's start frame.
  const t = (frame - start) / fps;
  const T0 = 0.9;
  const STAG = stagger / fps;
  const FOCUS = focusFrames / fps;
  const together = order === 'together';
  const at = (i: number): number => T0 + staggerRank(i, n, order) * STAG;
  const BUILD_END = T0 + (together ? 0 : n - 1) * STAG + 1.0;
  const H0 = BUILD_END + 0.4;
  const focusStart = (i: number): number => H0 + i * FOCUS;
  const SETTLE = H0 + n * FOCUS;

  // The line head reaches each dot exactly as it pops, then runs on to the end.
  const head = clamp(
    (together ? LEN * outCubic(prog(t, T0, 0.8)) : slot * ((t - T0) / STAG + 0.5)) + (t > BUILD_END ? (t - BUILD_END) * 2000 : 0),
    0,
    LEN,
  );

  // Highlight state: from the narration cues, or the automatic pass.
  const narrated = rest.active !== undefined || (rest.activeAt !== undefined && rest.activeAt.length > 0);
  let w: number[];
  let any: number;
  let progressX: number;
  let beadOn: number;
  let progressOn: number;
  if (narrated) {
    w = items.map((_, i) => act.weight(i));
    any = act.any;
    const cursor =
      act.to !== undefined && act.to >= 0
        ? lerp(act.from !== undefined && act.from >= 0 ? act.from : act.to, act.to, act.t)
        : act.from !== undefined && act.from >= 0
          ? act.from
          : undefined;
    progressX = cursor === undefined ? X0 : Math.min(pos(Math.min(cursor, n - 1)), X0 + head);
    beadOn = act.any;
    // The lit line stays where the highlight ended (like the automatic pass); only the bead fades.
    progressOn = cursor === undefined ? 0 : 1;
  } else if (autoFocus) {
    w = items.map((_, i) => windowAt(t, focusStart(i), focusStart(i) + FOCUS + 0.2, 0.4));
    any = Math.min(1, w.reduce((a, b) => a + b, 0));
    progressX = X0;
    for (let i = 0; i <= n; i++) {
      const target = i < n ? pos(i) : X1;
      const from = i < n ? focusStart(i) - 0.15 : SETTLE - 0.2;
      progressX = lerp(progressX, target, inOutCubic(prog(t, from, 0.6)));
    }
    beadOn = prog(t, H0 - 0.4, 0.3) * (1 - prog(t, SETTLE + 0.6, 0.4));
    progressOn = beadOn > 0 || t > SETTLE ? 1 : 0;
  } else {
    w = items.map(() => 0);
    any = 0;
    progressX = X0;
    beadOn = 0;
    progressOn = 0;
  }

  const drift = cinematic ? clamp(t / 12, 0, 1) : 0;
  const kickerP = outCubic(prog(t, 0.05, 0.6));
  const headingP = outCubic(prog(t, 0.15, 0.7));
  const decorP = outCubic(prog(t, 0.45, 0.9));

  const abs: React.CSSProperties = { position: 'absolute' };
  const family = look.fonts.heading;
  /** Colour of event i (cycles through the look's accents). */
  const accentOf = (i: number): string => c[look.accents[i % look.accents.length]];
  const headingBottom = 108 + oy + look.headingSize * 1.1 + 6;
  const ruleWidth = RW - 2 * MARGIN_X;
  const squiggleWidth = Math.min(ruleWidth, Math.max(240, (heading ?? '').length * look.headingSize * 0.46));
  /** Height of the connector at x (0 unless the line is wavy). */
  const waveAt = (x: number): number => (look.line === 'wavy' ? waveY(x, X0, slot) : 0);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <div style={{ ...abs, left: 0, top: 0, width: RW, height: RH, transform: `scale(${k})`, transformOrigin: '0 0' }}>
      <div style={{ ...abs, left: 0, top: 0, width: RW, height: RH, transform: `scale(${1 + 0.02 * drift}) translate(${-14 * drift}px, ${-6 * drift}px)`, transformOrigin: '50% 50%' }}>
        {look.backdrop !== 'none' && (
          <div style={{ ...abs, left: 0, top: 0, width: RW, height: RH, transform: `translate(${-26 * drift}px, ${10 * drift}px) scale(${1 + 0.03 * drift})` }}>
            <Backdrop kind={look.backdrop} width={RW} height={RH} t={t} />
          </div>
        )}

        {/* Heading: kicker, title and a flourish under it */}
        {kicker && look.kicker === 'caps' && (
          <div
            style={{
              ...abs,
              left: MARGIN_X,
              top: 72 + oy,
              overflow: 'hidden',
              paddingBottom: 6,
              fontFamily: family,
              fontSize: 24,
              fontWeight: theme.fontWeights.bold,
              letterSpacing: theme.letterSpacing.wide,
              textTransform: 'uppercase',
              color: c.secondary,
            }}
          >
            <span style={{ display: 'inline-block', transform: `translateY(${(1 - kickerP) * 110}%)` }}>{kicker}</span>
          </div>
        )}
        {kicker && look.kicker === 'pill' && (
          <div style={{ ...abs, left: MARGIN_X, top: 70 + oy, opacity: kickerP, transform: `rotate(-2deg) scale(${0.8 + 0.2 * kickerP})`, transformOrigin: '0 50%' }}>
            <span
              style={{
                display: 'inline-block',
                padding: '6px 22px',
                borderRadius: 999,
                background: c.secondary,
                color: c.onAccent,
                fontFamily: family,
                fontWeight: look.weights.heading,
                fontSize: 24,
                letterSpacing: theme.letterSpacing.wide,
                textTransform: 'uppercase',
                boxShadow: `0 4px 0 ${withAlpha(c.text, 0.18)}`,
              }}
            >
              {kicker}
            </span>
          </div>
        )}
        {kicker && look.kicker === 'mono' && (
          <div
            style={{
              ...abs,
              left: MARGIN_X,
              top: 76 + oy,
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              opacity: kickerP,
              transform: `translateY(${(1 - kickerP) * 12}px)`,
              fontFamily: look.fonts.mono,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: c.primary,
            }}
          >
            <span>{kicker}</span>
            <span style={{ width: 120 * kickerP, height: 2, background: c.text }} />
          </div>
        )}
        {heading && (
          <div
            style={{
              ...abs,
              left: MARGIN_X,
              top: 108 + oy,
              overflow: 'hidden',
              paddingBottom: 6,
              whiteSpace: 'nowrap',
              fontFamily: family,
              fontSize: look.headingSize,
              fontWeight: look.weights.heading,
              letterSpacing: theme.letterSpacing.tight,
              lineHeight: theme.lineHeights.tight,
              color: c.text,
            }}
          >
            <span style={{ display: 'inline-block', transform: `translateY(${(1 - headingP) * 110}%)` }}>{heading}</span>
          </div>
        )}
        {heading && look.headDecor === 'squiggle' && <Squiggle x={MARGIN_X} y={headingBottom + 4} width={squiggleWidth} progress={decorP} />}
        {heading && look.headDecor === 'double-rule' && <DoubleRule x={MARGIN_X} y={headingBottom + 12} width={ruleWidth} progress={decorP} />}

        {/* The connector the events sit on */}
        {look.line === 'ribbon' && (
          <>
            <div
              style={{
                ...abs,
                left: X0,
                top: LINE_Y,
                width: head,
                height: LINE_H,
                borderRadius: LINE_H / 2,
                transform: 'translateY(-50%)',
                background: c.border,
                opacity: head > 0 ? 1 : 0,
              }}
            />
            <div
              style={{
                ...abs,
                left: X0,
                top: LINE_Y,
                width: Math.max(0, progressX - X0),
                height: LINE_H,
                borderRadius: LINE_H / 2,
                transform: 'translateY(-50%)',
                background: `linear-gradient(90deg, ${c.primary}, ${mix(c.primary, c.text, 0.35)})`,
                boxShadow: `0 0 24px ${withAlpha(c.primary, 0.6)}`,
                opacity: progressOn,
              }}
            />
          </>
        )}
        {look.line === 'wavy' && (
          <WavyLine width={RW} height={RH} x0={X0} head={head} progressX={progressX} lineY={LINE_Y} slot={slot} progressOn={progressOn} />
        )}
        {look.line === 'double' && <DoubleLine x0={X0} head={head} progressX={progressX} lineY={LINE_Y} progressOn={progressOn} />}

        {items.map((it, i) => {
          const s = sideOf(i);
          const x = pos(i);
          const s0 = at(i);
          const wi = w[i];
          const dim = 1 - 0.6 * clamp(any - wi, 0, 1);
          const accent = accentOf(i);
          const R = look.dotR;

          const pop = prog(t, s0, 0.45);
          const stemP = outCubic(prog(t, s0 + 0.15, 0.3));
          const dateP = outCubic(prog(t, s0 + 0.1, 0.5));
          const cardP = outExpo(prog(t, s0 + 0.25, 0.8));
          const cardB = cinematic ? outBack(prog(t, s0 + 0.25, 0.9)) : cardP;
          const blurOf = (p: number, px: number): string | undefined => (cinematic && p < 0.97 ? `blur(${((1 - p) * px).toFixed(1)}px)` : undefined);
          const imgP = inOutCubic(prog(t, s0 + 0.3, 0.7));
          const picP = outCubic(prog(t, s0 + 0.3, 1.4));
          const titleP = outCubic(prog(t, s0 + 0.55, 0.5));
          const textP = outCubic(prog(t, s0 + 0.68, 0.5));

          const media: TimelineMedia = it.media ?? { kind: 'image', src: it.image, icon: it.icon };
          const mh = mediaHeightOf(it);
          const filled = wi > 0.5 || progressX >= pos(i) - 1;
          const stemTop = s < 0 ? LINE_Y - R - STEM : LINE_Y + R;
          const cardLeft = clamp(x - cardW / 2, CARD_EDGE, RW - CARD_EDGE - cardW);
          const dotScale = pop > 0 ? outBack(pop) * (1 + 0.35 * wi) * (cinematic && pop >= 1 ? 1 + 0.05 * (1 - wi) * Math.sin(t * 3 + i * 0.9) : 1) : 0;

          // Card dressing
          const bd = look.card.border;
          const pad = look.card.pad;
          const mBorder = look.media === 'framed' ? 3 : 0;
          const mediaRadius = look.media === 'blob' ? (media.kind === 'image' ? MEDIA_BLOBS[i % MEDIA_BLOBS.length] : '22px') : 0;
          const cardBorder = look.card.shadow === 'ink' ? c.text : look.card.shadow === 'accent' ? accent : mix(c.border, c.primary, clamp(wi / 0.4, 0, 1));
          const cardShadow =
            look.card.shadow === 'ink'
              ? `${4 + 4 * wi}px ${4 + 4 * wi}px 0 ${wi > 0.4 ? c.primary : c.text}`
              : look.card.shadow === 'accent'
                ? `0 ${8 + 6 * wi}px 0 ${accent}, 0 20px 30px ${withAlpha(c.text, 0.1)}`
                : wi > 0.4
                  ? `0 24px 60px ${withAlpha(c.primary, 0.35)}`
                  : theme.shadows.card;
          const mediaW = cardW - 2 * pad;

          // Date label
          const dateTop = s < 0 ? LINE_Y + R + 12 : LINE_Y - R - 12 - look.dateBox;
          const dateRot = look.date === 'pill' ? 3 * s : look.date === 'stamp' ? -2 * s : 0;
          const dateInk = mix(c.textMuted, c.text, wi);

          return (
            <React.Fragment key={i}>
              {/* stem */}
              <div
                style={{
                  ...abs,
                  left: x,
                  top: stemTop,
                  width: look.stem === 'solid' ? 4 : look.stem === 'dashed' ? 5 : 3,
                  height: STEM,
                  marginLeft: look.stem === 'solid' ? -2 : look.stem === 'dashed' ? -2.5 : -1.5,
                  background:
                    look.stem === 'solid'
                      ? mix(c.border, c.primary, wi)
                      : look.stem === 'dashed'
                        ? `repeating-linear-gradient(180deg, ${accent} 0 10px, transparent 10px 18px)`
                        : `repeating-linear-gradient(180deg, ${c.text} 0 3px, transparent 3px 8px)`,
                  transformOrigin: s < 0 ? '50% 100%' : '50% 0',
                  transform: `scaleY(${stemP})`,
                  opacity: dim,
                }}
              />

              {/* card */}
              <div
                style={{
                  ...abs,
                  left: cardLeft,
                  ...(s < 0 ? { bottom: RH - (LINE_Y - R - STEM) } : { top: LINE_Y + R + STEM }),
                  width: cardW,
                  background: c.surface,
                  border: `${bd}px solid ${cardBorder}`,
                  borderRadius: look.card.radius,
                  boxShadow: cardShadow,
                  zIndex: wi > 0.4 ? 2 : 1,
                  transformOrigin: s < 0 ? '50% 100%' : '50% 0',
                  opacity: prog(t, s0 + 0.25, 0.25) * dim,
                  transform: `${cardArrival(entrance, cardP, s)} rotate(${look.card.tilt * s * (1 - wi)}deg) scale(${cardGrow(entrance, cardB) * (1 + 0.08 * wi)})`,
                  filter: blurOf(cardP, 10),
                }}
              >
                {look.card.tape && (
                  <div
                    style={{
                      ...abs,
                      top: -15,
                      left: 26 + (i % 3) * 58,
                      width: 92,
                      height: 30,
                      background: withAlpha(c.secondary, 0.85),
                      transform: `rotate(${-7 + (i % 3) * 6}deg)`,
                      boxShadow: `0 1px 0 ${withAlpha(c.text, 0.25)}`,
                      zIndex: 3,
                    }}
                  />
                )}
                <div style={{ overflow: 'hidden', borderRadius: Math.max(0, look.card.radius - bd) }}>
                  {/* Media slot: a picture by default; text, a stat, a chart or any element otherwise. */}
                  <div style={{ padding: pad }}>
                    <div
                      style={{
                        position: 'relative',
                        height: mh,
                        boxSizing: 'border-box',
                        overflow: 'hidden',
                        borderRadius: mediaRadius,
                        border: mBorder ? `${mBorder}px solid ${c.text}` : undefined,
                        background: media.kind === 'image' ? undefined : c.surfaceRaised,
                        clipPath: s < 0 ? `inset(${(1 - imgP) * 100}% 0 0 0)` : `inset(0 0 ${(1 - imgP) * 100}% 0)`,
                      }}
                    >
                      {media.kind === 'image' ? (
                        <>
                          <Img
                            src={media.src && media.src.trim() ? media.src : placeholder(i)}
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              filter: look.media === 'framed' ? 'grayscale(0.5) sepia(0.45) contrast(1.15)' : undefined,
                              transform: `scale(${1.25 - 0.2 * picP + 0.06 * wi})`,
                            }}
                          />
                          {look.media === 'framed' && (
                            <div
                              style={{
                                ...abs,
                                inset: 0,
                                backgroundImage: `radial-gradient(${c.text} 1.2px, transparent 1.7px)`,
                                backgroundSize: '7px 7px',
                                mixBlendMode: 'multiply',
                                opacity: 0.3,
                              }}
                            />
                          )}
                          {!media.src && media.icon && (
                            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.92 }}>
                              <Icon name={media.icon} size={76} color={c.onAccent} />
                            </div>
                          )}
                        </>
                      ) : (
                        <div style={{ position: 'absolute', inset: MEDIA_PAD }}>
                          <MediaContent
                            media={media}
                            width={mediaW - 2 * mBorder - 2 * MEDIA_PAD}
                            height={mh - 2 * mBorder - 2 * MEDIA_PAD}
                            startFrame={start + Math.round((s0 + 0.35) * fps)}
                            appear={outCubic(prog(t, s0 + 0.45, 0.5))}
                            highlight={wi}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ padding: `${look.card.body[0]}px ${look.card.body[1]}px ${look.card.body[0] + 4}px` }}>
                    <div style={cinematic ? { overflow: 'hidden', paddingBottom: 4 } : undefined}>
                      <div
                        style={{
                          fontFamily: family,
                          fontSize: 30,
                          fontWeight: look.weights.title,
                          lineHeight: 1.2,
                          color: c.text,
                          opacity: cinematic ? 1 : titleP,
                          transform: cinematic ? `translateY(${(1 - titleP) * 112}%)` : `translateY(${(1 - titleP) * 16}px)`,
                          filter: blurOf(titleP, 5),
                        }}
                      >
                        {it.title}
                      </div>
                    </div>
                    {it.detail && (
                      <div style={cinematic ? { overflow: 'hidden', marginTop: 8, paddingBottom: 4 } : undefined}>
                      <div
                        style={{
                          marginTop: cinematic ? 0 : 8,
                          fontFamily: look.fonts.body,
                          fontSize: 22,
                          fontWeight: look.weights.body,
                          lineHeight: 1.4,
                          color: c.textMuted,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          opacity: cinematic ? 1 : textP,
                          transform: cinematic ? `translateY(${(1 - textP) * 112}%)` : `translateY(${(1 - textP) * 16}px)`,
                          filter: blurOf(textP, 4),
                        }}
                      >
                        {it.detail}
                      </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* dot */}
              {look.dot === 'ring' && (
                <div
                  style={{
                    ...abs,
                    left: x,
                    top: LINE_Y,
                    width: 36,
                    height: 36,
                    margin: '-18px 0 0 -18px',
                    borderRadius: '50%',
                    boxSizing: 'border-box',
                    border: `6px solid ${c.primary}`,
                    background: filled ? c.primary : c.surface,
                    boxShadow: `0 0 ${40 * wi}px ${withAlpha(c.primary, 0.9 * wi)}`,
                    transform: `scale(${dotScale})`,
                  }}
                />
              )}
              {look.dot === 'sticker' && (
                <div
                  style={{
                    ...abs,
                    left: x,
                    top: LINE_Y,
                    width: 46,
                    height: 46,
                    margin: '-23px 0 0 -23px',
                    borderRadius: '50%',
                    boxSizing: 'border-box',
                    border: `5px solid ${filled ? c.surface : accent}`,
                    background: filled ? accent : c.surface,
                    boxShadow: `0 0 0 3px ${accent}, 0 7px 0 3px ${withAlpha(c.text, 0.16)}`,
                    transform: `scale(${dotScale})`,
                  }}
                />
              )}
              {look.dot === 'diamond' && (
                <div
                  style={{
                    ...abs,
                    left: x,
                    top: LINE_Y,
                    width: 30,
                    height: 30,
                    margin: '-15px 0 0 -15px',
                    boxSizing: 'border-box',
                    border: `3px solid ${c.text}`,
                    background: filled ? c.primary : c.surface,
                    transform: `rotate(45deg) scale(${dotScale})`,
                  }}
                />
              )}

              {/* date */}
              <div
                style={{
                  ...abs,
                  left: x,
                  top: dateTop,
                  fontFamily: family,
                  fontSize: 40,
                  lineHeight: 1,
                  fontWeight: look.weights.date,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                  color: dateInk,
                  opacity: dateP * dim,
                  filter: blurOf(dateP, 6),
                  transform: `translate(-50%, ${(1 - dateP) * -20 * s}px) rotate(${dateRot}deg) scale(${1 + 0.15 * wi})`,
                }}
              >
                {look.date === 'plain' && it.date}
                {look.date === 'pill' && (
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '6px 22px',
                      borderRadius: 999,
                      background: accent,
                      color: c.onAccent,
                      fontSize: 34,
                      lineHeight: 1.1,
                      boxShadow: `0 5px 0 ${withAlpha(c.text, 0.18)}`,
                    }}
                  >
                    {it.date}
                  </span>
                )}
                {look.date === 'stamp' && (
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '5px 16px',
                      fontFamily: look.fonts.mono,
                      fontSize: 30,
                      lineHeight: 1.1,
                      letterSpacing: '0.04em',
                      border: `3px solid ${c.text}`,
                      background: wi > 0.5 ? c.text : c.surface,
                      color: wi > 0.5 ? c.surface : c.text,
                    }}
                  >
                    {it.date}
                  </span>
                )}
              </div>
            </React.Fragment>
          );
        })}

        <Bead
          kind={look.line === 'wavy' ? 'sun' : look.line === 'double' ? 'arrow' : 'glow'}
          x={progressX}
          y={LINE_Y + waveAt(progressX)}
          opacity={beadOn}
        />
      </div>
      </div>
    </DiagramBox>
  );
};

/** The move a card makes while it arrives (before its tilt and highlight scale). */
const cardArrival = (entrance: TimelineEntrance, p: number, side: number): string => {
  const q = 1 - p;
  switch (entrance) {
    case 'from-left': return `translateX(${-q * 160}px)`;
    case 'from-right': return `translateX(${q * 160}px)`;
    case 'from-top': return `translateY(${-q * 160}px)`;
    case 'from-bottom': return `translateY(${q * 160}px)`;
    case 'pop':
    case 'slam':
    case 'fade': return '';
    default: return `translateY(${q * 40 * side}px)`;
  }
};

const cardGrow = (entrance: TimelineEntrance, p: number): number => {
  switch (entrance) {
    case 'pop': return 0.6 + 0.4 * p;
    case 'slam': return 1.6 - 0.6 * p;
    case 'fade':
    case 'from-left':
    case 'from-right':
    case 'from-top':
    case 'from-bottom': return 1;
    default: return 0.92 + 0.08 * p;
  }
};

export const Timeline: React.FC<TimelineProps> = (props) => {
  if (props.layout === 'camera') return <TimelineCamera {...props} />;
  if (props.layout === 'filmstrip') return <TimelineFilmstrip {...props} />;
  if (props.layout === 'vertical') return <TimelineVertical {...props} />;
  return <TimelineRibbon {...props} />;
};

export default Timeline;
