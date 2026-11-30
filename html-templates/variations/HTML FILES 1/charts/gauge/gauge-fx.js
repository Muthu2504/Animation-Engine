/* Charts · Gauge — a semicircle meter that sweeps to a value, with an optional target (based on our Gauge), four motions.
 *   needle — Needle Inertia: a weighted needle swings past the value, settles with a damped wobble and lights the ticks it passes
 *   bezel  — Segmented Bezel: a watch-like bezel of rounded segments lights up one by one with a colour ramp
 *   target — Target Chase: the target pin drops first, then the fill chases it and the result reads "above target" or "to go"
 *   dash   — Dashboard Swing: the gauge swings up from a 3D tilt like a car dashboard, a sheen crosses the glass, then it sweeps
 * Items: item 1 = the score (title = label, detail = "86%"); item 2 (optional) = the target ("Target", "75%").
 */
(function () {
  'use strict';
  const C = window.ChartKit;
  const { el, esc, clamp, lerp, win, expoOut, inOut, backOut, quartOut, fx, secs, fmt, svgEl, parse } = C;
  const CX = 960, CY = 790, R = 400, SW = 54;
  const dur = (extra = 0) => (n, P) => secs(0.8 + 2.4 + 3.0 * P.hold + extra);
  const ang = (f) => 180 + f * 180;                                              // fraction 0..1 → degrees (left → right over the top)
  const pt = (f, r) => ({ x: CX + Math.cos((ang(f) * Math.PI) / 180) * r, y: CY + Math.sin((ang(f) * Math.PI) / 180) * r });
  const arcD = (f0, f1, r) => { const a = pt(f0, r), b = pt(Math.max(f0 + 1e-4, f1), r); return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} A ${r} ${r} 0 0 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}`; };

  function gauge(stage, data, parent) {
    const [it, tg] = data.items;
    const v = parse(it ? it.detail : '0'), tv = tg ? parse(tg.detail) : null;
    const max = v.suf.trim() === '%' ? 100 : Math.max(v.v, tv ? tv.v : 0) * 1.25 || 1;
    const fv = clamp(v.v / max), ft = tv ? clamp(tv.v / max) : null;
    const host = parent || stage;
    const s = C.svg(host, 'ck-svg');
    s.insertAdjacentHTML('afterbegin', `<defs><linearGradient id="ggRamp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--secondary)"/><stop offset=".55" style="stop-color:var(--primary)"/><stop offset="1" style="stop-color:var(--positive)"/></linearGradient></defs>`);
    const track = svgEl('path', { d: arcD(0, 1, R), class: 'gg-track' }, s);
    const fill = svgEl('path', { d: arcD(0, 1, R), class: 'gg-fill', pathLength: 1 }, s);
    const ticks = Array.from({ length: 31 }, (_, j) => { const f = j / 30, a = pt(f, R - SW / 2 - 18), b = pt(f, R - SW / 2 - (j % 5 ? 34 : 50)); return { f, l: svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'gg-tick' + (j % 5 ? '' : ' major') }, s) }; });
    const ends = [0, 1].map((f) => { const p = pt(f, R + 58); const e = el('div', 'gg-end', esc(fmt(v, f * max))); Object.assign(e.style, { left: `${p.x}px`, top: `${p.y}px` }); host.append(e); return e; });
    const centre = el('div', 'gg-centre', `<b></b><span>${esc(it ? it.title : '')}</span>`); host.append(centre);
    return { v, tv, tg, max, fv, ft, s, track, fill, ticks, ends, centre, host };
  }
  const setFill = (G, f) => { G.fill.style.strokeDasharray = '1'; G.fill.style.strokeDashoffset = String(1 - clamp(f)); G.fill.style.opacity = f > 0.002 ? 1 : 0; };
  const setValue = (G, f) => { G.centre.firstChild.textContent = fmt(G.v, G.max * clamp(f, 0, 1.05)); };

  const V = {};

  V.needle = {
    min: 1, max: 2,
    name: 'Needle Inertia', note: 'Needle inertia: a weighted needle swings past the value, settles with a damped wobble, and lights each tick as it passes; the number runs with the needle.',
    duration: dur(),
    build(stage, data, o) {
      const head = C.U.head(stage, data), G = gauge(stage, data);
      const needle = svgEl('g', { class: 'gg-needle' }, G.s);
      svgEl('path', { d: `M ${CX - 14} ${CY} L ${CX} ${CY - (R - 70)} L ${CX + 14} ${CY} Z`, class: 'gg-pointer' }, needle);
      svgEl('circle', { cx: CX, cy: CY, r: 30, class: 'gg-hub' }, G.s);
      const S0 = 0.6;
      return (f) => {
        const t = f / 30; head(f);
        const q = Math.max(0, t - S0), pos = t < S0 ? 0 : G.fv * (1 - Math.exp(-3.2 * q) * Math.cos(q * 6.5));
        needle.style.transform = `rotate(${(-90 + pos * 180).toFixed(2)}deg)`; needle.style.transformOrigin = `${CX}px ${CY}px`;
        setFill(G, pos); setValue(G, pos / Math.max(1e-6, G.fv) * G.fv);
        G.ticks.forEach((tk) => tk.l.classList.toggle('on', pos > 0.002 && tk.f <= pos));
        G.track.style.opacity = expoOut(win(t, 0.1, 0.5)).toFixed(3);
        G.ends.forEach((e) => fx(e, expoOut(win(t, 0.3, 0.6)), 0, 0, 6));
        fx(G.centre, expoOut(win(t, S0, 0.5)), 0, 18, 8);
      };
    },
  };

  V.bezel = {
    min: 1, max: 2,
    name: 'Segmented Bezel', note: 'Segmented bezel: the dial is a ring of rounded segments, like a luxury watch bezel, that light up one by one along a colour ramp until they reach the score.',
    duration: dur(),
    build(stage, data, o) {
      const head = C.U.head(stage, data), G = gauge(stage, data);
      G.fill.style.display = 'none'; G.track.style.display = 'none'; G.ticks.forEach((tk) => { tk.l.style.display = 'none'; });
      const N = 36, segs = Array.from({ length: N }, (_, j) => { const f0 = j / N + 0.004, f1 = (j + 1) / N - 0.004; const p = svgEl('path', { d: arcD(f0, f1, R), class: 'gg-seg' }, G.s); return { p, f: (j + 1) / N, mix: j / (N - 1) }; });
      const S0 = 0.6, SD = 1.8;
      return (f) => {
        const t = f / 30; head(f);
        const pos = G.fv * inOut(win(t, S0, SD));
        segs.forEach((sg, j) => {
          const lit = sg.f <= pos + 1e-6, edge = !lit && sg.f - 1 / N < pos;
          sg.p.style.stroke = lit || edge ? `color-mix(in srgb, var(--positive) ${(sg.mix * 100).toFixed(0)}%, var(--primary))` : '';
          sg.p.style.opacity = (lit ? 1 : edge ? 0.5 : 0.14 * expoOut(win(t, 0.1 + j * 0.01, 0.4))).toFixed(3);
          sg.p.style.filter = lit && Math.abs(sg.f - pos) < 2 / N ? 'drop-shadow(0 0 14px var(--primary))' : '';
        });
        setValue(G, pos);
        G.ends.forEach((e) => fx(e, expoOut(win(t, 0.3, 0.6)), 0, 0, 6));
        fx(G.centre, expoOut(win(t, S0, 0.5)), 0, 18, 8);
      };
    },
  };

  V.target = {
    min: 1, max: 2,
    name: 'Target Chase', note: 'Target chase: the target pin drops onto the dial first, then the fill chases it — passing it with a pulse ("above target") or stopping short with a bracket showing how far to go.',
    duration: dur(0.6),
    build(stage, data, o) {
      const head = C.U.head(stage, data), G = gauge(stage, data);
      const ft = G.ft ?? Math.min(1, G.fv * 0.9);
      const tp = pt(ft, R + SW / 2 + 6), tin = pt(ft, R - SW / 2 - 6);
      const pinLine = svgEl('line', { x1: tin.x, y1: tin.y, x2: tp.x, y2: tp.y, class: 'gg-pin' }, G.s);
      const pin = el('div', 'gg-pinlab', `<b>${esc(fmt(G.tv || G.v, (G.tv ? G.tv.v : ft * G.max)))}</b><span>${esc(G.tg ? G.tg.title : 'Target')}</span>`);
      const lp = pt(ft, R + 90); Object.assign(pin.style, { left: `${lp.x}px`, top: `${lp.y}px` }); stage.append(pin);
      const ring = svgEl('circle', { cx: pt(ft, R).x, cy: pt(ft, R).y, r: 30, class: 'gg-ring' }, G.s);
      const gapArc = svgEl('path', { d: arcD(Math.min(G.fv, ft), Math.max(G.fv, ft), R + SW / 2 + 24), class: 'gg-gap', pathLength: 1 }, G.s);
      const diff = (G.tv ? G.v.v - G.tv.v : G.v.v - ft * G.max), verdict = el('div', 'gg-verdict ' + (diff >= 0 ? 'up' : 'down'), diff >= 0 ? `+${esc(fmt(G.v, diff))} above target` : `${esc(fmt(G.v, -diff))} to go`);
      stage.append(verdict);
      const PIN = 0.5, S0 = 1.4, SD = 1.6, HIT = S0 + SD * (Math.min(ft, G.fv) / Math.max(1e-6, G.fv)) * 0.8;
      return (f) => {
        const t = f / 30; head(f);
        const pk = win(t, PIN, 0.5);
        pinLine.style.opacity = clamp(pk * 3).toFixed(3); pin.style.opacity = clamp(pk * 3).toFixed(3);
        pin.style.transform = `translate(-50%, -50%) translateY(${((1 - backOut(pk, 2.2)) * -40).toFixed(1)}px)`;
        const pos = G.fv * quartOut(win(t, S0, SD));
        setFill(G, pos); setValue(G, pos);
        const r = win(t, HIT, 0.8); ring.style.opacity = diff >= 0 && r > 0 && r < 1 ? (1 - r).toFixed(3) : 0; ring.setAttribute('r', (30 + 60 * expoOut(r)).toFixed(1));
        const g = expoOut(win(t, S0 + SD, 0.6)); gapArc.style.strokeDasharray = '1'; gapArc.style.strokeDashoffset = String(1 - g); gapArc.style.opacity = diff < 0 ? 1 : 0;
        fx(verdict, expoOut(win(t, S0 + SD + 0.2, 0.6)), 0, 16, 8);
        G.track.style.opacity = expoOut(win(t, 0.1, 0.5)).toFixed(3);
        G.ends.forEach((e) => fx(e, expoOut(win(t, 0.3, 0.6)), 0, 0, 6));
        fx(G.centre, expoOut(win(t, S0, 0.5)), 0, 18, 8);
      };
    },
  };

  V.dash = {
    min: 1, max: 2,
    name: 'Dashboard Swing', note: 'Dashboard swing: the gauge swings up from a 3D tilt like a car dashboard coming into view, a sheen of light crosses its glass, then the fill sweeps to the score.',
    duration: dur(0.8),
    build(stage, data, o) {
      const head = C.U.head(stage, data);
      const box = el('div', 'gg-box'); stage.append(box);
      const G = gauge(stage, data, box);
      const glass = el('div', 'gg-glass', '<i></i>'); box.append(glass);
      const SW0 = 0.3, S0 = 1.7;
      return (f) => {
        const t = f / 30; head(f);
        const k = inOut(win(t, SW0, 1.3));
        box.style.transform = `perspective(1800px) translateY(${((1 - k) * 160).toFixed(1)}px) rotateX(${((1 - k) * 62).toFixed(2)}deg) scale(${(0.82 + 0.18 * k).toFixed(4)})`;
        box.style.opacity = clamp(k * 2).toFixed(3);
        box.style.filter = k < 0.98 ? `blur(${((1 - k) * 8).toFixed(1)}px)` : '';
        glass.firstChild.style.transform = `translateX(${(-100 + 300 * inOut(win(t, SW0 + 0.9, 1.1))).toFixed(1)}%) skewX(-18deg)`;
        const pos = G.fv * expoOut(win(t, S0, 1.4));
        setFill(G, pos); setValue(G, pos);
        G.ticks.forEach((tk) => tk.l.classList.toggle('on', pos > 0.002 && tk.f <= pos));
        G.ends.forEach((e) => fx(e, k, 0, 0, 0));
        fx(G.centre, expoOut(win(t, S0, 0.5)), 0, 18, 8);
      };
    },
  };

  const SET = {
    title: 'Charts · Gauge', item: 'Reading', ph: ['Label (Satisfaction) — item 2: Target', 'Value (86%)'], storageKey: 'chart-gauge-v2',
    newItem: { title: 'Target', detail: '75%', icon: 'flag' },
    variants: [
      { id: 'needle', file: 'v1-needle-inertia.html', name: 'Needle Inertia' },
      { id: 'bezel', file: 'v2-segmented-bezel.html', name: 'Segmented Bezel' },
      { id: 'target', file: 'v3-target-chase.html', name: 'Target Chase' },
      { id: 'dash', file: 'v4-dashboard-swing.html', name: 'Dashboard Swing' },
    ],
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward', kicker: 'Customer happiness', heading: 'Net satisfaction score, Q4',
      items: [{ title: 'Satisfaction', detail: '86%', icon: 'heart' }, { title: 'Target', detail: '75%', icon: 'flag' }],
    },
  };
  window.GaugeFX = { variants: V, set: SET, mount: C.mount(V, SET) };
})();
