/* Charts — shared kit for every chart template (bar/, line/, donut/ …).
 * Reuses the process-steps shell (player, editor, themes) and its motion kit (curves, text treatments).
 * Items: title = label ("Jan"), detail = value ("$42k", "18%", "1,200") — prefix/suffix are kept for display.
 */
(function () {
  'use strict';
  const SM = window.StepsMotion, U = SM.U, K = window.StepsFX.kit;
  const NS = 'http://www.w3.org/2000/svg';

  const parse = (s) => {
    const m = /^\s*([^\d\-.]*)(-?[\d.,]+)\s*(.*)$/.exec(String(s ?? ''));
    if (!m) return { v: 0, pre: '', suf: '', dec: 0 };
    const raw = m[2].replace(/,/g, ''), dot = raw.indexOf('.');
    return { v: parseFloat(raw) || 0, pre: m[1], suf: m[3], dec: dot >= 0 ? Math.min(2, raw.length - dot - 1) : 0 };
  };
  const fmt = (p, v) => `${p.pre}${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: p.dec, maximumFractionDigits: p.dec })}${p.suf}`;
  /** Items → [{label, v, pre, suf, dec, i}] plus max and the index of the highlight (largest value). */
  const data = (items) => {
    const d = items.map((it, i) => ({ label: it.title, ...parse(it.detail), i }));
    const max = Math.max(1e-9, ...d.map((x) => x.v));
    const hi = d.reduce((b, x) => (x.v > d[b].v ? x.i : b), 0);
    return { d, max, hi };
  };
  const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.append(e); return e; };
  const svg = (stage, cls, w = 1920, h = 1080) => svgEl('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}`, class: cls }, stage);
  /** Smooth path through points (Catmull-Rom → cubic Bézier). */
  const smooth = (pts, k = 0.18) => pts.map((p, i) => {
    if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const p0 = pts[i - 2] || pts[i - 1], p1 = pts[i - 1], p3 = pts[i + 1] || p;
    return ` C ${(p1.x + (p.x - p0.x) * k).toFixed(1)} ${(p1.y + (p.y - p0.y) * k).toFixed(1)} ${(p.x - (p3.x - p1.x) * k).toFixed(1)} ${(p.y - (p3.y - p1.y) * k).toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join('');
  /** Horizontal guide lines for a plot from y0 (top) to y1 (baseline). */
  const grid = (s, x0, x1, y0, y1, rows = 4) => { for (let r = 0; r <= rows; r++) { const y = y1 - ((y1 - y0) * r) / rows; svgEl('line', { x1: x0, x2: x1, y1: y, y2: y, class: r ? 'ck-grid' : 'ck-base' }, s); } };
  /** Duration in frames from seconds. */
  const secs = (s) => Math.round(s * 30);

  /** Multi-series items (stacked, grouped, area): item 1 = series names "A, B, C"; each next item = one category with
   *  values in the same order "12, 8, 4". Up to 3 series. */
  const SERIES = ['var(--primary)', 'var(--secondary)', 'var(--tertiary)'];
  const multi = (items) => {
    const [h, ...rest] = items;
    const names = String((h && (h.detail || h.title)) || 'Series').split(',').map((s) => s.trim().slice(0, 10)).filter(Boolean).slice(0, 3);
    const rows = rest.map((it, i) => {
      const parts = String(it.detail || '').split(',').map((s) => parse(s));
      const vals = names.map((_, s) => (parts[s] ? Math.max(0, parts[s].v) : 0));
      return { label: it.title, vals, f: parts[0] || parse(''), i, total: vals.reduce((a, b) => a + b, 0) };
    });
    return { names, rows, maxTotal: Math.max(1e-9, ...rows.map((r) => r.total)), maxVal: Math.max(1e-9, ...rows.flatMap((r) => r.vals)) };
  };
  /** Series legend chips, top right. */
  const chips = (stage, names) => { const e = U.el('div', 'ck-chips', names.map((n, s) => `<span><i style="background:${SERIES[s]}"></i>${U.esc(n)}</span>`).join('')); stage.append(e); return e; };


  /** Purpose, narration and limits for every chart variant (TEMPLATE-RULES.md §1–3). Limits come from the rule checker:
   *  label = max label characters, digits = max digits in one value (separators and $ % k are extra). */
  const CHART = {
    'Charts · Bar': { purpose: 'Compare amounts across categories; the largest bar is lit so the answer is obvious.', narration: 'Name the biggest bar first, then one or two others; let the values count up while you speak.', label: 14,
      v: { grow: [10, 'Monthly or category totals where every bar matters.'], race: [6, 'Who ranks first: the bars re-sort into order.'], sweep: [10, 'A quick scan across many categories.'], led: [10, 'Levels or capacity, like a meter.'], wipe: [10, 'Long category names read best on horizontal bars.'] } },
    'Charts · Line': { purpose: 'Show how one value changes over time, and where it peaked or dipped.', narration: 'Describe the direction first ("climbs through spring"), then the one point that matters.', label: 20,
      v: { morph: [10, 'A steady trend over time.'], connect: [10, 'Few data points that each deserve a moment.'], bars: [10, 'Turning period totals into a trend.'], focus: [4, 'One peak or dip that the story is about.'] } },
    'Charts · Donut': { purpose: 'Show how a whole splits into parts, one share at a time.', narration: 'One sentence per share in order; end on the largest or the highlighted one.', label: 20,
      v: { focus: [10, 'Shares of a total with a legend.'], rings: [10, 'Progress of several goals toward 100 percent.'], bend: [8, 'Showing that the parts add up to one bar, then one ring.'], ticks: [10, 'A precise, technical look at shares.'] } },
    'Charts · Pie': { purpose: 'Show parts of a whole when there are few, clearly different shares.', narration: 'Say the largest share first, then compare the rest to it.', label: 20,
      v: { spring: [10, 'Simple share breakdowns.'], merge: [4, 'Shares as soft bubbles that merge into a pie.'], hover: [6, 'A presenter walking through each slice.'], elastic: [10, 'From "equal" to the real split: shows imbalance.'] } },
    'Charts · Gauge': { purpose: 'One score against its scale (and an optional target).', narration: 'Say the score as the needle settles, then how far it is from the target.', label: 24,
      v: { needle: [8, 'A single KPI reading.'], bezel: [8, 'A premium, product-style reading.'], target: [8, 'Score versus a target or goal.'], dash: [8, 'A dashboard-style reveal of one metric.'] } },
    'Charts · Area': { purpose: 'Volumes over time for 1 to 3 series, stacked as layers.', narration: 'Describe the total trend, then the series that changes the most.', label: 20, series: 8,
      v: { stream: [8, 'Live or real-time metrics.'], wave: [8, 'A smooth, organic trend.'], depth: [8, 'Separating layers to compare series.'], story: [8, 'Pointing at key moments with notes.'] } },
    'Charts · Stacked bar': { purpose: 'Totals per category and what each total is made of.', narration: 'Give the totals first, then the part that drives the difference.', label: 20, series: 8,
      v: { pour: [8, 'Totals built from parts.'], explode: [8, 'Looking at each part on its own.'], percent: [8, 'Comparing the mix, not the size.'], ribbons: [8, 'How each part flows across categories.'] } },
    'Charts · Grouped bar': { purpose: 'Compare 2 or 3 series side by side within each category.', narration: 'Compare inside one group first, then say which series wins most groups.', label: 20, series: 8,
      v: { emerge: [8, 'This year versus last year per category.'], diff: [6, 'The gap between two series is the point.'], wave: [8, 'A balanced overview of all groups.'], lanes: [8, 'Following one series across groups.'] } },
  };
  const guideOf = (SET, id) => {
    const G = CHART[SET.title]; if (!G) return {};
    const [digits, use] = G.v[id] || [8, ''];
    const multi = !!G.series;
    return { use, narration: G.narration, purpose: G.purpose,
      limits: { title: G.label, detail: multi ? 3 * (digits + Math.floor((digits - 1) / 3) + 2) + 4 : digits + Math.floor((digits - 1) / 3) + 4 }, digits, series: G.series };
  };
  const mount = (V, SET) => (id) => { const g = guideOf(SET, id); SET.purpose = SET.purpose || g.purpose;
    SM.mount({ id, min: V[id].min, max: V[id].max, name: V[id].name, note: V[id].note, duration: V[id].duration, build: V[id].build, set: SET,
      limits: V[id].limits || g.limits, use: V[id].use || g.use, narration: V[id].narration || g.narration }); };

  window.ChartKit = Object.assign({}, K, { U, NS, parse, fmt, data, multi, chips, SERIES, svgEl, svg, smooth, grid, secs, mount, lerp: U.lerp, clamp: U.clamp, el: U.el, esc: U.esc });
})();
