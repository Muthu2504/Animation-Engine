/* Charts · Area — stacked bands over time (based on our AreaChart), four lively motions. Every variant keeps breathing
 * during its hold (a slow light sheen moves across the bands), so the frame is never frozen.
 *   stream — Live Stream: points arrive from the right while the chart scrolls, with a pulsing live dot and ticking value
 *   wave   — Wave Surface: the ridge is a spring string — points release, overshoot and ripple into each other, then settle
 *   depth  — Depth Stack: the bands float apart in 3D while the camera orbits, then collapse into the flat chart
 *   story  — Annotation Story: pins drop on the key moments (start, biggest jump, peak) and callout cards slide up in turn
 * Items: item 1 = series names ("Mobile, Desktop, Tablet"); each next item = a time point with values "12, 8, 3".
 */
(function () {
  'use strict';
  const C = window.ChartKit;
  const { el, esc, clamp, lerp, win, expoOut, inOut, backOut, quartOut, fx, secs, fmt, svgEl, smooth, SERIES } = C;
  const X0 = 240, X1 = 1640, TOP = 320, Y = 860, PH = Y - TOP;

  /** Geometry + one SVG per band, drawn from any set of ridge points. */
  function areas(stage, data) {
    const M = C.multi(data.items), n = M.rows.length, S = M.names.length;
    const xs = M.rows.map((_, i) => (n > 1 ? X0 + (i * (X1 - X0)) / (n - 1) : 960));
    const yOf = (v) => Y - (v / (M.maxTotal * 1.15)) * PH;
    const cum = M.names.map((_, s) => M.rows.map((r) => r.vals.slice(0, s + 1).reduce((a, b) => a + b, 0)));
    const world = el('div', 'ca-world'); stage.append(world);
    const base = C.svg(world, 'ck-svg'); C.grid(base, X0 - 40, X1 + 40, TOP, Y);
    const bands = M.names.map((name, s) => {
      const wrap = el('div', 'ca-band'); world.append(wrap);
      const sv = C.svg(wrap, 'ck-svg');
      sv.insertAdjacentHTML('afterbegin', `<defs><linearGradient id="caG${s}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${SERIES[s]};stop-opacity:.95"/><stop offset="1" style="stop-color:${SERIES[s]};stop-opacity:.5"/></linearGradient>
        <linearGradient id="caS${s}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <clipPath id="caC${s}"><path/></clipPath></defs>`);
      const fill = svgEl('path', { fill: `url(#caG${s})` }, sv);
      const sheen = svgEl('rect', { y: TOP - 100, width: 380, height: PH + 200, fill: `url(#caS${s})`, 'clip-path': `url(#caC${s})` }, sv);
      const edge = svgEl('path', { class: 'ca-edge' }, sv);
      return { s, name, wrap, sv, fill, sheen, clip: sv.querySelector(`#caC${s} path`), edge };
    });
    /** Draw every band from ridge points: pts[s] = [{x, y}] (stacked tops). */
    const draw = (pts, t) => bands.forEach((b) => {
      const top = pts[b.s], bot = b.s ? pts[b.s - 1] : top.map((p) => ({ x: p.x, y: Y }));
      const dd = b.s ? `${smooth(top)} L ${bot[bot.length - 1].x} ${bot[bot.length - 1].y} ${smooth([...bot].reverse()).replace(/^M/, 'L')} Z` : `${smooth(top)} L ${top[top.length - 1].x} ${Y} L ${top[0].x} ${Y} Z`;
      b.fill.setAttribute('d', dd); b.clip.setAttribute('d', dd); b.edge.setAttribute('d', smooth(top));
      b.sheen.setAttribute('x', (X0 - 400 + ((t * 260 + b.s * 300) % (X1 - X0 + 800))).toFixed(1));        // slow light sheen
    });
    const ridge = (s, h = (i) => 1) => xs.map((x, i) => ({ x, y: lerp(Y, yOf(cum[s][i]), h(i)) }));
    const labs = M.rows.map((r, i) => { const e = el('div', 'cl-lab', esc(r.label)); e.style.left = `${xs[i]}px`; world.append(e); return e; });
    const legend = C.chips(stage, M.names);
    return { M, n, S, xs, yOf, cum, bands, draw, ridge, labs, legend, world };
  }
  const intro = (A, t) => { fx(A.legend, expoOut(win(t, 0.3, 0.6)), 0, -10, 6); };
  const dur = (extra = 0) => (n, P) => secs(0.8 + n * 0.45 * P.stagger + 2.2 + 2.5 * P.hold + extra);

  const V = {};

  V.stream = {
    min: 4, max: 9,
    name: 'Live Stream', note: 'Live stream: the chart behaves like real-time analytics — points arrive from the right while the chart scrolls, a live dot pulses at the leading edge and its value ticks up.',
    duration: dur(0.6),
    build(stage, data, o) {
      const head = C.U.head(stage, data), A = areas(stage, data);
      const step = A.n > 1 ? (X1 - X0) / (A.n - 1) : 0, SD = 0.55 * o.P.stagger, T0 = 0.5;
      A.world.style.clipPath = `inset(0 ${1920 - X1 - 60}px 0 ${X0 - 40}px)`;
      const live = el('div', 'ca-live', '<i></i>LIVE'); stage.append(live);
      const dot = el('div', 'ca-dot'), tick = el('div', 'ca-tick'); stage.append(dot, tick);
      return (f) => {
        const t = f / 30; head(f); intro(A, t);
        const raw = clamp((t - T0) / SD, 0, A.n - 1), i0 = Math.floor(raw), k = i0 + quartOut(raw - i0);
        const xAt = (i) => X1 - (k - i) * step;
        const pts = A.bands.map((b) => {
          const p = []; for (let i = 0; i <= Math.min(A.n - 1, i0 + 1); i++) p.push({ x: xAt(i), y: A.yOf(A.cum[b.s][i]) });
          if (p.length === 1) p.unshift({ x: p[0].x - step, y: p[0].y });
          return p;
        });
        A.draw(pts, t);
        A.labs.forEach((e, i) => { const x = xAt(i); e.style.left = `${x}px`; e.style.opacity = i <= k + 0.2 && x > X0 - 60 ? 1 : 0; });
        const fr = k - i0, vNow = lerp(A.cum[A.S - 1][i0], A.cum[A.S - 1][Math.min(A.n - 1, i0 + 1)], fr), tp = { x: X1, y: A.yOf(vNow) }, end = t >= T0 + (A.n - 1) * SD + 0.4;
        Object.assign(dot.style, { left: `${tp.x}px`, top: `${tp.y}px` });
        dot.style.transform = `translate(-50%, -50%) scale(${(1 + 0.25 * Math.sin(t * 6)).toFixed(3)})`;
        const lastRow = A.M.rows[Math.min(A.n - 1, Math.round(k))];
        tick.textContent = fmt(lastRow.f, vNow);
        Object.assign(tick.style, { left: `${tp.x + 26}px`, top: `${tp.y - 70}px` });
        live.style.opacity = end ? (1 - win(t, T0 + (A.n - 1) * SD + 0.4, 0.6)).toFixed(3) : expoOut(win(t, 0.2, 0.4)).toFixed(3);
        live.firstChild.style.opacity = (0.4 + 0.6 * Math.abs(Math.sin(t * 3))).toFixed(3);
      };
    },
  };

  V.wave = {
    min: 4, max: 9,
    name: 'Wave Surface', note: 'Wave surface: the ridge is a physical spring string — each point is released in turn, overshoots and pulls its neighbours, the wave ripples across and settles, then the surface keeps breathing.',
    duration: dur(),
    build(stage, data, o) {
      const head = C.U.head(stage, data), A = areas(stage, data);
      const total = dur()(A.n + 1, o.P) + 30, rel = (i) => 0.5 + i * 0.14 * o.P.stagger;
      const H = [];                                                                // baked spring simulation, per frame
      let h = new Array(A.n).fill(0), v = new Array(A.n).fill(0);
      for (let fr = 0; fr <= total; fr++) {
        for (let sub = 0; sub < 4; sub++) {
          const dt = 1 / 120, t = fr / 30 + sub * dt;
          const nh = h.slice();
          for (let i = 0; i < A.n; i++) {
            const target = t >= rel(i) ? 1 : 0, l = h[i - 1] ?? h[i], r = h[i + 1] ?? h[i];
            const acc = 55 * (target - h[i]) + 38 * (l + r - 2 * h[i]) - 7 * v[i];
            v[i] += acc * dt; nh[i] = h[i] + v[i] * dt;
          }
          h = nh;
        }
        H.push(h.slice());
      }
      return (f) => {
        const t = f / 30; head(f); intro(A, t);
        const hh = H[Math.min(H.length - 1, Math.max(0, Math.round(f)))];
        const breathe = (i) => 1 + 0.012 * Math.sin(t * 1.6 - i * 0.7) * win(t, rel(A.n - 1) + 1.5, 1);
        A.draw(A.bands.map((b) => A.ridge(b.s, (i) => Math.max(0, hh[i]) * breathe(i))), t);
        A.labs.forEach((e, i) => fx(e, expoOut(win(t, rel(i), 0.5)), 0, 12, 6));
      };
    },
  };

  V.depth = {
    min: 4, max: 9,
    name: 'Depth Stack', note: 'Depth stack: the bands float apart in 3D space as separate glass layers while the camera slowly orbits round them, then they collapse together into the flat stacked chart.',
    duration: dur(1.0),
    build(stage, data, o) {
      const head = C.U.head(stage, data), A = areas(stage, data);
      A.world.classList.add('ca-3d');
      const COL = 2.2 + A.S * 0.4 + 1.0 * o.P.hold;
      return (f) => {
        const t = f / 30; head(f); intro(A, t);
        A.draw(A.bands.map((b) => A.ridge(b.s)), t);
        const c = inOut(win(t, COL, 1.4)), orbit = Math.sin(t * 0.5) * 6;
        A.world.style.transform = `perspective(2200px) rotateX(${lerp(52, 0, c).toFixed(2)}deg) rotateZ(${lerp(-22 + orbit, 0, c).toFixed(2)}deg) scale(${lerp(0.82, 1, c).toFixed(4)})`;
        A.bands.forEach((b) => {
          const k = backOut(win(t, 0.4 + b.s * 0.45 * o.P.stagger, 0.9), 1.3);
          b.wrap.style.transform = `translateZ(${(lerp(b.s * 150 + 40, 0, c) * clamp(k)).toFixed(1)}px) translateY(${((1 - Math.min(1, k)) * 120).toFixed(1)}px)`;
          b.wrap.style.opacity = clamp(k * 1.5).toFixed(3);
          b.wrap.style.filter = c < 0.99 ? `drop-shadow(0 ${(30 * (1 - c)).toFixed(0)}px ${(40 * (1 - c)).toFixed(0)}px rgba(15,23,42,.22))` : '';
        });
        A.labs.forEach((e) => { e.style.opacity = c.toFixed(3); });
      };
    },
  };

  V.story = {
    min: 4, max: 9,
    name: 'Annotation Story', note: 'Annotation story: the area rises, then like a presenter, pins drop onto the key moments — the start, the biggest jump and the peak — and a callout card slides up for each, one at a time.',
    duration: dur(1.6),
    build(stage, data, o) {
      const head = C.U.head(stage, data), A = areas(stage, data);
      const tot = A.cum[A.S - 1], f0 = A.M.rows[0].f;
      let jump = 1; for (let i = 1; i < A.n; i++) if (tot[i] - tot[i - 1] > tot[jump] - tot[jump - 1]) jump = i;
      let peak = 0; tot.forEach((v, i) => { if (v > tot[peak]) peak = i; });
      const notes = [[0, 'Start', fmt(f0, tot[0])], [jump, 'Biggest jump', `+${fmt(f0, tot[jump] - tot[jump - 1])}`], [peak, 'Peak', fmt(f0, tot[peak])]]
        .filter((n, i, arr) => arr.findIndex((m) => m[0] === n[0]) === i);
      const sv = C.svg(A.world, 'ck-svg');
      const pins = notes.map(([i, title, value]) => {
        const x = A.xs[i], y = A.yOf(tot[i]);
        const line = svgEl('line', { x1: x, x2: x, y1: y, y2: Y, class: 'ca-pinline' }, sv);
        const dot = el('div', 'ca-pin'); Object.assign(dot.style, { left: `${x}px`, top: `${y}px` });
        const card = el('div', 'ca-note', `<span>${esc(title)}</span><b>${esc(value)}</b><em>${esc(A.M.rows[i].label)}</em>`);
        Object.assign(card.style, { left: `${Math.min(1560, Math.max(260, x))}px`, top: `${y - 40}px` });
        A.world.append(dot, card);
        return { line, dot, card };
      });
      const RISE = 0.4, N0 = RISE + 1.4, B = (0.7 + 0.9 * o.P.hold) * o.P.stagger;
      return (f) => {
        const t = f / 30; head(f); intro(A, t);
        const r = expoOut(win(t, RISE, 1.2));
        A.draw(A.bands.map((b) => A.ridge(b.s, (i) => clamp(r * 1.35 - i * 0.05))), t);
        A.labs.forEach((e, i) => fx(e, expoOut(win(t, 0.3 + i * 0.05, 0.6)), 0, 12, 6));
        pins.forEach((p, j) => {
          const a = N0 + j * B, k = win(t, a, 0.5), active = t < N0 + (j + 1) * B || j === pins.length - 1;
          p.dot.style.opacity = clamp(k * 3).toFixed(3);
          p.dot.style.transform = `translate(-50%, -50%) translateY(${((1 - Math.min(1, backOut(k, 2.4))) * -60).toFixed(1)}px)`;
          p.line.style.opacity = (expoOut(win(t, a + 0.2, 0.4)) * 0.8).toFixed(3);
          fx(p.card, expoOut(win(t, a + 0.25, 0.6)), 0, 30, 10);
          p.card.style.opacity = (parseFloat(p.card.style.opacity) * (active ? 1 : 0.35)).toFixed(3);
          p.card.style.transform += ' translate(-50%, -100%)';
        });
      };
    },
  };

  const SET = {
    title: 'Charts · Area', item: 'Point', ph: ['Label (Jan) — item 1: anything', 'Values "12, 8, 3" — item 1: series names'], storageKey: 'chart-area-v3',
    newItem: { title: 'Jul', detail: '38, 13, 6', icon: 'chart' },
    variants: [
      { id: 'stream', file: 'v1-live-stream.html', name: 'Live Stream' },
      { id: 'wave', file: 'v2-wave-surface.html', name: 'Wave Surface' },
      { id: 'depth', file: 'v3-depth-stack.html', name: 'Depth Stack' },
      { id: 'story', file: 'v4-annotation-story.html', name: 'Annotation Story' },
    ],
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward', kicker: 'Usage', heading: 'Sessions by device, thousands',
      items: [
        { title: 'Series', detail: 'Mobile, Desktop, Tablet', icon: 'layers' },
        { title: 'Jan', detail: '12k, 8k, 3k', icon: 'chart' }, { title: 'Feb', detail: '15k, 9k, 3k', icon: 'chart' }, { title: 'Mar', detail: '16k, 9k, 4k', icon: 'chart' },
        { title: 'Apr', detail: '24k, 10k, 4k', icon: 'chart' }, { title: 'May', detail: '29k, 11k, 5k', icon: 'chart' }, { title: 'Jun', detail: '35k, 12k, 5k', icon: 'chart' },
      ],
    },
  };
  window.AreaFX = { variants: V, set: SET, mount: C.mount(V, SET) };
})();
