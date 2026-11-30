import React from 'react';
import { Img } from 'remotion';
import { theme } from '../../theme/theme';
import { DiagramBox, clamp, lerp, useDiagram, withAlpha } from './shared';
import { placeholder, type TimelineProps } from './Timeline';

/**
 * The two full-frame timeline layouts: "camera" (a vertical track the camera glides down, one event at a time)
 * and "filmstrip" (full-bleed chapters, the timeline as a bar at the bottom). Ported from the HTML templates
 * Camera Track and Filmstrip Focus, so both share one set of curves with the ribbon layout.
 */

const c = theme.colors;

const prog = (t: number, start: number, dur: number): number => clamp((t - start) / dur, 0, 1);
const outCubic = (k: number): number => 1 - Math.pow(1 - k, 3);
const inOutCubic = (k: number): number => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const outExpo = (k: number): number => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
const outBack = (k: number): number => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};

const W = 1920;
const H = 1080;
const abs: React.CSSProperties = { position: 'absolute' };

/** Splits text into words that never break, each letter in its own span so it can be staggered. */
const Chars: React.FC<{ text: string; style: (index: number) => React.CSSProperties }> = ({ text, style }) => {
  let n = 0;
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      {words.map((word, wi) => (
        <React.Fragment key={wi}>
          {wi > 0 && ' '}
          <span style={{ whiteSpace: 'nowrap', display: 'inline-block' }}>
            {[...word].map((ch, ci) => {
              const idx = n++;
              return (
                <span key={ci} style={{ display: 'inline-block', ...style(idx) }}>
                  {ch}
                </span>
              );
            })}
          </span>
        </React.Fragment>
      ))}
    </>
  );
};

const srcOf = (item: TimelineProps['items'][number], i: number): string => {
  const m = item.media;
  const src = m && m.kind === 'image' ? m.src : item.image;
  return src && src.trim() ? src : placeholder(i);
};

const font = (): string => theme.fonts.heading;

// ─── Camera track ───────────────────────────────────────────────────────────

export const TimelineCamera: React.FC<TimelineProps> = ({ items, width, height, kicker, heading, pace = 1, ...rest }) => {
  const { frame, fps, exit, start } = useDiagram(rest);
  const n = items.length;
  if (n === 0) return null;
  const k = Math.min(width / W, height / H);
  const t = (frame - start) / fps;

  const GAP = 600;
  const CX = 960;
  const Y = (i: number): number => 540 + i * GAP;
  const S = 2.8 * pace;
  const M = (j: number): number => 1.2 + j * S;
  const R = (j: number): number => M(j) + 0.55;
  const OUT = 1.2 + n * S;

  const top = Y(-1) - 160;
  const bottom = Y(n - 1) + 260;
  const sOv = Math.min(1, 980 / (bottom - top));
  const cOv = (top + bottom) / 2;

  let f = -1;
  for (let j = 0; j < n; j++) f = lerp(f, j, inOutCubic(prog(t, M(j), 0.9)));
  const o = inOutCubic(prog(t, OUT, 1.4));
  const sc = lerp(1, sOv, o);
  const cy = lerp(540 + f * GAP, cOv, o);

  const spineTop = Y(0) - GAP * 0.45;
  const spineBottom = Y(n - 1) + GAP * 0.45;
  const spineH = outCubic(prog(t, 0.5, 1.2)) * (spineBottom - spineTop);
  const fillTo = Math.max(spineTop, lerp(540 + f * GAP, spineBottom, o));

  const active = clamp(Math.round(f), 0, n - 1);
  const hudOn = prog(t, M(0) + 0.3, 0.4) * (1 - o);
  const introOpacity = lerp(clamp(1 - (f + 1) * 0.75, 0, 1), 1, o);
  const pad2 = (v: number): string => String(v).padStart(2, '0');

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <div style={{ ...abs, left: (width - W * k) / 2, top: (height - H * k) / 2, width: W, height: H, transform: `scale(${k})`, transformOrigin: '0 0', overflow: 'hidden' }}>
        <div
          style={{
            ...abs,
            inset: 0,
            background: `radial-gradient(1200px 700px at 50% 50%, ${withAlpha(c.primary, 0.12)}, transparent 70%)`,
          }}
        />
        <div style={{ ...abs, left: 0, top: 0, width: W, height: H, transformOrigin: '960px 0', transform: `translateY(${540 - cy * sc}px) scale(${sc})` }}>
          {/* intro heading */}
          <div style={{ ...abs, left: 0, top: Y(-1), width: W, textAlign: 'center', transform: 'translateY(-50%)', opacity: introOpacity, fontFamily: font() }}>
            {kicker && (
              <div style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: '0.08em', fontSize: 28, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.wide, textTransform: 'uppercase', color: c.secondary }}>
                <span style={{ display: 'inline-block', transform: `translateY(${(1 - outCubic(prog(t, 0.05, 0.6))) * 110}%)` }}>{kicker}</span>
              </div>
            )}
            {heading && (
              <div style={{ marginTop: 16, padding: '0 120px', fontSize: 104, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.tight, lineHeight: 1.05, color: c.text }}>
                <Chars
                  text={heading}
                  style={(j) => {
                    const a = outBack(prog(t, 0.15 + j * 0.025, 0.55));
                    return { transform: `translateY(${(1 - a) * 60}px)`, opacity: prog(t, 0.15 + j * 0.025, 0.2) };
                  }}
                />
              </div>
            )}
          </div>

          {/* spine */}
          <div style={{ ...abs, left: 957, top: spineTop, width: 6, height: spineH, borderRadius: 3, background: c.border, opacity: prog(t, 0.5, 0.3) }} />
          <div
            style={{
              ...abs,
              left: 957,
              top: spineTop,
              width: 6,
              height: Math.max(0, fillTo - spineTop),
              borderRadius: 3,
              background: `linear-gradient(180deg, ${c.secondary}, ${c.primary})`,
              boxShadow: `0 0 24px ${withAlpha(c.primary, 0.5)}`,
            }}
          />

          {items.map((it, i) => {
            const r = R(i);
            const w = clamp(1 - Math.abs(f - i), 0, 1);
            const shown = lerp(0.25 + 0.75 * w, 1, o);
            const imgLeft = i % 2 === 0;
            const dir = imgLeft ? 1 : -1;
            const y = Y(i);

            const pop = prog(t, r - 0.1, 0.45);
            const pr = prog(t, r, 0.9);
            const a = inOutCubic(prog(t, r + 0.1, 0.4));
            const b = inOutCubic(prog(t, r + 0.5, 0.45));
            const near = imgLeft ? '100% 50%' : '0 50%';
            const far = imgLeft ? '0 50%' : '100% 50%';
            const kb = 1.28 - 0.18 * outExpo(prog(t, r + 0.5, 1.2)) - 0.08 * prog(t, r + 0.5, 4);
            const hot = w > 0.6 && o < 0.5;
            const ti = outCubic(prog(t, r + 0.55, 0.6));
            const tx = outCubic(prog(t, r + 0.75, 0.6));

            return (
              <React.Fragment key={i}>
                {/* connector tick */}
                <div
                  style={{
                    ...abs,
                    top: y,
                    left: imgLeft ? CX - 60 : CX,
                    width: 60,
                    height: 4,
                    marginTop: -2,
                    background: c.primary,
                    transformOrigin: imgLeft ? '100% 50%' : '0 50%',
                    transform: `scaleX(${outCubic(prog(t, r, 0.3))})`,
                    opacity: shown,
                  }}
                />
                {/* picture with a colour slab wipe */}
                <div
                  style={{
                    ...abs,
                    top: y,
                    left: imgLeft ? CX - 60 - 760 : CX + 60,
                    width: 760,
                    height: 440,
                    marginTop: -220,
                    borderRadius: 20,
                    overflow: 'hidden',
                    visibility: a > 0 ? 'visible' : 'hidden',
                    boxShadow: hot ? `0 30px 80px ${withAlpha(c.primary, 0.3)}` : theme.shadows.raised,
                  }}
                >
                  <Img
                    src={srcOf(it, i)}
                    style={{
                      ...abs,
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: b > 0 ? 1 : 0,
                      transform: `scale(${kb}) translateX(${dir * -12 * prog(t, r + 0.5, 4)}px)`,
                      filter: `grayscale(${(1 - shown) * 1.1}) brightness(${0.6 + 0.4 * shown})`,
                    }}
                  />
                  <div
                    style={{
                      ...abs,
                      inset: 0,
                      background: i % 2 ? c.secondary : c.primary,
                      transformOrigin: b > 0 ? far : near,
                      transform: `scaleX(${b > 0 ? 1 - b : a})`,
                    }}
                  />
                </div>
                {/* copy */}
                <div
                  style={{
                    ...abs,
                    top: y,
                    left: imgLeft ? CX + 80 : CX - 80 - 760,
                    width: 760,
                    transform: 'translateY(-50%)',
                    textAlign: imgLeft ? 'left' : 'right',
                    opacity: shown,
                    fontFamily: font(),
                  }}
                >
                  <div style={{ fontSize: 132, fontWeight: theme.fontWeights.bold, letterSpacing: '-0.04em', lineHeight: 1.05, fontVariantNumeric: 'tabular-nums', color: c.text }}>
                    <Chars
                      text={it.date}
                      style={(j) => {
                        const kk = outBack(prog(t, r + 0.3 + j * 0.05, 0.5));
                        return { transform: `translateY(${(1 - kk) * 80}px) rotate(${(1 - kk) * dir * 8}deg)`, opacity: prog(t, r + 0.3 + j * 0.05, 0.15) };
                      }}
                    />
                  </div>
                  <div style={{ overflow: 'hidden', paddingBottom: '0.08em' }}>
                    <div style={{ marginTop: 18, fontSize: 54, fontWeight: theme.fontWeights.bold, lineHeight: 1.15, letterSpacing: '-0.01em', color: c.text, transform: `translateY(${(1 - ti) * 110}%)` }}>
                      {it.title}
                    </div>
                  </div>
                  {it.detail && (
                    <div
                      style={{
                        marginTop: 14,
                        fontFamily: theme.fonts.body,
                        fontSize: 30,
                        lineHeight: 1.45,
                        color: c.textMuted,
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        opacity: tx,
                        transform: `translateY(${(1 - tx) * 24}px)`,
                      }}
                    >
                      {it.detail}
                    </div>
                  )}
                </div>
                {/* pulse ring + dot */}
                <div
                  style={{
                    ...abs,
                    left: CX,
                    top: y,
                    width: 44,
                    height: 44,
                    margin: '-22px 0 0 -22px',
                    borderRadius: '50%',
                    border: `4px solid ${c.primary}`,
                    boxSizing: 'border-box',
                    transform: `scale(${1 + pr * 2.2})`,
                    opacity: pr > 0 && pr < 1 ? 0.7 * (1 - pr) : 0,
                  }}
                />
                <div
                  style={{
                    ...abs,
                    left: CX,
                    top: y,
                    width: 44,
                    height: 44,
                    margin: '-22px 0 0 -22px',
                    borderRadius: '50%',
                    background: c.primary,
                    border: `8px solid ${c.background}`,
                    boxShadow: `0 0 0 4px ${c.primary}`,
                    boxSizing: 'border-box',
                    transform: `scale(${pop > 0 ? outBack(pop) : 0})`,
                    opacity: lerp(0.4 + 0.6 * w, 1, o),
                  }}
                />
              </React.Fragment>
            );
          })}
        </div>

        <div style={{ ...abs, left: 80, bottom: 64, fontFamily: font(), fontSize: 26, fontWeight: theme.fontWeights.semibold, color: c.textMuted, fontVariantNumeric: 'tabular-nums', opacity: hudOn }}>
          <b style={{ color: c.text, fontSize: 40 }}>{pad2(active + 1)}</b> / {pad2(n)}
        </div>
        {kicker && (
          <div style={{ ...abs, right: 80, top: 64, fontFamily: font(), fontSize: 22, fontWeight: theme.fontWeights.bold, letterSpacing: '0.14em', textTransform: 'uppercase', color: c.textMuted, opacity: hudOn }}>
            {kicker}
          </div>
        )}
      </div>
    </DiagramBox>
  );
};

// ─── Filmstrip focus ────────────────────────────────────────────────────────

export const TimelineFilmstrip: React.FC<TimelineProps> = ({ items, width, height, kicker, heading, pace = 1, ...rest }) => {
  const { frame, fps, exit, start } = useDiagram(rest);
  const n = items.length;
  if (n === 0) return null;
  const k = Math.min(width / W, height / H);
  const t = (frame - start) / fps;

  const X0 = 120;
  const X1 = 1800;
  const LEN = X1 - X0;
  const BAR_Y = 990;
  const x = (i: number): number => X0 + (LEN * (i + 0.5)) / n;
  const S = 3.4 * pace;
  const T = (i: number): number => 0.8 + i * S;
  const END = T(n);
  const o = inOutCubic(prog(t, END, 0.9));

  let px = X0;
  for (let j = 0; j < n; j++) px = lerp(px, x(j), inOutCubic(prog(t, T(j), 0.9)));
  px = lerp(px, X1, o);

  let cur = -1;
  for (let j = 0; j < n; j++) if (t >= T(j) + 0.3) cur = j;
  let rollY = 0;
  for (let j = 1; j < n; j++) rollY = lerp(rollY, j, inOutCubic(prog(t, T(j) + 0.2, 0.5)));
  const pad2 = (v: number): string => String(v).padStart(2, '0');
  const family = font();

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <div style={{ ...abs, left: (width - W * k) / 2, top: (height - H * k) / 2, width: W, height: H, transform: `scale(${k})`, transformOrigin: '0 0', overflow: 'hidden', background: c.background }}>
        {items.map((it, i) => {
          const rev = inOutCubic(prog(t, T(i), 1.0));
          const kb = prog(t, T(i), S + 1.2);
          const dir = i % 2 ? 1 : -1;
          return (
            <div
              key={i}
              style={{
                ...abs,
                inset: 0,
                overflow: 'hidden',
                zIndex: 1 + i,
                visibility: rev > 0 ? 'visible' : 'hidden',
                clipPath: `circle(${rev * 2300}px at ${x(i)}px ${BAR_Y}px)`,
              }}
            >
              <Img
                src={srcOf(it, i)}
                style={{
                  ...abs,
                  left: '-2%',
                  top: '-2%',
                  width: '104%',
                  height: '104%',
                  objectFit: 'cover',
                  transform: `scale(${1.18 - 0.14 * outCubic(kb)}) translate(${dir * 30 * kb}px, ${-10 * kb}px)`,
                  filter: `brightness(${1 - 0.55 * o}) blur(${o * 6}px)`,
                }}
              />
            </div>
          );
        })}
        <div
          style={{
            ...abs,
            inset: 0,
            zIndex: 50,
            pointerEvents: 'none',
            background: `linear-gradient(90deg, ${withAlpha(c.background, 0.92)} 0%, ${withAlpha(c.background, 0.65)} 38%, transparent 70%), linear-gradient(0deg, ${withAlpha(c.background, 0.95)} 0%, transparent 32%)`,
          }}
        />

        <div style={{ ...abs, inset: 0, zIndex: 60, fontFamily: family }}>
          {/* heading + counter */}
          <div style={{ ...abs, left: 120, top: 72, opacity: 1 - o }}>
            {kicker && (
              <div style={{ overflow: 'hidden', paddingBottom: '0.1em' }}>
                <div style={{ fontSize: 22, fontWeight: theme.fontWeights.bold, letterSpacing: '0.16em', textTransform: 'uppercase', color: c.secondary, transform: `translateY(${(1 - outCubic(prog(t, 0.05, 0.6))) * 110}%)` }}>{kicker}</div>
              </div>
            )}
            {heading && (
              <div style={{ overflow: 'hidden', paddingBottom: '0.1em' }}>
                <div style={{ marginTop: 8, fontSize: 34, fontWeight: theme.fontWeights.bold, color: c.text, transform: `translateY(${(1 - outCubic(prog(t, 0.15, 0.6))) * 110}%)` }}>{heading}</div>
              </div>
            )}
          </div>
          <div style={{ ...abs, right: 120, top: 64, display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 26, fontWeight: theme.fontWeights.semibold, color: c.textMuted, fontVariantNumeric: 'tabular-nums', opacity: prog(t, T(0) + 0.3, 0.4) * (1 - o) }}>
            <span style={{ display: 'inline-block', height: 64, overflow: 'hidden', fontSize: 64, fontWeight: theme.fontWeights.bold, color: c.text, lineHeight: 1 }}>
              <span style={{ display: 'flex', flexDirection: 'column', transform: `translateY(${-rollY * 64}px)` }}>
                {items.map((_, i) => (
                  <span key={i}>{pad2(i + 1)}</span>
                ))}
              </span>
            </span>
            <span>/ {pad2(n)}</span>
          </div>

          {/* copy: hands over from one event to the next */}
          {items.map((it, i) => {
            const inT = T(i) + 0.45;
            const out = i === n - 1 ? inOutCubic(prog(t, END - 0.1, 0.5)) : inOutCubic(prog(t, T(i + 1) - 0.05, 0.45));
            const ti = outCubic(prog(t, inT + 0.35, 0.6));
            const tx = outCubic(prog(t, inT + 0.55, 0.6));
            return (
              <div
                key={i}
                style={{
                  ...abs,
                  left: 120,
                  bottom: 210,
                  width: 960,
                  visibility: t >= inT && out < 1 ? 'visible' : 'hidden',
                  opacity: 1 - out,
                  transform: `translateY(${-50 * out}px)`,
                }}
              >
                <div style={{ width: 96, height: 8, borderRadius: 4, background: c.secondary, marginBottom: 28, transformOrigin: '0 50%', transform: `scaleX(${outExpo(prog(t, inT, 0.6))})` }} />
                <div style={{ overflow: 'hidden', paddingBottom: '0.1em' }}>
                  <div style={{ fontSize: 200, fontWeight: theme.fontWeights.bold, letterSpacing: '-0.05em', lineHeight: 0.95, fontVariantNumeric: 'tabular-nums', color: c.text }}>
                    <Chars text={it.date} style={(j) => ({ transform: `translateY(${(1 - outCubic(prog(t, inT + 0.1 + j * 0.06, 0.6))) * 105}%)` })} />
                  </div>
                </div>
                <div style={{ overflow: 'hidden', paddingBottom: '0.1em' }}>
                  <div style={{ marginTop: 12, fontSize: 64, fontWeight: theme.fontWeights.bold, letterSpacing: '-0.02em', lineHeight: 1.1, color: c.text, transform: `translateY(${(1 - ti) * 110}%)` }}>{it.title}</div>
                </div>
                {it.detail && (
                  <div
                    style={{
                      marginTop: 16,
                      maxWidth: 820,
                      fontFamily: theme.fonts.body,
                      fontSize: 32,
                      lineHeight: 1.45,
                      color: c.textMuted,
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      opacity: tx,
                      transform: `translateY(${(1 - tx) * 24}px)`,
                    }}
                  >
                    {it.detail}
                  </div>
                )}
              </div>
            );
          })}

          {/* the bar */}
          <div style={{ ...abs, top: BAR_Y, left: X0, height: 6, marginTop: -3, borderRadius: 3, width: outCubic(prog(t, 0.1, 0.8)) * LEN, background: withAlpha(c.text, 0.25) }} />
          <div style={{ ...abs, top: BAR_Y, left: X0, height: 6, marginTop: -3, borderRadius: 3, width: px - X0, background: c.text }} />
          {items.map((it, i) => {
            const on = prog(t, 0.3 + i * 0.08, 0.4);
            const act = inOutCubic(prog(t, T(i) + 0.2, 0.3)) * (1 - inOutCubic(prog(t, (i === n - 1 ? END + 1 : T(i + 1) + 0.3) - 0.3, 0.3)));
            return (
              <React.Fragment key={i}>
                <div
                  style={{
                    ...abs,
                    left: x(i),
                    top: BAR_Y,
                    width: 18,
                    height: 18,
                    margin: '-9px 0 0 -9px',
                    boxSizing: 'border-box',
                    borderRadius: '50%',
                    background: c.background,
                    border: `4px solid ${i <= cur ? c.text : withAlpha(c.text, 0.6)}`,
                    transform: `scale(${outBack(on) * (1 + 0.4 * act)})`,
                  }}
                />
                <div
                  style={{
                    ...abs,
                    left: x(i),
                    top: 940,
                    whiteSpace: 'nowrap',
                    fontSize: 24,
                    fontWeight: theme.fontWeights.bold,
                    fontVariantNumeric: 'tabular-nums',
                    color: act > 0.5 ? c.text : c.textMuted,
                    opacity: on * (0.55 + 0.45 * act) * (1 - o * 0.5),
                    transform: `translate(-50%, ${(1 - on) * 12 - act * 8}px) scale(${1 + act * 0.25})`,
                  }}
                >
                  {it.date}
                </div>
              </React.Fragment>
            );
          })}
          <div
            style={{
              ...abs,
              left: px,
              top: BAR_Y,
              width: 30,
              height: 30,
              margin: '-15px 0 0 -15px',
              boxSizing: 'border-box',
              borderRadius: '50%',
              background: c.primary,
              border: `5px solid ${c.text}`,
              boxShadow: `0 0 0 10px ${withAlpha(c.primary, 0.35)}`,
              transform: `scale(${outBack(prog(t, T(0), 0.5))})`,
            }}
          />

          {/* end card */}
          <div style={{ ...abs, inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 160px', visibility: o > 0 ? 'visible' : 'hidden' }}>
            {kicker && (
              <div style={{ overflow: 'hidden', paddingBottom: '0.1em' }}>
                <div style={{ fontSize: 30, fontWeight: theme.fontWeights.bold, letterSpacing: '0.18em', textTransform: 'uppercase', color: c.secondary, transform: `translateY(${(1 - outCubic(prog(t, END + 0.2, 0.6))) * 110}%)` }}>{kicker}</div>
              </div>
            )}
            {heading && (
              <div style={{ marginTop: 20, fontSize: 112, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.tight, lineHeight: 1.05, color: c.text }}>
                <Chars
                  text={heading}
                  style={(j) => {
                    const a = outBack(prog(t, END + 0.3 + j * 0.02, 0.55));
                    return { transform: `translateY(${(1 - a) * 50}px) scale(${0.9 + 0.1 * a})`, opacity: prog(t, END + 0.3 + j * 0.02, 0.2) };
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </DiagramBox>
  );
};

// ─── Vertical list ──────────────────────────────────────────────────────────

/** Dates on the left, a line with dots down the middle, title and detail on the right. Fits any box size. */
export const TimelineVertical: React.FC<TimelineProps> = ({ items, width, height, kicker, heading, stagger = 14, autoFocus = true, focusFrames = 45, ...rest }) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  const n = items.length;
  if (n === 0) return null;
  const t = (frame - start) / fps;
  const STAG = stagger / fps;
  const FOCUS = focusFrames / fps;
  const at = (i: number): number => 0.6 + i * STAG;
  const BUILD_END = at(n - 1) + 1.0;
  const H0 = BUILD_END + 0.4;

  const hasHead = Boolean(kicker || heading);
  const headH = hasHead ? 150 : 0;
  const rowH = Math.min(150, (height - headH) / n);
  const top0 = headH + (height - headH - rowH * n) / 2;
  const yOf = (i: number): number => top0 + rowH * (i + 0.5);
  const dateW = Math.min(300, width * 0.2);
  const lineX = dateW + 56;
  const textX = lineX + 56;
  const narrated = rest.active !== undefined || (rest.activeAt !== undefined && rest.activeAt.length > 0);
  const ease = (k: number): number => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const winAt = (i: number): number => ease(prog(t, H0 + i * FOCUS, 0.4)) * (1 - ease(prog(t, H0 + i * FOCUS + FOCUS - 0.2, 0.4)));
  const w = items.map((_, i) => (narrated ? act.weight(i) : autoFocus ? winAt(i) : 0));
  const any = narrated ? act.any : Math.min(1, w.reduce((a, b) => a + b, 0));
  const lineLen = (yOf(n - 1) - yOf(0)) * outCubic(prog(t, 0.4, at(n - 1) - 0.4 + 0.5));
  const family = font();

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      {hasHead && (
        <div style={{ ...abs, left: 0, top: 0, fontFamily: family }}>
          {kicker && (
            <div style={{ overflow: 'hidden', paddingBottom: 4 }}>
              <div style={{ fontSize: 24, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.wide, textTransform: 'uppercase', color: c.secondary, transform: `translateY(${(1 - outCubic(prog(t, 0.05, 0.6))) * 110}%)` }}>{kicker}</div>
            </div>
          )}
          {heading && (
            <div style={{ overflow: 'hidden', paddingBottom: 6 }}>
              <div style={{ fontSize: 56, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.tight, lineHeight: 1.1, color: c.text, transform: `translateY(${(1 - outCubic(prog(t, 0.15, 0.7))) * 110}%)` }}>{heading}</div>
            </div>
          )}
        </div>
      )}
      <div style={{ ...abs, left: lineX - 3, top: yOf(0), width: 6, height: lineLen, borderRadius: 3, background: c.border }} />
      {items.map((it, i) => {
        const s0 = at(i);
        const dim = 1 - 0.6 * clamp(any - w[i], 0, 1);
        const pop = prog(t, s0, 0.45);
        const dateP = outCubic(prog(t, s0 + 0.1, 0.5));
        const textP = outCubic(prog(t, s0 + 0.2, 0.5));
        const detailP = outCubic(prog(t, s0 + 0.33, 0.5));
        const y = yOf(i);
        return (
          <React.Fragment key={i}>
            <div
              style={{
                ...abs,
                left: 0,
                top: y,
                width: dateW,
                textAlign: 'right',
                fontFamily: family,
                fontSize: 40,
                fontWeight: theme.fontWeights.bold,
                fontVariantNumeric: 'tabular-nums',
                color: lerp(0, 1, w[i]) > 0.5 ? c.text : c.textMuted,
                opacity: dateP * dim,
                transform: `translate(${(1 - dateP) * -24}px, -50%)`,
              }}
            >
              {it.date}
            </div>
            <div
              style={{
                ...abs,
                left: lineX,
                top: y,
                width: 34,
                height: 34,
                margin: '-17px 0 0 -17px',
                boxSizing: 'border-box',
                borderRadius: '50%',
                border: `6px solid ${c.primary}`,
                background: w[i] > 0.5 || t > H0 + n * FOCUS ? c.primary : c.surface,
                boxShadow: `0 0 ${34 * w[i]}px ${withAlpha(c.primary, 0.8 * w[i])}`,
                transform: `scale(${pop > 0 ? outBack(pop) * (1 + 0.35 * w[i]) : 0})`,
              }}
            />
            <div style={{ ...abs, left: textX, top: y, width: width - textX, transform: 'translateY(-50%)', opacity: dim }}>
              <div style={{ fontFamily: family, fontSize: 32, fontWeight: theme.fontWeights.bold, lineHeight: 1.2, color: c.text, opacity: textP, transform: `translateX(${(1 - textP) * 32}px)` }}>{it.title}</div>
              {it.detail && (
                <div style={{ marginTop: 6, fontFamily: theme.fonts.body, fontSize: 24, lineHeight: 1.35, color: c.textMuted, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', opacity: detailP, transform: `translateX(${(1 - detailP) * 32}px)` }}>{it.detail}</div>
              )}
            </div>
          </React.Fragment>
        );
      })}
    </DiagramBox>
  );
};
