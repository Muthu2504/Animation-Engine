/* Stats · Motion set — six stat scenes, each with its own motion idea.
 *
 * Shared rules (from the motion research):
 *   · Rule of one   — one thing has the primary motion at a time; the rest dims, blurs or drifts.
 *   · Blur-rise     — text arrives out of blur (10px) + 24px rise on an expo-out, never a plain fade.
 *   · Hold life     — nothing freezes: slow camera drift / ambient motion during every hold.
 *   · Eye-trace     — the next thing appears where the eye already is (the motion ends where the next begins).
 *   · Recede exits  — exits are faster than entrances and blur away instead of cutting.
 *
 * Variants:  tape · swarm · tubes · bubbles · scale · comet · odometer   (see ../MOTION-LEDGER.md — every signature motion is used once)
 * Each page calls  StatsFX.mount('<id>')  → StatsMotion.mount() (stats-core.js) with a build() that returns update(frame).
 * update() is a pure function of the frame (30 fps), so scrubbing, looping and frame-by-frame rendering all work.
 */
(function () {
  'use strict';

  const SM = window.StatsMotion;
  const U = SM.U;
  const { clamp, lerp, esc, el } = U;
  const FPS = 30;

  // ── Curves ────────────────────────────────────────────────────────────────
  const expoOut = (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
  const quartOut = (k) => 1 - Math.pow(1 - clamp(k), 4);
  const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const backOut = (k, s = 1.7) => { const c3 = s + 1; return 1 + c3 * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };
  const win = (t, a, d) => clamp((t - a) / Math.max(0.001, d));
  const rnd = (i) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

  // ── Beat clock: every variant gives each stat one beat (gap + hold, both set by Pace) ──
  const beat = (P) => 1.0 * P.stagger + 1.7 * P.hold;
  const T0 = 0.6;
  const durOf = (n, P, tail = 1.4) => Math.round((T0 + n * beat(P) + tail) * FPS);

  const parsed = (it) => U.parse(it.value);
  /** Context text (axis titles, scales, keys) placed once; faded in with the heading. */
  const ctxEl = (root, cls, html, css) => { const e = el('div', 'ctx ' + cls, html); if (css) e.style.cssText = css; root.append(e); return e; };
  const vmaxOf = (items) => Math.max(1e-9, ...items.map((it) => Math.abs(parsed(it).v)));
  const fmtVal = (it, v) => U.fmt(v, parsed(it).dec);
  const numHTML = (it, v) => `${it.prefix ? `<span class="fx-aff">${esc(it.prefix)}</span>` : ''}<span class="fx-n">${fmtVal(it, v)}</span>${it.suffix ? `<span class="fx-aff">${esc(it.suffix)}</span>` : ''}`;

  /** Blur-rise in, recede out. k = enter 0..1, x = exit 0..1. */
  const fx = (e, k, x = 0, dy = 24, bl = 10, sc = 0) => {
    e.style.opacity = clamp(k * (1 - x)).toFixed(3);
    e.style.transform = `translateY(${((1 - k) * dy - x * dy).toFixed(1)}px) scale(${(1 - (1 - k) * sc - x * sc).toFixed(4)})`;
    const b = (1 - k) * bl + x * bl;
    e.style.filter = b > 0.3 ? `blur(${b.toFixed(1)}px)` : '';
  };
  /* Text treatments. The signature motion of each variant is unique; the supporting text also gets its own
   * treatment chosen to echo that motion, so no two variants in a set share one:
   *   blur  — out of soft focus, rising        mask  — slides up from behind an edge (rising liquid, a card face)
   *   wipe  — revealed left→right (a ruler, a sliding highlight)   track — letters draw together (a zoom settling)
   *   scale — shrinks into place (inflating, morphing)              drop  — falls in and settles (gravity)
   *   flip  — hinges down like a counter wheel (odometer) */
  const TXT = {
    blur: (w, k, x) => fx(w, k, x, 22, 9),
    mask: (w, k, x) => { w.style.opacity = (k > 0 ? 1 - x : 0).toFixed(3); w.style.transform = `translateY(${((1 - k) * 110 - x * 110).toFixed(1)}%)`; w.style.filter = ''; },
    wipe: (w, k, x) => { w.style.opacity = (k > 0 ? 1 - x : 0).toFixed(3); w.style.clipPath = `inset(-30% ${((1 - clamp(k)) * 100).toFixed(1)}% -30% -2%)`; w.style.transform = `translateX(${((1 - k) * -16 - x * 16).toFixed(1)}px)`; w.style.filter = ''; },
    track: (w, k, x) => { w.style.opacity = clamp(k * 1.4 * (1 - x)).toFixed(3); w.style.letterSpacing = `${((1 - k) * 0.45 + x * 0.15).toFixed(3)}em`; const b = (1 - k) * 6 + x * 6; w.style.filter = b > 0.3 ? `blur(${b.toFixed(1)}px)` : ''; },
    scale: (w, k, x) => { w.style.opacity = clamp(k * 2 * (1 - x)).toFixed(3); w.style.transform = `scale(${(1.35 - 0.35 * k - x * 0.12).toFixed(4)})`; const b = (1 - k) * 5 + x * 6; w.style.filter = b > 0.3 ? `blur(${b.toFixed(1)}px)` : ''; },
    flip: (w, k, x) => { w.style.opacity = clamp(k * 2 * (1 - x)).toFixed(3); w.style.transform = `perspective(600px) rotateX(${((1 - k) * -85 + x * 60).toFixed(2)}deg)`; w.style.transformOrigin = '50% 0'; w.style.filter = ''; },
    drop: (w, k, x) => { w.style.opacity = clamp(k * 3 * (1 - x)).toFixed(3); w.style.transform = `translateY(${((1 - k) * -38 + x * 20).toFixed(1)}px) rotate(${((1 - k) * -5).toFixed(2)}deg)`; w.style.filter = ''; },
  };
  /** A line of text split into words; `style` picks the treatment. */
  const words = (text, cls, style = 'blur') => {
    const e = el('div', `${cls} tx-${style}`);
    e.innerHTML = String(text || '').split(/\s+/).filter(Boolean).map((w) => (style === 'mask' ? `<span class="fx-m"><span class="fx-w">${esc(w)}</span></span>` : `<span class="fx-w">${esc(w)}</span>`)).join(' ');
    return { el: e, ws: [...e.querySelectorAll('.fx-w')], style };
  };
  const wordsAt = (W, t, start, x = 0, step = 0.07) => W.ws.forEach((w, i) => {
    const raw = win(t, start + i * step, 0.7);
    TXT[W.style](w, W.style === 'drop' ? backOut(raw, 2.2) : expoOut(raw), x);
  });

  /** Font size that keeps a value inside `room` px, from its character count (no measuring, so renders stay exact). */
  const fitFont = (it, v, base, room) => { const n = `${it.prefix || ''}${fmtVal(it, v)}${it.suffix || ''}`.length; return Math.min(base, Math.floor(room / Math.max(1, n * 0.6))); };
  /** The stat to explain at the end: the highlighted one, else the last. */
  const focusOf = (items) => { const h = items.findIndex((it) => it.highlight); return h >= 0 ? h : items.length - 1; };
  /** Explanation card for the stat in focus: value, label, change and its note. */
  const callout = (root, it) => {
    const d = U.deltaOf(it), dv = d ? Number(d.value) : 0;
    const good = d ? (dv >= 0) === (d.goodWhen !== 'down') : true;
    const e = el('div', 'fx-call', `<b>${numHTML(it, parsed(it).v)}</b><span>${esc(it.label)}</span>${d ? `<em class="${good ? 'up' : 'down'}">${dv >= 0 ? '▲' : '▼'} ${esc(String(Math.abs(dv)))}${esc(d.suffix)} ${esc(d.label)}</em>` : ''}${it.note ? `<p>${esc(it.note)}</p>` : ''}`);
    root.append(e); return e;
  };
  const acc = (it, i) => (it.highlight ? 'var(--secondary)' : U.accent(i));

  /** Time each stat's beat starts. */
  const starts = (n, P) => [...Array(n).keys()].map((i) => T0 + i * beat(P));
  /** Index of the stat whose beat is playing at t (−1 before the first). */
  const activeAt = (S, t) => { let k = -1; S.forEach((s, i) => { if (t >= s) k = i; }); return k; };

  const V = {};

  // ════════════════════════════════════════════════════════════════════════
  // 1 · TAPE MEASURE — the value is read off a ruler. A long tape scrolls under a fixed needle and decelerates to
  //     lock on the value (blur follows its speed). The distance it travels IS the change: a tinted band spans from
  //     the last stat's flag to the needle, and each finished stat leaves a flag hanging from the tape.
  // ════════════════════════════════════════════════════════════════════════
  const TAPE_FIRST = 1.0;   // extra seconds on the first tape beat: the slow pull out from 0 plus a real hold
  V.tape = {
    minItems: 1, maxItems: 6,
    name: 'Tape Measure',
    limits: { label: 20, digits: 7 },
    narration: 'One sentence per stat: say the new value as the tape locks, then the change ("up 9k from Q1") while the span chip shows it.',
    use: 'Showing how a number moved from one value to the next, and by how much.',
    example: 'Revenue Q1 to Q4: the gap between flags is the growth each quarter.',
    avoid: 'Many unrelated numbers at once; the ruler needs values that share one scale.',
    note: 'Tape measure: a ruler scrolls under a fixed needle and locks onto each value, with blur following its speed. The distance it travels is the change: a band spans from the last flag to the needle, and every stat leaves a flag on the tape.',
    duration: (n, P) => durOf(n, P) + Math.round(TAPE_FIRST * FPS),   // the first pull (from 0) gets a longer beat
    build(stage, data, _U, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P).map((x, i) => (i ? x + TAPE_FIRST : x));
      const head = U.head(stage, data);
      const vals = items.map((it) => parsed(it).v);
      // scale from the biggest move between consecutive stats, so every move (and the flag it left) fits on screen
      const moves = vals.slice(1).map((v, i) => Math.abs(v - vals[i]));
      const maxStep = Math.max(1e-9, ...(moves.length ? moves : [Math.abs(vals[0]) || 1]));
      const pos0 = vals.every((v) => v >= 0);
      // a real tape is pulled out of its case from the 0 hook: when 0 is near enough to the data, the tape starts there and the first move pulls it out
      const zero = pos0 && vals[0] <= maxStep * 5, vstart = zero ? 0 : vals[0] - maxStep * 0.6;
      // scale: the biggest step fills 700 px, but when the tape is pulled from 0 the first pull is kept within 1400 px so it can travel slowly
      const PPU = Math.min(700 / maxStep, zero && vals[0] > 0 ? 1400 / vals[0] : Infinity);
      const vmax = Math.max(vstart, ...vals), vmin = Math.min(vstart, ...vals);
      const raw = 36 / PPU, mag = Math.pow(10, Math.floor(Math.log10(raw)));
      const whole = vals.every((v) => Number.isInteger(v)) && mag >= 1;   // whole-number data (years, counts) ticks at round steps
      const step = (whole ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10]).map((m) => m * mag).find((s) => s >= raw) || 10 * mag;
      const from = zero ? 0 : Math.max(pos0 ? 0 : -Infinity, Math.floor(vmin / step) * step - step * 30), to = vmax + step * 30;
      const minorPx = step * PPU;
      const tape = el('div', 'tp-tape');
      tape.style.width = `${((to - from) * PPU).toFixed(1)}px`;
      tape.style.backgroundSize = `${minorPx}px 30px, ${minorPx * 5}px 60px`;
      tape.style.backgroundPosition = `0 0, ${(((0 - from) * PPU) % (minorPx * 5)).toFixed(2)}px 0`;
      const a0 = items[0];
      const dec = step < 1 ? Math.min(2, Math.ceil(-Math.log10(step * 5))) : 0;
      let marks = '';
      const floor0 = vals.every((v) => v >= 0) ? -1e-9 : -Infinity;   // positive data never shows negative marks
      for (let v = Math.ceil(from / (step * 5)) * step * 5; v <= to; v += step * 5) if (v >= floor0) marks += `<span class="tp-mark" style="left:${((v - from) * PPU).toFixed(1)}px">${esc(a0.prefix || '')}${U.fmt(v, dec)}${esc(a0.suffix || '')}</span>`;
      tape.innerHTML = marks;
      // the pulled-out length (0 hook → needle) and the hook itself; the band on top is the current move: forward ▶ or wound back ◀
      let startTag = null; const blade = zero ? el('div', 'tp-blade') : null; if (blade) { blade.style.left = '0px'; tape.append(blade, el('div', 'tp-hook'), startTag = el('div', 'tp-flag start', `<i></i><span><b>${esc(items[0].prefix || '')}0${esc(items[0].suffix || '')}</b></span>`)); }
      const band = el('div', 'tp-band'); tape.append(band);
      const flags = items.map((it, i) => {
        const f = el('div', 'tp-flag' + (it.highlight ? ' hi' : ''));
        f.style.left = `${((vals[i] - from) * PPU).toFixed(1)}px`;
        f.innerHTML = `<i></i><span><b>${esc(it.prefix || '')}${fmtVal(it, vals[i])}${esc(it.suffix || '')}</b></span>`;
        tape.append(f); return f;
      });
      const rail = el('div', 'tp-rail'); rail.append(tape); stage.append(rail);
      // motion blur only along the tape's travel (horizontal), light and only when it moves fast: ticks stay crisp vertically
      const mbId = `tpmb${Math.random().toString(36).slice(2, 8)}`, mbSvg = el('div', '', `<svg width="0" height="0" style="position:absolute"><filter id="${mbId}" x="-2%" width="104%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0 0"/></filter></svg>`);
      stage.append(mbSvg); const mbBlur = mbSvg.querySelector('feGaussianBlur');
      const needle = el('div', 'tp-needle', '<i></i>'); stage.append(needle);
      // a value with no unit of its own (marks, years) shows the unit from the axis title above the number
      const unitOf = (it) => (!String(it.prefix || '').trim() && !String(it.suffix || '').trim() && data.yAxis ? String(data.yAxis).split(',')[0] : '');
      const unit = el('div', 'tp-unit'); stage.append(unit);
      const ctx = data.yAxis || data.xAxis ? [ctxEl(stage, 'ctx-under', `${esc(data.yAxis || '')}${data.xAxis ? `<span> · one flag per ${esc(data.xAxis.toLowerCase())}</span>` : ''}`, 'left:0;right:0;top:922px')] : [];
      const num = el('div', 'tp-num'); stage.append(num);
      const labs = items.map((it) => { const L = words(it.label, 'tp-label', 'wipe'); stage.append(L.el); return L; });
      const dels = items.map((it) => { if (!U.deltaOf(it)) return null; const d = U.delta(U.deltaOf(it), 'lg'); const w = el('div', 'tp-delta'); w.append(d.el); stage.append(w); return { d, w }; });
      const spanChip = el('div', 'tp-span'); stage.append(spanChip);
      const nx = (i) => (i < n - 1 ? S[i + 1] : S[i] + B);   // when the next beat starts (the first beat is longer)
      // the first pull travels at most ~650 px/s (1.2–2.4 s)
      const D0 = Math.min(2.4, (B + TAPE_FIRST) * 0.6, Math.max(1.2, (Math.abs(vals[0] - vstart) * PPU) / 650)), go = (i) => S[i] + (i ? 0.05 : 0.35), dur = (i) => (i ? 1.5 : D0), arrive = (i) => go(i) + dur(i);
      const curAt = (t) => { let c = vstart; for (let i = 0; i < n; i++) { const k = win(t, go(i), dur(i)); c = lerp(c, vals[i], i ? backOut(k, 0.3) : inOut(k)); } return c; };   // later moves land with a barely-there settle
      return (f) => {
        const t = f / FPS;
        head(f);
        ctx.forEach((e) => { e.style.opacity = expoOut(win(f / FPS, 0.2, 0.6)).toFixed(3); });
        const c = curAt(t), vpx = Math.abs(c - curAt(t - 1 / FPS)) * PPU;
        const intro = expoOut(win(t, 0.1, 0.9));
        tape.style.transform = `translateX(${(960 - (c - from) * PPU).toFixed(1)}px)`;
        rail.style.opacity = intro.toFixed(3);
        const mb = Math.min(4, Math.max(0, (vpx - 14) / 12));
        if (mb > 0.15) { mbBlur.setAttribute('stdDeviation', `${mb.toFixed(2)} 0`); tape.style.filter = `url(#${mbId})`; } else tape.style.filter = '';
        const k = Math.max(0, activeAt(S, t));
        num.innerHTML = numHTML(items[k], c);
        num.classList.toggle('hi', !!items[k].highlight);
        TXT.wipe(num, intro, 0); unit.textContent = unitOf(items[k]); unit.style.opacity = intro.toFixed(3);
        if (blade) blade.style.width = `${Math.max(0, c * PPU).toFixed(1)}px`;
        labs.forEach((L, i) => {
          const s = S[i], last = i === n - 1, x = last ? 0 : inOut(win(t, nx(i) - 0.05, 0.3));
          L.el.style.visibility = t >= s - 0.05 && (last || t < nx(i) + 0.3) ? 'visible' : 'hidden';
          wordsAt(L, t, s + 0.3, x);
        });
        dels.forEach((d, i) => {
          if (!d) return;
          const s = S[i], last = i === n - 1, x = last ? 0 : inOut(win(t, nx(i) - 0.05, 0.3));
          d.w.style.visibility = t >= s && (last || t < nx(i) + 0.3) ? 'visible' : 'hidden';
          d.d.update(f, (s + 1.3) * FPS, x);
        });
        // the start tag steps aside when the first flag lands right next to it
        if (startTag) startTag.style.opacity = (vals[0] * PPU < 260 ? 1 - win(t, arrive(0) - 0.25, 0.3) : 1).toFixed(3);
        flags.forEach((fl, i) => {
          const p = win(t, Math.max(S[i] + 1.35, arrive(i) - 0.15), 0.5);
          fl.style.opacity = p > 0 ? (i < k - 1 ? 0.4 : 1) : 0;
          fl.style.transform = `translateY(${((1 - Math.min(1, backOut(p, 2))) * -30).toFixed(1)}px) scaleY(${(0.2 + 0.8 * expoOut(p)).toFixed(3)})`;
        });
        if (t >= S[k]) {
          // the move of this beat: from the previous flag (or the 0 hook / starting point for the first value) to the needle
          const pv = k > 0 ? vals[k - 1] : vstart, back = vals[k] < pv;
          const lo = Math.min(pv, c), hi = Math.max(pv, c);
          band.classList.toggle('back', back); spanChip.classList.toggle('back', back); needle.classList.toggle('back', back && k > 0 && t < nx(k) - 0.25);
          band.style.left = `${((lo - from) * PPU).toFixed(1)}px`; band.style.width = `${((hi - lo) * PPU).toFixed(1)}px`;
          band.style.opacity = (k < n - 1 ? 1 - inOut(win(t, nx(k) - 0.25, 0.4)) : 1).toFixed(3);
          // where to where: a chip under the band names both ends and the change (▶ pulled out / ◀ wound back), riding the band's centre
          const tapeX = 960 - (c - from) * PPU, diff = c - pv, it = items[k], amt = `${esc(it.prefix || '')}${fmtVal(it, Math.abs(diff))}${esc(it.suffix || '')}`;
          const showChip = k > 0 || zero;
          const vtx = (x, v) => `${esc(x.prefix || '')}${fmtVal(x, v)}${esc(x.suffix || '')}`;
          spanChip.innerHTML = `<b>${diff >= 0 ? '▶ +' : '◀ −'}${amt}</b><span>${k > 0 ? `since ${esc(items[k - 1].label)}` : `from ${vtx(it, pv)}`}</span>`;
          spanChip.style.left = `${clamp(tapeX + ((lo + hi) / 2 - from) * PPU, 520, 1400).toFixed(1)}px`;
          spanChip.style.opacity = showChip ? (Number(band.style.opacity) * expoOut(win(t, S[k] + 0.2, 0.5))).toFixed(3) : 0;
        } else { band.style.opacity = 0; spanChip.style.opacity = 0; needle.classList.remove('back'); }
      };
    },
  };

  // ════════════════════════════════════════════════════════════════════════
  // 2 · UNIT SWARM — the number is made of 100 units. A loose cloud of dots drifts on the left; for each stat the
  //     right number of dots flies out of the cloud on curved paths and locks into a 10×10 grid. The count runs with
  //     the dots. Dots added in this beat glow; earlier ones settle back, so the growth reads at a glance.
  // ════════════════════════════════════════════════════════════════════════
  V.swarm = {
    minItems: 1, maxItems: 6,
    name: 'Unit Swarm',
    limits: { label: 24, digits: 7 },
    narration: 'Percent values that add up to 100 or less become shares: each stat keeps its own coloured dots, so the last beat shows the whole split. Other values count against the largest. One sentence per stat; the colour key names each colour.',
    use: 'Showing a count of things, or one value as a share of a whole (customers, orders, tickets).',
    example: 'Orders by region: 100 dots stand for 100 percent, and each region claims its own dots.',
    avoid: 'Decimals or very large totals that do not read as countable units.',
    note: 'Unit swarm: a cloud of 100 dots drifts; each stat pulls its share out of the cloud on curved paths into a 10×10 grid. Dots added this beat glow, earlier ones settle back — the growth is visible, not just the number.',
    duration: (n, P) => durOf(n, P),
    build(stage, data, _U, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P);
      const head = U.head(stage, data);
      const vmax = vmaxOf(items);
      const pct = items.every((it) => String(it.suffix).trim() === '%' && Math.abs(parsed(it).v) <= 100);
      const C = items.map((it) => { const v = Math.abs(parsed(it).v); const c = Math.round(pct ? v : (v / vmax) * 100); return clamp(c, v > 0 ? 1 : 0, 100); });
      // share mode: percents that fit in 100 each claim their own run of dots and keep their colour
      // split mode (Unit Split): any values become shares of their total, rounded so the dots add up to exactly 100
      const split = !!(this && this.split);
      const sum = items.reduce((a, it) => a + Math.abs(parsed(it).v), 0) || 1;
      if (split) {
        const raw = items.map((it) => (Math.abs(parsed(it).v) / sum) * 100), fl = raw.map(Math.floor);
        let left = 100 - fl.reduce((a, b) => a + b, 0);
        raw.map((r, i) => [r - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { fl[i]++; left--; } });
        fl.forEach((c, i) => { C[i] = Math.max(c, raw[i] > 0 ? 1 : 0); });
      }
      const share = split || (pct && C.reduce((a, b) => a + b, 0) <= 100);
      const st = C.map((_, i) => C.slice(0, i).reduce((a, b) => a + b, 0));
      const owner = [...Array(100).keys()].map((j) => C.findIndex((c, i) => j >= st[i] && j < st[i] + c));
      // in share modes every part keeps its own distinct colour (the highlight colour could match a neighbour)
      const SIX = ['var(--primary)', 'var(--secondary)', 'var(--tertiary)', 'var(--quaternary)', 'color-mix(in srgb, var(--primary) 45%, var(--text))', 'color-mix(in srgb, var(--secondary) 50%, var(--text))'];
      const col = (it, i) => (share ? SIX[i % 6] : acc(it, i));
      const unit = split && pct ? '1%' : split ? `1% of ${items[0].prefix || ''}${U.fmt(sum, parsed(items[0]).dec)}${items[0].suffix || ''}` : pct ? '1%' : `${items[0].prefix || ''}${U.fmt(vmax / 100, vmax / 100 < 10 ? 1 : 0)}${items[0].suffix || ''}`;

      const cell = 60, G = { x: 200, y: 318 };
      const field = el('div', 'sw-field'); stage.append(field);
      for (let j = 0; j < 100; j++) { const g = el('i', 'sw-slot'); g.style.left = `${G.x + (j % 10) * cell + 9}px`; g.style.top = `${G.y + Math.floor(j / 10) * cell + 9}px`; field.append(g); }
      const dots = [...Array(100).keys()].map((j) => {
        const d = el('i', 'sw-dot'); field.append(d);
        const col = j % 10, row = 9 - Math.floor(j / 10);
        const a = rnd(j * 3 + 1) * Math.PI * 2, r = Math.sqrt(rnd(j * 7 + 2));
        return {
          d, hx: G.x + col * cell + cell / 2, hy: G.y + row * cell + cell / 2,
          sx: 140 + rnd(j * 7 + 2) * 1640, sy: 240 + rnd(j * 3 + 1) * 800,
          ph: rnd(j * 11 + 5) * 6.28, bend: (rnd(j * 13 + 3) - 0.5) * 360,
        };
      });
      // which beat first lit each dot, and per-beat changes
      const litAt = (k, j) => (k < 0 ? false : j < C[k]);
      const firstLit = (k, j) => { let m = k; while (m > 0 && litAt(m - 1, j)) m--; return m; };

      const legend = el('div', 'sw-legend', `<i></i><span>= ${esc(unit)}</span>`); stage.append(legend);
      // colour key: every stat's colour, so any narration can point at "the blue dots"
      const key = el('div', 'sw-key'); stage.append(key);
      const keys = items.map((it, i) => { const c = el('span', '', `<i style="background:${col(it, i)}"></i>${esc(it.label)}${share ? ` <b>${split ? `${C[i]}%` : `${fmtVal(it, parsed(it).v)}${esc(it.suffix || '')}`}</b>` : ''}`); key.append(c); return c; });
      const ctx = data.yAxis ? [ctxEl(legend, 'ctx-inline', `· ${esc(data.yAxis)}`)] : [];
      const panel = el('div', 'sw-panel'); stage.append(panel);
      const beats = items.map((it, i) => {
        const box = el('div', 'sw-beat');
        const num = el('div', 'sw-num' + (it.highlight ? ' hi' : ''));
        const lab = words(it.label, 'sw-label', 'blur');
        const dl = U.deltaOf(it) ? U.delta(U.deltaOf(it), 'lg') : null;
        const idx = el('div', 'sw-idx', `<i style="background:${col(it, i)}"></i>${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`);
        num.style.fontSize = `${fitFont(it, parsed(it).v, 200, 800)}px`;
        box.append(idx, num, lab.el);
        if (split) box.append(el('div', 'sw-share', `<b style="color:${col(it, i)}">${C[i]}%</b> of the total`));
        if (dl) { const w = el('div', 'sw-delta'); w.append(dl.el); box.append(w); }
        panel.append(box);
        return { box, num, lab, dl, idx, v: parsed(it).v, it };
      });

      return (f) => {
        const t = f / FPS;
        head(f);
        ctx.forEach((e) => { e.style.opacity = expoOut(win(f / FPS, 0.2, 0.6)).toFixed(3); });
        const k = activeAt(S, t);
        // shares end on the whole picture: every colour lit together, every key entry at full strength
        const atEnd = share && t >= S[n - 1] + B * 0.7;
        fx(legend, expoOut(win(t, 0.4, 0.8)));
        keys.forEach((c, i) => { const p = expoOut(win(t, S[i] + 0.2, 0.5)); c.style.opacity = (p * (i === k || atEnd ? 1 : share ? 0.75 : 0.45)).toFixed(3); c.classList.toggle('on', i === k && !atEnd); });
        dots.forEach((p, j) => {
          const amb = { x: Math.sin(t * 0.7 + p.ph) * 14, y: Math.cos(t * 0.55 + p.ph * 1.3) * 12 };
          const sx = p.sx + amb.x, sy = p.sy + amb.y;
          const ow = owner[j];
          const now = share ? ow >= 0 && ow <= k : litAt(k, j), before = share ? ow >= 0 && ow <= k - 1 : litAt(k - 1, j);
          let x, y, e = now ? 1 : 0;
          if (k >= 0 && now !== before) {
            const changed = share ? C[k] : now ? C[k] - (k > 0 ? C[k - 1] : 0) : C[k - 1] - C[k];
            const rank = share ? j - st[k] : now ? j - (k > 0 ? C[k - 1] : 0) : C[k - 1] - 1 - j;
            const delay = 0.15 + (rank / Math.max(1, changed)) * Math.min(1.1, 0.5 * B);
            const q = quartOut(win(t, S[k] + delay, 0.85));
            e = now ? q : 1 - q;
          }
          // quadratic path cloud → cell with a sideways bend
          const mx = (sx + p.hx) / 2 + p.bend, my = (sy + p.hy) / 2 - Math.abs(p.bend) * 0.4;
          const u = e;
          x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * p.hx;
          y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * p.hy;
          const size = lerp(9, 42, e);
          const fresh = now && k >= 0 && (share ? ow === k : firstLit(k, j) === k);
          const ci = share ? ow : k;
          if (ci >= 0) p.d.style.setProperty('--ac', col(items[ci], ci));
          const intro = expoOut(win(t, 0.1 + rnd(j) * 0.5, 0.8));
          p.d.style.transform = `translate(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px)`;
          p.d.style.width = p.d.style.height = `${size.toFixed(1)}px`;
          p.d.style.borderRadius = `${lerp(50, 28, e).toFixed(1)}%`;
          p.d.style.opacity = (lerp(0.22, fresh || atEnd ? 1 : 0.55, e) * intro).toFixed(3);
          p.d.className = 'sw-dot' + (e > 0.5 ? (atEnd ? ' all' : fresh ? ' on' : ' old') : '');
        });
        beats.forEach((b, i) => {
          const s = S[i], last = i === n - 1;
          const kk = expoOut(win(t, s + (i ? 0.3 : 0), 0.8)), x = last ? 0 : inOut(win(t, s + B - 0.05, 0.32));
          b.box.style.visibility = t >= s - 0.05 && (last || t < s + B + 0.5) ? 'visible' : 'hidden';
          fx(b.idx, kk, x, 16, 8);
          const from = i > 0 && !split ? beats[i - 1].v : 0;
          const cp = quartOut(win(t, s + 0.2, Math.min(1.1, 0.5 * B) + 0.75));
          b.num.innerHTML = numHTML(b.it, lerp(from, b.v, cp));
          fx(b.num, kk, x, 40, 14);
          wordsAt(b.lab, t, s + 0.3, x);
          if (b.dl) b.dl.update(f, (s + 1.2) * FPS, x);
        });
      };
    },
  };

  // 2b · UNIT SPLIT — the same 100 units, but the values are parts of one total (expenses, budget, revenue mix).
  //     Each part claims its own coloured run of dots and keeps it; the last beat lights every colour together.
  V.split = Object.assign({}, V.swarm, {
    minItems: 2, maxItems: 6,
    name: 'Unit Split',
    limits: { label: 20, digits: 7 },
    use: 'Breaking one total into parts and ending on the whole picture: expenses, a budget, a revenue mix.',
    example: 'Monthly spend of $4,120: rent, food, transport and savings each fill their colour, then all colours show together.',
    avoid: 'Values that are not parts of the same total, or growth over time (use Unit Swarm or Comet Trail).',
    narration: 'One sentence per part ("Rent takes 42 percent"). On the last beat every colour lights together: sum up the split ("so two thirds goes to rent and food").',
    note: 'Unit split: 100 dots stand for the total. Each part flies its own share of dots into the grid in its own colour and keeps them; the panel shows the amount and its percent of the total. At the end every colour lights together.',
    duration: (n, P) => durOf(n, P, 2.6),
    build(stage, data, U_, o) { return V.swarm.build.call({ split: true }, stage, data, U_, o); },
  });

  // ════════════════════════════════════════════════════════════════════════
  // 3 · LIQUID TUBES — glass tubes fill with liquid whose surface sloshes and settles (amplitude decays), bubbles rise,
  //     and the value floats on the surface. The camera eases toward the tube that is filling; the others dim.
  //     At the end every tube comes back into focus and the highlighted one glows.
  // ════════════════════════════════════════════════════════════════════════
  V.tubes = {
    minItems: 2, maxItems: 6,
    name: 'Liquid Tubes',
    limits: { label: 16, digits: 5 },
    narration: 'One sentence per tube while it fills and the others step back; add a note to a stat to show it as an explanation card. The last beat explains the highlighted (or last) tube.',
    use: 'Comparing levels against a capacity: how full each bucket is (budget used, storage, quota).',
    example: 'Budget used per team: each tube fills to its percent of allowance.',
    avoid: 'Values with no natural maximum, since the tube needs a full mark.',
    note: 'Liquid tubes: each tube fills with a sloshing liquid that settles, bubbles rise, and the value floats on the surface. Focus walks tube to tube while the camera leans in; at the end all tubes return and the highlight glows.',
    duration: (n, P) => durOf(n, P, 2.2),
    build(stage, data, _U, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P);
      const head = U.head(stage, data);
      const vmax = vmaxOf(items);
      const world = el('div', 'fx-world'); stage.append(world);
      const w = 132, Ht = 520, top = 330, span = Math.min(1380, n * 270);
      const gap = n > 1 ? (span - w) / (n - 1) : 0, left0 = 960 - span / 2;
      const end = S[n - 1] + B + 0.2;
      const yOf = (v) => top + Ht - 5 - (Math.abs(v) / vmax) * 0.84 * (Ht - 10), a0 = items[0], ax = left0 - 40;
      const ctx = [0, 0.5, 1].map((q) => ctxEl(world, 'ctx-tick', `${esc(a0.prefix || '')}${U.fmt(q * vmax, q * vmax >= 10 || q === 0 ? 0 : 1)}${esc(a0.suffix || '')}`, `left:${ax}px;top:${yOf(q * vmax)}px`));
      ctx.push(ctxEl(world, 'ctx-axis', '', `left:${ax + 14}px;top:${yOf(vmax)}px;height:${yOf(0) - yOf(vmax)}px`));
      if (data.yAxis) ctx.push(ctxEl(world, 'ctx-ytitle', esc(data.yAxis), `left:${ax - 130}px;top:${(yOf(0) + yOf(vmax)) / 2}px`));
      if (data.xAxis) ctx.push(ctxEl(world, 'ctx-xtitle', esc(data.xAxis), `left:960px;top:${top + Ht + 92}px`));
      // value sits on a fixed shelf above its tube, sized so the longest value fits between neighbours
      const room = n > 1 ? Math.min(300, gap) - 18 : 320;
      const tagFs = Math.min(...items.map((it) => fitFont(it, parsed(it).v, 58, room)));
      const fi = focusOf(items);
      const tubes = items.map((it, i) => {
        const cx = n > 1 ? left0 + w / 2 + i * gap : 960;
        const ac = it.highlight ? 'var(--secondary)' : U.accent(i);
        const box = el('div', 'tb' + (it.highlight ? ' hi' : ''));
        box.style.left = `${cx - w / 2}px`; box.style.top = `${top}px`; box.style.setProperty('--ac', ac);
        const bub = [...Array(7).keys()].map((j) => `<circle class="tb-b" r="${(3 + rnd(i * 9 + j) * 5).toFixed(1)}"/>`).join('');
        box.innerHTML = `<svg width="${w}" height="${Ht}" viewBox="0 0 ${w} ${Ht}">
          <defs><clipPath id="tbc${i}"><rect x="5" y="5" width="${w - 10}" height="${Ht - 10}" rx="${(w - 10) / 2}"/></clipPath>
          <linearGradient id="tbg${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ac)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--ac) 55%, var(--ink))"/></linearGradient></defs>
          <rect class="tb-glass" x="3" y="3" width="${w - 6}" height="${Ht - 6}" rx="${(w - 6) / 2}"/>
          <g clip-path="url(#tbc${i})"><path class="tb-back"/><path class="tb-liq" fill="url(#tbg${i})"/>${bub}</g>
          <rect class="tb-rim" x="3" y="3" width="${w - 6}" height="${Ht - 6}" rx="${(w - 6) / 2}"/>
          <rect class="tb-shine" x="${w * 0.2}" y="34" width="9" height="${Ht * 0.55}" rx="4.5"/></svg>`;
        const tag = el('div', 'tb-tag'); tag.style.left = `${cx}px`; tag.style.top = `${top - tagFs - 26}px`; tag.style.fontSize = `${tagFs}px`;
        const mark = el('div', 'tb-mark'); mark.style.left = `${cx - w / 2 - 14}px`; mark.style.width = `${w + 28}px`; world.append(mark);
        const call = it.note || i === fi ? callout(world, it) : null;
        if (call) { const right = cx < 1300; call.style.left = `${right ? cx + w / 2 + 24 : cx - w / 2 - 24}px`; call.style.top = `${top + 140}px`; call.classList.add(right ? 'to-right' : 'to-left'); }
        const lab = words(it.label, 'tb-label', 'mask'); lab.el.style.left = `${cx}px`; lab.el.style.top = `${top + Ht + 26}px`;
        world.append(box, tag, lab.el);
        const { v } = parsed(it);
        return { box, tag, lab, mark, call, cx, it, v, h: (Math.abs(v) / vmax) * 0.84, liq: box.querySelector('.tb-liq'), back: box.querySelector('.tb-back'), bubs: [...box.querySelectorAll('.tb-b')] };
      });
      const wave = (y0, amp, ph, t) => {
        let d = `M 0 ${Ht}`;
        for (let x = 0; x <= w; x += 6) d += ` L ${x} ${(y0 + Math.sin((x / w) * Math.PI * 2.2 + t * 4.2 + ph) * amp + Math.sin((x / w) * Math.PI * 4.6 - t * 2.6 + ph) * amp * 0.35).toFixed(2)}`;
        return d + ` L ${w} ${Ht} Z`;
      };
      return (f) => {
        const t = f / FPS;
        head(f);
        ctx.forEach((e) => { e.style.opacity = expoOut(win(f / FPS, 0.2, 0.6)).toFixed(3); });
        const k = activeAt(S, t);
        const resolve = inOut(win(t, end, 0.9));
        // camera: lean toward the tube being filled, ease back to centre at the end
        const camAt = (j) => (j < 0 ? 0 : (960 - tubes[j].cx) * 0.12);
        const ck = k < 0 ? 0 : lerp(camAt(k - 1), camAt(k), inOut(win(t, S[k] - 0.1, 0.9)));
        world.style.transform = `translateX(${(ck * (1 - resolve)).toFixed(1)}px) scale(${(1.03 - 0.03 * resolve + 0.012 * win(t, 0, 30)).toFixed(4)})`;
        tubes.forEach((tb, i) => {
          const s = S[i];
          const intro = expoOut(win(t, 0.15 + i * 0.08, 0.9));
          const fill = t < s ? 0 : backOut(win(t, s + 0.1, 1.3), 1.25);
          const L = tb.h * fill;
          const y0 = Ht - 5 - L * (Ht - 10);
          const settle = t < s ? 0 : Math.exp(-2.2 * Math.max(0, t - s - 0.5));
          const amp = 2.5 + 15 * settle * win(t, s, 0.3);
          tb.liq.setAttribute('d', wave(y0, amp, i, t));
          tb.back.setAttribute('d', wave(y0 - 6, amp * 0.8, i + 2.1, t * 0.8));
          tb.bubs.forEach((c, j) => {
            const sp = 60 + rnd(i * 7 + j) * 80, ph = rnd(i * 5 + j * 3) * (Ht - y0 + 1);
            const by = Ht - 8 - ((t * sp + ph) % Math.max(20, Ht - y0 - 10));
            c.setAttribute('cx', (w * (0.25 + 0.5 * rnd(i * 3 + j * 11)) + Math.sin(t * 3 + j) * 6).toFixed(1));
            c.setAttribute('cy', by.toFixed(1));
            c.style.opacity = L > 0.04 ? 0.5 : 0;
          });
          // focus walk (rule of one): the filling tube is sharp and lifts, the rest step back.
          // At the end the explained tube (highlight, else last) keeps the focus and its card.
          const focus = resolve > 0 ? (i === fi ? 1 : 0) : k === i ? 1 : 0;
          const dim = k < 0 ? 1 : focus ? 1 : lerp(0.38, 0.6, resolve);
          const blur = (1 - dim) * 3.2;
          const lift = focus * expoOut(win(t, resolve > 0 ? end : s, 0.6));
          tb.box.style.opacity = (intro * (t < s && k >= 0 ? 0.5 : dim)).toFixed(3);
          tb.box.style.transform = `translateY(${((1 - intro) * 60 - lift * 10).toFixed(1)}px) scale(${(1 + lift * 0.05).toFixed(4)})`;
          tb.box.style.transformOrigin = '50% 100%';
          // surface marker: a level line at the liquid top, so the height reads against the axis
          tb.mark.style.top = `${(top + y0).toFixed(1)}px`;
          tb.mark.style.opacity = (L > 0.02 ? focus * 0.9 : 0).toFixed(3);
          if (tb.call) {
            const on = (i === fi && resolve > 0) ? expoOut(win(t, end + 0.3, 0.6)) : (tb.it.note && k === i && resolve === 0 ? expoOut(win(t, s + 1.0, 0.5)) * (1 - inOut(win(t, s + B - 0.1, 0.3))) : 0);
            fx(tb.call, on, 0, 16, 8);
          }
          tb.box.style.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : '';
          const glow = tb.it.highlight ? resolve * (0.6 + 0.4 * Math.sin(t * 3)) : 0;
          tb.box.style.setProperty('--glow', glow.toFixed(3));
          const tk = expoOut(win(t, s + 0.25, 0.7));
          tb.tag.innerHTML = numHTML(tb.it, tb.v * clamp(fill));
          tb.tag.style.opacity = (tk * (t < s ? 0 : dim)).toFixed(3);
          tb.tag.style.filter = tk < 0.98 ? `blur(${((1 - tk) * 10).toFixed(1)}px)` : (blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : '');
          wordsAt(tb.lab, t, 0.35 + i * 0.08);
          tb.lab.el.style.opacity = dim.toFixed(3);
        });
      };
    },
  };

  // ════════════════════════════════════════════════════════════════════════
  // 4 · BENTO SPLIT — the board is the whole; each stat fills its own rounded tile, sized to its share, laid out as a
  //     bento grid (balanced splits along the longer side). Empty slots wait in place; the percent counts up as it fills.
  // ════════════════════════════════════════════════════════════════════════
  V.bubbles = {
    minItems: 2, maxItems: 6,
    name: 'Bento Split',
    limits: { label: 18, digits: 7 },
    use: 'Parts of one whole: how a total splits across categories, each share a tile sized to its percent.',
    example: 'Revenue by product line: five tiles fill the board, and the biggest tile is the biggest share.',
    avoid: 'Values that do not add up to a meaningful total, or very small shares under 3 percent (merge them into "Other").',
    narration: 'One sentence per tile as it fills its slot ("Hardware is 42 percent"). At the end the highlighted tile (or the biggest share) stays lit; its note shows as the explanation.',
    note: 'Bento split: the board is the whole. Empty slots wait in place, then each stat fills its own rounded tile, sized to its share, while its percent counts up. The newest tile is lit; at the end the key share stays in focus with its note.',
    duration: (n, P) => durOf(n, P, 2.4),
    build(stage, data, _U, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P);
      const head = U.head(stage, data);
      const vals = items.map((it) => Math.abs(parsed(it).v)), sum = Math.max(1e-9, vals.reduce((a, b) => a + b, 0));
      const share = vals.map((v) => (v / sum) * 100);
      const wgt = share.map((p) => Math.max(4, p));                  // tiny shares keep a readable tile
      // bento layout: split the board in two balanced groups along its longer side, again and again
      const R = [];
      const split = (ids, r) => {
        if (ids.length === 1) { R[ids[0]] = r; return; }
        const tot = ids.reduce((a, i) => a + wgt[i], 0);
        let best = 1, bestD = Infinity, run = 0;
        for (let j = 0; j < ids.length - 1; j++) { run += wgt[ids[j]]; const d = Math.abs(run - tot / 2); if (d < bestD) { bestD = d; best = j + 1; } }
        const A = ids.slice(0, best), Bq = ids.slice(best), fa = A.reduce((a, i) => a + wgt[i], 0) / tot;
        if (r.w >= r.h) { split(A, { x: r.x, y: r.y, w: r.w * fa, h: r.h }); split(Bq, { x: r.x + r.w * fa, y: r.y, w: r.w * (1 - fa), h: r.h }); }
        else { split(A, { x: r.x, y: r.y, w: r.w, h: r.h * fa }); split(Bq, { x: r.x, y: r.y + r.h * fa, w: r.w, h: r.h * (1 - fa) }); }
      };
      split([...Array(n).keys()].sort((a, b) => wgt[b] - wgt[a]), { x: 120, y: 282, w: 1680, h: 672 });
      const GAP = 9;
      const fi = (() => { const h = items.findIndex((it) => it.highlight); return h >= 0 ? h : share.indexOf(Math.max(...share)); })();
      const board = el('div', 'bn-board'); stage.append(board);
      const tiles = items.map((it, i) => {
        const r = R[i], x = r.x + GAP, y = r.y + GAP, w = r.w - 2 * GAP, h = r.h - 2 * GAP, m = Math.min(w, h);
        const slot = el('div', 'bn-slot'); Object.assign(slot.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` }); board.append(slot);
        const t = el('div', 'bn-tile' + (it.highlight ? ' hi' : ''));
        Object.assign(t.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
        t.style.setProperty('--ac', acc(it, i));
        const pctFs = clamp(m * 0.3, 30, 132), labFs = clamp(m * 0.085, 18, 34);
        const d = U.deltaOf(it) && h > 280 && w > 300 ? U.delta(U.deltaOf(it), 'md') : null;
        const noteIn = it.note && w > 440 && h > 320;
        t.innerHTML = `<div class="bn-pct" style="font-size:${pctFs.toFixed(0)}px"></div>
          <div class="bn-lab" style="font-size:${labFs.toFixed(0)}px">${esc(it.label)}</div>
          ${h > 200 && w > 220 && String(it.suffix).trim() !== '%' ? `<div class="bn-val" style="font-size:${(labFs * 0.9).toFixed(0)}px">${numHTML(it, vals[i])}</div>` : ''}
          ${noteIn ? `<p class="bn-note">${esc(it.note)}</p>` : ''}`;
        if (d) { const wrap = el('div', 'bn-delta'); wrap.append(d.el); t.append(wrap); }
        board.append(t);
        return { slot, t, pct: t.querySelector('.bn-pct'), note: t.querySelector('.bn-note'), d, noteIn };
      });
      // footer: what the whole is, and the focus tile's note when it does not fit inside the tile
      const a0 = items[0];
      const foot = el('div', 'bn-foot', `<span class="bn-total">Whole = ${esc(a0.prefix || '')}${U.fmt(sum, parsed(a0).dec)}${esc(a0.suffix || '')}${data.yAxis ? ` · ${esc(data.yAxis)}` : ''}</span>${items[fi].note && !tiles[fi].noteIn ? `<span class="bn-cap"><i style="background:${acc(items[fi], fi)}"></i><b>${esc(items[fi].label)}</b> ${esc(items[fi].note)}</span>` : ''}`);
      stage.append(foot);
      const cap = foot.querySelector('.bn-cap'), total = foot.querySelector('.bn-total');
      const end = S[n - 1] + B;
      return (f) => {
        const t = f / FPS;
        head(f);
        const k = activeAt(S, t), atEnd = expoOut(win(t, end, 0.7));
        fx(total, expoOut(win(t, 0.3, 0.7)), 0, 12, 6);
        if (cap) fx(cap, expoOut(win(t, end + 0.3, 0.6)), 0, 12, 6);
        tiles.forEach((T, i) => {
          const s = S[i], intro = expoOut(win(t, 0.15 + i * 0.06, 0.7));
          const o = expoOut(win(t, s, 0.45)), g = t < s ? 0 : backOut(win(t, s, 0.7), 1.4);
          T.slot.style.opacity = (intro * (1 - o) * 0.9).toFixed(3);
          const on = atEnd > 0 ? i === fi : i === k;
          const rest = t >= s ? (atEnd > 0 ? lerp(0.85, i === fi ? 1 : 0.5, atEnd) : on ? 1 : 0.85) : 0;
          T.t.style.opacity = (o * rest).toFixed(3);
          T.t.style.transform = `scale(${(0.86 + 0.14 * Math.min(1.02, g) + (on && atEnd > 0 ? 0.012 * atEnd : 0)).toFixed(4)})`;
          T.t.style.filter = o < 0.97 ? `blur(${((1 - o) * 8).toFixed(1)}px)` : '';
          T.t.classList.toggle('on', on);
          const p = share[i] * quartOut(win(t, s + 0.15, 0.9));
          T.pct.textContent = `${p.toFixed(share[i] < 10 ? 1 : 0)}%`;
          if (T.d) T.d.update(f, (s + 0.9) * FPS, 0);
          if (T.note) fx(T.note, i === fi ? expoOut(win(t, end + 0.3, 0.6)) : 0, 0, 10, 6);
        });
      };
    },
  };

  // ════════════════════════════════════════════════════════════════════════
  // 5 · SCALE ZOOM — each stat is a square whose AREA is the value, all growing from one corner. The newest square
  //     always fills the same frame: as it grows, the camera pulls back and the earlier squares shrink inside it, so
  //     you feel how much bigger it got. A side panel carries the number and "× vs first".
  // ════════════════════════════════════════════════════════════════════════
  V.scale = {
    minItems: 2, maxItems: 6,
    name: 'Scale Zoom',
    limits: { label: 16, digits: 6 },
    narration: 'One sentence per period; say the "× vs first" figure as it appears. Works best with values that grow.',
    use: 'How much bigger a value is than the one before: growth across periods.',
    example: 'Annual revenue by year: each year is a square that grows from the same corner.',
    avoid: 'Values that shrink or stay close together; the squares will not visibly grow.',
    note: 'Scale zoom: each value is a square whose area is the number, all growing from one corner. The newest square always fills the frame — the camera pulls back and the older squares shrink inside it, so you feel the growth.',
    duration: (n, P) => durOf(n, P),
    build(stage, data, _U, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P);
      const head = U.head(stage, data);
      const vmax = vmaxOf(items);
      const A = { x: 180, y: 975 }, DISP = 640;
      const side = items.map((it) => Math.max(0.02, Math.sqrt(Math.abs(parsed(it).v) / vmax)));
      const view = el('div', 'zs-view'); stage.append(view);
      const ctx = data.yAxis ? [ctxEl(stage, 'ctx-under', `Square area = ${esc(data.yAxis)}`, `left:${A.x}px;width:${DISP}px;top:${A.y + 22}px;text-align:left`)] : [];
      const sq = items.map((it, i) => {
        const e = el('div', 'zs-sq' + (it.highlight ? ' hi' : ''));
        e.style.setProperty('--ac', it.highlight ? 'var(--secondary)' : U.accent(i));
        e.innerHTML = `<span class="zs-tag">${esc(it.prefix || '')}${fmtVal(it, parsed(it).v)}${esc(it.suffix || '')}<em>${esc(it.label)}</em></span>`;
        view.append(e);
        return { e, tag: e.firstChild };
      });
      const panel = el('div', 'zs-panel'); stage.append(panel);
      const v0 = parsed(items[0]).v;
      const beats = items.map((it, i) => {
        const box = el('div', 'zs-beat');
        const num = el('div', 'zs-num' + (it.highlight ? ' hi' : '')); num.style.fontSize = `${fitFont(it, parsed(it).v, 184, 820)}px`;
        const lab = words(it.label, 'zs-label', 'track');
        box.append(num, lab.el);
        const v = parsed(it).v;
        let ratio = null;
        if (i > 0 && v0 !== 0) { ratio = el('div', 'zs-ratio', `<b>×${(v / v0).toFixed(v / v0 >= 10 ? 0 : 1)}</b> vs ${esc(items[0].label)}`); box.append(ratio); }
        const dl = U.deltaOf(it) ? U.delta(U.deltaOf(it), 'lg') : null;
        if (dl) { const w = el('div', 'zs-delta'); w.append(dl.el); box.append(w); }
        panel.append(box);
        return { box, num, lab, ratio, dl, it, v };
      });
      return (f) => {
        const t = f / FPS;
        head(f);
        ctx.forEach((e) => { e.style.opacity = expoOut(win(f / FPS, 0.2, 0.6)).toFixed(3); });
        const k = Math.max(0, activeAt(S, t));
        // camera zoom: the active square's side always maps to DISP pixels
        let cur = side[0];
        // the camera frames the biggest square shown so far, so a smaller later value never pushes squares off the plot
        for (let i = 1; i < n; i++) cur = lerp(cur, Math.max(cur, side[i]), inOut(win(t, S[i] + 0.05, 1.2)));
        const zoom = DISP / cur;
        sq.forEach((s, i) => {
          const g = expoOut(win(t, S[i] + 0.05, i === 0 ? 1.1 : 1.2));
          const px = side[i] * zoom * g;
          const active = i === k;
          s.e.style.left = `${A.x}px`; s.e.style.top = `${(A.y - px).toFixed(1)}px`;
          s.e.style.width = s.e.style.height = `${px.toFixed(1)}px`;
          s.e.style.visibility = g > 0.001 ? 'visible' : 'hidden';
          s.e.classList.toggle('on', active);
          s.e.style.zIndex = String(100 - Math.round(side[i] * 50));
          const fit = clamp((px - 90) / 80);
          s.px = px;
          s.tag.style.opacity = (fit * expoOut(win(t, S[i] + 0.5, 0.6))).toFixed(3);
          s.tag.style.fontSize = `${Math.min(30, 16 + px / 30).toFixed(1)}px`;
        });
        // corner tags of squares with almost the same size would stack: keep the active one, hide the crowded rest
        sq.forEach((s, i) => { if (i !== k && sq.some((o, j) => j !== i && o.px > s.px && o.px - s.px < 58 && (j === k || j > i))) s.tag.style.opacity = 0; });
        beats.forEach((b, i) => {
          const s = S[i], last = i === n - 1;
          const kk = expoOut(win(t, s + (i ? 0.35 : 0.1), 0.8)), x = last ? 0 : inOut(win(t, s + B - 0.05, 0.32));
          b.box.style.visibility = t >= s && (last || t < s + B + 0.5) ? 'visible' : 'hidden';
          const from = i > 0 ? beats[i - 1].v : 0;
          b.num.innerHTML = numHTML(b.it, lerp(from, b.v, quartOut(win(t, s + 0.05, 1.2))));
          TXT.track(b.num, kk, x);
          wordsAt(b.lab, t, s + 0.3, x);
          if (b.ratio) fx(b.ratio, expoOut(win(t, s + 1.05, 0.6)), x, 18, 8);
          if (b.dl) b.dl.update(f, (s + 1.3) * FPS, x);
        });
      };
    },
  };

  // ════════════════════════════════════════════════════════════════════════
  // 6 · COMET TRAIL — a glowing comet draws the line from value to value. The number rides on the comet and is the
  //     value of the line right under it, so it flows continuously between points. The camera tracks the comet with
  //     look-ahead space, pausing at each point where a pin drops; at the end it pulls back to show the whole path.
  // ════════════════════════════════════════════════════════════════════════
  V.comet = {
    minItems: 2, maxItems: 8,
    name: 'Comet Trail',
    limits: { label: 10, digits: 6 },
    narration: 'One sentence per point as the comet reaches it. To explain one point, tick Highlight on it and write a note: at the end the camera settles on it, the rest steps back and its card explains it.',
    use: 'A trend over time, where the order of the points matters.',
    example: 'Monthly active users across twelve months, drawn as a line through each month.',
    avoid: 'Unordered categories; the line implies a sequence.',
    note: 'Comet trail: a glowing comet draws the line; the number riding on it is the value of the line under it, so it flows between points, and a level line reads its height straight off the axis. Pins drop in at each point.',
    duration: (n, P) => durOf(n, P, 2.4),
    build(stage, data, _U, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P);
      const head = U.head(stage, data);
      const vmax = vmaxOf(items);
      const VW = 1920, VH = 860, VY = 210;
      const view = el('div', 'cm-view'); view.style.top = `${VY}px`; view.style.height = `${VH}px`; stage.append(view);
      const world = el('div', 'cm-world'); view.append(world);
      const X0 = 270, X1 = 1590, YB = 700, YT = 170;
      const pts = items.map((it, i) => ({ x: n > 1 ? X0 + (i * (X1 - X0)) / (n - 1) : 960, y: YB - (Math.abs(parsed(it).v) / vmax) * (YB - YT), v: parsed(it).v, it }));
      // Catmull-Rom → cubic Bézier per segment
      const segs = pts.slice(0, -1).map((p1, i) => {
        const p0 = pts[i - 1] || p1, p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        return { p1, c1: { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }, c2: { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }, p2 };
      });
      const bez = (s, u) => {
        const a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, c = 3 * (1 - u) * u * u, d = u ** 3;
        return { x: a * s.p1.x + b * s.c1.x + c * s.c2.x + d * s.p2.x, y: a * s.p1.y + b * s.c1.y + c * s.c2.y + d * s.p2.y };
      };
      const segD = (s) => `M ${s.p1.x} ${s.p1.y} C ${s.c1.x} ${s.c1.y} ${s.c2.x} ${s.c2.y} ${s.p2.x} ${s.p2.y}`;
      const fullD = segs.length ? segs.map((s, i) => (i ? segD(s).replace(/^M [^C]+/, '') : segD(s))).join(' ') : '';
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('width', VW); svg.setAttribute('height', VH); svg.setAttribute('class', 'cm-svg');
      svg.innerHTML = `<defs><linearGradient id="cmA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--primary);stop-opacity:.28"/><stop offset="1" style="stop-color:var(--primary);stop-opacity:0"/></linearGradient>
          <clipPath id="cmC"><rect class="cm-clip" x="0" y="0" width="0" height="${VH}"/></clipPath></defs>
        <g class="cm-grid">${[0, 1, 2, 3].map((j) => `<line x1="${X0 - 60}" x2="${X1 + 60}" y1="${YB - (j * (YB - YT)) / 3}" y2="${YB - (j * (YB - YT)) / 3}"/>`).join('')}</g>
        ${fullD ? `<path class="cm-area" clip-path="url(#cmC)" d="${fullD} L ${X1} ${YB} L ${pts[0].x} ${YB} Z"/>` : ''}
        <line class="cm-level"/>${segs.map((s) => `<path class="cm-glow" pathLength="1" d="${segD(s)}"/><path class="cm-line" pathLength="1" d="${segD(s)}"/>`).join('')}`;
      world.append(svg);
      const level = svg.querySelector('.cm-level');
      const axTag = el('div', 'cm-axtag'); world.append(axTag);
      // axis: value ticks on the gridlines and every period label along the baseline, visible from the start
      const a0 = items[0], tdec = vmax / 3 >= 10 ? 0 : 1;
      const axis = [0, 1, 2, 3].map((j) => { const e = el('div', 'cm-tick', `${esc(a0.prefix || '')}${U.fmt((j * vmax) / 3, j ? tdec : 0)}${esc(a0.suffix || '')}`); e.style.left = `${X1 + 80}px`; e.style.top = `${YB - (j * (YB - YT)) / 3}px`; world.append(e); return e; })
        .concat(pts.map((p) => { const e = el('div', 'cm-x', esc(p.it.label)); e.style.left = `${p.x}px`; e.style.top = `${YB + 34}px`; world.append(e); return e; }));
      // axis titles: what runs along the bottom, and what the height measures
      if (data.xAxis) { const e = el('div', 'cm-xt', esc(data.xAxis)); e.style.left = `${(X0 + X1) / 2}px`; e.style.top = `${YB + 80}px`; world.append(e); axis.push(e); }
      if (data.yAxis) { const e = el('div', 'cm-yt', esc(data.yAxis)); e.style.left = `1860px`; e.style.top = `${YT - 70}px`; world.append(e); axis.push(e); }
      const clip = svg.querySelector('.cm-clip'), glows = [...svg.querySelectorAll('.cm-glow')], lines = [...svg.querySelectorAll('.cm-line')];
      const pinFs = Math.min(...pts.map((p) => fitFont(p.it, p.v, 38, n > 1 ? (X1 - X0) / (n - 1) - 14 : 300)));
      const fi = focusOf(items), fp = pts[fi];
      const card = callout(world, fp.it);
      // anchored to the point: centred just above it (or under its value when the point is high), with a pointer to the dot
      const cx = clamp(fp.x, 210, 1710), above = fp.y > 380;
      card.style.left = `${cx}px`; card.style.top = `${above ? fp.y - 30 : fp.y + 78}px`;
      card.style.setProperty('--tail', `${(fp.x - cx).toFixed(1)}px`);
      card.classList.add(above ? 'pin-up' : 'pin-down');
      const pins = pts.map((p, i) => {
        const e = el('div', 'cm-pin' + (p.it.highlight ? ' hi' : ''));
        e.style.left = `${p.x}px`; e.style.top = `${p.y}px`;
        e.innerHTML = `<i class="cm-ring"></i><i class="cm-dot"></i><div class="cm-pl"><b style="font-size:${pinFs}px">${esc(p.it.prefix || '')}${fmtVal(p.it, p.v)}${esc(p.it.suffix || '')}</b></div>`;
        world.append(e);
        return { e, ring: e.querySelector('.cm-ring'), lab: e.querySelector('.cm-pl'), dot: e.querySelector('.cm-dot') };
      });
      const comet = el('div', 'cm-comet', '<i class="cm-halo"></i><i class="cm-head"></i>'); world.append(comet);
      const travel = Math.min(1.3, B * 0.55);
      const arrive = (i) => S[i] + 0.4;                              // comet reaches point i
      const end = arrive(n - 1) + 0.9;
      const where = (t) => {
        if (t <= arrive(0) || !segs.length) return { ...pts[0], v: pts[0].v, it: pts[0].it, seg: -1 };
        for (let i = 0; i < segs.length; i++) {
          const a = arrive(i + 1) - travel;
          if (t < a) return { ...pts[i], seg: i, u: 0 };
          if (t < arrive(i + 1)) { const u = inOut(win(t, a, travel)); const q = bez(segs[i], u); return { x: q.x, y: q.y, v: lerp(pts[i].v, pts[i + 1].v, u), it: pts[i + 1].it, seg: i, u }; }
        }
        const p = pts[n - 1]; return { ...p, seg: segs.length };
      };
      return (f) => {
        const t = f / FPS;
        head(f);
        axis.forEach((e) => { e.style.opacity = (0.9 * expoOut(win(f / FPS, 0.2, 0.6))).toFixed(3); });
        const c = where(t);
        // lines: done segments full, current one drawing
        lines.forEach((ln, i) => {
          const u = c.seg > i ? 1 : c.seg === i ? c.u || 0 : 0;
          ln.style.strokeDasharray = '1'; ln.style.strokeDashoffset = String(1 - u);
          glows[i].style.strokeDasharray = '1'; glows[i].style.strokeDashoffset = String(1 - u);
        });
        clip.setAttribute('width', Math.max(0, c.x).toFixed(1));
        // comet + riding number
        const born = expoOut(win(t, arrive(0) - 0.5, 0.6));
        comet.style.transform = `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px) scale(${born.toFixed(3)})`;
        const fade = 1 - inOut(win(t, end, 0.6)), focusK = expoOut(win(t, end, 0.8));
        comet.style.opacity = (0.25 + 0.75 * fade).toFixed(3);
        // last point reached: labels and the level line are pinned there, not riding the comet
        let li = -1; for (let i = 0; i < n; i++) if (t >= arrive(i)) li = i;
        const moving = c.seg >= 0 && c.seg < segs.length && (c.u || 0) > 0 && (c.u || 0) < 1;
        pins.forEach((p, i) => {
          const a = arrive(i);
          const k = expoOut(win(t, a - 0.05, 0.6));
          p.dot.style.transform = `translate(-50%, -50%) scale(${backOut(win(t, a - 0.05, 0.5), 2.2).toFixed(3)})`;
          const r = win(t, a, 0.9);
          p.ring.style.opacity = r > 0 && r < 1 ? (1 - r).toFixed(3) : 0;
          p.ring.style.transform = `translate(-50%, -50%) scale(${(0.4 + 2.6 * expoOut(r)).toFixed(3)})`;
          // label appears once at arrival and stays still; at the end only the explained point stays bright
          const dimEnd = i === fi ? 1 : 1 - 0.65 * focusK;
          fx(p.lab, k, 0, 10, 6);
          p.lab.style.opacity = (k * dimEnd).toFixed(3);
          p.dot.style.opacity = dimEnd.toFixed(3);
          p.e.classList.toggle('focus', i === fi && focusK > 0.5);
        });
        // level line: the comet's height read straight off the axis
        const lp = focusK > 0 ? fp : li >= 0 ? pts[li] : null;
        if (lp) {
          level.setAttribute('x1', X0 - 70); level.setAttribute('x2', lp.x.toFixed(1)); level.setAttribute('y1', lp.y.toFixed(1)); level.setAttribute('y2', lp.y.toFixed(1));
          axTag.innerHTML = numHTML(lp.it, lp.v);
          axTag.style.transform = `translate(${X0 - 84}px, ${lp.y.toFixed(1)}px) translate(-100%, -50%)`;
        }
        const lvl = lp ? (moving && focusK === 0 ? 0.25 : 1) * born : 0;
        level.style.opacity = (lvl * 0.9).toFixed(3); axTag.style.opacity = lvl.toFixed(3);
        fx(card, expoOut(win(t, end + 0.35, 0.6)), 0, 14, 8);
        world.style.transform = '';
      };
    },
  };

  // ════════════════════════════════════════════════════════════════════════
  // 6b · MARKED ZONES — the line is plotted first, then the stretches that need attention are shaded one by one:
  //     points below the target line are "missed" (auto), points with a note are "look here". Each zone rises as a
  //     band behind the line with a numbered badge and a card; the rest steps back. The end shows every zone at once.
  // ════════════════════════════════════════════════════════════════════════
  /** Runs of marked points → zones (max 3). kind 'miss' = below target, 'focus' = has a note. */
  const zonesOf = (items, target) => {
    const raw = String(target ?? '').replace(/,/g, '').trim(), tg = raw === '' ? NaN : parseFloat(raw), has = isFinite(tg);
    const kind = items.map((it) => (has && parsed(it).v < tg ? 'miss' : it.note ? 'focus' : null));
    const Z = [];
    kind.forEach((k, i) => { if (!k) return; const z = Z[Z.length - 1]; if (z && z.kind === k && z.b === i - 1) z.b = i; else Z.push({ kind: k, a: i, b: i }); });
    Z.forEach((z) => { const run = items.slice(z.a, z.b + 1); z.note = (run.find((it) => it.note) || {}).note || ''; z.hi = run.some((it) => it.highlight); });
    return { Z: Z.slice(0, 3), all: Z.length, tg: has ? tg : null };
  };
  const zonesDraw = 1.8;
  V.zones = {
    minItems: 3, maxItems: 8,
    name: 'Marked Zones',
    limits: { label: 10, digits: 6, note: 60 },
    use: 'A trend where some stretches need attention: missed targets, an outage, a campaign window, the part to discuss.',
    example: 'Weekly sales against a 300 target: the weeks below target are shaded as missed, and the launch week is marked with a note.',
    avoid: 'More than 3 marked areas (only the first 3 are shown), or data with no order.',
    narration: 'Describe the whole line first. Then one sentence per marked area as it is shaded ("weeks 3 and 4 missed the target"). The end shows every area together. Set a target line to mark misses automatically; give points a note to mark them yourself.',
    note: 'Marked zones: the line is plotted, then each area that needs attention rises as a shaded band with a numbered badge and a card. Points under the target are marked missed automatically; points with a note are marked to look at. The end shows all areas together.',
    duration: (n, P, data) => { const z = zonesOf((data && data.items) || [], data && data.target).Z.length; return Math.round((0.5 + zonesDraw + 0.4 + Math.max(1, z) * beat(P) * 1.1 + 2.6) * FPS); },
    build(stage, data, _U, o) {
      const items = data.items, n = items.length, B = beat(o.P);
      const head = U.head(stage, data);
      const { Z, all, tg } = zonesOf(items, data.target);
      const vals = items.map((it) => parsed(it).v), top0 = Math.max(1e-9, ...vals.map(Math.abs), tg || 0) * 1.05;
      const mag = Math.pow(10, Math.floor(Math.log10(top0))), vmax = (Math.ceil((top0 / mag) * 2) / 2) * mag;   // round axis top (150 / 300 / 450)
      const X0 = 270, X1 = 1590, YB = 820, YT = 420, step = n > 1 ? (X1 - X0) / (n - 1) : 0;
      const pts = items.map((it, i) => ({ x: n > 1 ? X0 + i * step : 960, y: YB - (Math.abs(vals[i]) / vmax) * (YB - YT), v: vals[i], it }));
      const zoneOf = (i) => Z.findIndex((z) => i >= z.a && i <= z.b);
      const a0 = items[0], fmtA = (v) => `${esc(a0.prefix || '')}${U.fmt(v, parsed(a0).dec)}${esc(a0.suffix || '')}`;
      // bands sit behind the line
      const bands = Z.map((z, j) => {
        const L = clamp(pts[z.a].x - Math.max(36, step / 2), X0 - 60, X1 + 60), R = clamp(pts[z.b].x + Math.max(36, step / 2), X0 - 60, X1 + 60);
        const b = el('div', `mz-band ${z.kind}`, `<i class="mz-badge">${j + 1}</i>`);
        Object.assign(b.style, { left: `${L}px`, width: `${R - L}px`, top: `${YT - 40}px`, height: `${YB - YT + 40}px` });
        stage.append(b);
        const span = z.a === z.b ? esc(items[z.a].label) : `${esc(items[z.a].label)} – ${esc(items[z.b].label)}`;
        const cnt = z.b - z.a + 1;
        const title = z.kind === 'miss' ? `Below target · ${cnt} ${cnt > 1 ? 'points' : 'point'}` : 'Look here';
        const card = el('div', `mz-card ${z.kind}`, `<em>${j + 1}</em><div><b>${title}</b><span>${span}</span>${z.note ? `<p>${esc(z.note)}</p>` : ''}</div>`);
        card.style.left = `${clamp((L + R) / 2, 300, 1620)}px`; card.style.top = `${YT - 52}px`;
        stage.append(card);
        return { b, card, z };
      });
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 1920); svg.setAttribute('height', 1080); svg.setAttribute('class', 'mz-svg');
      const segs = pts.slice(0, -1).map((p1, i) => { const p0 = pts[i - 1] || p1, p2 = pts[i + 1], p3 = pts[i + 2] || p2; return `C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6} ${p2.x} ${p2.y}`; });
      const d = `M ${pts[0].x} ${pts[0].y} ${segs.join(' ')}`;
      const tgY = tg != null ? YB - (Math.abs(tg) / vmax) * (YB - YT) : null;
      svg.innerHTML = `<g class="mz-grid">${[0, 1, 2, 3].map((j) => `<line x1="${X0 - 60}" x2="${X1 + 60}" y1="${YB - (j * (YB - YT)) / 3}" y2="${YB - (j * (YB - YT)) / 3}"/>`).join('')}</g>
        <path class="mz-area" d="${d} L ${pts[n - 1].x} ${YB} L ${pts[0].x} ${YB} Z"/>
        ${tgY != null ? `<line class="mz-target" x1="${X0 - 60}" x2="${X1 + 60}" y1="${tgY}" y2="${tgY}"/>` : ''}
        <path class="mz-line" pathLength="1" d="${d}"/>`;
      stage.append(svg);
      const line = svg.querySelector('.mz-line'), area = svg.querySelector('.mz-area');
      const ctx = [0, 1, 2, 3].map((j) => ctxEl(stage, 'mz-tick', fmtA((j * vmax) / 3), `left:${X1 + 80}px;top:${YB - (j * (YB - YT)) / 3}px`));
      if (tgY != null) ctx.push(ctxEl(stage, 'mz-ttag', `Target ${fmtA(tg)}`, `left:${X0 - 70}px;top:${tgY}px`));
      if (data.xAxis) ctx.push(ctxEl(stage, 'ctx-xtitle', esc(data.xAxis), `left:${(X0 + X1) / 2}px;top:${YB + 80}px`));
      const valFs = Math.min(...pts.map((p) => fitFont(p.it, p.v, 30, Math.max(90, step - 12))));
      const dots = pts.map((p, i) => {
        const miss = tg != null && p.v < tg;
        const e = el('div', 'mz-pt' + (miss ? ' miss' : '') + (zoneOf(i) >= 0 ? ' in' : ''), `<i></i><b style="font-size:${valFs}px">${numHTML(p.it, p.v)}</b>`);
        e.style.left = `${p.x}px`; e.style.top = `${p.y}px`; stage.append(e);
        const x = el('div', 'mz-x', esc(p.it.label)); x.style.left = `${p.x}px`; x.style.top = `${YB + 34}px`; stage.append(x);
        return { e, x, at: 0.5 + zonesDraw * (n > 1 ? i / (n - 1) : 1) };
      });
      const summary = el('div', 'mz-sum', all ? `<b>${all}</b> ${all > 1 ? 'areas' : 'area'} marked${tg != null ? ` · <b>${pts.filter((p) => p.v < tg).length}</b> below target` : ''}${all > 3 ? ' · first 3 shown' : ''}` : 'No marked areas: add a note to a point, or set a target line');
      stage.append(summary);
      const T1 = 0.5 + zonesDraw + 0.4, ZS = Z.map((_, j) => T1 + j * B * 1.1), END = T1 + Math.max(1, Z.length) * B * 1.1;
      return (f) => {
        const t = f / FPS;
        head(f);
        ctx.forEach((e) => { e.style.opacity = expoOut(win(t, 0.2, 0.6)).toFixed(3); });
        const drawn = inOut(win(t, 0.5, zonesDraw));
        line.style.strokeDasharray = '1'; line.style.strokeDashoffset = String(1 - drawn);
        area.style.opacity = (0.9 * expoOut(win(t, 0.5 + zonesDraw * 0.6, 0.8))).toFixed(3);
        let act = -1; ZS.forEach((s, j) => { if (t >= s) act = j; });
        const atEnd = t >= END;
        bands.forEach((bd, j) => {
          const k = expoOut(win(t, ZS[j], 0.7)), on = !atEnd && act === j;
          bd.b.style.opacity = (k * (atEnd ? 0.9 : on ? 1 : 0.55)).toFixed(3);
          bd.b.style.transform = `scaleY(${(0.2 + 0.8 * k).toFixed(4)})`;
          bd.b.classList.toggle('on', on);
          // a zone's card shows during its own beat; at the end only the highlighted (or last) zone keeps its card
          const keep = atEnd && (Z.some((z) => z.hi) ? bd.z.hi : j === Z.length - 1);
          const ck = on ? expoOut(win(t, ZS[j] + 0.25, 0.6)) : keep ? 1 : 0;
          fx(bd.card, ck, 0, 14, 8);
        });
        dots.forEach((dt, i) => {
          const k = expoOut(win(t, dt.at, 0.5)), zi = zoneOf(i);
          const dim = act < 0 || atEnd ? 1 : zi === act ? 1 : 0.35;
          dt.e.style.opacity = (k * dim).toFixed(3);
          dt.e.classList.toggle('focus', !atEnd && zi === act && act >= 0);
          dt.x.style.opacity = (expoOut(win(t, 0.2, 0.6)) * (dim < 1 ? 0.5 : 1)).toFixed(3);
        });
        fx(summary, expoOut(win(t, END + 0.2, 0.6)), 0, 12, 6);
      };
    },
  };

  // ════════════════════════════════════════════════════════════════════════
  // 7 · ODOMETER — every digit is a mechanical reel. Low digits spin more than high ones (as on a real counter),
  //     and each reel's blur follows its own speed. The finished number drops into a history rail below.
  //     (Kept by the owner's choice although Titles · Reel also uses reels: here it is place-value counting physics.)
  // ════════════════════════════════════════════════════════════════════════
  V.odometer = {
    minItems: 1, maxItems: 6,
    name: 'Odometer',
    limits: { label: 36, digits: 8 },
    narration: 'One sentence per total; the history rail keeps earlier totals for comparison.',
    use: 'One headline counter climbing to a final total (sign-ups, funds raised, visitors).',
    example: 'Total donations raised so far this year, counting up to the final figure.',
    avoid: 'Several numbers that need comparing; reels are read one at a time.',
    note: 'Odometer: each digit is a reel that spins and lands — the ones digit spins most, like a real counter, and blur follows each reel\'s speed. Finished numbers drop into a history rail.',
    duration: (n, P) => durOf(n, P),
    build(stage, data, _U, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P);
      const head = U.head(stage, data);
      const world = el('div', 'fx-world'); stage.append(world);
      const rail = el('div', 'od-rail'); world.append(rail);
      const ctx = data.yAxis ? [ctxEl(stage, 'ctx-under', esc(data.yAxis), 'left:0;right:0;top:250px')] : [];

      const beats = items.map((it) => {
        const { v, dec } = parsed(it);
        const chars = Array.from(U.fmt(v, dec));
        const digitAt = []; chars.forEach((c, ci) => { if (/\d/.test(c)) digitAt.push(ci); });
        const D = digitAt.length;
        const layer = el('div', 'od-layer' + (it.highlight ? ' hi' : ''));
        const halo = el('div', 'od-halo');
        const num = el('div', 'od-num');
        let html = it.prefix ? `<span class="od-aff">${esc(it.prefix)}</span>` : '';
        chars.forEach((c, ci) => {
          if (/\d/.test(c)) {
            const fromRight = D - 1 - digitAt.indexOf(ci);
            const spins = D - fromRight + 1;                       // ones digit spins most
            const strip = Array.from({ length: (spins + 1) * 10 }, (_, j) => `<span>${j % 10}</span>`).join('');
            html += `<span class="od-col" data-d="${c}" data-s="${spins}" data-r="${D - 1 - fromRight}"><span class="od-ghost">0</span><span class="od-strip">${strip}</span></span>`;
          } else html += `<span class="od-sep">${esc(c)}</span>`;
        });
        if (it.suffix) html += `<span class="od-aff">${esc(it.suffix)}</span>`;
        num.innerHTML = html;
        const lab = words(it.label, 'od-label', 'flip');
        const dl = U.deltaOf(it) ? U.delta(U.deltaOf(it), 'lg') : null;
        const col = el('div', 'od-stack'); col.append(num, lab.el);
        if (dl) { const w = el('div', 'od-delta'); w.append(dl.el); col.append(w); }
        layer.append(halo, col); world.append(layer);
        const chip = el('div', 'od-chip', `<b>${esc(it.prefix || '')}${U.fmt(v, dec)}${esc(it.suffix || '')}</b><span>${esc(it.label)}</span>`);
        rail.append(chip);
        const cols = [...num.querySelectorAll('.od-col')].map((c) => ({ strip: c.lastChild, d: +c.dataset.d, s: +c.dataset.s, r: +c.dataset.r }));
        return { layer, halo, col, num, cols, seps: [...num.querySelectorAll('.od-sep, .od-aff')], lab, dl, chip };
      });

      const reel = (t, s, c) => { const k = win(t, s + 0.15 + c.r * 0.05, 1.25 + c.s * 0.1); return quartOut(k) * (c.s * 10 + c.d); };

      return (f) => {
        const t = f / FPS;
        head(f);
        ctx.forEach((e) => { e.style.opacity = expoOut(win(f / FPS, 0.2, 0.6)).toFixed(3); });
        beats.forEach((b, i) => {
          const s = S[i], last = i === n - 1;
          const x = last ? 0 : inOut(win(t, s + B, 0.5));
          const on = t >= s - 0.05 && (last || t < s + B + 0.55);
          b.layer.style.visibility = on ? 'visible' : 'hidden';
          const k = expoOut(win(t, s, 0.8));
          b.layer.style.transform = `scale(${(1 + 0.035 * win(t, s, B + 1)).toFixed(4)})`;            // hold life: slow push-in
          b.col.style.opacity = clamp(k * (1 - x)).toFixed(3);
          b.col.style.transform = `translateY(${((1 - k) * 40 + x * 300).toFixed(1)}px) scale(${(1 - x * 0.62).toFixed(4)})`;   // drops toward the rail
          b.col.style.filter = x > 0.02 ? `blur(${(x * 10).toFixed(1)}px)` : '';
          b.cols.forEach((c) => {
            const p = reel(t, s, c), vel = Math.abs(p - reel(t - 1 / FPS, s, c));    // digits per frame
            c.strip.style.transform = `translateY(${(-p).toFixed(3)}em)`;
            c.strip.style.filter = vel > 0.04 ? `blur(${Math.min(9, vel * 7).toFixed(1)}px)` : '';
          });
          b.seps.forEach((e) => { e.style.opacity = expoOut(win(t, s + 0.9, 0.5)).toFixed(3); });
          wordsAt(b.lab, t, s + 0.45);
          if (b.dl) b.dl.update(f, (s + 1.45) * FPS, 0);
          const hp = win(t, s + 1.5, 1.4);
          b.halo.style.opacity = ((Math.sin(hp * Math.PI) * 0.9 + (hp > 0 ? 0.25 : 0)) * (1 - x)).toFixed(3);
          b.halo.style.transform = `translate(-50%, -50%) scale(${(0.7 + 0.5 * expoOut(hp)).toFixed(3)})`;
          if (!last) fx(b.chip, expoOut(win(t, s + B + 0.3, 0.7)), 0, 30, 10);
          else b.chip.style.opacity = 0;
        });
      };
    },
  };

  function mount(id) {
    const v = V[id];
    SM.mount({ id, name: v.name, minItems: v.minItems, maxItems: v.maxItems, note: v.note, use: v.use, example: v.example, avoid: v.avoid, narration: v.narration, limits: v.limits, duration: v.duration, build: v.build });
  }
  window.StatsFX = { mount, variants: V };
})();
