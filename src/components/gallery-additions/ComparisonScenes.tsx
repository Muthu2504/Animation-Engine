/**
 * Comparison — native Remotion component (rebuilt from the HTML set in html-templates/variations/comparison-motion).
 * Everything is a pure function of useCurrentFrame(), so Studio playback, scrubbing and rendering all match.
 *
 * Content: sides = [left name, right name]; rows = [{ left, right, icon? }]. The right side is the better one:
 * it carries the theme accent (with glow); the left side is neutral and recedes. ✕ is red, ✓ is green.
 * Variants (see MOTION-LEDGER.md): split · columns · balance · flip · versus.
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { Icon } from '../shared/Icon';

export const COMPARISON_SCENE_VARIANTS = ['split', 'columns', 'balance', 'flip', 'versus'] as const;
export type ComparisonVariant = (typeof COMPARISON_SCENE_VARIANTS)[number];
type Pace = 'relaxed' | 'normal' | 'snappy';
export interface ComparisonRow { left: string; right: string; icon?: string }
export interface ComparisonSceneProps {
  variant: ComparisonVariant;
  sides: [string, string];
  rows: ComparisonRow[];
  kicker?: string;
  heading?: string;
  pace?: Pace;
  startFrame?: number;
}

// ── timing (same clock as the HTML set) ──
const PACES: Record<Pace, { stagger: number; hold: number }> = { relaxed: { stagger: 1.6, hold: 1.5 }, normal: { stagger: 1, hold: 1 }, snappy: { stagger: 0.6, hold: 0.7 } };
const beat = (p: Pace): number => 0.9 * PACES[p].stagger + 1.6 * PACES[p].hold;
const T0 = 0.7;
const SHIFT: Record<ComparisonVariant, number> = { split: 0.9, columns: 0.4, balance: 0.6, flip: 0.5, versus: 1.2 };
export const comparisonSceneDuration = (n: number, pace: Pace = 'normal', fps = 30): number => Math.round((T0 + Math.max(1, n) * beat(pace) + 2.2 + 1.2) * fps);

// ── curves ──
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const win = (t: number, a: number, d: number): number => clamp((t - a) / Math.max(0.001, d));
const expoOut = (k: number): number => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
const inOut = (k: number): number => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const backOut = (k: number, s = 1.7): number => { const c3 = s + 1; return 1 + c3 * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

type Reveal = 'wipe' | 'mask' | 'drop' | 'blur' | 'scale';
/** Text entrance for one line: k = 0 → 1. */
const reveal = (kind: Reveal, k: number): React.CSSProperties => {
  switch (kind) {
    case 'wipe': return { clipPath: `inset(-30% ${((1 - k) * 100).toFixed(1)}% -30% -2%)`, transform: `translateX(${((1 - k) * -16).toFixed(1)}px)` };
    case 'mask': return { transform: `translateY(${((1 - k) * 110).toFixed(1)}%)` };
    case 'drop': return { opacity: clamp(k * 3), transform: `translateY(${((1 - k) * -38).toFixed(1)}px) rotate(${((1 - k) * -5).toFixed(2)}deg)` };
    case 'scale': return { opacity: clamp(k * 2), transform: `scale(${(1.35 - 0.35 * k).toFixed(4)})`, filter: k < 0.97 ? `blur(${((1 - k) * 5).toFixed(1)}px)` : undefined };
    default: return { opacity: k, transform: `translateY(${((1 - k) * 22).toFixed(1)}px)`, filter: k < 0.97 ? `blur(${((1 - k) * 9).toFixed(1)}px)` : undefined };
  }
};
const pop = (t: number, a: number, s = 2.4): React.CSSProperties => { const k = win(t, a, 0.45); return { opacity: clamp(k * 3), transform: `scale(${backOut(k, s).toFixed(3)})` }; };

const abs = (x: number, y: number, w?: number, h?: number): React.CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h });

export const ComparisonScene: React.FC<ComparisonSceneProps> = ({ variant, sides, rows: allRows, kicker, heading, pace = 'normal', startFrame = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = Math.max(0, frame - startFrame) / fps;
  const rows = allRows.slice(0, 5);
  const n = rows.length;
  const B = beat(pace);
  const S = rows.map((_, i) => T0 + i * B + SHIFT[variant]);
  const active = S.reduce((k, s, i) => (t >= s ? i : k), -1);

  const c = theme.colors;
  const WIN = c.primary;
  const GLASS = `color-mix(in srgb, ${c.surface} 78%, transparent)`;
  const mix = (a: string, p: number, b = 'transparent'): string => `color-mix(in srgb, ${a} ${p}%, ${b})`;
  const pill = (side: 'l' | 'r'): React.CSSProperties => side === 'l'
    ? { color: c.textMuted, background: GLASS, boxShadow: `inset 0 0 0 1.5px ${c.border}` }
    : { color: c.text, background: c.surface, boxShadow: `0 14px 34px ${mix(WIN, 16)}, inset 0 0 0 2px ${mix(WIN, 35)}` };
  const tag = (side: 'l' | 'r'): React.CSSProperties => ({
    padding: '10px 26px', borderRadius: 999, fontSize: 24, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase', whiteSpace: 'nowrap',
    ...(side === 'l' ? { color: c.textMuted, background: mix(c.text, 6) } : { color: c.onAccent, background: WIN, boxShadow: `0 10px 30px ${mix(WIN, 40)}` }),
  });
  const line: React.CSSProperties = { fontSize: 34, fontWeight: 700, letterSpacing: '-.01em', whiteSpace: 'nowrap', overflow: 'hidden', fontFamily: theme.fonts.body };
  const mark = (ok: boolean, size = 50): React.CSSProperties => ({ width: size, height: size, borderRadius: '50%', display: 'grid', placeItems: 'center', background: ok ? c.positive : c.negative, boxShadow: `0 6px 18px ${mix(ok ? c.positive : c.negative, 38)}` });

  const headK = expoOut(win(t, 0.07, 0.6));
  const head = (kicker || heading) ? (
    <div style={{ ...abs(96, 64), opacity: headK, transform: `translateY(${(1 - headK) * 14}px)` }}>
      <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', color: c.secondary, marginBottom: 6 }}>{kicker}</div>
      <div style={{ fontFamily: theme.fonts.heading, fontSize: 56, fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.1, color: c.text }}>{heading}</div>
    </div>
  ) : null;

  // ── 1 · Split wipe ──
  if (variant === 'split') {
    const base = Math.max(340, 610 - (n * 124) / 2);
    const nudge = active >= 0 ? Math.sin(win(t, S[active], 0.5) * Math.PI) * 26 : 0;
    const x = lerp(1900, 960, backOut(win(t, 0.2, 1.0), 1.2)) + nudge;
    const fade = 'linear-gradient(transparent, #000 90px, #000 calc(100% - 90px), transparent)';
    return (
      <div style={{ position: 'absolute', inset: 0, fontFamily: theme.fonts.body }}>
        {head}
        <div style={{ ...abs(0, 210, 1920, 870), background: `linear-gradient(180deg, ${mix(c.text, 3)}, transparent)`, WebkitMaskImage: fade, maskImage: fade }} />
        <div style={{ ...abs(0, 210, 1920, 870), background: `radial-gradient(120% 90% at 80% 40%, ${mix(WIN, 16, c.background)}, ${mix(WIN, 5, c.background)} 70%)`, clipPath: `inset(0 0 0 ${x.toFixed(1)}px)`, WebkitMaskImage: fade, maskImage: fade }} />
        <div style={{ ...abs(180, base - 100), ...tag('l'), background: GLASS, boxShadow: `inset 0 0 0 1.5px ${c.border}` }}>{sides[0]}</div>
        <div style={{ ...abs(1080, base - 100), ...tag('r'), clipPath: `inset(0 0 0 ${Math.max(0, x - 1080)}px)` }}>{sides[1]}</div>
        {rows.map((r, i) => {
          const y = base + i * 124;
          const d = t < S[i] - 0.15 ? 0 : active > i ? 0.6 : 1;
          return (
            <React.Fragment key={i}>
              <div style={{ ...abs(160, y - 22, 700, 92), borderRadius: 46, padding: '0 28px', lineHeight: '92px', ...line, ...pill('l'), opacity: d }}><div style={reveal('wipe', expoOut(win(t, S[i], 0.7)))}>{r.left}</div></div>
              <div style={{ ...abs(1060, y - 22, 700, 92), borderRadius: 46, padding: '0 28px', lineHeight: '92px', ...line, ...pill('r'), opacity: d }}><div style={reveal('wipe', expoOut(win(t, S[i] + 0.25, 0.7)))}>{r.right}</div></div>
              <div style={{ ...abs(928, y - 10, 64, 64), borderRadius: '50%', display: 'grid', placeItems: 'center', background: WIN, boxShadow: `0 0 0 8px ${mix(WIN, 16)}, 0 10px 24px ${mix(WIN, 35)}`, zIndex: 6, ...pop(t, S[i] - 0.1, 1.8) }}>
                <Icon name={r.icon ?? 'circle'} size={34} color={c.onAccent} />
              </div>
            </React.Fragment>
          );
        })}
        <div style={{ ...abs(x - 1.5, 210, 3, 870), background: `linear-gradient(transparent, ${WIN} 20%, ${WIN} 80%, transparent)`, boxShadow: `0 0 24px ${WIN}`, zIndex: 5 }} />
        <div style={{ ...abs(x - 46, base + n * 124 + 4, 92, 56), borderRadius: 28, display: 'grid', placeItems: 'center', background: GLASS, boxShadow: `${theme.shadows.raised}, inset 0 0 0 1.5px ${mix(WIN, 50)}`, zIndex: 7 }}>
          <Icon name="chevrons-left-right" size={30} color={WIN} />
        </div>
      </div>
    );
  }

  // ── 2 · Verdict columns ──
  if (variant === 'columns') {
    const RH = Math.min(124, 620 / Math.max(1, n));
    const CT = Math.max(230, 610 - (n * RH + 150) / 2), Y0 = CT + 140;
    const cardK = (j: number): React.CSSProperties => { const k = expoOut(win(t, 0.1 + j * 0.12, 0.7)); return { opacity: k, transform: `translateY(${((1 - k) * 40).toFixed(1)}px)` }; };
    const by = active >= 0 ? lerp(Y0 + Math.max(0, active - 1) * RH, Y0 + active * RH, backOut(win(t, S[active] - 0.1, 0.5), 1.4)) : Y0;
    return (
      <div style={{ position: 'absolute', inset: 0, fontFamily: theme.fonts.body }}>
        {head}
        <div style={{ ...abs(150, CT, 780, n * RH + 150), borderRadius: 36, background: GLASS, boxShadow: `${theme.shadows.card}, inset 0 0 0 1.5px ${c.border}`, ...cardK(0) }}>
          <div style={{ ...abs(40, 34), ...tag('l') }}>{sides[0]}</div>
        </div>
        <div style={{ ...abs(990, CT, 780, n * RH + 150), borderRadius: 36, background: `linear-gradient(160deg, ${mix(WIN, 12, c.surface)}, ${c.surface} 60%)`, boxShadow: `0 30px 70px ${mix(WIN, 20)}, inset 0 0 0 2px ${mix(WIN, 40)}`, ...cardK(1) }}>
          <div style={{ ...abs(40, 34), ...tag('r') }}>{sides[1]}</div>
        </div>
        <div style={{ ...abs(1006, by - 36, 748, 108), borderRadius: 30, background: mix(WIN, 10), boxShadow: `inset 0 0 0 2px ${mix(WIN, 45)}`, opacity: active >= 0 ? 1 : 0 }} />
        {rows.map((r, i) => {
          const y = Y0 + i * RH;
          const q = win(t, S[i] + 0.9, 0.6);
          return (
            <React.Fragment key={i}>
              <div style={{ ...abs(180, y - 24, 600, 84), lineHeight: '84px', padding: '0 22px', ...line, fontSize: 32, color: c.textMuted }}><div style={reveal('mask', expoOut(win(t, S[i], 0.7)))}>{r.left}</div></div>
              <div style={{ ...abs(1020, y - 24, 600, 84), lineHeight: '84px', padding: '0 22px', ...line, fontSize: 32, color: c.text }}><div style={reveal('mask', expoOut(win(t, S[i] + 0.3, 0.7)))}>{r.right}</div></div>
              <div style={{ ...abs(850, y - 8), ...mark(false), ...pop(t, S[i] + 0.55) }}><Icon name="x" size={28} color="#fff" /></div>
              <div style={{ ...abs(1690, y - 8), ...mark(true), ...pop(t, S[i] + 0.85) }}><Icon name="check" size={28} color="#fff" /></div>
              <div style={{ ...abs(1684, y - 14, 62, 62), borderRadius: '50%', border: `3px solid ${c.positive}`, opacity: q > 0 && q < 1 ? 1 - q : 0, transform: `scale(${(0.4 + 2.2 * expoOut(q)).toFixed(3)})` }} />
            </React.Fragment>
          );
        })}
      </div>
    );
  }

  // ── 3 · Balance ──
  if (variant === 'balance') {
    const CX = 960, CY = 470, ARM = 560;
    const land = (i: number): number => S[i] + 0.55;
    let deg = 0;
    S.forEach((_, i) => { if (t >= land(i)) { const q = t - land(i); deg += 2.6 * (1 - Math.exp(-6 * q) * Math.cos(q * 16)); } });
    const a = (clamp(deg, -14, 14) * Math.PI) / 180;
    const intro = expoOut(win(t, 0.1, 0.8));
    const ends = [-1, 1].map((s) => ({ x: CX + s * ARM * Math.cos(a), y: CY + s * ARM * Math.sin(a) }));
    return (
      <div style={{ position: 'absolute', inset: 0, fontFamily: theme.fonts.body }}>
        {head}
        <div style={{ ...abs(948, CY, 24, 420), borderRadius: 12, background: `linear-gradient(${c.text}, ${mix(c.text, 50)})`, opacity: intro }} />
        <div style={{ ...abs(860, CY + 412, 200, 12), borderRadius: 6, background: mix(c.text, 45), opacity: intro }} />
        <div style={{ ...abs(CX - ARM, CY - 6, ARM * 2, 12), borderRadius: 6, transformOrigin: `${ARM}px 6px`, transform: `rotate(${a}rad) scaleX(${intro})`, background: `linear-gradient(90deg, ${mix(c.text, 55)}, ${c.text} 50%, ${WIN})`, boxShadow: '0 8px 24px rgba(15,23,42,.15)' }} />
        <div style={{ ...abs(CX - 22, CY - 22, 44, 44), borderRadius: '50%', background: c.surface, boxShadow: `inset 0 0 0 6px ${WIN}, 0 0 30px ${mix(WIN, 55)}`, opacity: intro }} />
        {ends.map((e, j) => (
          <React.Fragment key={j}>
            <div style={{ ...abs(e.x - 1, e.y, 2, 300), background: mix(c.text, 30), opacity: intro }} />
            <div style={{ ...abs(e.x - 230, e.y + 300, 460, 22), borderRadius: '0 0 230px 230px', background: j ? WIN : mix(c.text, 30), boxShadow: j ? `0 10px 30px ${mix(WIN, 40)}` : undefined, opacity: intro }} />
            <div style={{ ...abs(e.x, e.y + 340), transform: 'translateX(-50%)', ...tag(j ? 'r' : 'l'), opacity: intro }}>{sides[j]}</div>
          </React.Fragment>
        ))}
        {rows.flatMap((r, i) => [0, 1].map((j) => {
          const e = ends[j], slotY = e.y + 238 - i * 64;
          const fall = clamp((t - (S[i] + j * 0.12)) / 0.43);
          const bounce = fall >= 1 ? Math.abs(Math.sin((t - land(i)) * 14)) * 10 * Math.exp(-5 * (t - land(i))) : 0;
          return (
            <div key={`${i}-${j}`} style={{ ...abs(e.x - 210, lerp(150, slotY, fall * fall) - bounce, 420, 58), borderRadius: 29, lineHeight: '58px', textAlign: 'center', ...line, fontSize: 24, ...pill(j ? 'r' : 'l'), opacity: fall > 0 ? 1 : 0 }}>
              <div style={reveal('drop', backOut(win(t, land(i) - 0.1, 0.7), 2.2))}>{j ? r.right : r.left}</div>
            </div>
          );
        }))}
      </div>
    );
  }

  // ── 4 · Flip cards ──
  if (variant === 'flip') {
    const cols = n > 3 ? Math.ceil(n / 2) : n, CW = cols === 2 ? 560 : 440, CH = 300, G = 32;
    const x0 = 960 - (cols * CW + (cols - 1) * G) / 2, y0 = n > 3 ? 300 : 420;
    const face: React.CSSProperties = { position: 'absolute', inset: 0, borderRadius: 32, padding: 34, display: 'flex', flexDirection: 'column', gap: 14, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
    return (
      <div style={{ position: 'absolute', inset: 0, fontFamily: theme.fonts.body }}>
        {head}
        <div style={{ ...abs(0, 222, 1920), display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18 }}>
          <span style={{ ...tag('l'), fontSize: 22 }}>{sides[0]}</span><Icon name="arrow-right" size={28} color={WIN} /><span style={{ ...tag('r'), fontSize: 22 }}>{sides[1]}</span>
        </div>
        {rows.map((r, i) => {
          const q = inOut(win(t, S[i], 0.7)), lift = Math.sin(Math.PI * q);
          const k = expoOut(win(t, 0.15 + i * 0.07, 0.6));
          return (
            <div key={i} style={{ ...abs(x0 + (i % cols) * (CW + G), y0 + Math.floor(i / cols) * (CH + G), CW, CH), transformStyle: 'preserve-3d', opacity: k, transform: `perspective(1400px) rotateY(${(q * 180).toFixed(2)}deg) scale(${(1 + 0.08 * lift).toFixed(4)}) translateZ(${(lift * 40).toFixed(1)}px)` }}>
              <div style={{ ...face, background: GLASS, boxShadow: `${theme.shadows.card}, inset 0 0 0 1.5px ${c.border}` }}>
                <div style={mark(false, 56)}><Icon name="x" size={30} color="#fff" /></div>
                <div style={{ marginTop: 'auto', fontSize: 38, fontWeight: 800, lineHeight: 1.12, color: c.textMuted }}>{r.left}</div>
              </div>
              <div style={{ ...face, transform: 'rotateY(180deg)', background: `linear-gradient(150deg, ${WIN}, ${mix(WIN, 70, c.ink)})`, boxShadow: `0 30px 60px ${mix(WIN, 35)}` }}>
                <div style={{ ...mark(true, 56), boxShadow: '0 0 0 4px rgba(255,255,255,.35)' }}><Icon name="check" size={30} color="#fff" /></div>
                <div style={{ fontSize: 22, fontWeight: 600, color: mix(c.onAccent, 72), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Was: {r.left}</div>
                <div style={{ marginTop: 'auto', fontSize: 38, fontWeight: 800, lineHeight: 1.12, color: c.onAccent, ...reveal('blur', expoOut(win(t, S[i] + 0.4, 0.7))) }}>{r.right}</div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // ── 5 · Versus ──
  const HIT = 0.75;
  const run = win(t, 0.15, HIT - 0.15), charge = run * run;
  const rec = t > HIT ? Math.exp(-5 * (t - HIT)) * Math.sin((t - HIT) * 14) * 30 + 34 * expoOut(win(t, HIT, 0.5)) : 0;
  const h = win(t, HIT, 0.5);
  const tile: React.CSSProperties = { position: 'absolute', top: 260, width: 700, height: 190, borderRadius: 36, display: 'grid', placeItems: 'center', fontSize: 56, fontWeight: 900, letterSpacing: '-.02em', fontFamily: theme.fonts.heading, zIndex: 2 };
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: theme.fonts.body }}>
      {head}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 33%, ${mix(WIN, 35)}, transparent 22%)`, opacity: h > 0 && h < 1 ? 1 - h : 0 }} />
      <div style={{ ...abs(880, 275, 160, 160), borderRadius: '50%', border: `3px solid ${WIN}`, opacity: h > 0 && h < 1 ? 1 - h : 0, transform: `scale(${(0.2 + 4 * expoOut(h)).toFixed(3)})` }} />
      <div style={{ ...tile, left: 240, color: c.textMuted, background: GLASS, boxShadow: `${theme.shadows.card}, inset 0 0 0 1.5px ${c.border}`, transform: `translateX(${(lerp(-1000, 0, charge) - rec).toFixed(1)}px)` }}>{sides[0]}</div>
      <div style={{ ...tile, left: 980, color: c.onAccent, background: `linear-gradient(135deg, ${WIN}, ${mix(WIN, 65, c.ink)})`, boxShadow: `0 30px 70px ${mix(WIN, 40)}`, transform: `translateX(${(lerp(1000, 0, charge) + rec).toFixed(1)}px)` }}>{sides[1]}</div>
      <div style={{ ...abs(912, 307, 96, 96), borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 30, fontWeight: 900, color: WIN, background: c.surface, boxShadow: `0 0 0 10px ${c.background}, 0 0 40px ${mix(WIN, 45)}`, zIndex: 3, ...pop(t, HIT, 2.8) }}>VS</div>
      {rows.map((r, i) => {
        const y = 510 + i * 104;
        return (
          <React.Fragment key={i}>
            <div style={{ ...abs(300, y - 14, 640, 84), opacity: t < S[i] - 0.1 ? 0 : 1, borderRadius: 42, padding: '0 28px', lineHeight: '84px', textAlign: 'right', ...line, fontSize: 32, ...pill('l') }}><div style={reveal('scale', expoOut(win(t, S[i], 0.7)))}>{r.left}</div></div>
            <div style={{ ...abs(980, y - 14, 640, 84), opacity: t < S[i] + 0.2 ? 0 : 1, borderRadius: 42, padding: '0 28px', lineHeight: '84px', ...line, fontSize: 32, ...pill('r') }}><div style={reveal('scale', expoOut(win(t, S[i] + 0.3, 0.7)))}>{r.right}</div></div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default ComparisonScene;
