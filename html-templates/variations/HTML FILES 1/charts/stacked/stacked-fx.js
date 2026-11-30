/* Charts · Stacked bar — bars built from stacked segments with a total on top (based on our StackedBar), four motions.
 *   pour     — Layer Pour: each series pours in across every bar in a left-to-right wave, layer on layer
 *   explode  — Exploded View: the bars stand complete, split apart into floating segments with their values, then rejoin
 *   percent  — Percent Morph: absolute bars morph into 100% bars, the labels turning into shares
 *   ribbons  — Flow Ribbons: translucent ribbons join each series from bar to bar, showing how every part grows
 * Items: item 1 = series names ("Online, Retail, Partners"); each next item = a category with values "12, 8, 4".
 */
(function () {
  'use strict';
  const C = window.ChartKit;
  const { el, esc, clamp, lerp, win, expoOut, inOut, backOut, quartOut, fx, secs, fmt, svgEl, SERIES } = C;
  const X0 = 220, X1 = 1700, TOP = 300, Y = 860, PH = Y - TOP, GAP = 5;
  const dur = (extra = 0) => (n, P) => secs(0.8 + 3 * 0.9 * P.stagger + 1.6 + 2.5 * P.hold + extra);

  function stacks(stage, data, bwScale = 0.5) {
    const M = C.multi(data.items), n = M.rows.length, S = M.names.length;
    const slot = (X1 - X0) / Math.max(1, n), bw = Math.min(150, slot * bwScale);
    const g = C.svg(stage, 'ck-svg'); C.grid(g, X0 - 20, X1 + 20, TOP, Y);
    const hOf = (v) => (v / (M.maxTotal * 1.12)) * PH;
    const bars = M.rows.map((r, i) => {
      const x = X0 + slot * (i + 0.5);
      const segs = r.vals.map((v, s) => {
        const e = el('div', 'cs2-seg'); e.style.cssText = `left:${x - bw / 2}px;width:${bw}px;background:${SERIES[s]}`;
        const tag = el('div', 'cs2-tag', esc(fmt(r.f, v))); stage.append(e, tag);
        return { e, tag, v, s };
      });
      const total = el('div', 'cb-val', esc(fmt(r.f, r.total))), lab = el('div', 'cb-lab', esc(r.label));
      total.style.left = lab.style.left = `${x - 130}px`;
      stage.append(total, lab);
      return { r, x, segs, total, lab };
    });
    const legend = C.chips(stage, M.names);
    /** Lay out bar i: segment heights h[s] (px), extra gap between segments, returns top y. */
    const lay = (b, hs, gap = 0, lift = 0) => {
      let y = Y - lift;
      b.segs.forEach((sg, s) => {
        const h = Math.max(0, hs[s]);
        y -= h;
        const isTop = s === b.segs.length - 1 || hs.slice(s + 1).every((q) => q <= 0.5);
        sg.e.style.top = `${y.toFixed(1)}px`; sg.e.style.height = `${Math.max(0, h - GAP).toFixed(1)}px`;
        sg.e.style.borderRadius = isTop ? '14px 14px 4px 4px' : '4px';
        sg.e.style.opacity = h > 1 ? 1 : 0;
        sg.tag.style.left = `${b.x + bw / 2 + 14}px`; sg.tag.style.top = `${(y + h / 2 - 16).toFixed(1)}px`;
        y -= gap;
      });
      return y;
    };
    return { M, n, S, bars, legend, hOf, lay, bw };
  }
  const common = (B, t) => { B.bars.forEach((b, i) => fx(b.lab, expoOut(win(t, 0.3 + i * 0.05, 0.6)), 0, 14, 6)); fx(B.legend, expoOut(win(t, 0.3, 0.6)), 0, -10, 6); };

  const V = {};

  V.pour = {
    min: 3, max: 7,
    name: 'Layer Pour', note: 'Layer pour: each series pours in across every bar in a left-to-right wave, one layer on top of the last, and the totals count up as the final layer settles.',
    duration: dur(),
    build(stage, data, o) {
      const head = C.U.head(stage, data), B = stacks(stage, data);
      const at = (s, i) => 0.5 + s * 0.9 * o.P.stagger + i * 0.08, END = at(B.S, 0) + 0.3;
      return (f) => {
        const t = f / 30; head(f);
        B.bars.forEach((b, i) => {
          const hs = b.segs.map((sg) => B.hOf(sg.v) * backOut(win(t, at(sg.s, i), 0.7), 1.3));
          const top = B.lay(b, hs);
          b.segs.forEach((sg) => { sg.tag.style.opacity = 0; });
          const k = expoOut(win(t, END + i * 0.06, 0.6));
          b.total.style.top = `${(top - 60).toFixed(1)}px`; b.total.style.opacity = k.toFixed(3);
          b.total.textContent = fmt(b.r.f, b.r.total * k);
        });
        common(B, t);
      };
    },
  };

  V.explode = {
    min: 3, max: 7,
    name: 'Exploded View', note: 'Exploded view: the bars rise complete, then split apart into floating segments with their own values, hold for a beat, and close back together with the totals on top.',
    duration: dur(0.8),
    build(stage, data, o) {
      const head = C.U.head(stage, data), B = stacks(stage, data, 0.42);
      const OPEN = 1.6, CLOSE = OPEN + 1.0 + 1.6 * o.P.hold;
      return (f) => {
        const t = f / 30; head(f);
        const open = inOut(win(t, OPEN, 0.8)) * (1 - inOut(win(t, CLOSE, 0.7)));
        B.bars.forEach((b, i) => {
          const k = quartOut(win(t, 0.4 + i * 0.1, 0.9));
          const top = B.lay(b, b.segs.map((sg) => B.hOf(sg.v) * k), 34 * open, 0);
          b.segs.forEach((sg) => { sg.tag.style.opacity = open.toFixed(3); sg.tag.style.transform = `translateX(${((1 - open) * -10).toFixed(1)}px)`; sg.e.style.boxShadow = open > 0.05 ? `0 ${(14 * open).toFixed(1)}px ${(30 * open).toFixed(1)}px rgba(15,23,42,${(0.18 * open).toFixed(3)})` : ''; });
          const tk = expoOut(win(t, CLOSE + 0.5, 0.6));
          b.total.style.top = `${(top - 60).toFixed(1)}px`; b.total.style.opacity = tk.toFixed(3); b.total.textContent = fmt(b.r.f, b.r.total * tk);
        });
        common(B, t);
      };
    },
  };

  V.percent = {
    min: 3, max: 7,
    name: 'Percent Morph', note: 'Percent morph: the bars build with their real amounts, then all morph to the same height — a 100% bar each — and every segment label turns into its share.',
    duration: dur(1.0),
    build(stage, data, o) {
      const head = C.U.head(stage, data), B = stacks(stage, data);
      const M0 = 1.6 + 0.6 * o.P.hold, FULL = PH * 0.86;
      const axis = el('div', 'cs2-axis'); stage.append(axis);
      return (f) => {
        const t = f / 30; head(f);
        const m = inOut(win(t, M0, 1.2));
        B.bars.forEach((b, i) => {
          const k = quartOut(win(t, 0.4 + i * 0.1, 0.9));
          const hs = b.segs.map((sg) => lerp(B.hOf(sg.v), (sg.v / Math.max(1e-9, b.r.total)) * FULL, m) * k);
          const top = B.lay(b, hs);
          b.segs.forEach((sg) => {
            const share = Math.round((sg.v / Math.max(1e-9, b.r.total)) * 100);
            sg.tag.textContent = m > 0.5 ? `${share}%` : fmt(b.r.f, sg.v);
            sg.tag.style.opacity = (Math.abs(m - 0.5) * 2 * expoOut(win(t, M0 - 0.6, 0.4))).toFixed(3);
          });
          b.total.style.top = `${(top - 60).toFixed(1)}px`; b.total.style.opacity = (k * (1 - m)).toFixed(3); b.total.textContent = fmt(b.r.f, b.r.total);
        });
        axis.textContent = m > 0.5 ? 'Share of each total' : 'Amount';
        fx(axis, expoOut(win(t, 0.4, 0.6)), 0, 0, 6);
        common(B, t);
      };
    },
  };

  V.ribbons = {
    min: 3, max: 7,
    name: 'Flow Ribbons', note: 'Flow ribbons: the bars appear, then translucent ribbons sweep across joining each series from bar to bar, so you can follow how every part grows.',
    duration: dur(0.4),
    build(stage, data, o) {
      const head = C.U.head(stage, data), B = stacks(stage, data, 0.34);
      const sv = C.svg(stage, 'ck-svg'); stage.insertBefore(sv, stage.querySelector('.cs2-seg'));
      const clip = svgEl('clipPath', { id: 'cs2Clip' }, svgEl('defs', {}, sv));
      const cr = svgEl('rect', { x: X0 - 40, y: 0, width: 0, height: 1080 }, clip);
      const g = svgEl('g', { 'clip-path': 'url(#cs2Clip)' }, sv);
      const edges = (b) => { let y = Y; return b.segs.map((sg) => { const h = B.hOf(sg.v), e = { y0: y - h, y1: y }; y -= h; return e; }); };
      const E = B.bars.map(edges);
      for (let i = 0; i < B.n - 1; i++) for (let s = 0; s < B.S; s++) {
        const a = E[i][s], b = E[i + 1][s], xa = B.bars[i].x + B.bw / 2, xb = B.bars[i + 1].x - B.bw / 2, mx = (xa + xb) / 2;
        const p = svgEl('path', { class: 'cs2-rib', d: `M ${xa} ${a.y0} C ${mx} ${a.y0} ${mx} ${b.y0} ${xb} ${b.y0} L ${xb} ${b.y1} C ${mx} ${b.y1} ${mx} ${a.y1} ${xa} ${a.y1} Z` }, g);
        p.style.fill = SERIES[s];
      }
      const R0 = 0.4 + B.n * 0.1 + 0.6;
      return (f) => {
        const t = f / 30; head(f);
        B.bars.forEach((b, i) => {
          const k = backOut(win(t, 0.4 + i * 0.1, 0.7), 1.3);
          const top = B.lay(b, b.segs.map((sg) => B.hOf(sg.v) * k));
          b.segs.forEach((sg) => { sg.tag.style.opacity = 0; });
          b.total.style.top = `${(top - 60).toFixed(1)}px`; b.total.style.opacity = expoOut(win(t, R0 + 1.6, 0.6)).toFixed(3);
        });
        cr.setAttribute('width', (inOut(win(t, R0, 1.8)) * (X1 - X0 + 80)).toFixed(1));
        common(B, t);
      };
    },
  };

  const SET = {
    title: 'Charts · Stacked bar', item: 'Category', ph: ['Label (Q1) — item 1: anything', 'Values "12, 8, 4" — item 1: series names'], storageKey: 'chart-stacked-v2',
    newItem: { title: 'Q5', detail: '26, 10, 9', icon: 'chart' },
    variants: [
      { id: 'pour', file: 'v1-layer-pour.html', name: 'Layer Pour' },
      { id: 'explode', file: 'v2-exploded-view.html', name: 'Exploded View' },
      { id: 'percent', file: 'v3-percent-morph.html', name: 'Percent Morph' },
      { id: 'ribbons', file: 'v4-flow-ribbons.html', name: 'Flow Ribbons' },
    ],
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward', kicker: 'Revenue mix', heading: 'Revenue by channel, $M',
      items: [
        { title: 'Series', detail: 'Online, Retail, Partners', icon: 'layers' },
        { title: 'Q1', detail: '$12M, $8M, $4M', icon: 'chart' }, { title: 'Q2', detail: '$15M, $8M, $5M', icon: 'chart' },
        { title: 'Q3', detail: '$19M, $9M, $6M', icon: 'chart' }, { title: 'Q4', detail: '$24M, $9M, $8M', icon: 'chart' },
      ],
    },
  };
  window.StackedFX = { variants: V, set: SET, mount: C.mount(V, SET) };
})();
