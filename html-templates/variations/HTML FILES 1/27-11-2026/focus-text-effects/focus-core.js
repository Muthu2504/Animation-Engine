/* Focus Text — shared runtime for the 16 blur-focus text effects.
 *
 * Motion language (docs/text-motion-reference.md): text never slides in, it comes INTO FOCUS. Blur, opacity and a
 * small scale/offset settle together on an expo-out curve; exits go back to blur on a sine-in curve; every hold
 * breathes (slow push or drift) so the frame is never frozen.
 *
 * Every effect follows one arc:  HOOK (the first beat lands fast)  →  BUILD (stagger)  →  PAUSE (1.2–1.8 s hold that
 * breathes)  →  EXIT (the effect's own way out).
 *
 * Each variant page calls  FocusText.mount(id).  A variant's build() makes the DOM once and returns update(seconds):
 * a pure function of time, so the playhead can be scrubbed, looped or rendered frame by frame.
 * Colours come from the active theme (themes.css), so the four themes restyle every effect.
 */
(function () {
  'use strict';

  const W = 1920, H = 1080, F = 60;
  const STORAGE_KEY = 'focus-text-data-v1';
  const THEME_KEY = 'timeline-motion-theme-v1';          // shared with the other sets, so a theme choice carries over
  const LEAD = 0.35, TAIL = 0.55;                         // empty frame before and after the effect
  const PACES = { relaxed: 0.8, normal: 1, snappy: 1.25 };

  // ── Themes ────────────────────────────────────────────────
  const THEMES = window.TIMELINE_THEMES || [];
  const pickTheme = (params) => {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (_) { /* storage unavailable */ }
    const want = params.get('theme') || saved || window.TIMELINE_DEFAULT_THEME;
    return THEMES.find((t) => t.id === want) || THEMES[0] || { id: '', label: '', backdrop: 'none', mode: 'light', swatch: [] };
  };
  const applyTheme = (th) => {
    const root = document.documentElement;
    if (th.id) root.dataset.theme = th.id;
    root.dataset.backdrop = th.backdrop;
  };
  const backdropHTML = (kind) =>
    kind === 'daylight' ? '<div class="bd"><div class="bd-grid"></div><div class="bd-tint t1"></div><div class="bd-tint t2"></div></div>'
    : kind === 'aurora' ? '<div class="bd"><div class="bd-glow g1"></div><div class="bd-glow g2"></div><div class="bd-glow g3"></div><div class="bd-dots"></div></div>'
    : '';

  // ── Maths ─────────────────────────────────────────────────
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const p = (t, a, d) => clamp((t - a) / d);                       // linear progress through a window
  const eo = (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));         // expo-out: fast arrival, long settle
  const qo = (k) => 1 - (1 - k) * (1 - k);
  const si = (k) => -(Math.cos(Math.PI * k) - 1) / 2;                // sine in-out: breathing holds
  const sinIn = (k) => 1 - Math.cos((k * Math.PI) / 2);             // exits accelerate away
  const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  /** A colour between two CSS colours (theme variables included): k = 0 → a, 1 → b. */
  const cm = (a, b, k) => `color-mix(in srgb, ${a} ${(100 - clamp(k) * 100).toFixed(1)}%, ${b})`;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  const INTER = 'var(--font)', TIGHT = 'var(--tight)';

  // ── Element writers ───────────────────────────────────────
  function set(e, q) {
    const { o = 1, x = 0, y = 0, s = 1, sx = 1, sy = 1, sk = 0, b = 0, f = '' } = q;
    e.style.opacity = o < 0.001 ? '0' : o.toFixed(3);
    e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(s * sx).toFixed(4)},${(s * sy).toFixed(4)})` + (sk ? ` skewX(${sk.toFixed(2)}deg)` : '');
    const fl = ((b > 0.04 ? `blur(${b.toFixed(2)}px) ` : '') + f).trim();
    e.style.filter = fl || 'none';
  }
  /** Focus-in (a: 0→1) and focus-out (z: 0→1) on one element. I / O hold the offsets at the far end of each. */
  function fx(e, a, z, I = {}, O = {}, X = {}) {
    const ea = eo(a), ez = sinIn(z);
    const o = qo(clamp(a / (I.ot || 0.55))) * (1 - ez * (O.o ?? 1));
    const b = (I.b ?? 14) * (1 - eo(clamp(a / 0.85))) + (O.b ?? 14) * ez + (X.b || 0);
    set(e, {
      o, b,
      x: (I.x || 0) * (1 - ea) + (O.x || 0) * ez + (X.x || 0),
      y: (I.y || 0) * (1 - ea) + (O.y || 0) * ez + (X.y || 0),
      s: (1 + ((I.s ?? 1) - 1) * (1 - ea)) * (1 + ((O.s ?? 1) - 1) * ez) * (X.s ?? 1),
      sx: (1 + ((I.sx ?? 1) - 1) * (1 - ea)) * (1 + ((O.sx ?? 1) - 1) * ez),
      sy: 1 + ((I.sy ?? 1) - 1) * (1 - ea),
      sk: (I.sk || 0) * (1 - ea) + (O.sk || 0) * ez,
      f: X.f || '',
    });
  }

  // Horizontal motion blur: one SVG filter per user (CSS blur() cannot blur along one axis).
  let DEFS = null, mbN = 0;
  function motionBlur() {
    const NS = 'http://www.w3.org/2000/svg';
    if (!DEFS) {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
      DEFS = document.createElementNS(NS, 'defs'); svg.appendChild(DEFS); document.body.appendChild(svg);
    }
    const id = 'ft-mb' + mbN++;
    const f = document.createElementNS(NS, 'filter');
    f.setAttribute('id', id); f.setAttribute('x', '-60%'); f.setAttribute('y', '-20%'); f.setAttribute('width', '220%'); f.setAttribute('height', '140%');
    const g = document.createElementNS(NS, 'feGaussianBlur'); g.setAttribute('stdDeviation', '0 0');
    f.appendChild(g); DEFS.appendChild(f);
    let last = -1;
    return (sd) => {
      if (sd < 0.25) return '';
      const v = Math.round(sd * 4) / 4;
      if (v !== last) { g.setAttribute('stdDeviation', `${v} 0`); last = v; }
      return `url(#${id}) `;
    };
  }

  // ── Phrase builder: line → words → characters ────────────
  // "*word*" marks an accent; grads[n] fills the nth accent word; vgrad fills every glyph top-to-bottom.
  let PH = [];
  function phrase(parent, s) {
    const slot = el('div', 'slot');
    if (s.y) slot.style.transform = `translateY(${s.y}px)`;
    const mask = s.mask ? el('div', 'mask') : null;
    const line = el('div', 'line');
    line.style.fontSize = s.size + 'px';
    line.style.fontWeight = s.weight || 600;
    line.style.fontFamily = s.font || INTER;
    if (s.lh) line.style.lineHeight = s.lh;
    if (mask) { mask.appendChild(line); slot.appendChild(mask); } else slot.appendChild(line);
    parent.appendChild(slot);

    const words = [], chars = [];
    let ai = 0;
    String(s.text || '').trim().split(/\s+/).filter(Boolean).forEach((tok, wi) => {
      if (wi > 0) line.appendChild(el('span', 'sp'));
      const m = tok.match(/^\*(.+?)\*(.*)$/);
      const w = el('span', 'word'); line.appendChild(w);
      const wc = [];
      const g = m && s.grads ? s.grads[ai % s.grads.length] : null;
      const add = (ch, grad, map) => {
        const c = el('span', 'ch'); c.textContent = ch;
        if (grad) { c.classList.add('g'); c.style.backgroundImage = grad; c.dataset.map = map; }
        w.appendChild(c); wc.push(c); chars.push(c);
      };
      if (m) { [...m[1]].forEach((ch) => add(ch, g || s.vgrad, g ? 'word' : 'v')); [...m[2]].forEach((ch) => add(ch, s.vgrad, 'v')); ai++; }
      else [...tok.replace(/\*/g, '')].forEach((ch) => add(ch, s.vgrad, 'v'));
      words.push({ el: w, chars: wc, accent: !!m });
    });
    const L = { slot, mask, el: line, words, chars, maxW: s.maxW || 1680, size: s.size };
    PH.push(L);
    return L;
  }
  /** After layout: shrink lines that are too wide, then map word gradients and record widths. */
  function measure() {
    PH.forEach((L) => {
      const w0 = L.el.offsetWidth;
      if (w0 > L.maxW) { L.size = L.size * (L.maxW / w0); L.el.style.fontSize = L.size.toFixed(2) + 'px'; }
      L.w = L.el.offsetWidth; L.h = L.el.offsetHeight;
      L.wl = L.words.map((w) => w.el.offsetLeft);
      L.wr = L.words.map((w) => w.el.offsetLeft + w.el.offsetWidth);
      L.pw = [0].concat(L.chars.map((c) => c.offsetLeft + c.offsetWidth));
      L.words.forEach((w) => w.chars.forEach((c) => {
        if (c.dataset.map !== 'word') return;
        c.style.backgroundSize = `${w.el.offsetWidth}px 100%`;
        c.style.backgroundPosition = `${-(c.offsetLeft - w.el.offsetLeft)}px 0`;
      }));
    });
  }
  /** Keeps the visible part of a line centred while later words arrive (or leave). prog[i] = how far word i is in. */
  const glide = (L, prog) => {
    if (!L.words.length) return 0;
    let vis = L.wr[0];
    for (let i = 1; i < L.words.length; i++) vis += (prog[i] || 0) * (L.wr[i] - L.wr[i - 1]);
    return (L.w - vis) / 2;
  };
  const breathe = (t, a, D, end = 0.6) => si(p(t, a, Math.max(0.1, D - a - end)));
  const lines = (tx) => tx.map((s) => String(s || '').trim()).filter(Boolean);

  // ── The 16 effects ────────────────────────────────────────
  // fields: the text slots shown in the editor. build(layer, tx, ctx) → { dur, update(t, D) }.
  const VARIANTS = [
    {
      id: 'focus-zoom', name: 'Focus Zoom', tags: ['hook', 'lens pull-back', 'motion-blur exit'],
      note: 'The hook. The whole line starts huge and out of focus and pulls back into sharpness; the accent word lands a beat later. Leaves on a horizontal motion-blur smear.',
      fields: [['Line', 'Every word deserves *focus.*']],
      build(layer, tx) {
        const L = phrase(layer, { text: tx[0], size: 112, weight: 600, grads: ['var(--g-acc)'] });
        const mb = motionBlur();
        const accN = L.words.filter((w) => w.accent).reduce((n, w) => n + w.chars.length, 0);
        const dur = 1.25 + accN * 0.055 + 1.6 + 0.42;
        return { dur, update(t, D) {
          const k = p(t, 0, 1.25), e = eo(k), z = p(t, D - 0.42, 0.42), ez = sinIn(z);
          set(L.el, { o: qo(clamp(k / 0.3)) * (1 - ez), s: lerp(2.35, 1, e) * (1 + 0.03 * breathe(t, 1.3, D)), y: lerp(-80, 0, e),
            b: 24 * (1 - eo(clamp(k / 0.8))), sx: 1 + 0.22 * ez, f: mb(52 * ez) });
          let ci = 0, ai = 0;
          L.words.forEach((w) => w.chars.forEach((c) => {
            const ex = { x: -ez * (20 + ci * 5) }; ci++;
            if (w.accent) { fx(c, p(t, 0.62 + ai * 0.055, 0.6), 0, { y: 22, b: 14, s: 1.16 }, {}, ex); ai++; }
            else set(c, { x: ex.x });
          }));
        } };
      },
    },
    {
      id: 'focus-cascade', name: 'Focus Cascade', tags: ['per letter', 'gradient', 'push hold'],
      note: 'Plain words focus in whole; the accent word follows letter by letter, each glyph sharpening out of a pale blur under one gradient. Holds with a slow push, then blurs away as one.',
      fields: [['Line', 'Text *Animation*']],
      build(layer, tx) {
        const L = phrase(layer, { text: tx[0], size: 150, weight: 600, grads: ['var(--g-acc)'] });
        const accN = L.words.filter((w) => w.accent).reduce((n, w) => n + w.chars.length, 0);
        const dur = 0.3 + accN * 0.05 + 0.62 + 1.6 + 0.45;
        return { dur, update(t, D) {
          const ez = sinIn(p(t, D - 0.45, 0.45));
          set(L.el, { s: (1 + 0.035 * breathe(t, 0.6, D, 0.3)) * (1 - 0.02 * ez), b: 16 * ez, o: 1 - ez });
          let ai = 0, pi = 0;
          L.words.forEach((w) => {
            if (!w.accent) { fx(w.el, p(t, pi++ * 0.1, 0.7), 0, { b: 16, y: 12, s: 1.05 }); return; }
            w.chars.forEach((c) => fx(c, p(t, 0.3 + ai++ * 0.05, 0.62), 0, { b: 14, y: 10, s: 1.18, ot: 0.5 }));
          });
        } };
      },
    },
    {
      id: 'word-drop', name: 'Word Drop', tags: ['per word', 'rise', 'collapse exit'],
      note: 'Words rise into place one by one out of a soft blur. On the way out the line collapses toward its centre, so the eye stays where the next line appears.',
      fields: [['Line', 'Animate your *text*']],
      build(layer, tx) {
        const L = phrase(layer, { text: tx[0], size: 104, weight: 600, grads: ['var(--g-acc)'] });
        const n = L.words.length, dur = 0.05 + n * 0.14 + 0.7 + 1.4 + 0.45;
        return { dur, update(t, D) {
          const z = p(t, D - 0.45, 0.45), mid = (n - 1) / 2;
          set(L.el, { s: 1 + 0.025 * breathe(t, 0.8, D) });
          L.words.forEach((w, i) => fx(w.el, p(t, 0.05 + i * 0.14, 0.7), z, { y: 34, b: 16, s: 1.04 }, { x: (mid - i) * 52, b: 18, sx: 0.85 }));
        } };
      },
    },
    {
      id: 'wave-rise', name: 'Wave Rise', tags: ['per letter', 'rhythm chain', 'mask-up exit'],
      note: 'Hero words in rhythm. Letters rise on a staggered wave, so the trailing glyphs sit lower and paler; each word then lifts and is cut off at an invisible top edge while the next one rises underneath.',
      fields: [['Word 1', 'Adjust'], ['Word 2', 'Preview'], ['Word 3', 'Export']],
      build(layer, tx) {
        const V = ['var(--g-v1)', 'var(--g-v2)', 'var(--g-v3)'];
        const Ws = lines(tx).map((w, j) => phrase(layer, { text: w.replace(/\*/g, ''), size: 250, weight: 700, font: TIGHT, vgrad: V[j % 3], mask: true }));
        const SEG = 1.25, dur = Math.max(1, Ws.length) * SEG + 1.45;
        return { dur, update(t, D) {
          Ws.forEach((L, j) => {
            const lt = t - j * SEG, last = j === Ws.length - 1;
            const z = p(lt, last ? D - j * SEG - 0.5 : SEG + 0.05, 0.45), ez = sinIn(z);
            const vis = lt >= 0 && z < 1;
            L.slot.style.visibility = vis ? 'visible' : 'hidden';
            if (!vis) return;
            L.chars.forEach((c, i) => fx(c, p(lt, i * 0.055, 0.75), 0, { y: 90, b: 18, ot: 0.5 }));
            set(L.el, { y: -L.h * 1.02 * ez, b: 9 * ez, s: 1 + 0.02 * si(p(lt, 0.6, 1.2)) });
          });
        } };
      },
    },
    {
      id: 'line-cascade', name: 'Line Cascade', tags: ['two lines', 'per word', 'drift-up exit'],
      note: 'A two-line message builds word by word across both lines. Then the lines drift up and dissolve, the top line a beat before the bottom one.',
      fields: [['Line 1', 'Pre-built *animations*'], ['Line 2', 'ready to use']],
      build(layer, tx) {
        const ls = lines(tx), two = ls.length > 1;
        const Ls = ls.slice(0, 2).map((s, i) => phrase(layer, { text: s, size: 78, weight: 600, grads: ['var(--g-acc)'], y: two ? (i ? 48 : -48) : 0 }));
        const words = Ls.flatMap((L) => L.words);
        const dur = 0.05 + words.length * 0.13 + 0.66 + 1.5 + 0.58;
        return { dur, update(t, D) {
          const hold = breathe(t, 1.2, D);
          Ls.forEach((L, li) => {
            const z = sinIn(p(t, D - 0.58 + li * 0.12, 0.46));
            set(L.el, { y: -46 * z - 8 * hold, b: 14 * z, o: 1 - z });
          });
          words.forEach((w, i) => fx(w.el, p(t, 0.05 + i * 0.13, 0.66), 0, { y: 22, b: 14 }));
        } };
      },
    },
    {
      id: 'reverse-stagger', name: 'Reverse Stagger', tags: ['list', 'colour per item', 'rewind exit'],
      note: 'A list where each accent item carries its own colour. It builds left to right and leaves right to left, as if the sentence is being rewound.',
      fields: [['Line', 'For *titles,* *ads,* *social*']],
      build(layer, tx) {
        const L = phrase(layer, { text: tx[0], size: 96, weight: 600, grads: ['var(--g-c1)', 'var(--g-c2)', 'var(--g-c3)'] });
        const n = L.words.length, dur = 0.05 + n * 0.12 + 0.6 + 1.5 + 0.6;
        return { dur, update(t, D) {
          set(L.el, { s: 1 + 0.025 * breathe(t, 0.8, D) });
          const st = Math.min(0.08, 0.3 / Math.max(1, n - 1));
          L.words.forEach((w, i) => fx(w.el, p(t, 0.05 + i * 0.12, 0.6), p(t, D - 0.6 + (n - 1 - i) * st, 0.36), { y: 20, b: 14, s: 1.05 }, { y: 14, b: 16, s: 0.96 }));
        } };
      },
    },
    {
      id: 'colour-drain', name: 'Colour Drain', tags: ['key word first', 'centred glide', 'colour drains'],
      note: 'The first word arrives alone, centred and in the accent colour. The rest of the line slides it aside as it focuses in, the colour drains to ink once the thought is complete, and the line greys out as an outro cue.',
      fields: [['Line', '*Focus* on creativity']],
      build(layer, tx) {
        const L = phrase(layer, { text: tx[0], size: 104, weight: 600 });
        const n = L.words.length, inEnd = 0.55 + (n - 1) * 0.14 + 0.62;
        const dur = inEnd + 1.9 + 0.45;
        return { dur, update(t, D) {
          const z = p(t, D - 0.45, 0.45);
          const drain = si(p(t, inEnd + 0.2, 0.7)), grey = si(p(t, D - 1.25, 0.8));
          const ink = cm('var(--text)', 'var(--muted)', grey);
          const pr = L.words.map((w, i) => (i === 0 ? p(t, 0, 0.7) : p(t, 0.55 + (i - 1) * 0.14, 0.62)));
          L.words.forEach((w, i) => {
            fx(w.el, pr[i], z, i === 0 ? { s: 1.2, b: 18 } : { x: 26, b: 14 }, { b: 16, s: 0.98 });
            w.el.style.color = i === 0 || w.accent ? cm('var(--hot)', ink, drain) : ink;
          });
          set(L.el, { x: glide(L, pr.map(eo)), s: 1 + 0.02 * breathe(t, 0.6, D, 0.3) });
        } };
      },
    },
    {
      id: 'typewriter-trail', name: 'Typewriter Trail', tags: ['per letter', 'colour trail', 'auto-fit'],
      note: 'A caret blinks (with a tiny stutter) before typing starts. Each new letter pops in, lands in the accent colour and cools to ink, so the newest few glow. The text starts large and shrinks smoothly as it grows, always centred; the caret jumps letter to letter like a real one.',
      fields: [['Text', 'yoursite.com']],
      build(layer, tx) {
        const L = phrase(layer, { text: String(tx[0] || '').replace(/\*/g, ''), size: 116, weight: 600, maxW: 1500 });
        L.el.classList.add('tw');
        const caret = el('span', 'caret'), caret2 = el('span', 'caret');
        L.el.append(caret, caret2);
        const N = L.chars.length, RATE = clamp(1.1 / Math.max(1, N), 0.05, 0.09), T0 = 0.8, TEND = T0 + N * RATE;
        const dur = TEND + 1.8 + 0.55;
        return { dur, update(t, D) {
          const full = L.pw[N] || 1, SMAX = 2.8;
          const z = p(t, D - 0.55, 0.5);
          // Layout follows a smooth (linear) count so the shrink and re-centre glide; the caret jumps per letter.
          const nf = clamp((t - T0) / RATE, 0, N), i0 = Math.floor(nf);
          const pwSmooth = lerp(L.pw[i0], L.pw[Math.min(N, i0 + 1)], nf - i0);
          const typed = t >= T0 ? Math.min(N, Math.floor((t - T0) / RATE) + 1) : 0;
          const pwCaret = L.pw[typed];
          const s = clamp(full / Math.max(pwSmooth, full / SMAX), 1, SMAX) * (1 + 0.025 * si(p(t, TEND, Math.max(0.1, D - TEND - 0.5))));
          L.chars.forEach((c, i) => {
            const tc = T0 + i * RATE, a = p(t, tc, 0.14);
            c.style.opacity = qo(clamp(a / 0.4)).toFixed(3);
            c.style.transform = `translateY(${(0.07 * L.size * (1 - eo(a))).toFixed(2)}px) scale(${(1 + 0.22 * (1 - eo(a))).toFixed(4)})`;
            c.style.filter = a < 1 ? `blur(${(3 * (1 - eo(a))).toFixed(2)}px)` : 'none';
            c.style.color = cm('var(--hot)', 'var(--text)', si(p(t, tc + 0.06, 0.42)));
          });
          let co;
          if (t < T0) co = qo(p(t, 0.1, 0.15)) * (t > 0.42 && t < 0.5 ? 0.25 : 1);
          else if (t < TEND + 0.25) co = 1;
          else co = clamp(0.5 + 1.8 * Math.cos((Math.PI * (t - TEND - 0.25)) / 0.53));
          caret.style.left = pwCaret + 'px';
          caret.style.opacity = co.toFixed(3);
          caret.style.background = cm('var(--hot)', 'var(--text)', si(p(t, TEND, 0.5)));
          caret2.style.left = pwCaret + 0.14 * L.size + 'px';
          caret2.style.opacity = t > 0.42 && t < 0.5 ? '1' : '0';
          L.el.style.transform = `translate(${(-pwSmooth * s / 2).toFixed(2)}px,-50%) scale(${s.toFixed(4)})`;
          L.el.style.opacity = (1 - sinIn(z)).toFixed(3);
          L.el.style.filter = z > 0 ? `blur(${(16 * z).toFixed(2)}px)` : 'none';
        } };
      },
    },
    {
      id: 'skid-in', name: 'Skid In', tags: ['motion blur', 'hard brake', 'breathe-out hold'],
      note: 'The title skids in from the right with true horizontal motion blur and brakes hard into focus; a small gradient line follows. During the hold it breathes out, shrinking slightly and softening.',
      fields: [['Title', 'Motion Studio'], ['Small line', '*presents*']],
      build(layer, tx) {
        const has2 = !!String(tx[1] || '').trim();
        const L = phrase(layer, { text: tx[0], size: 140, weight: 700, font: TIGHT, y: has2 ? -18 : 0 });
        const S = has2 ? phrase(layer, { text: tx[1], size: 46, weight: 600, font: TIGHT, grads: ['var(--g-acc)'], y: 96 }) : null;
        const mb = motionBlur();
        const dur = L.chars.length * 0.028 + 0.95 + 1.6 + 0.45;
        return { dur, update(t, D) {
          const z = p(t, D - 0.45, 0.45), ez = sinIn(z), br = breathe(t, 1.0, D, 0.4);
          let rem = 0;
          L.chars.forEach((c, i) => { const a = p(t, i * 0.028, 0.95); rem += 1 - eo(a); fx(c, a, 0, { x: 560, b: 4, ot: 0.3 }); });
          rem /= Math.max(1, L.chars.length);
          set(L.el, { s: 1 - 0.045 * br, b: 2.2 * br + 16 * ez, o: 1 - ez, f: mb(46 * rem) });
          if (S) fx(S.el, p(t, 0.85, 0.75), z, { b: 16, y: 10 }, { b: 14 });
        } };
      },
    },
    {
      id: 'slit-reveal', name: 'Slit Reveal', tags: ['scanline', 'centre-out', 'collapse exit'],
      note: 'The signature effect. A light streak flashes across the line, and each letter opens out of that thin slit from the centre outward, stretched tall and settling as it sharpens; the second line opens from its baseline. The block eases back during the hold, then each line folds back into its slit, bottom line first.',
      fields: [['Line 1', 'Text'], ['Line 2', '*Animations*']],
      build(layer, tx) {
        const grp = el('div', 'ft-group'); layer.appendChild(grp);
        const ls = lines(tx).slice(0, 2), two = ls.length > 1;
        const Ls = ls.map((s, i) => phrase(grp, { text: s, size: 168, weight: 800, font: TIGHT, lh: 1.04, grads: ['var(--g-acc)'], y: two ? (i ? 82 : -82) : 0 }));
        const SLIT = [[50, 50], [70, 22]];                   // clip insets (top %, bottom %) the slit opens from
        const streaks = Ls.map((L) => { const s = el('div', 'streak'); L.slot.appendChild(s); return s; });
        const T0 = [0.1, 0.62];
        const spread = (L) => ((L.chars.length - 1) / 2) * 0.03;
        const inEnd = Ls.reduce((m, L, i) => Math.max(m, T0[i] + spread(L) + 0.65), 0);
        const dur = inEnd + 1.7 + 0.95;
        return { dur, update(t, D) {
          Ls.forEach((L, li) => {
            const n = L.chars.length, c = (n - 1) / 2, sl = SLIT[li] || SLIT[0];
            const zs = D - 0.95 + (Ls.length - 1 - li) * 0.22;   // bottom line leaves first
            L.chars.forEach((ch, i) => {
              const d = Math.abs(i - c) * 0.03;
              const a = p(t, T0[li] + d, 0.65), e = eo(a);
              const ez = sinIn(p(t, zs + (spread(L) - d) * 0.6, 0.42));   // edges fold first on the way out
              const open = e * (1 - ez);
              ch.style.clipPath = `inset(${(sl[0] * (1 - open)).toFixed(2)}% -18% ${(sl[1] * (1 - open)).toFixed(2)}% -18%)`;
              set(ch, { o: clamp(a / 0.06), sy: 1 + 0.5 * (1 - e) + 0.35 * ez, b: 8 * (1 - e) + 7 * ez });
            });
            // The streak sits on the slit line; it flashes as the line opens and again, smaller, as it closes.
            const st = streaks[li];
            const centre = (sl[0] + (100 - sl[1])) / 2;
            const kIn = p(t, T0[li] - 0.06, 0.8), kOut = p(t, zs, 0.6);
            const flash = Math.pow(Math.sin(Math.PI * kIn), 1.4) + 0.6 * Math.pow(Math.sin(Math.PI * kOut), 1.4);
            st.style.top = `calc(50% + ${(((centre - 50) / 100) * L.h).toFixed(1)}px)`;
            st.style.width = (L.w * 1.15).toFixed(0) + 'px';
            st.style.opacity = clamp(flash * 0.95).toFixed(3);
            st.style.transform = `translateX(-50%) scaleX(${(kOut > 0 ? 1.05 - 0.7 * eo(kOut) : 0.25 + 0.85 * eo(kIn)).toFixed(4)})`;
          });
          set(grp, { s: 1 - 0.06 * breathe(t, inEnd, D, 0.95) });
        } };
      },
    },
    {
      id: 'italic-fall', name: 'Italic Fall', tags: ['per word', 'slanted entry', 'staircase exit'],
      note: 'Words glide in from the left; the last word arrives slanted and straightens as it lands. On the way out each word tips into italic and drops away, right to left, like a staircase falling.',
      fields: [['Line', 'Animate your text *effortlessly*']],
      build(layer, tx) {
        const L = phrase(layer, { text: tx[0], size: 84, weight: 700, font: TIGHT, grads: ['var(--g-acc)'] });
        const n = L.words.length, lastIn = 0.05 + Math.max(0, n - 1) * 0.12 + 0.1;
        const dur = lastIn + 0.85 + 1.5 + 0.75;
        return { dur, update(t, D) {
          const st = Math.min(0.11, 0.33 / Math.max(1, n - 1));
          L.words.forEach((w, i) => {
            const last = i === n - 1 && n > 1;
            fx(w.el, p(t, last ? lastIn : 0.05 + i * 0.12, last ? 0.85 : 0.62), p(t, D - 0.75 + (n - 1 - i) * st, 0.42),
              last ? { x: 96, sk: -16, b: 14 } : { x: 36, b: 12 }, { sk: -14, y: 26, s: 0.94, b: 12 });
          });
          set(L.el, { s: 1 + 0.02 * breathe(t, 1.2, D) });
        } };
      },
    },
    {
      id: 'phrase-swap', name: 'Phrase Swap', tags: ['same spot', 'hero toward camera', 'grey-out'],
      note: 'Short phrases replace each other in one spot, each falling through focus into the next; accent phrases drain to grey as they go. The last (hero) phrase starts small and grey and moves toward the camera, brightening.',
      fields: [['Phrase 1', 'Save time,'], ['Phrase 2', '*boost your*'], ['Hero phrase', 'workflow']],
      build(layer, tx) {
        const ls = lines(tx);
        const P = ls.map((s, i) => phrase(layer, { text: s, size: i === ls.length - 1 ? 150 : 100, weight: i === ls.length - 1 ? 800 : 700, font: TIGHT, grads: ['var(--g-acc)'] }));
        const SEG = 1.3, heroAt = (P.length - 1) * SEG;
        const dur = heroAt + 0.6 + 1.6 + 0.5;
        return { dur, update(t, D) {
          P.forEach((L, i) => {
            const t0 = i * SEG;
            if (i < P.length - 1) {
              const z = p(t, t0 + SEG - 0.05, 0.45);
              fx(L.el, p(t, t0, 0.6), z, { y: -18, b: 16 }, { y: 18, b: 18 }, { f: z > 0 ? `grayscale(${z.toFixed(2)})` : '' });
            } else {
              const grow = si(p(t, t0, 1.55));
              fx(L.el, p(t, t0, 0.6), p(t, D - 0.5, 0.5), { b: 16 }, { x: 110, b: 26 }, { s: lerp(0.64, 1.12, grow) });
              L.el.style.color = cm('var(--muted)', 'var(--text)', si(p(t, t0, 1.1)));
            }
          });
        } };
      },
    },
    {
      id: 'scatter-assemble', name: 'Scatter Assemble', tags: ['random order', 'no movement', 'resolve from noise'],
      note: 'Letters come into focus in random order without moving, so the word seems to resolve out of noise. It leaves the same way, in a different random order.',
      fields: [['Line', '4K Resolution']],
      build(layer, tx) {
        const L = phrase(layer, { text: tx[0], size: 124, weight: 700, font: TIGHT, grads: ['var(--g-acc)'] });
        const dur = 0.05 + 0.75 + 0.38 + 1.5 + 0.75;
        return { dur, update(t, D) {
          L.chars.forEach((c, i) => fx(c, p(t, 0.05 + hash(i, 3) * 0.75, 0.38), p(t, D - 0.75 + hash(i, 9) * 0.4, 0.35), { b: 16, s: 1.06, ot: 0.4 }, { b: 16, s: 1.04 }));
          set(L.el, { s: 1 + 0.03 * breathe(t, 0.8, D) });
        } };
      },
    },
    {
      id: 'letter-dropout', name: 'Letter Drop-out', tags: ['random in', 'right-to-left out', 'letters fall'],
      note: 'The phrase assembles out of scattered letters, holds, then sheds its letters from the right end, each one slipping down and blurring away.',
      fields: [['Line', 'No *Plugins*']],
      build(layer, tx) {
        const L = phrase(layer, { text: tx[0], size: 124, weight: 700, font: TIGHT, grads: ['var(--g-acc)'] });
        const n = L.chars.length, st = Math.min(0.05, 0.45 / Math.max(1, n - 1));
        const dur = 0.05 + 0.6 + 0.4 + 1.5 + 0.82;
        return { dur, update(t, D) {
          L.chars.forEach((c, i) => fx(c, p(t, 0.05 + hash(i, 17) * 0.6, 0.4), p(t, D - 0.82 + (n - 1 - i) * st, 0.36), { b: 16, s: 1.06, ot: 0.4 }, { y: 22, b: 12 }));
          set(L.el, { s: 1 + 0.025 * breathe(t, 0.8, D) });
        } };
      },
    },
    {
      id: 'squeeze-expand', name: 'Squeeze Expand', tags: ['compressed in', 'stretches open', 'push-through exit'],
      note: 'The phrase arrives compressed and out of focus, then stretches open to its natural width as it sharpens. It leaves by pushing through the screen toward the viewer.',
      fields: [['Line', 'adjust *duration*']],
      build(layer, tx) {
        const L = phrase(layer, { text: tx[0], size: 112, weight: 700, font: TIGHT, grads: ['var(--g-acc)'] });
        const dur = 0.05 + 0.95 + 1.5 + 0.48;
        return { dur, update(t, D) {
          const a = p(t, 0.05, 0.95);
          L.el.style.letterSpacing = `${lerp(-0.13, -0.035, eo(a)).toFixed(4)}em`;
          fx(L.el, a, p(t, D - 0.48, 0.48), { sx: 0.6, b: 18, ot: 0.45 }, { s: 1.16, b: 24 }, { s: 1 + 0.02 * breathe(t, 1, D, 0.5) });
        } };
      },
    },
    {
      id: 'outro', name: 'Outro', tags: ['close', 'centred glide', 'reverse exit'],
      note: 'The close. The first word condenses out of a heavy blur; the rest focus in beside it while the line glides to stay centred. A long, calm hold, then the words leave in reverse and the frame rests.',
      fields: [['Line', 'Thank *you!*']],
      build(layer, tx) {
        const L = phrase(layer, { text: tx[0], size: 132, weight: 800, font: TIGHT, grads: ['var(--g-acc)'] });
        const n = L.words.length, inEnd = 0.6 + Math.max(0, n - 2) * 0.18 + 0.8;
        const dur = inEnd + 1.9 + 0.62 + 0.45 * Math.min(1, n - 1);
        return { dur, update(t, D) {
          const back = Math.max(0.3, 0.45 * (n - 1));
          const pr = [], zs = [];
          L.words.forEach((w, i) => {
            const a = i === 0 ? p(t, 0.05, 0.95) : p(t, 0.6 + (i - 1) * 0.18, 0.8);
            const z = i === 0 ? p(t, D - 0.62, 0.5) : p(t, D - 0.62 - back + (n - 1 - i) * (back / Math.max(1, n - 1)) * 0.6, 0.45);
            fx(w.el, a, z, i === 0 ? { b: 28, s: 1.1, ot: 0.4 } : { b: 18, x: 34 }, i === 0 ? { b: 20, s: 0.97 } : { b: 18, y: 10 });
            pr.push(eo(a) * (1 - sinIn(z))); zs.push(z);
          });
          set(L.el, { x: glide(L, pr), s: 1 + 0.03 * breathe(t, 1, D, 0.8) });
        } };
      },
    },
  ];
  VARIANTS.forEach((v, i) => { v.n = i + 1; v.file = `v${String(i + 1).padStart(2, '0')}-${v.id}.html`; });

  // ── Data (per-effect text, shared pace) ──────────────────
  // Purpose, per-field character limits (readability at this type size) and explainer guidance per effect.
  // lim: max characters per field. Long text still shrinks to fit, but past the limit it gets too small to read at a glance.
  const META = {
    'focus-zoom': { lim: [36], use: 'The hook: the opening line of an explainer that grabs attention.', avoid: 'Mid-video points; more than one short sentence.', narration: 'Say the line as it snaps into focus; the *accent* word lands a beat later.' },
    'focus-cascade': { lim: [24], use: 'A title card: the topic or chapter name.', avoid: 'Sentences; it animates letter by letter, so keep it to 1 to 3 words.', narration: 'Name the topic as the letters cascade in.' },
    'word-drop': { lim: [32], use: 'A short statement that builds word by word with the voice.', avoid: 'Long sentences; each word needs its own beat.', narration: 'Speak at the pace of the words dropping in.' },
    'wave-rise': { lim: [12, 12, 12], use: 'Three single words: three steps, three verbs, three benefits.', avoid: 'Phrases (each field is one big word).', narration: 'Name the three words in order: Plan, Build, Ship.' },
    'line-cascade': { lim: [26, 26], use: 'A two-line message: a claim and its support.', avoid: 'More than two lines; very uneven line lengths.', narration: 'Read line 1, then line 2; they leave together.' },
    'reverse-stagger': { lim: [36], use: 'A short list of uses or categories, each in its own colour.', avoid: 'Long items; more than 3 to 4 list items.', narration: 'List the items as they appear; mark each with *stars* for colour.' },
    'colour-drain': { lim: [28], use: 'One idea where a single key word matters most.', avoid: 'Lines without a clear key word.', narration: 'Stress the *key word*; it arrives first and holds the colour.' },
    'typewriter-trail': { lim: [32], use: 'A URL, search query, handle or call to action typed out.', avoid: 'Long paragraphs.', narration: 'Read it slowly while it types: visit yoursite.com.' },
    'skid-in': { lim: [22, 24], use: 'A brand, product or presenter intro with a small subtitle.', avoid: 'Long titles; calm, serious topics (the skid is energetic).', narration: 'Say the name as it brakes into place, then the small line.' },
    'slit-reveal': { lim: [14, 18], use: 'A techy, cinematic two-line title.', avoid: 'Soft or friendly topics; long lines.', narration: 'Let it reveal in silence, then say it.' },
    'italic-fall': { lim: [36], use: 'An elegant statement or quote.', avoid: 'Technical text and numbers.', narration: 'Read it calmly; the words fall in like a staircase.' },
    'phrase-swap': { lim: [18, 18, 14], use: 'Building to one hero word: problem, then promise, then payoff.', avoid: 'Three equal ideas (the last one is the hero).', narration: 'Two set-up phrases, then pause on the hero word.' },
    'scatter-assemble': { lim: [20], use: 'A feature name or spec that resolves from noise (4K, AI-powered).', avoid: 'Sentences.', narration: 'Name the feature once it has resolved.' },
    'letter-dropout': { lim: [18], use: 'A negation or removal: No plugins, Zero setup.', avoid: 'Positive statements (the letters fall away).', narration: 'Say it as the letters drop out.' },
    'squeeze-expand': { lim: [22], use: 'Ideas about time, size or flexibility: stretch, adjust, scale.', avoid: 'Long phrases.', narration: 'Say the word as it stretches open.' },
    'outro': { lim: [18], use: 'The closing line: thanks, sign-off, see you next time.', avoid: 'Anything but the last scene.', narration: 'Final words; let it hold before the cut.' },
  };
  VARIANTS.forEach((v) => Object.assign(v, META[v.id] || {}));
  const TEST = new URLSearchParams(location.search).get('test');
  const SAMPLE = 'Explainer motion text sample at full length ';
  const testText = (n) => (TEST === 'wide' ? 'W'.repeat(n) : TEST === 'min' ? 'A' : (SAMPLE.repeat(3)).slice(0, n).trim());
  const defaults = () => ({ pace: 'normal', loop: true, texts: {} });
  const load = () => {
    try { const d = JSON.parse(localStorage.getItem(STORAGE_KEY)); if (d && typeof d === 'object') return Object.assign(defaults(), d); } catch (_) { /* bad JSON */ }
    return defaults();
  };
  const save = (d) => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch (_) { /* quota / private mode */ } };
  const textsFor = (data, v) => {
    const saved = data.texts[v.id], lim = v.lim || [];
    if (TEST) return v.fields.map((_, i) => testText(lim[i] || 30));   // ?test=max|wide|min: stress text, never saved
    return v.fields.map(([, def], i) => { const t = saved && saved[i] != null ? saved[i] : def; return lim[i] ? String(t).slice(0, lim[i]) : t; });
  };

  /** Build one effect into a stage. Returns { update(t), duration }. Used by the page and by renderers. */
  function buildEffect(stage, v, tx, speed, dark) {
    PH = [];
    stage.innerHTML = '';
    const layer = el('div', 'ft-layer');
    if (dark) layer.style.filter = 'drop-shadow(0 0 18px color-mix(in srgb, var(--primary) 24%, transparent))';
    stage.appendChild(layer);
    stage.appendChild(el('div', 'grain'));
    const fx1 = v.build(layer, tx, { dark });
    measure();
    const D = fx1.dur;
    const duration = LEAD + D / speed + TAIL;
    const grain = stage.querySelector('.grain');
    const update = (t) => {
      fx1.update(clamp((t - LEAD) * speed, 0, D), D);
      const f = Math.floor(t * 12);
      grain.style.transform = `translate(${Math.floor(hash(f, 1) * 100)}px,${Math.floor(hash(f, 2) * 100)}px)`;
    };
    return { update, duration };
  }

  // ── Mount ─────────────────────────────────────────────────
  function mount(id) {
    const variant = VARIANTS.find((v) => v.id === id) || VARIANTS[0];
    const params = new URLSearchParams(location.search);
    const embed = params.has('embed');
    if (embed) document.body.classList.add('embed');
    let theme = pickTheme(params);
    applyTheme(theme);

    let data = load();
    if (PACES[params.get('pace')]) data.pace = params.get('pace');
    let t = Number(params.get('t')) || 0;
    let playing = !params.has('paused') && !params.has('t');
    let duration = 1, update = () => {};

    const icons = {
      play: '<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z"/></svg>',
      pause: '<svg viewBox="0 0 16 16"><path d="M3.5 2h3v12h-3zM9.5 2h3v12h-3z"/></svg>',
      replay: '<svg viewBox="0 0 16 16"><path d="M8 3V0L4 4l4 4V5a4 4 0 1 1-4 4H2a6 6 0 1 0 6-6z"/></svg>',
    };

    document.body.insertAdjacentHTML('afterbegin', `
      <header class="app-bar">
        <a class="back" href="index.html">← All effects</a>
        <h1>Focus Text · ${esc(variant.name)}</h1>
        <nav class="variants">${VARIANTS.map((v) => `<a href="${v.file}" class="${v.id === variant.id ? 'on' : ''}">${String(v.n).padStart(2, '0')} ${esc(v.name)}</a>`).join('')}</nav>
        <nav class="themes" aria-label="Theme">${THEMES.map((th) => `<button data-theme-id="${th.id}" class="${th.id === theme.id ? 'on' : ''}" title="${esc(th.label)}"><i style="background:linear-gradient(135deg, ${th.swatch[1]} 50%, ${th.swatch[0]} 50%)"></i>${esc(th.label)}</button>`).join('')}</nav>
      </header>
      <main class="app">
        <section class="preview">
          <div class="viewport"><div class="bd-host"></div><div class="stage"></div></div>
          <div class="controls">
            <button class="play" aria-label="Play or pause">${icons.pause}</button>
            <button class="replay" aria-label="Replay from start">${icons.replay}</button>
            <input class="scrub" type="range" min="0" max="1000" value="0" aria-label="Playhead">
            <span class="time">0.0s / 0.0s</span>
          </div>
          ${variant.use ? `<div class="guide"><div><b>Use when</b>${esc(variant.use)}</div><div><b>Example</b>${esc(variant.fields.map((f) => f[1].replace(/\*/g, '')).join(' / '))}</div><div><b>Avoid</b>${esc(variant.avoid)}</div><div><b>Limits</b>${esc(variant.fields.map(([l], i) => `${l} ≤ ${variant.lim[i]} chars`).join(' · '))}</div><div><b>Narration</b>${esc(variant.narration)}</div></div>` : ''}
          <p class="hint">${TEST ? `TEST TEXT “${esc(TEST)}” (not saved) · ` : ''}${esc(variant.note)} Space = play/pause · ←/→ = step 1 frame (Shift = 10).</p>
        </section>
        <aside class="editor">
          <h2>Motion</h2>
          <div class="field"><label>Pace · speed of the whole effect</label>
            <div class="seg" role="group" aria-label="Pace"><button data-pace="relaxed">Relaxed</button><button data-pace="normal">Normal</button><button data-pace="snappy">Snappy</button></div>
          </div>
          <label class="loopbox"><input type="checkbox" class="loop"> Loop the effect</label>
          <h2>Text</h2>
          ${variant.fields.map(([label], i) => `<div class="field"><label>${esc(label)}${variant.lim ? ` · max ${variant.lim[i]} chars` : ''}</label><input data-i="${i}"${variant.lim ? ` maxlength="${variant.lim[i]}"` : ''}><div class="cnt"></div></div>`).join('')}
          <p class="tip">Wrap a word in <code>*asterisks*</code> to make it an accent word (gradient or accent colour). Long lines shrink to fit the frame.</p>
          <div class="row"><button class="btn reset">Reset this effect's text</button></div>
        </aside>
      </main>`);

    const $ = (s) => document.querySelector(s);
    const viewport = $('.viewport'), bdHost = $('.bd-host'), stage = $('.stage'), scrub = $('.scrub'), timeEl = $('.time'), playBtn = $('.play'), loopBox = $('.loop');

    const fit = () => {
      const r = viewport.getBoundingClientRect();
      const s = Math.min(r.width / W, r.height / H);
      stage.style.transform = `translate(${(r.width - W * s) / 2}px, ${(r.height - H * s) / 2}px) scale(${s})`;
      viewport.style.setProperty('--s', s.toFixed(4));
    };
    new ResizeObserver(fit).observe(viewport);

    function rebuild() {
      bdHost.innerHTML = backdropHTML(theme.backdrop);
      const built = buildEffect(stage, variant, textsFor(data, variant), PACES[data.pace] || 1, theme.mode === 'dark');
      update = built.update; duration = built.duration;
      t = Math.min(t, duration);
      document.querySelectorAll('.seg [data-pace]').forEach((b) => b.classList.toggle('on', b.dataset.pace === data.pace));
      loopBox.checked = !!data.loop;
      render();
    }
    function render() {
      const d = (k, ph, amp) => viewport.style.setProperty(k, (Math.sin(t * 0.35 + ph) * amp).toFixed(1));
      d('--d1x', 0, 26); d('--d1y', 1.2, 20); d('--d2x', 1.7, 26); d('--d2y', 2.9, 20); d('--d3x', 3.4, 26); d('--d3y', 4.6, 20);
      update(t);
      scrub.value = String(Math.round((t / duration) * 1000));
      timeEl.textContent = `${t.toFixed(1)}s / ${duration.toFixed(1)}s`;
      playBtn.innerHTML = playing ? icons.pause : icons.play;
    }

    let last = performance.now();
    function tick(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (playing) {
        t += dt;
        if (t >= duration) { if (embed || data.loop) t = 0; else { t = duration; playing = false; } }
        render();
      }
      requestAnimationFrame(tick);
    }

    const togglePlay = () => { if (!playing && t >= duration) t = 0; playing = !playing; render(); };
    playBtn.onclick = togglePlay;
    $('.replay').onclick = () => { t = 0; playing = true; render(); };
    scrub.oninput = () => { t = (Number(scrub.value) / 1000) * duration; playing = false; render(); };
    document.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea, select')) return;
      const step = (e.shiftKey ? 10 : 1) / F;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      if (e.code === 'ArrowRight') { t = Math.min(duration, t + step); playing = false; render(); }
      if (e.code === 'ArrowLeft') { t = Math.max(0, t - step); playing = false; render(); }
    });

    // Editor
    let pending = 0;
    const changed = () => {
      save(data);
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => { t = 0; playing = true; rebuild(); });   // restart so an edit is seen from the top
    };
    const cnt = (inp) => { const c = inp.nextElementSibling, lim = Number(inp.getAttribute('maxlength')); if (c && lim) { c.textContent = `${inp.value.length} / ${lim}`; c.classList.toggle('near', inp.value.length >= lim * 0.9); } };
    const fillInputs = () => {
      const tx = textsFor(data, variant);
      document.querySelectorAll('.editor input[data-i]').forEach((inp) => { inp.value = tx[+inp.dataset.i]; cnt(inp); });
    };
    document.querySelectorAll('.editor input[data-i]').forEach((inp) => {
      inp.oninput = () => {
        const tx = textsFor(data, variant);
        tx[+inp.dataset.i] = inp.value; cnt(inp);
        data.texts[variant.id] = tx;
        changed();
      };
    });
    document.querySelectorAll('.seg [data-pace]').forEach((b) => { b.onclick = () => { data.pace = b.dataset.pace; changed(); }; });
    loopBox.onchange = () => { data.loop = loopBox.checked; save(data); };
    $('.reset').onclick = () => { delete data.texts[variant.id]; fillInputs(); changed(); };

    document.querySelectorAll('.themes button').forEach((b) => {
      b.onclick = () => {
        const th = THEMES.find((x) => x.id === b.dataset.themeId);
        if (!th) return;
        theme = th;
        applyTheme(th);
        try { localStorage.setItem(THEME_KEY, th.id); } catch (_) { /* storage unavailable */ }
        document.querySelectorAll('.themes button').forEach((x) => x.classList.toggle('on', x === b));
        rebuild();
      };
    });

    fillInputs();
    fit();
    // Fonts must be loaded before anything is measured (gradient mapping, glides, typewriter widths).
    Promise.all([
      document.fonts.load('600 100px "Inter"'), document.fonts.load('700 100px "Inter"'),
      document.fonts.load('700 100px "Inter Tight"'), document.fonts.load('800 100px "Inter Tight"'),
    ]).catch(() => {}).then(() => document.fonts.ready).then(() => {
      rebuild();
      requestAnimationFrame(tick);
    });
  }

  window.FocusText = { mount, buildEffect, VARIANTS, PACES };
})();
