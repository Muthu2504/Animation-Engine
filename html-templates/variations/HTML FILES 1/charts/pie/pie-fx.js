/* Charts · Pie — a full pie (based on our PieChart), modern look and four lively motions.
 * Look: wedges separated by clean gaps, soft lighting on each slice, value chips instead of leader lines, and a slow
 * float during holds so the pie is never frozen.
 *   spring — Spring Slices: each slice pops from its own centre on a spring, then a focus walk pulls each one out with its value inside
 *   merge  — Bubble Merge: every category floats as a bubble sized by its share, then they glide together and morph into wedges
 *   hover  — Hover Pop: a real cursor glides over the pie; each slice lifts out under it with a glass tooltip
 *   elastic — Elastic Shares: the pie starts with equal slices, then the boundaries spring to the real shares and the % count
 * Items: title = slice label, detail = value ("38%").
 */
(function () {
  'use strict';
  const C = window.ChartKit;
  const { el, esc, clamp, lerp, win, expoOut, inOut, backOut, quartOut, fx, secs, fmt, svgEl } = C;
  const CX = 760, CY = 600, R = 280;
  const COLORS = ['var(--primary)', 'var(--secondary)', 'var(--tertiary)', 'var(--quaternary)', 'var(--positive)', 'color-mix(in srgb, var(--primary) 45%, var(--surface))', 'var(--muted)'];
  const dur = (extra = 0) => (n, P) => secs(0.8 + n * 0.5 * P.stagger + 1.6 + 2.5 * P.hold + extra);
  const rad = (d) => (d * Math.PI) / 180;
  const P2 = (cx, cy, deg, r) => ({ x: cx + Math.cos(rad(deg)) * r, y: cy + Math.sin(rad(deg)) * r });
  const wedge = (cx, cy, a0, a1, r) => {
    if (a1 - a0 >= 359.9) return `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
    const p = P2(cx, cy, a0, r), q = P2(cx, cy, a1, r);
    return `M ${cx} ${cy} L ${p.x.toFixed(1)} ${p.y.toFixed(1)} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${q.x.toFixed(1)} ${q.y.toFixed(1)} Z`;
  };

  /** Slices (angles from the top, clockwise), lit gradients, chips legend. */
  function pie(stage, data) {
    const { d, hi } = C.data(data.items);
    const total = Math.max(1e-9, d.reduce((s, p) => s + Math.max(0, p.v), 0));
    const world = el('div', 'pp-world'); stage.append(world);
    const s = C.svg(world, 'ck-svg');
    s.insertAdjacentHTML('afterbegin', `<defs>${d.map((p) => `<radialGradient id="ppL${p.i}" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></radialGradient>`).join('')}</defs>`);
    let acc = -90;
    const slices = d.map((p) => {
      const share = Math.max(0, p.v) / total, sweep = share * 360, a0 = acc; acc += sweep;
      const color = COLORS[p.i % COLORS.length];
      const g = svgEl('g', {}, s);
      const base = svgEl('path', { class: 'pp-wedge' }, g); base.style.fill = color;
      const light = svgEl('path', { class: 'pp-light', fill: `url(#ppL${p.i})` }, g);
      const inside = el('div', 'pp-in', `<b>${esc(fmt(p, p.v))}</b>`); world.append(inside);
      return { p, share, sweep, a0, mid: a0 + sweep / 2, color, g, base, light, inside };
    });
    const setShape = (sl, d2) => { sl.base.setAttribute('d', d2); sl.light.setAttribute('d', d2); };
    const legend = el('div', 'pp-legend', slices.map((sl) => `<span><i style="background:${sl.color}"></i>${esc(sl.p.label)}<b>${esc(fmt(sl.p, sl.p.v))}</b></span>`).join('')); stage.append(legend);
    const rows = [...legend.children];
    return { slices, hi, s, world, setShape, legend, rows, total };
  }
  /** Slow float so the pie is alive during holds. */
  const float = (Pp, t, k = 1) => { Pp.world.style.transformOrigin = `${CX}px ${CY}px`; Pp.world.style.transform = `rotate(${(Math.sin(t * 0.45) * 1.6 * k).toFixed(3)}deg) translateY(${(Math.sin(t * 0.8) * 5 * k).toFixed(2)}px)`; };
  const legendIn = (Pp, t, at) => Pp.rows.forEach((r, i) => fx(r, expoOut(win(t, at + i * 0.08, 0.6)), 0, 0, 6));
  const insideAt = (sl, cx, cy, r, k) => { const p = P2(cx, cy, sl.mid, r * 0.62); Object.assign(sl.inside.style, { left: `${p.x}px`, top: `${p.y}px` }); sl.inside.style.opacity = clamp(k).toFixed(3); sl.inside.style.transform = `translate(-50%, -50%) scale(${(0.7 + 0.3 * clamp(k)).toFixed(3)})`; };

  const V = {};

  V.spring = {
    min: 2, max: 7,
    name: 'Spring Slices', note: 'Spring slices: each slice pops out of its own centre on a spring, one after another; then a focus walk pulls each slice outward with its value inside while the rest dim, and the pie keeps floating.',
    duration: dur(1.0),
    build(stage, data, o) {
      const head = C.U.head(stage, data), Pp = pie(stage, data), n = Pp.slices.length;
      const B = (0.5 + 0.8 * o.P.hold) * o.P.stagger, F = (i) => 0.5 + n * 0.14 + 0.6 + i * B, END = F(n);
      return (f) => {
        const t = f / 30; head(f); float(Pp, t, win(t, 1.2, 1));
        let k = -1; Pp.slices.forEach((_, i) => { if (t >= F(i)) k = i; });
        const done = win(t, END, 0.6);
        Pp.slices.forEach((sl, i) => {
          const pk = win(t, 0.5 + i * 0.14, 0.7), sc = backOut(pk, 2.2);
          const c = P2(CX, CY, sl.mid, R * 0.55);
          const on = k === i && done < 1 ? expoOut(win(t, F(i), 0.45)) : i === Pp.hi ? done : 0;
          const out = P2(0, 0, sl.mid, 28 * on);
          sl.g.setAttribute('transform', `translate(${(out.x).toFixed(1)} ${(out.y).toFixed(1)}) translate(${c.x} ${c.y}) scale(${Math.max(0.001, sc).toFixed(4)}) translate(${-c.x} ${-c.y})`);
          sl.g.style.opacity = (clamp(pk * 3) * (k >= 0 && k !== i && done < 1 ? 0.45 : 1)).toFixed(3);
          sl.g.style.filter = on > 0.05 ? `drop-shadow(0 18px 30px rgba(15,23,42,${(0.25 * on).toFixed(2)}))` : '';
          Pp.setShape(sl, wedge(CX, CY, sl.a0, sl.a0 + sl.sweep, R));
          insideAt(sl, CX + out.x, CY + out.y, R, Math.max(on, done));
          Pp.rows[i].classList.toggle('on', on > 0.5);
        });
        legendIn(Pp, t, 0.6);
      };
    },
  };

  V.merge = {
    min: 2, max: 7,
    name: 'Bubble Merge', note: 'Bubble merge: each category floats in as a soft bubble sized by its share, drifting gently; then the bubbles glide together and each one morphs into its wedge of the pie.',
    duration: dur(0.6),
    build(stage, data, o) {
      const head = C.U.head(stage, data), Pp = pie(stage, data), n = Pp.slices.length;
      const spots = Pp.slices.map((sl, i) => { const a = -90 + (i / n) * 360 + 18; return P2(CX, CY, a, 300 + (i % 2) * 60); });
      const M0 = 0.6 + n * 0.15 + 0.8 * o.P.hold + 0.6;
      return (f) => {
        const t = f / 30; head(f);
        const m = inOut(win(t, M0, 1.5));
        float(Pp, t, m);
        Pp.slices.forEach((sl, i) => {
          const k = backOut(win(t, 0.4 + i * 0.15, 0.7), 2);
          const br = Math.sqrt(sl.share) * R * 0.75 * Math.max(0, k);
          const drift = { x: Math.sin(t * 0.9 + i) * 14 * (1 - m), y: Math.cos(t * 0.7 + i * 1.3) * 12 * (1 - m) };
          const cx = lerp(spots[i].x + drift.x, CX, m), cy = lerp(spots[i].y + drift.y, CY, m);
          const r = lerp(br, R, m), span = lerp(359.95, sl.sweep, m), mid = lerp(sl.mid - 90, sl.mid, m);
          Pp.setShape(sl, wedge(cx, cy, mid - span / 2, mid + span / 2, Math.max(0.1, r)));
          sl.g.removeAttribute('transform'); sl.g.style.opacity = clamp(k * 3).toFixed(3);
          const lab = m < 0.5 ? { x: cx, y: cy } : P2(CX, CY, sl.mid, R * 0.62);
          Object.assign(sl.inside.style, { left: `${lab.x}px`, top: `${lab.y}px` });
          sl.inside.innerHTML = m < 0.5 ? `<b>${esc(fmt(sl.p, sl.p.v))}</b><span>${esc(sl.p.label)}</span>` : `<b>${esc(fmt(sl.p, sl.p.v))}</b>`;
          sl.inside.style.opacity = (clamp(k) * Math.abs(m - 0.5) * 2).toFixed(3);
          sl.inside.style.transform = 'translate(-50%, -50%)';
        });
        legendIn(Pp, t, M0 + 1.4);
      };
    },
  };

  V.hover = {
    min: 2, max: 7,
    name: 'Hover Pop', note: 'Hover pop: the pie settles in, then a real cursor glides over it; each slice lifts out under the cursor with a soft shadow and a glass tooltip showing its value and share.',
    duration: dur(1.2),
    build(stage, data, o) {
      const head = C.U.head(stage, data), Pp = pie(stage, data), n = Pp.slices.length;
      const cur = el('div', 'pp-cursor', '<svg viewBox="0 0 24 24" width="46" height="46"><path d="M4 2.5l6.8 18.6 2.7-7.6 7.6-2.7z" fill="#fff" stroke="#0F172A" stroke-width="1.7" stroke-linejoin="round"/></svg>');
      const tip = el('div', 'pp-tip', '<i></i><span></span><b></b><em><u></u></em>'); stage.append(tip, cur);
      const B = (0.55 + 0.8 * o.P.hold) * o.P.stagger, F = (i) => 1.6 + i * B;
      const at = (i) => P2(CX, CY, Pp.slices[i].mid, R * 0.6);
      return (f) => {
        const t = f / 30; head(f); float(Pp, t, 0.5);
        const z = expoOut(win(t, 0.3, 1.0));
        let k = -1; Pp.slices.forEach((_, i) => { if (t >= F(i) - 0.35) k = i; });
        Pp.slices.forEach((sl, i) => {
          Pp.setShape(sl, wedge(CX, CY, sl.a0, sl.a0 + sl.sweep * z, R * (0.85 + 0.15 * z)));
          const on = k === i ? expoOut(win(t, F(i) - 0.1, 0.35)) : 0, out = P2(0, 0, sl.mid, 26 * on);
          sl.g.setAttribute('transform', `translate(${out.x.toFixed(1)} ${out.y.toFixed(1)})`);
          sl.g.style.filter = on > 0.05 ? `drop-shadow(0 22px 30px rgba(15,23,42,${(0.28 * on).toFixed(2)}))` : '';
          sl.g.style.opacity = (k >= 0 && k !== i ? 0.6 : 1).toFixed(2);
          sl.inside.style.opacity = 0;
        });
        // cursor glides between slice centres on a gentle arc
        let p = { x: 1500, y: 980 };
        if (k >= 0) { const a = k ? at(k - 1) : { x: 1500, y: 980 }, b = at(k), q = inOut(win(t, F(k) - 0.55, 0.5)), arc = Math.sin(Math.PI * q) * 40; p = { x: lerp(a.x, b.x, q) - arc, y: lerp(a.y, b.y, q) + arc * 0.5 }; }
        cur.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; cur.style.opacity = expoOut(win(t, 1.0, 0.4)).toFixed(3);
        if (k >= 0) {
          const sl = Pp.slices[k], tk = expoOut(win(t, F(k) - 0.05, 0.35));
          tip.children[0].style.background = sl.color; tip.children[1].textContent = sl.p.label; tip.children[2].textContent = fmt(sl.p, sl.p.v);
          tip.children[3].firstChild.style.width = `${(sl.share * 100 * tk).toFixed(1)}%`; tip.children[3].firstChild.style.background = sl.color;
          Object.assign(tip.style, { left: `${p.x + 40}px`, top: `${p.y + 30}px` }); fx(tip, tk, 0, 10, 6);
        }
        legendIn(Pp, t, 0.8);
      };
    },
  };

  V.elastic = {
    min: 2, max: 7,
    name: 'Elastic Shares', note: 'Elastic shares: the pie first appears split into equal slices, then the boundaries spring to the real shares with an elastic wobble while every percentage counts to its true value.',
    duration: dur(),
    build(stage, data, o) {
      const head = C.U.head(stage, data), Pp = pie(stage, data), n = Pp.slices.length;
      const S0 = 1.4 + 0.5 * o.P.hold;
      const spring = (t) => { const q = Math.max(0, t - S0); return t < S0 ? 0 : 1 - Math.exp(-3.4 * q) * Math.cos(q * 7.5); };
      return (f) => {
        const t = f / 30; head(f); float(Pp, t, win(t, 0.5, 1));
        const z = expoOut(win(t, 0.3, 0.9)), m = spring(t);
        let acc = -90;
        Pp.slices.forEach((sl, i) => {
          const share = lerp(1 / n, sl.share, m), sweep = share * 360;
          Pp.setShape(sl, wedge(CX, CY, acc, acc + sweep * z, R));
          sl.mid = acc + sweep / 2; acc += sweep;
          sl.g.removeAttribute('transform');
          sl.inside.innerHTML = `<b>${Math.round(clamp(share, 0, 1) * 100)}%</b>`;
          insideAt(sl, CX, CY, R, expoOut(win(t, 0.8, 0.5)));
        });
        legendIn(Pp, t, S0 + 1.0);
      };
    },
  };

  const SET = {
    title: 'Charts · Pie', item: 'Slice', ph: ['Label (Smartphones)', 'Value (38%)'], storageKey: 'chart-pie-v3',
    newItem: { title: 'Other', detail: '5%', icon: 'star' },
    variants: [
      { id: 'spring', file: 'v1-spring-slices.html', name: 'Spring Slices' },
      { id: 'merge', file: 'v2-bubble-merge.html', name: 'Bubble Merge' },
      { id: 'hover', file: 'v3-hover-pop.html', name: 'Hover Pop' },
      { id: 'elastic', file: 'v4-elastic-shares.html', name: 'Elastic Shares' },
    ],
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward', kicker: 'Market', heading: 'Device sales by category, 2026',
      items: [
        { title: 'Smartphones', detail: '38%', icon: 'star' }, { title: 'Laptops', detail: '24%', icon: 'star' }, { title: 'Tablets', detail: '16%', icon: 'star' },
        { title: 'Wearables', detail: '12%', icon: 'star' }, { title: 'Other', detail: '10%', icon: 'star' },
      ],
    },
  };
  window.PieFX = { variants: V, set: SET, mount: C.mount(V, SET) };
})();
