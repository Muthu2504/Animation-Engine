import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadCaveat } from '@remotion/google-fonts/Caveat';
import { theme } from '../theme/theme';
import type { PreviewEntry } from './PreviewStage';
import { Background } from '../components/layout/Background';
import { CaptionBar } from '../components/layout/CaptionBar';
import { Card } from '../components/layout/Card';
import { TitleBlock } from '../components/text/TitleBlock';
import { BigStatement } from '../components/text/BigStatement';
import { Definition } from '../components/text/Definition';
import { BeforeAfter } from '../components/diagrams/BeforeAfter';
import { ProcessSteps } from '../components/diagrams/ProcessSteps';
import { DeviceFrame, deviceHeight, type ScreenState } from '../components/visual/DeviceFrame';
import { Icon } from '../components/shared/Icon';
import { withAlpha } from '../components/visual/helpers';
import { ThemeBackdrop } from '../theme/ThemeBackdrop';
import { UIUX_SCENES } from './uiuxTiming';

/**
 * "UI vs UX in about a minute": one explainer built from library components in the default theme.
 *
 * Made to feel hand-made rather than generated:
 *  - conversational narration (tools/uiux/narration.json) with natural pauses and emphasis,
 *  - a handwritten layer: pen notes, hand-drawn circles and arrows that draw themselves,
 *  - a slow camera drift, slightly tilted cards, and a touch of paper grain,
 *  - small sounds (a tap, a whoosh between scenes) and a faint room tone instead of dead silence.
 *
 * Scene lengths come from the real voice clips: run `tools/uiux/make-voice.ps1` then `tools/uiux/make-timing.py`
 * whenever the narration changes. The voice is a placeholder (offline Windows voice); swap the wav files for a better one.
 */

const { fontFamily: HAND } = loadCaveat('normal', { weights: ['500', '700'], subsets: ['latin'] });

const c = theme.colors;
const W = theme.video.width;
const SCENES = UIUX_SCENES;

/** Silence before each clip starts, in frames. */
const LEAD = 9;

const starts = SCENES.reduce<number[]>((acc, s, i) => [...acc, (acc[i] ?? 0) + s.frames], [0]);
export const UIUX_TOTAL_FRAMES = starts[SCENES.length] ?? 0;

// ─── The handwritten layer ──────────────────────────────────────────────────

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeOut = (v: number): number => 1 - Math.pow(1 - clamp01(v), 3);

/** Progress 0→1 of something that starts at `start` and takes `dur` frames; fades out from `exit`. */
const useDraw = (start: number, dur: number, exit?: number): { p: number; o: number } => {
  const f = useCurrentFrame();
  const p = easeOut((f - start) / dur);
  const o = exit === undefined ? 1 : 1 - clamp01((f - exit) / 10);
  return { p, o };
};

/** A line of pen writing. It is "written" left to right and sits a little crooked, like a real note. */
const HandNote: React.FC<{
  x: number;
  y: number;
  text: string;
  at: number;
  tilt?: number;
  size?: number;
  color?: string;
  exit?: number;
}> = ({ x, y, text, at, tilt = -3, size = 50, color = c.text, exit }) => {
  const { p, o } = useDraw(at, 16, exit);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `rotate(${tilt}deg)`,
        transformOrigin: '0 50%',
        fontFamily: HAND,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.05,
        color,
        whiteSpace: 'pre',
        opacity: o,
        clipPath: `inset(-10% ${(1 - p) * 100}% -10% 0)`,
      }}
    >
      {text}
    </div>
  );
};

/** A wobbly hand-drawn loop (a little more than one turn, not quite closed) that draws itself. */
const HandCircle: React.FC<{ cx: number; cy: number; rx: number; ry: number; at: number; seed?: number; color?: string; exit?: number }> = ({
  cx,
  cy,
  rx,
  ry,
  at,
  seed = 1,
  color = c.secondary,
  exit,
}) => {
  const { p, o } = useDraw(at, 22, exit);
  const pts: string[] = [];
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2.18 - Math.PI * 0.55;
    const wob = 1 + 0.045 * Math.sin(t * 3 + seed) + 0.03 * Math.sin(t * 5 + seed * 2) + (i / steps) * 0.07;
    pts.push(`${i === 0 ? 'M' : 'L'} ${(cx + Math.cos(t) * rx * wob).toFixed(1)} ${(cy + Math.sin(t) * ry * wob).toFixed(1)}`);
  }
  return (
    <svg width={W} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: o }}>
      <path d={pts.join(' ')} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
    </svg>
  );
};

/** A loose curved arrow with a two-stroke head, drawn like a pen stroke. */
const HandArrow: React.FC<{ from: [number, number]; to: [number, number]; bend?: number; at: number; color?: string; exit?: number }> = ({
  from,
  to,
  bend = 40,
  at,
  color = c.secondary,
  exit,
}) => {
  const { p, o } = useDraw(at, 18, exit);
  const mx = (from[0] + to[0]) / 2;
  const my = (from[1] + to[1]) / 2;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;
  const ang = Math.atan2(to[1] - cy, to[0] - cx);
  const head = (a: number): string => `M ${to[0]} ${to[1]} L ${(to[0] - Math.cos(ang + a) * 22).toFixed(1)} ${(to[1] - Math.sin(ang + a) * 22).toFixed(1)}`;
  const headP = clamp01((p - 0.75) / 0.25);
  return (
    <svg width={W} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: o }}>
      <path d={`M ${from[0]} ${from[1]} Q ${cx} ${cy} ${to[0]} ${to[1]}`} fill="none" stroke={color} strokeWidth={5.5} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp01(p / 0.8)} />
      {[0.5, -0.5].map((a) => (
        <path key={a} d={head(a)} fill="none" stroke={color} strokeWidth={5.5} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - headP} />
      ))}
    </svg>
  );
};

// ─── Camera drift, grain, sound ─────────────────────────────────────────────

/** Very slow push-in with a tiny sideways float, so no frame is ever perfectly still. */
const Drift: React.FC<{ frames: number; dir?: 1 | -1; children: React.ReactNode }> = ({ frames, dir = 1, children }) => {
  const f = useCurrentFrame();
  const t = f / Math.max(1, frames);
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `scale(${1 + 0.028 * t}) translate(${dir * (-6 + 12 * t)}px, ${-3 + 6 * t}px)`,
        transformOrigin: '50% 46%',
      }}
    >
      {children}
    </div>
  );
};

/** Fixed paper grain (same every frame, so it never flickers). */
const Grain: React.FC = () => (
  <svg width={W} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 0.09, mixBlendMode: 'multiply', pointerEvents: 'none' }}>
    <filter id="uiux-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="11" stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter="url(#uiux-grain)" />
  </svg>
);

const Sfx: React.FC<{ file: 'click' | 'pop' | 'whoosh'; at: number; volume?: number }> = ({ file, at, volume = 0.5 }) => (
  <Sequence from={at}>
    <Audio src={staticFile(`uiux/${file}.wav`)} volume={volume} />
  </Sequence>
);

// ─── A small food-ordering app, drawn with theme colours ────────────────────

const DISHES = [
  { name: 'Pizza', icon: 'pizza' },
  { name: 'Salad', icon: 'salad' },
  { name: 'Burger', icon: 'sandwich' },
  { name: 'Dessert', icon: 'ice-cream-cone' },
];

/** The app on a phone screen. `s.clicked` fades in an "order placed" confirmation. */
const PhoneApp: React.FC<{ s: ScreenState }> = ({ s }) => (
  <div style={{ width: s.width, height: s.height, background: c.background, position: 'relative', fontFamily: theme.fonts.body, color: c.text }}>
    <div style={{ padding: '28px 22px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div style={{ fontSize: 30, fontWeight: 700 }}>Tasty</div>
      <Icon name="search" size={28} color={c.textMuted} />
    </div>
    <div style={{ padding: '18px 22px 0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
      {DISHES.map((d, i) => (
        <div
          key={d.name}
          style={{
            background: c.surface,
            border: `2px solid ${i === 0 ? c.primary : c.border}`,
            borderRadius: 16,
            height: 150,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
          }}
        >
          <Icon name={d.icon} size={44} color={i === 0 ? c.primary : c.textMuted} />
          <div style={{ fontSize: 22, fontWeight: 600 }}>{d.name}</div>
        </div>
      ))}
    </div>
    <div
      style={{
        position: 'absolute',
        left: 22,
        right: 22,
        bottom: 34,
        height: 76,
        borderRadius: 18,
        background: c.primary,
        color: c.onAccent,
        fontSize: 28,
        fontWeight: 700,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      Order now
    </div>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: withAlpha(c.background, 0.94),
        opacity: s.clicked,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 18,
      }}
    >
      <Icon name="circle-check" size={96} color={c.positive} />
      <div style={{ fontSize: 34, fontWeight: 700 }}>Order placed</div>
      <div style={{ fontSize: 22, color: c.textMuted }}>Arriving in 25 min</div>
    </div>
  </div>
);

/** A wide app screen for the before/after: same dishes, different order button. */
const WideScreen: React.FC<{ good: boolean }> = ({ good }) => (
  <div style={{ width: '100%', height: '100%', background: c.background, position: 'relative', fontFamily: theme.fonts.body, color: c.text, padding: '70px 36px 36px', boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
      <div style={{ fontSize: 40, fontWeight: 700 }}>Tasty</div>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <Icon name="search" size={32} color={c.textMuted} />
        <Icon name="user" size={32} color={c.textMuted} />
      </div>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 18 }}>
      {DISHES.map((d, i) => (
        <div
          key={d.name}
          style={{
            background: c.surface,
            border: `2px solid ${i === 0 ? c.primary : c.border}`,
            borderRadius: 18,
            height: 230,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
          }}
        >
          <Icon name={d.icon} size={64} color={i === 0 ? c.primary : c.textMuted} />
          <div style={{ fontSize: 28, fontWeight: 600 }}>{d.name}</div>
        </div>
      ))}
    </div>
    {good ? (
      <div
        style={{
          position: 'absolute',
          left: 36,
          right: 36,
          bottom: 36,
          height: 92,
          borderRadius: 20,
          background: c.primary,
          color: c.onAccent,
          fontSize: 36,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        Order now
      </div>
    ) : (
      <div style={{ position: 'absolute', right: 36, bottom: 30, fontSize: 18, color: c.textMuted, border: `1px solid ${c.border}`, borderRadius: 8, padding: '6px 12px' }}>
        order
      </div>
    )}
  </div>
);

// ─── Scenes ─────────────────────────────────────────────────────────────────

const PHONE_W = 360;
const PHONE_H = deviceHeight('phone', PHONE_W);
const PHONE_TOP = 120;
const PHONE_LEFT = 1290;

const Scene: React.FC<{ index: number; dir?: 1 | -1; children: (exitFrame: number) => React.ReactNode }> = ({ index, dir = 1, children }) => {
  const sc = SCENES[index];
  if (!sc) return null;
  const words = sc.text.split(/\s+/).length;
  const exit = sc.frames - 14;
  return (
    <>
      <Drift frames={sc.frames} dir={dir}>
        {children(exit)}
      </Drift>
      <CaptionBar variant="karaoke" color="secondary" text={sc.text} wordsPerLine={5} framesPerWord={Math.round(sc.clip / words)} startFrame={LEAD} exitFrame={exit} />
      <Sequence from={LEAD}>
        <Audio src={staticFile(`uiux/s${index + 1}.wav`)} />
      </Sequence>
      {index > 0 && <Sfx file="whoosh" at={0} volume={0.1} />}
    </>
  );
};

const Content: React.FC<{ top: number; height: number; children: React.ReactNode }> = ({ top, height, children }) => (
  <div style={{ position: 'absolute', left: 96, top, width: W - 192, height }}>{children}</div>
);

/** A real card is never perfectly square on the table. */
const Tilt: React.FC<{ deg: number; children: React.ReactNode }> = ({ deg, children }) => <div style={{ transform: `rotate(${deg}deg)` }}>{children}</div>;

const scene = (i: number): number => SCENES[i]?.frames ?? 0;

const UiUxVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: c.background, fontFamily: theme.fonts.body }}>
    <ThemeBackdrop fallback={<Background variant="mesh-gradient" intensity="subtle" />} />
    {/* faint room tone under everything, so the silence between words isn't digital silence */}
    <Audio src={staticFile('uiux/roomtone.wav')} volume={0.045} />

    {/* 1 · Hook */}
    <Sequence from={starts[0]} durationInFrames={scene(0)}>
      <Scene index={0}>
        {(exit) => (
          <>
            <Content top={200} height={520}>
              <TitleBlock kicker="Design basics" headline="UI vs UX" subtitle="Two small terms. One big difference." align="center" size="hero" width={W - 192} height={520} startFrame={6} exitFrame={exit} />
            </Content>
            <HandNote x={1330} y={690} text={'(this one is quick, promise)'} at={150} tilt={-4} size={46} color={c.textMuted} exit={exit} />
          </>
        )}
      </Scene>
    </Sequence>

    {/* 2 · What is UI */}
    <Sequence from={starts[1]} durationInFrames={scene(1)}>
      <Scene index={1} dir={-1}>
        {(exit) => (
          <>
            <div style={{ position: 'absolute', left: 140, top: 200, width: 1000, height: 540 }}>
              <Tilt deg={-0.5}>
                <Definition
                  term="UI"
                  pronunciation="you-eye"
                  meaning="User Interface: everything you see and tap on the screen"
                  example="Buttons, colours, text and layout"
                  layout="card"
                  width={1000}
                  height={540}
                  startFrame={12}
                  exitFrame={exit}
                />
              </Tilt>
            </div>
            <div style={{ position: 'absolute', left: PHONE_LEFT, top: PHONE_TOP, transform: 'rotate(0.8deg)' }}>
              <DeviceFrame device="phone" width={PHONE_W} startFrame={30} exitFrame={exit}>
                {(s) => <PhoneApp s={s} />}
              </DeviceFrame>
            </div>
            {/* pen notes, in time with "buttons, colors, text, layout" */}
            <HandNote x={1690} y={738} text="buttons" at={LEAD + 110} tilt={-5} exit={exit} />
            <HandArrow from={[1685, 770]} to={[1580, 775]} bend={26} at={LEAD + 114} exit={exit} />
            <HandNote x={1692} y={262} text="colours" at={LEAD + 134} tilt={4} color={c.primary} exit={exit} />
            <HandArrow from={[1688, 292]} to={[1560, 285]} bend={-24} at={LEAD + 138} color={c.primary} exit={exit} />
            <HandNote x={1700} y={170} text="text" at={LEAD + 158} tilt={-3} exit={exit} />
            <HandArrow from={[1694, 196]} to={[1480, 182]} bend={20} at={LEAD + 162} exit={exit} />
          </>
        )}
      </Scene>
    </Sequence>

    {/* 3 · What is UX */}
    <Sequence from={starts[2]} durationInFrames={scene(2)}>
      <Scene index={2}>
        {(exit) => (
          <>
            <div style={{ position: 'absolute', left: 140, top: 200, width: 1000, height: 540 }}>
              <Tilt deg={0.5}>
                <Definition
                  term="UX"
                  pronunciation="you-ex"
                  meaning="User Experience: how it feels to use, from the first tap to a finished task"
                  example="Fast to find. Easy to finish."
                  layout="card"
                  width={1000}
                  height={540}
                  startFrame={12}
                  exitFrame={exit}
                />
              </Tilt>
            </div>
            <div style={{ position: 'absolute', left: PHONE_LEFT, top: PHONE_TOP, transform: 'rotate(-0.6deg)' }}>
              <DeviceFrame
                device="phone"
                width={PHONE_W}
                startFrame={30}
                exitFrame={exit}
                cursor={{ from: { x: 250, y: 250 }, to: { x: 166, y: PHONE_H - 120 }, moveAt: 165, moveDuration: 35 }}
              >
                {(s) => <PhoneApp s={s} />}
              </DeviceFrame>
            </div>
            <HandNote x={1695} y={730} text="tap!" at={230} tilt={-6} size={58} color={c.secondary} exit={exit} />
            <HandArrow from={[1690, 770]} to={[1590, 772]} bend={22} at={232} color={c.secondary} exit={exit} />
            <Sfx file="click" at={233} volume={0.55} />
            <Sfx file="pop" at={238} volume={0.35} />
          </>
        )}
      </Scene>
    </Sequence>

    {/* 4 · The example */}
    <Sequence from={starts[3]} durationInFrames={scene(3)}>
      <Scene index={3}>
        {(exit) => (
          <Content top={250} height={420}>
            <BigStatement text="One example: ordering food in an app" highlight="ordering food" size="display" emphasis="marker" align="center" width={W - 192} height={420} startFrame={8} exitFrame={exit} />
          </Content>
        )}
      </Scene>
    </Sequence>

    {/* 5 · Poor UX, then the fix */}
    <Sequence from={starts[4]} durationInFrames={scene(4)}>
      <Scene index={4} dir={-1}>
        {(exit) => (
          <>
            <div style={{ position: 'absolute', left: (W - 1100) / 2, top: 130, transform: 'rotate(-0.4deg)' }}>
              <BeforeAfter
                before={<WideScreen good={false} />}
                after={<WideScreen good />}
                beforeLabel="Poor UX"
                afterLabel="Good UX"
                width={1100}
                height={680}
                wipeAt={285}
                wipeFrames={36}
                startFrame={6}
                exitFrame={exit}
              />
            </div>
            {/* "But where's the order button?" */}
            <HandCircle cx={1442} cy={764} rx={58} ry={36} at={LEAD + 100} seed={2} exit={282} />
            <HandNote x={1535} y={600} text={"where's the\nbutton??"} at={LEAD + 112} tilt={-5} size={52} color={c.secondary} exit={282} />
            <HandArrow from={[1560, 700]} to={[1500, 742]} bend={-20} at={LEAD + 124} exit={282} />
            {/* "The fix? One big, obvious button." */}
            <HandNote x={1535} y={640} text={'one big,\nobvious\nbutton!'} at={338} tilt={4} size={54} color={c.primary} exit={exit} />
            <HandArrow from={[1560, 760]} to={[1485, 745]} bend={22} at={346} color={c.primary} exit={exit} />
          </>
        )}
      </Scene>
    </Sequence>

    {/* 6 · Three taps */}
    <Sequence from={starts[5]} durationInFrames={scene(5)}>
      <Scene index={5}>
        {(exit) => (
          <>
            <div style={{ position: 'absolute', left: 210, top: 200, width: 1500, height: 440 }}>
              <ProcessSteps
                steps={[
                  { title: 'Pick a dish', detail: 'Tap 1', icon: 'utensils' },
                  { title: 'Add to cart', detail: 'Tap 2', icon: 'shopping-cart' },
                  { title: 'Pay', detail: 'Tap 3', icon: 'credit-card' },
                ]}
                layout="row"
                width={1500}
                height={440}
                stagger={27}
                startFrame={44}
                exitFrame={exit}
              />
            </div>
            <Content top={690} height={150}>
              <BigStatement text="Just three taps." highlight="three taps" size="h1" emphasis="color" align="center" width={W - 192} height={150} startFrame={125} exitFrame={exit} />
            </Content>
            <HandNote x={1360} y={640} text="= less effort" at={175} tilt={-4} size={52} color={c.primary} exit={exit} />
          </>
        )}
      </Scene>
    </Sequence>

    {/* 7 · Both matter */}
    <Sequence from={starts[6]} durationInFrames={scene(6)}>
      <Scene index={6} dir={-1}>
        {(exit) => (
          <>
            <div style={{ position: 'absolute', left: 250, top: 210 }}>
              <Tilt deg={-1.4}>
                <Card title="UI" icon="palette" variant="accent-top" color="primary" width={620} height={340} startFrame={26} exitFrame={exit}>
                  <div style={{ fontSize: theme.fontSizes.h2, fontWeight: 700, color: c.text }}>How it looks</div>
                </Card>
              </Tilt>
            </div>
            <div style={{ position: 'absolute', left: 1050, top: 210 }}>
              <Tilt deg={1.1}>
                <Card title="UX" icon="route" variant="accent-top" color="secondary" width={620} height={340} startFrame={78} exitFrame={exit}>
                  <div style={{ fontSize: theme.fontSizes.h2, fontWeight: 700, color: c.text }}>How it works</div>
                </Card>
              </Tilt>
            </div>
            <HandNote x={915} y={300} text="+" at={128} tilt={0} size={110} color={c.primary} exit={exit} />
            <Content top={640} height={160}>
              <BigStatement text="Great products need both." highlight="both" size="h1" emphasis="marker" align="center" width={W - 192} height={160} startFrame={132} exitFrame={exit} />
            </Content>
          </>
        )}
      </Scene>
    </Sequence>

    <Grain />
  </AbsoluteFill>
);

export const videoPreviews: PreviewEntry[] = [{ id: 'video-ui-vs-ux', component: UiUxVideo, durationInFrames: UIUX_TOTAL_FRAMES }];
