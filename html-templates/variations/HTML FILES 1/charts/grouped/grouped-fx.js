/* Charts · Grouped bar — 2–3 series side by side in each category (based on our GroupedBar), four motions.
 *   emerge  — Emerge from Behind: the first series rises, then each next series slides out from behind it and grows
 *   diff    — Difference Brackets: all bars rise, then a bracket draws between each pair and the gap pops as "+12"
 *   wave    — Centre-out Wave: the bars rise in a wave that spreads from the middle group to the edges
 *   lanes   — Lane Highlight: each series in turn lights up across all groups while the others go grey, its average called out
 * Items: item 1 = series names ("2025, 2026"); each next item = a category with values "72, 84".
 */
(function () {
  'use strict';
  const C = window.ChartKit;
  const { el, esc, clamp, lerp, win, expoOut, inOut, backOut, quartOut, fx, secs, fmt, svgEl, SERIES } = C;
  const X0 = 220, X1 = 1700, TOP = 300, Y = 860, PH = Y - TOP;
  const dur = (extra = 0) => (n, P) => secs(0.8 + n * 0.25 * P.stagger + 2.0 + 2.5 * P.hold + extra);

  function groups(stage, data) {
    const M = C.multi(data.items), n = M.rows.length, S = M.names.length;
    const slot = (X1 - X0) / Math.max(1, n), bw = Math.min(92, (slot * 0.72) / S), gap = 10;
    const g = C.svg(stage, 'ck-svg'); C.grid(g, X0 - 20, X1 + 20, TOP, Y);
    const hOf = (v) => (v / (M.maxVal * 1.15)) * PH;
    const cols = M.rows.map((r, i) => {
      const cx = X0 + slot * (i + 0.5), w = S * bw + (S - 1) * gap;
      const lab = el('div', 'cb-lab', esc(r.label)); lab.style.left = `${cx - 130}px`; stage.append(lab);
      const bars = r.vals.map((v, s) => {
        const x = cx - w / 2 + s * (bw + gap), h = hOf(v);
        const b = el('div', 'cg-bar'); b.style.cssText = `left:${x}px;top:${Y - h}px;width:${bw}px;height:${h}px;--c:${SERIES[s]}`;
        const val = el('div', 'cg-val', esc(fmt(r.f, v))); val.style.cssText = `left:${x + bw / 2 - 80}px;top:${Y - h - 48}px`;
        stage.append(b, val);
        return { b, val, v, h, x, s };
      });
      return { r, cx, lab, bars };
    });
    const legend = C.chips(stage, M.names);
    return { M, n, S, cols, legend, bw, gap };
  }
  const grow = (bar, k) => { bar.b.style.transform = `scaleY(${k.toFixed(4)})`; bar.val.style.opacity = clamp((k - 0.6) * 3).toFixed(3); bar.val.style.transform = `translateY(${((1 - Math.min(1, k)) * bar.h).toFixed(1)}px)`; };
  const common = (G, t) => { G.cols.forEach((c, i) => fx(c.lab, expoOut(win(t, 0.3 + i * 0.05, 0.6)), 0, 14, 6)); fx(G.legend, expoOut(win(t, 0.3, 0.6)), 0, -10, 6); };

  const V = {};

  V.emerge = {
    min: 3, max: 7,
    name: 'Emerge from Behind', note: 'Emerge from behind: the first series rises in every group, then each next series slides out from behind it and grows to its own height.',
    duration: dur(0.6),
    build(stage, data, o) {
      const head = C.U.head(stage, data), G = groups(stage, data);
      const at = (s, i) => 0.5 + s * 1.0 * o.P.stagger + i * 0.07;
      return (f) => {
        const t = f / 30; head(f);
        G.cols.forEach((c, i) => c.bars.forEach((bar) => {
          if (bar.s === 0) { grow(bar, backOut(win(t, at(0, i), 0.7), 1.4)); return; }
          const k = inOut(win(t, at(bar.s, i), 0.8)), back = c.bars[0];
          bar.b.style.transform = `translateX(${((1 - k) * (back.x - bar.x)).toFixed(1)}px) scaleY(${lerp(Math.min(1, back.h / Math.max(1, bar.h)), 1, k).toFixed(4)})`;
          bar.b.style.zIndex = k < 1 ? '1' : '3'; bar.b.style.opacity = t >= at(bar.s, i) ? 1 : 0;
          bar.val.style.opacity = expoOut(win(t, at(bar.s, i) + 0.6, 0.4)).toFixed(3); bar.val.style.transform = '';
        }));
        common(G, t);
      };
    },
  };

  V.diff = {
    min: 3, max: 7,
    name: 'Difference Brackets', note: 'Difference brackets: all bars rise, then group by group a bracket draws between the two bars and the gap pops as a "+12" label; the winning bar glows.',
    duration: dur(1.2),
    build(stage, data, o) {
      const head = C.U.head(stage, data), G = groups(stage, data);
      const sv = C.svg(stage, 'ck-svg');
      const marks = G.cols.map((c) => {
        const a = c.bars[0], b = c.bars[c.bars.length - 1], hiB = a.v >= b.v ? a : b, loB = hiB === a ? b : a;
        const x = c.cx + (G.S * G.bw + (G.S - 1) * G.gap) / 2 + 22, y0 = Y - hiB.h, y1 = Y - loB.h;
        const path = svgEl('path', { class: 'cg-brk', pathLength: 1, d: `M ${x - 12} ${y0} L ${x} ${y0} L ${x} ${y1} L ${x - 12} ${y1}` }, sv);
        const d = b.v - a.v, tag = el('div', 'cg-diff' + (d >= 0 ? ' up' : ' down'), `${d >= 0 ? '+' : '−'}${esc(fmt(c.r.f, Math.abs(d)))}`);
        Object.assign(tag.style, { left: `${x + 12}px`, top: `${(y0 + y1) / 2 - 22}px` }); stage.append(tag);
        return { path, tag, win: hiB };
      });
      const D0 = 0.5 + G.n * 0.1 + 1.0;
      return (f) => {
        const t = f / 30; head(f);
        G.cols.forEach((c, i) => c.bars.forEach((bar) => grow(bar, backOut(win(t, 0.5 + i * 0.1 + bar.s * 0.12, 0.8), 1.3))));
        marks.forEach((m, i) => {
          const a = D0 + i * 0.4 * o.P.stagger, k = expoOut(win(t, a, 0.5));
          m.path.style.strokeDasharray = '1'; m.path.style.strokeDashoffset = String(1 - k);
          const q = win(t, a + 0.35, 0.4); m.tag.style.opacity = clamp(q * 3).toFixed(3); m.tag.style.transform = `scale(${backOut(q, 2.4).toFixed(3)})`;
          m.win.b.classList.toggle('glow', t >= a + 0.3);
        });
        common(G, t);
      };
    },
  };

  V.wave = {
    min: 3, max: 7,
    name: 'Centre-out Wave', note: 'Centre-out wave: the bars rise in a wave that starts at the middle group and spreads to both edges, each bar springing slightly past its value before it settles.',
    duration: dur(),
    build(stage, data, o) {
      const head = C.U.head(stage, data), G = groups(stage, data);
      const mid = (G.n - 1) / 2;
      return (f) => {
        const t = f / 30; head(f);
        G.cols.forEach((c, i) => c.bars.forEach((bar) => grow(bar, backOut(win(t, 0.5 + Math.abs(i - mid) * 0.22 * o.P.stagger + bar.s * 0.08, 0.9), 1.8))));
        common(G, t);
      };
    },
  };

  V.lanes = {
    min: 3, max: 7,
    name: 'Lane Highlight', note: 'Lane highlight: all bars rise, then each series in turn lights up across every group while the others go grey, with its average called out above.',
    duration: dur(1.6),
    build(stage, data, o) {
      const head = C.U.head(stage, data), G = groups(stage, data);
      const avg = G.M.names.map((name, s) => { const vals = G.M.rows.map((r) => r.vals[s]); const m = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length); const e = el('div', 'cg-avg', `<i style="background:${SERIES[s]}"></i>${esc(name)} <b>avg ${esc(fmt(G.M.rows[0].f, Math.round(m * 10) / 10))}</b>`); stage.append(e); return e; });
      const B = (0.6 + 1.0 * o.P.hold) * o.P.stagger, F = (s) => 1.8 + s * B, END = F(G.S);
      return (f) => {
        const t = f / 30; head(f);
        let k = -1; G.M.names.forEach((_, s) => { if (t >= F(s)) k = s; });
        const done = win(t, END, 0.5);
        G.cols.forEach((c, i) => c.bars.forEach((bar) => {
          grow(bar, quartOut(win(t, 0.5 + i * 0.08, 0.9)));
          const on = k === bar.s && done < 1, dim = k >= 0 && !on && done < 1;
          bar.b.classList.toggle('glow', on); bar.b.classList.toggle('ghost', dim);
          bar.val.style.opacity = (parseFloat(bar.val.style.opacity) * (dim ? 0.3 : 1)).toFixed(3);
        }));
        avg.forEach((e, s) => fx(e, k === s && done < 1 ? expoOut(win(t, F(s) + 0.2, 0.5)) : 0, 0, 14, 8));
        common(G, t);
      };
    },
  };

  const SET = {
    title: 'Charts · Grouped bar', item: 'Group', ph: ['Label (Europe) — item 1: anything', 'Values "72, 84" — item 1: series names'], storageKey: 'chart-grouped-v2',
    newItem: { title: 'Africa', detail: '55, 63', icon: 'chart' },
    variants: [
      { id: 'emerge', file: 'v1-emerge-from-behind.html', name: 'Emerge from Behind' },
      { id: 'diff', file: 'v2-difference-brackets.html', name: 'Difference Brackets' },
      { id: 'wave', file: 'v3-centre-out-wave.html', name: 'Centre-out Wave' },
      { id: 'lanes', file: 'v4-lane-highlight.html', name: 'Lane Highlight' },
    ],
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward', kicker: 'Benchmark', heading: 'Customer satisfaction by region, 2025 vs 2026',
      items: [
        { title: 'Series', detail: '2025, 2026', icon: 'layers' },
        { title: 'N. America', detail: '72, 84', icon: 'chart' }, { title: 'Europe', detail: '68, 79', icon: 'chart' },
        { title: 'Asia-Pacific', detail: '61, 77', icon: 'chart' }, { title: 'Latin America', detail: '58, 66', icon: 'chart' },
      ],
    },
  };
  window.GroupedFX = { variants: V, set: SET, mount: C.mount(V, SET) };
})();
