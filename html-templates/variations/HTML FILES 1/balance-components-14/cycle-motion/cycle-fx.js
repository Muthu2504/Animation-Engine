/* Cycle — our CycleDiagram (src/components/diagrams/CycleDiagram.tsx), staged six ways.
 * Shared look (from the component + our modern kit): stages are round icon discs tinted by their own tone, numbered pills,
 * the active stage turns solid with a glow ring while the rest step back, curved links run clockwise from the top,
 * and an optional centre hub names the loop. Each variant owns ONE motion idea that comes from what a cycle means
 * (see MOTION-LEDGER.md, "Cycle").
 * Item = one stage: title = stage name, detail = one short line, icon = optional icon (empty = stage number).
 * Set field: centre = the label in the middle of the loop (ring variants).
 */
(function () {
  'use strict';
  const SM = window.StepsMotion, U = SM.U;
  const { clamp, lerp, esc, el } = U;
  const FPS = 30, TAU = Math.PI * 2;
  const TABLE = window.REMOTION_SPRINGS;
  const spring = (f, at, name = 'smooth') => { const d = f - at, T = TABLE[name]; if (d <= 0) return 0; if (d >= T.length - 1) return T[T.length - 1]; const i = Math.floor(d); return lerp(T[i], T[i + 1], d - i); };
  const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const ease = (f, at, dur) => inOut(clamp((f - at) / Math.max(1, dur)));
  const TONES = ['var(--primary)', 'var(--tertiary)', 'var(--quaternary)', 'var(--secondary)', 'var(--positive)', 'color-mix(in srgb, var(--primary) 45%, var(--secondary))', 'color-mix(in srgb, var(--tertiary) 50%, var(--quaternary))', 'color-mix(in srgb, var(--positive) 50%, var(--primary))'];
  const tone = (i) => TONES[i % TONES.length];
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
  const f2 = (v) => v.toFixed(2);

  // ── Timing: one beat per stage, long enough to read it (~3.6 words/s), or the stage's own `secs` for a voiceover line.
  const words = (s) => (String(s || '').trim().match(/\S+/g) || []).length;
  const timing = (items, P, o = {}) => {
    const lead = o.lead ?? 22, a = [];
    const dw = items.map((it) => {
      const s = parseFloat(it.secs);
      if (s > 0) return Math.round(s * FPS);
      return Math.round(clamp((words(it.title) + words(it.detail)) / 3.6, 1.5, 6) * FPS * P.hold * (o.dwell || 1));
    });
    let cur = lead;
    items.forEach((_, i) => { a.push(cur); cur += dw[i]; });
    const close = cur, closeLen = o.closeLen ?? 26;
    const hold = Math.round(Math.max(1.6, 2.4 * P.hold) * FPS) + (o.holdExtra || 0);
    return { a, dw, close, closeLen, end: close + closeLen + hold, current: (f) => { let k = -1; a.forEach((t, i) => { if (f >= t) k = i; }); return k; } };
  };
  /** Focus state of stage i: seen (0..1 entrance), act (0..1, the stage being explained), back (0..1, the payoff when all return). */
  const state = (f, i, tm) => {
    const at = tm.a[i], leave = i + 1 < tm.a.length ? tm.a[i + 1] : tm.close;
    const seen = spring(f, at, 'smooth');
    const back = spring(f, tm.close + tm.closeLen * 0.6, 'smooth');
    const act = spring(f, at, 'smooth') * (1 - spring(f, leave, 'smooth'));
    const enter = f < at ? 0 : clamp(seen * 1.4), dim = lerp(lerp(0.46, 1, act), 1, back);
    return { seen, act, back, enter, dim, op: enter * dim, on: f >= at };
  };

  // ── Pieces ──────────────────────────────────────────────
  const disc = (parent, it, i, size) => {
    const d = el('div', 'cy-disc', `<i class="cy-fill"></i><i class="cy-glow"></i><span class="cy-ic">${it.icon ? U.icon(it.icon, Math.round(size * 0.42), 2.2) : `<b>${i + 1}</b>`}</span><em class="cy-num">${String(i + 1).padStart(2, '0')}</em><i class="cy-dim"></i>`);
    d.style.setProperty('--t', tone(i)); d.style.setProperty('--d', size + 'px');
    parent.append(d);
    const fill = d.querySelector('.cy-fill'), glow = d.querySelector('.cy-glow'), ic = d.querySelector('.cy-ic'), dimEl = d.querySelector('.cy-dim');
    return {
      d,
      at(x, y) { d.style.left = f2(x) + 'px'; d.style.top = f2(y) + 'px'; },
      /** a = active (solid + glow), s = scale, o = entrance opacity, dim = 1 full .. 0.46 stepped back (a scrim, so the disc stays opaque). */
      set(a, s, o, dim = 1, extra = '') {
        d.style.visibility = o > 0.004 ? 'visible' : 'hidden';
        d.style.opacity = clamp(o).toFixed(3);
        dimEl.style.opacity = (clamp(1 - dim) * 0.95).toFixed(3);
        d.style.transform = `${extra} scale(${s.toFixed(4)})`;
        fill.style.opacity = clamp(a).toFixed(3); glow.style.opacity = clamp(a).toFixed(3);
        ic.style.color = a > 0.5 ? 'var(--on-accent)' : 'var(--t)';
      },
    };
  };
  /** Label placed outside its disc along the normal (nx, ny); it grows away from the disc so it never covers it. */
  const label = (parent, it, i, x, y, nx, ny, off, w) => {
    const ax = nx > 0.35 ? 0 : nx < -0.35 ? 1 : 0.5, ay = ny > 0.35 ? 0 : ny < -0.35 ? 1 : 0.5;
    const align = ax === 0 ? 'left' : ax === 1 ? 'right' : 'center';
    const lab = el('div', 'cy-lab', `<div class="cy-t">${esc(it.title)}</div>${it.detail ? `<div class="cy-d">${esc(it.detail)}</div>` : ''}`);
    // extra clearance: the number pill sits on the disc's top-right, so names to the right / above step further out
    const gx = ax === 0 ? 22 : ax === 1 ? -14 : 0, gy = ay === 1 ? -10 : ay === 0 ? 6 : 0;
    lab.style.cssText = `left:${f2(x + nx * off + gx)}px;top:${f2(y + ny * off + gy)}px;width:${w}px;text-align:${align}`;
    lab.style.setProperty('--t', tone(i));
    lab._base = `translate(${-ax * 100}%,${-ay * 100}%)`;
    lab._ax = ax; lab._ay = ay; lab._x = x + nx * off + gx; lab._y = y + ny * off + gy;
    lab.style.transform = lab._base; lab.style.opacity = 0;
    parent.append(lab);
    return lab;
  };
  const hub = (parent, data, cx, cy, r, from = 10) => {
    if (!data.center) return null;
    const h = el('div', 'cy-hub', `<div><i class="cy-rep">Repeats</i><span>${esc(data.center)}</span></div>`);
    h.style.cssText = `left:${cx - r}px;top:${cy - r}px;width:${r * 2}px;height:${r * 2}px`;
    parent.append(h);
    const rep = h.querySelector('.cy-rep'), looping = data.loop !== 'off';
    return (f, tm) => {
      const p = spring(f, typeof from === 'function' ? from(tm) : from, 'smooth');
      const pulse = looping ? Math.sin(clamp((f - tm.close) / 24) * Math.PI) : 0;
      h.style.opacity = clamp(p * 1.3).toFixed(3);
      h.style.transform = `scale(${(0.86 + 0.14 * p + 0.05 * pulse).toFixed(4)})`;
      rep.style.opacity = looping ? spring(f, tm.close, 'smooth').toFixed(3) : 0;
    };
  };
  const ringGeo = (n, cx = 960, cy = 640, R = 230) => {
    const step = TAU / n, ang = (i) => -Math.PI / 2 + i * step;
    return { n, cx, cy, R, step, ang, pt: (a, r = R) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r] };
  };
  const arcD = (G, a0, a1, r = G.R) => { const [sx, sy] = G.pt(a0, r), [ex, ey] = G.pt(a1, r); return `M ${f2(sx)} ${f2(sy)} A ${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${f2(ex)} ${f2(ey)}`; };
  const headPts = (x, y, dir, len = 16) => { const bx = x - Math.cos(dir) * len, by = y - Math.sin(dir) * len, px = -Math.sin(dir) * len * 0.55, py = Math.cos(dir) * len * 0.55; return `${f2(x)},${f2(y)} ${f2(bx + px)},${f2(by + py)} ${f2(bx - px)},${f2(by - py)}`; };
  /** Ring layout: discs + labels around a circle. Returns the discs and labels for the variant to drive. */
  const ringStages = (stage, items, G, size, w) => items.map((it, i) => {
    const a = G.ang(i), [x, y] = G.pt(a), D = disc(stage, it, i, size); D.at(x, y);
    const lab = label(stage, it, i, x, y, Math.cos(a), Math.sin(a), size / 2 + 16, w);
    return { D, lab, x, y, a };
  });
  const roundPath = (pts, r = 18) => {
    let d = `M ${f2(pts[0][0])} ${f2(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1], [x, y] = pts[i], [nx, ny] = pts[i + 1];
      const l1 = Math.hypot(x - px, y - py) || 1, l2 = Math.hypot(nx - x, ny - y) || 1, rr = Math.min(r, l1 / 2, l2 / 2);
      d += ` L ${f2(x - ((x - px) / l1) * rr)} ${f2(y - ((y - py) / l1) * rr)} Q ${f2(x)} ${f2(y)} ${f2(x + ((nx - x) / l2) * rr)} ${f2(y + ((ny - y) / l2) * rr)}`;
    }
    const e = pts[pts.length - 1]; return d + ` L ${f2(e[0])} ${f2(e[1])}`;
  };
  const svgLayer = (stage) => { const s = svgEl('svg', { class: 'cy-svg', viewBox: '0 0 1920 1080' }); stage.append(s); return s; };
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // ── Variants ────────────────────────────────────────────
  const V = {};
  const RING_LIM = { title: 20, detail: 56 };

  // 1 · Loop Runner: a comet runs the ring stage to stage; each stage blooms as it lands; it closes the loop and keeps lapping.
  V.runner = {
    name: 'Loop Runner', min: 3, max: 6, limits: RING_LIM,
    note: 'Loop Runner: a comet with a soft tail runs the ring clockwise, drawing each link; the stage it lands on blooms and takes focus. It closes the loop back to stage 1, then keeps lapping slowly so the loop feels alive.',
    duration: (n, P, items) => timing(items, P).end,
    build(stage, data, o) {
      const loop = data.loop !== 'off';
      const head = U.head(stage, data), items = data.items, n = items.length, tm = timing(items, o.P);
      const G = ringGeo(n), DS = 92, pad = (DS / 2 + 14) / G.R;
      const svg = svgLayer(stage);
      const track = svgEl('circle', { cx: G.cx, cy: G.cy, r: G.R, fill: 'none', stroke: 'var(--border)', 'stroke-width': 4, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1, transform: `rotate(-90 ${G.cx} ${G.cy})` });
      svg.append(track);
      const links = items.map((_, i) => {
        const a0 = G.ang(i) + pad, a1 = G.ang(i + 1) - pad;
        const p = svgEl('path', { d: arcD(G, a0, a1), fill: 'none', stroke: tone((i + 1) % n), 'stroke-width': 6, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
        const [hx, hy] = G.pt(a1);
        const hd = svgEl('polygon', { points: headPts(hx, hy, a1 + Math.PI / 2), fill: tone((i + 1) % n), opacity: 0 });
        svg.append(p, hd);
        const from = i + 1 < n ? tm.a[i + 1] : tm.close, tr = i + 1 < n ? clamp(Math.round(tm.dw[i] * 0.45), 12, 22) : tm.closeLen - 4;
        if (!loop && i === n - 1) { p.style.display = hd.style.display = 'none'; return { p, hd, a0, a1, t0: Infinity, tr }; }   // loop off: no link back to stage 1
        return { p, hd, a0, a1, t0: i + 1 < n ? from - tr : from, tr };
      });
      const blooms = items.map((_, i) => { const [x, y] = G.pt(G.ang(i)); const c = svgEl('circle', { cx: x, cy: y, r: DS / 2, fill: 'none', stroke: tone(i), 'stroke-width': 3, opacity: 0 }); svg.append(c); return c; });
      const tail = [...Array(12)].map((_, k) => { const c = svgEl('circle', { r: 11 - k * 0.7, fill: 'var(--primary)', opacity: 0 }); svg.append(c); return c; });
      tail[0].style.filter = 'drop-shadow(0 0 10px var(--primary))';
      const hubU = hub(stage, data, G.cx, G.cy, 122);
      const S = ringStages(stage, items, G, DS, 300);
      const lapAt = loop ? tm.close + tm.closeLen : Infinity, lapSpeed = TAU / (3.6 * FPS);
      return (f) => {
        head(f); hubU && hubU(f, tm);
        track.setAttribute('stroke-dashoffset', (1 - ease(f, 4, 22) * (loop ? 1 : (n - 1) / n)).toFixed(4));
        let comet = null;
        links.forEach((L, i) => {
          const p = ease(f, L.t0, L.tr);
          L.p.setAttribute('stroke-dashoffset', (1 - p).toFixed(4));
          L.hd.setAttribute('opacity', p > 0.97 ? 1 : 0);
          if (p > 0 && p < 1) comet = { a: lerp(L.a0, L.a1, p), tone: tone((i + 1) % n), span: (L.a1 - L.a0) * p };
        });
        // after the loop closes the comet keeps lapping, dimmer, so the hold still breathes
        let lapO = 1;
        if (!comet && f >= lapAt) { comet = { a: G.ang(0) + (f - lapAt) * lapSpeed, tone: 'var(--primary)', span: 1 }; lapO = 0.55 * spring(f, lapAt, 'smooth'); }
        tail.forEach((c, k) => {
          if (!comet || k * 0.045 > comet.span) { c.setAttribute('opacity', 0); return; }
          const [x, y] = G.pt(comet.a - k * 0.045);
          c.setAttribute('cx', f2(x)); c.setAttribute('cy', f2(y)); c.setAttribute('fill', comet.tone);
          c.setAttribute('opacity', ((1 - k / 12) * lapO).toFixed(3));
        });
        S.forEach((s, i) => {
          const st = state(f, i, tm);
          // during the lap, a stage brightens as the comet passes it
          let pass = 0;
          if (f >= lapAt) { const d = ((((f - lapAt) * lapSpeed - i * G.step) % TAU) + TAU) % TAU; pass = Math.exp(-d / 0.35) * 0.6 * spring(f, lapAt, 'smooth'); }
          const pop = 0.55 + 0.45 * spring(f, tm.a[i], 'bouncy');
          s.D.set(Math.max(st.act, pass), pop * (1 + 0.06 * st.act), st.enter, st.dim);
          const r = spring(f, tm.a[i] + 4, 'snappy');
          s.lab.style.opacity = (clamp(r * 1.3) * (st.op > 0 ? lerp(lerp(0.5, 1, st.act), 1, st.back) : 0)).toFixed(3);
          s.lab.style.transform = `${s.lab._base} translateY(${f2((1 - r) * 22)}px)`;
          const landAt = i === 0 && loop ? tm.close + tm.closeLen - 4 : tm.a[i], b = clamp((f - landAt) / 22);
          blooms[i].setAttribute('r', f2(DS / 2 + 46 * Math.sqrt(b)));
          blooms[i].setAttribute('opacity', f >= landAt && b < 1 ? (0.7 * (1 - b)).toFixed(3) : 0);
        });
      };
    },
  };

  // 2 · Sun Arc: a sun crosses a dome; each stage lights as the sun passes it and its shadow swings; the sun sets, a moon runs the horizon back.
  V.sun = {
    name: 'Sun Arc', min: 3, max: 5, limits: { title: 20, detail: 48 },
    note: 'Sun Arc: stages sit on a dome like the sky path of the sun. The sun rises at the left, crosses the dome and lights each stage as it passes (its shadow swings away from the light); the sun sets at the right and a moon runs back along the horizon: the loop is implied.',
    duration: (n, P, items) => timing(items, P, { closeLen: 70 }).end,
    build(stage, data, o) {
      const loop = data.loop !== 'off';
      const head = U.head(stage, data), items = data.items, n = items.length, tm = timing(items, o.P, { closeLen: 70 });
      const cx = 960, cy = 992, R = 640, A0 = -0.9 * Math.PI, SPAN = 0.8 * Math.PI, DS = 88;
      const angOf = (i) => A0 + (i / Math.max(n - 1, 1)) * SPAN;
      const pt = (a, r = R) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
      const svg = svgLayer(stage);
      const horizon = svgEl('line', { x1: cx - R - 110, y1: cy, x2: cx + R + 110, y2: cy, stroke: 'var(--border)', 'stroke-width': 3, 'stroke-dasharray': '2 12', 'stroke-linecap': 'round' });
      const [sx0, sy0] = pt(angOf(0)), [ex0, ey0] = pt(angOf(n - 1));
      const track = svgEl('path', { d: `M ${f2(sx0)} ${f2(sy0)} A ${R} ${R} 0 0 1 ${f2(ex0)} ${f2(ey0)}`, fill: 'none', stroke: 'var(--secondary)', 'stroke-width': 5, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1, opacity: 0.75 });
      const ghost = svgEl('path', { d: track.getAttribute('d'), fill: 'none', stroke: 'var(--border)', 'stroke-width': 3, 'stroke-dasharray': '3 10', 'stroke-linecap': 'round' });
      const moonTrail = svgEl('line', { x1: cx + R + 60, y1: cy, x2: cx + R + 60, y2: cy, stroke: 'var(--muted)', 'stroke-width': 4, 'stroke-linecap': 'round' });
      const moon = svgEl('circle', { r: 13, fill: 'var(--muted)', opacity: 0 });
      svg.append(horizon, ghost, track, moonTrail, moon);
      const S = items.map((it, i) => {
        const a = angOf(i), [x, y] = pt(a), D = disc(stage, it, i, DS); D.at(x, y);
        const lab = label(stage, it, i, x, y, -Math.cos(a), -Math.sin(a), DS / 2 + 18, 262);
        return { D, lab, x, y, a };
      });
      const pill = el('div', 'cy-pill', `${U.icon('clock', 20, 2.4)} Back to ${esc(items[0].title)}`); stage.append(pill);
      pill.style.left = `${cx - R - 110}px`; pill.style.top = `${cy - 22}px`; pill.style.opacity = 0;
      if (!loop) horizon.style.display = 'none';
      const lead = tm.a[0];
      // the sun's angle: rises from the left horizon to stage 1, glides stage to stage over each beat, then sets at the right
      const sunAng = (f) => {
        if (f < lead) return lerp(-Math.PI, angOf(0), ease(f, 2, lead - 2));
        for (let i = 0; i < n - 1; i++) if (f < tm.a[i + 1]) { const k = clamp((f - tm.a[i]) / tm.dw[i]); return lerp(angOf(i), angOf(i + 1), 0.5 * k + 0.5 * inOut(k)); }
        if (f < tm.close) return angOf(n - 1);
        return lerp(angOf(n - 1), 0, ease(f, tm.close, 34));
      };
      const moonAt = loop ? tm.close + 34 : Infinity;
      return (f) => {
        head(f);
        const sa = sunAng(f), [sx, sy] = pt(sa, R + 92), up = clamp((cy - 8 - sy) / 60);   // an unseen light source: it only sets the shadows
        track.setAttribute('stroke-dashoffset', (1 - clamp((sa - angOf(0)) / SPAN)).toFixed(4));
        S.forEach((s, i) => {
          const st = state(f, i, tm);
          const lit = spring(f, tm.a[i] - 4, 'snappy');
          const dx = s.x - sx, dy = s.y - sy, dd = Math.hypot(dx, dy) || 1, sh = 16 * up;
          s.D.d.style.boxShadow = `${f2(dx / dd * sh)}px ${f2(dy / dd * sh + 6)}px 26px color-mix(in srgb, var(--t) 34%, transparent)`;
          s.D.set(st.act, 0.7 + 0.3 * lit, f >= tm.a[i] - 4 ? clamp(lit * 1.3) : 0, st.dim);
          // text: letter-spacing settles in (track)
          const r = spring(f, tm.a[i] + 2, 'smooth');
          s.lab.style.opacity = (r * (f >= tm.a[i] ? lerp(lerp(0.5, 1, st.act), 1, st.back) : 0)).toFixed(3);
          s.lab.style.letterSpacing = `${f2((1 - r) * 0.22)}em`;
        });
        // moon: runs back along the horizon from the sunset to the first stage
        const m = ease(f, moonAt, 44), mx = lerp(cx + R + 60, cx - R - 60, m);
        moon.setAttribute('cx', f2(mx)); moon.setAttribute('cy', cy); moon.setAttribute('opacity', f >= moonAt ? clamp((f - moonAt) / 6) : 0);
        moonTrail.setAttribute('x2', f2(mx)); moonTrail.setAttribute('opacity', f >= moonAt ? 0.55 : 0);
        const pp = spring(f, moonAt + 40, 'snappy');
        pill.style.opacity = clamp(pp * 1.4).toFixed(3); pill.style.transform = `translateY(${f2(-36 * pp)}px) scale(${(0.8 + 0.2 * pp).toFixed(4)})`;
        if (loop && f >= moonAt + 38) S[0].D.set(0.6 * Math.sin(clamp((f - moonAt - 38) / 30) * Math.PI), 1, 1);
      };
    },
  };

  // 3 · Ratchet Wheel: the wheel clicks round one stage at a time under a fixed pawl; the stage at the pointer opens in the panel.
  V.ratchet = {
    name: 'Ratchet Wheel', min: 3, max: 8, limits: { title: 32, detail: 140 },
    note: 'Ratchet Wheel: stages sit on a toothed wheel. The wheel clicks round one stage at a time (the pawl rides each tooth and drops, the wheel overshoots and settles) and the stage at the pointer opens in the panel on the right. At the end the wheel turns one full lap past a recap list.',
    duration: (n, P, items) => timing(items, P, { dwell: 1.15, closeLen: 30, holdExtra: 70 }).end,
    build(stage, data, o) {
      const loop = data.loop !== 'off';
      const head = U.head(stage, data), items = data.items, n = items.length, tm = timing(items, o.P, { dwell: 1.15, closeLen: 30, holdExtra: 70 });
      const cx = 600, cy = 640, R = 250, DS = n > 6 ? 70 : 80, step = TAU / n, per = Math.max(4, Math.round(40 / n)), teeth = per * n, pitch = step / per;
      const svg = svgLayer(stage);
      // wheel body + ratchet teeth (sawtooth), rotated as one group
      const wheel = svgEl('g'); svg.append(wheel);
      wheel.append(svgEl('circle', { cx, cy, r: R + 54, fill: 'color-mix(in srgb, var(--primary) 3%, var(--surface))', stroke: 'none' }));
      let tp = '';
      for (let k = 0; k < teeth; k++) {
        const a0 = k * pitch, a1 = (k + 1) * pitch, r0 = R + 54, r1 = R + 70;
        const p = (a, r) => `${f2(cx + Math.cos(a) * r)} ${f2(cy + Math.sin(a) * r)}`;
        tp += `${k ? 'L' : 'M'} ${p(a0, r0)} L ${p(a1 - pitch * 0.15, r1)} L ${p(a1, r0)} `;
      }
      wheel.append(svgEl('path', { d: tp + 'Z', fill: 'color-mix(in srgb, var(--primary) 8%, var(--surface))', stroke: 'color-mix(in srgb, var(--primary) 35%, var(--border))', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; wheel.append(svgEl('line', { x1: f2(cx + Math.cos(a) * 160), y1: f2(cy + Math.sin(a) * 160), x2: f2(cx + Math.cos(a) * (R - 50)), y2: f2(cy + Math.sin(a) * (R - 50)), stroke: 'var(--border)', 'stroke-width': 3, 'stroke-linecap': 'round' })); }
      wheel.append(svgEl('circle', { cx, cy, r: R, fill: 'none', stroke: 'var(--border)', 'stroke-width': 3, 'stroke-dasharray': '2 10', 'stroke-linecap': 'round' }));
      // fixed pointer window at 3 o'clock
      const win = svgEl('circle', { cx: cx + R, cy, r: DS / 2 + 16, fill: 'none', stroke: 'var(--primary)', 'stroke-width': 3, opacity: 0 });
      const winGlow = svgEl('circle', { cx: cx + R, cy, r: DS / 2 + 16, fill: 'var(--primary)', opacity: 0 });
      svg.append(winGlow, win);
      // pawl: a lever pivoting above the teeth, its tip riding each tooth
      // pawl: a lever on a pivot at the top right; its tip rests in the teeth and rides up each one
      const PA = -0.62, pv = [cx + Math.cos(PA + 0.32) * (R + 128), cy + Math.sin(PA + 0.32) * (R + 128)], tip = [cx + Math.cos(PA) * (R + 66), cy + Math.sin(PA) * (R + 66)];
      const ux = tip[0] - pv[0], uy = tip[1] - pv[1], ul = Math.hypot(ux, uy), nx = -uy / ul, ny = ux / ul;
      const pawl = svgEl('g'); svg.append(pawl);
      pawl.append(svgEl('path', { d: `M ${f2(pv[0] + nx * 13)} ${f2(pv[1] + ny * 13)} L ${f2(tip[0])} ${f2(tip[1])} L ${f2(pv[0] - nx * 13)} ${f2(pv[1] - ny * 13)} Z`, fill: 'var(--text-muted)', stroke: 'var(--text-muted)', 'stroke-width': 4, 'stroke-linejoin': 'round' }));
      pawl.append(svgEl('circle', { cx: f2(pv[0]), cy: f2(pv[1]), r: 15, fill: 'var(--surface)', stroke: 'var(--text-muted)', 'stroke-width': 5 }));
      // pointer: a notch at 3 o'clock pointing at the stage being explained
      const notch = svgEl('polygon', { points: headPts(cx + R + 84, cy, Math.PI, 26), fill: 'var(--primary)' }); svg.append(notch);
      const hubU = hub(stage, data, cx, cy, Math.min(150, R - DS / 2 - 40));
      const D = items.map((it, i) => disc(stage, it, i, DS));
      // panel: one block per stage; the current one slides in from the wheel side
      const panels = items.map((it, i) => {
        const p = el('div', 'cy-panel', `<div class="cy-pk">Stage ${i + 1} of ${n}</div><div class="cy-pt">${esc(it.title)}</div>${it.detail ? `<div class="cy-pd">${esc(it.detail)}</div>` : ''}<div class="cy-pbar"><i></i></div>`);
        p.style.setProperty('--t', tone(i)); p.style.opacity = 0; stage.append(p); return p;
      });
      const recap = el('div', 'cy-recap', items.map((it, i) => `<div class="r" style="--t:${tone(i)}"><i></i><em>${String(i + 1).padStart(2, '0')}</em><span>${esc(it.title)}</span></div>`).join(''));
      stage.append(recap);
      const rows = [...recap.children];
      // one click = snap with a small overshoot, then a tiny recoil as the pawl catches
      const click = (f, at) => { const d = f - at; if (d <= 0) return 0; const m = spring(f, at, 'snappy'); return m + (d > 8 ? 0.035 * Math.exp(-(d - 8) / 4) * Math.sin((d - 8) * 1.3) : 0); };
      const lapAt = tm.close + tm.closeLen + 10, lapLen = 66;
      const rot = (f) => {
        let r = 0;
        for (let k = 1; k < n; k++) r += step * click(f, tm.a[k] - 9);
        if (loop) {
          r += step * click(f, tm.close);                      // the last click brings stage 1 back: the loop closes
          r += TAU * ease(f, lapAt, lapLen);                   // recap lap
        }
        return r;
      };
      return (f) => {
        head(f); hubU && hubU(f, tm);
        const r = rot(f), cur = tm.current(f), inP = spring(f, 4, 'smooth');
        wheel.setAttribute('transform', `rotate(${f2(r * 180 / Math.PI)} ${cx} ${cy})`);
        svg.style.opacity = clamp(inP * 1.3).toFixed(3);
        const frac = (((r / pitch) % 1) + 1) % 1, lift = frac < 0.85 ? frac / 0.85 : (1 - frac) / 0.15;
        pawl.setAttribute('transform', `rotate(${f2(-9 * lift)} ${f2(pv[0])} ${f2(pv[1])})`);
        notch.setAttribute('fill', tone(Math.max(0, cur)));
        const winP = spring(f, tm.a[0], 'smooth');
        win.setAttribute('opacity', winP.toFixed(3)); winGlow.setAttribute('opacity', (0.1 * winP).toFixed(3));
        const lapK = loop && f >= lapAt ? 1 : -1;
        D.forEach((d, i) => {
          const a = -i * step + r, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
          d.at(x, y);
          const atPointer = Math.exp(-Math.pow(Math.atan2(Math.sin(a), Math.cos(a)) / (step * 0.35), 2));
          const shown = spring(f, 4 + i * 2, 'bouncy');
          const fin = spring(f, tm.close + tm.closeLen * 0.6, 'smooth');
          d.set(atPointer * (f >= tm.a[0] ? 1 : 0), (0.6 + 0.4 * shown) * (1 + 0.14 * atPointer), clamp(shown * 1.4), lerp(0.5 + 0.5 * atPointer, 1, fin));
        });
        panels.forEach((p, i) => {
          const leave = i + 1 < n ? tm.a[i + 1] : tm.close + tm.closeLen;
          const pin = spring(f, tm.a[i], 'smooth'), pout = spring(f, leave - 6, 'smooth');
          const on = f >= tm.a[i] && pout < 0.999;
          p.style.visibility = on ? 'visible' : 'hidden';
          p.style.opacity = (pin * (1 - pout)).toFixed(3);
          p.style.transform = `translate(${f2((1 - pin) * 48 - pout * 30)}px, -50%)`;
          p.querySelector('.cy-pbar i').style.transform = `scaleX(${spring(f, tm.a[i] + 4, 'smooth').toFixed(4)})`;
        });
        rows.forEach((row, i) => {
          const pr = spring(f, tm.close + tm.closeLen - 4 + i * 3, 'smooth');
          row.style.opacity = pr.toFixed(3); row.style.transform = `translateY(${f2((1 - pr) * 18)}px)`;
          let hl = 0;
          if (lapK >= 0) { const a = -i * step + r, d = Math.atan2(Math.sin(a), Math.cos(a)); hl = Math.exp(-Math.pow(d / (step * 0.45), 2)); }
          row.style.background = `color-mix(in srgb, var(--t) ${f2(14 * hl)}%, transparent)`;
        });
        void cur;
      };
    },
  };

  // 4 · Living Current: a stream of particles flows round the ring; each takes the colour of the stage it last passed.
  V.current = {
    name: 'Living Current', min: 3, max: 6, limits: RING_LIM,
    note: 'Living Current: the loop is a moving stream. As each stage appears the stream flows on to it; every particle takes the colour of the stage it last passed and flares as it goes through one. Once the loop closes the whole ring circulates.',
    duration: (n, P, items) => timing(items, P).end,
    build(stage, data, o) {
      const loop = data.loop !== 'off';
      const head = U.head(stage, data), items = data.items, n = items.length, tm = timing(items, o.P);
      const G = ringGeo(n), DS = 92;
      const svg = svgLayer(stage);
      svg.append(loop ? svgEl('circle', { cx: G.cx, cy: G.cy, r: G.R, fill: 'none', stroke: 'var(--border)', 'stroke-width': 26, opacity: 0.45 })
        : svgEl('path', { d: arcD(G, G.ang(0), G.ang(n - 1)), fill: 'none', stroke: 'var(--border)', 'stroke-width': 26, opacity: 0.45, 'stroke-linecap': 'round' }));
      // small direction chevrons, half-way between stages
      items.forEach((_, i) => { if (!loop && i === n - 1) return; const a = G.ang(i) + G.step / 2, [x, y] = G.pt(a); svg.append(svgEl('polygon', { points: headPts(x + Math.cos(a + Math.PI / 2) * 7, y + Math.sin(a + Math.PI / 2) * 7, a + Math.PI / 2, 14), fill: 'var(--muted)', opacity: 0.8 })); });
      const N = 84, parts = [...Array(N)].map((_, j) => { const c = svgEl('circle', { r: 4, fill: 'var(--primary)' }); svg.append(c); return { c, ph: (j / N) * TAU + rnd(j) * 0.05, wob: rnd(j + 9) * TAU, sz: 3.6 + rnd(j + 3) * 2.6 }; });
      const hubU = hub(stage, data, G.cx, G.cy, 122);
      const S = ringStages(stage, items, G, DS, 300);
      const omega = TAU / (5.5 * FPS);
      const span = (f) => {
        if (f < tm.a[0]) return 0;
        let s = 0.0001;
        for (let i = 1; i < n; i++) { const tr = clamp(Math.round(tm.dw[i - 1] * 0.5), 14, 26); s = Math.max(s, lerp((i - 1) * G.step, i * G.step, ease(f, tm.a[i] - tr, tr))); }
        return loop ? Math.max(s, lerp((n - 1) * G.step, TAU, ease(f, tm.close, tm.closeLen))) : s;
      };
      return (f) => {
        head(f); hubU && hubU(f, tm);
        const S0 = span(f), closed = S0 >= TAU - 1e-3;
        parts.forEach((p) => {
          const rel = ((p.ph + f * omega) % TAU + TAU) % TAU;
          let o = rel < S0 ? (closed ? 1 : clamp((S0 - rel) / 0.14)) : 0;
          o *= clamp((f - tm.a[0]) / 10);
          const seg = Math.min(n - 1, Math.floor(rel / G.step)), since = rel - seg * G.step;
          const flare = 1 + 0.9 * Math.exp(-since / 0.07);
          const [x, y] = G.pt(G.ang(0) + rel, G.R + 7 * Math.sin(p.wob + f * 0.09));
          p.c.setAttribute('cx', f2(x)); p.c.setAttribute('cy', f2(y)); p.c.setAttribute('r', f2(p.sz * flare));
          p.c.setAttribute('fill', tone(seg)); p.c.setAttribute('opacity', (o * 0.9).toFixed(3));
        });
        S.forEach((s, i) => {
          const st = state(f, i, tm), pop = 0.55 + 0.45 * spring(f, tm.a[i], 'bouncy');
          s.D.set(st.act, pop * (1 + 0.06 * st.act), st.enter, st.dim);
          // text: blur in
          const r = spring(f, tm.a[i] + 3, 'smooth');
          s.lab.style.opacity = (r * (st.op > 0 ? lerp(lerp(0.5, 1, st.act), 1, st.back) : 0)).toFixed(3);
          s.lab.style.filter = r < 0.99 ? `blur(${f2((1 - r) * 10)}px)` : 'none';
        });
      };
    },
  };

  // 5 · Elastic Band: a small band is hooked by each stage and stretched out to it; when every stage holds it, the band is a full loop.
  V.elastic = {
    name: 'Elastic Band', min: 3, max: 6, limits: RING_LIM,
    note: 'Elastic Band: the loop starts as a small band in the middle. Each stage hooks it and pulls it out with a springy stretch (the band wobbles); when the last stage pulls, the band snaps into a full loop and arrows start to run round it.',
    duration: (n, P, items) => timing(items, P).end,
    build(stage, data, o) {
      const loop = data.loop !== 'off';
      const head = U.head(stage, data), items = data.items, n = items.length, tm = timing(items, o.P);
      const G = ringGeo(n), DS = 92, r0 = 70, M = 144;
      const svg = svgLayer(stage);
      const fill = svgEl('path', { fill: 'color-mix(in srgb, var(--primary) 6%, transparent)', stroke: 'none' });
      const band = svgEl('path', { fill: 'none', stroke: 'var(--primary)', 'stroke-width': 9, 'stroke-linejoin': 'round', opacity: 0.85 });
      const inner = svgEl('path', { fill: 'none', stroke: 'color-mix(in srgb, var(--primary) 30%, white)', 'stroke-width': 2.5, opacity: 0.8 });
      svg.append(fill, band, inner);
      const chev = [0, 1, 2].map(() => { const p = svgEl('polygon', { fill: 'var(--on-accent)', opacity: 0 }); svg.append(p); return p; });
      const hubU = hub(stage, data, G.cx, G.cy, 118, (t) => t.close);
      const S = ringStages(stage, items, G, DS, 300);
      const hook = (f, i) => (f < tm.a[i] ? 0 : spring(f, tm.a[i], 'bouncy'));
      const radius = (f, th) => {
        let r = 0;
        for (let i = 0; i < n; i++) {
          let d = Math.abs(((th - G.ang(i)) % TAU + TAU) % TAU); d = Math.min(d, TAU - d);
          const w = d < G.step ? Math.pow(Math.cos((Math.PI / 2) * (d / G.step)), 2) : 0;
          r += w * hook(f, i);
          if (f > tm.a[i]) { const t = f - tm.a[i]; r += (14 / (G.R - r0)) * Math.exp(-t / 11) * Math.sin(t * 0.65) * Math.cos(3 * (th - G.ang(i))); }
        }
        const breathe = f > tm.close ? 0.012 * Math.sin((f - tm.close) * 0.12) * spring(f, tm.close, 'smooth') : 0;
        return r0 + (G.R - r0) * r + G.R * breathe;
      };
      return (f) => {
        head(f); hubU && hubU(f, tm);
        const grow = spring(f, 6, 'bouncy');
        let d = '', di = '';
        for (let k = 0; k <= M; k++) {
          const th = G.ang(0) + (k / M) * TAU, r = radius(f, th) * grow;
          const x = G.cx + Math.cos(th) * r, y = G.cy + Math.sin(th) * r, xi = G.cx + Math.cos(th) * (r - 9), yi = G.cy + Math.sin(th) * (r - 9);
          d += `${k ? 'L' : 'M'} ${f2(x)} ${f2(y)} `; di += `${k ? 'L' : 'M'} ${f2(xi)} ${f2(yi)} `;
        }
        band.setAttribute('d', d + 'Z'); fill.setAttribute('d', d + 'Z'); inner.setAttribute('d', di + 'Z');
        const runP = loop ? spring(f, tm.close + tm.closeLen * 0.5, 'smooth') : 0;
        chev.forEach((c, k) => {
          const th = G.ang(0) + ((f - tm.close) * (TAU / (4.5 * FPS)) + (k * TAU) / 3), r = radius(f, th);
          const x = G.cx + Math.cos(th) * r, y = G.cy + Math.sin(th) * r;
          c.setAttribute('points', headPts(x + Math.cos(th + Math.PI / 2) * 6, y + Math.sin(th + Math.PI / 2) * 6, th + Math.PI / 2, 12));
          c.setAttribute('opacity', (runP * 0.95).toFixed(3));
        });
        S.forEach((s, i) => {
          const st = state(f, i, tm), h = hook(f, i), r = radius(f, G.ang(i));
          const x = G.cx + Math.cos(s.a) * r, y = G.cy + Math.sin(s.a) * r;
          s.D.at(x, y);
          s.D.set(st.act, (0.5 + 0.5 * clamp(h)) * (1 + 0.06 * st.act), st.enter, st.dim);
          // text: scales up into place once the stage has pulled
          const p = spring(f, tm.a[i] + 12, 'smooth');
          s.lab.style.opacity = (p * (st.op > 0 ? lerp(lerp(0.5, 1, st.act), 1, st.back) : 0)).toFixed(3);
          s.lab.style.transform = `${s.lab._base} scale(${(0.86 + 0.14 * p).toFixed(4)})`;
        });
      };
    },
  };

  // 6 · Chain Drive: stages are sprockets; a chain feeds round them and sets each turning, until the whole drive runs.
  V.chain = {
    name: 'Chain Drive', min: 3, max: 6, limits: RING_LIM,
    note: 'Chain Drive: each stage is a sprocket. A chain feeds round the loop, wraps each sprocket and sets it turning (they spin up with a little inertia); when the chain joins back to the first, the whole drive runs together: every stage drives the next.',
    duration: (n, P, items) => timing(items, P).end,
    build(stage, data, o) {
      const loop = data.loop !== 'off';
      const head = U.head(stage, data), items = data.items, n = items.length, tm = timing(items, o.P);
      const G = ringGeo(n, 960, 630, 200), DS = 76;
      const g = Math.min(76, 0.66 * G.R * Math.sin(G.step / 2)), rho = g + 7;
      const svg = svgLayer(stage);
      const id = 'cym' + Math.round(Math.random() * 1e6);
      // chain path: arc round each sprocket, straight run to the next (outer tangents)
      let cd = '', arcL = rho * G.step, edge = 2 * G.R * Math.sin(G.step / 2);
      items.forEach((_, i) => {
        const c = G.pt(G.ang(i)), a0 = G.ang(i) - G.step / 2, a1 = G.ang(i) + G.step / 2;
        const p0 = [c[0] + Math.cos(a0) * rho, c[1] + Math.sin(a0) * rho], p1 = [c[0] + Math.cos(a1) * rho, c[1] + Math.sin(a1) * rho];
        cd += `${i ? 'L' : 'M'} ${f2(p0[0])} ${f2(p0[1])} A ${f2(rho)} ${f2(rho)} 0 0 1 ${f2(p1[0])} ${f2(p1[1])} `;
      });
      const c0 = G.pt(G.ang(0)), q0 = G.ang(0) - G.step / 2;
      cd += `L ${f2(c0[0] + Math.cos(q0) * rho)} ${f2(c0[1] + Math.sin(q0) * rho)}`;
      const L = n * (arcL + edge), fracOf = (i) => (i * (arcL + edge) + arcL * 0.5) / L;
      const defs = svgEl('defs'), mask = svgEl('mask', { id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 1920, height: 1080 });
      const mp = svgEl('path', { d: cd, fill: 'none', stroke: '#fff', 'stroke-width': 40, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
      mask.append(mp); defs.append(mask); svg.append(defs);
      const sprockets = items.map((_, i) => {
        const [x, y] = G.pt(G.ang(i)), Z = Math.max(12, Math.round(g / 5.2));
        let d = '';
        for (let k = 0; k < Z; k++) {
          const a = (k / Z) * TAU, w = TAU / Z;
          const p = (aa, r) => `${f2(x + Math.cos(aa) * r)} ${f2(y + Math.sin(aa) * r)}`;
          d += `${k ? 'L' : 'M'} ${p(a, g - 9)} L ${p(a + w * 0.18, g)} L ${p(a + w * 0.48, g)} L ${p(a + w * 0.66, g - 9)} `;
        }
        const grp = svgEl('g'); grp.append(svgEl('path', { d: d + 'Z', fill: `color-mix(in srgb, ${tone(i)} 12%, var(--surface))`, stroke: tone(i), 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
        for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; grp.append(svgEl('line', { x1: x, y1: y, x2: f2(x + Math.cos(a) * (g - 14)), y2: f2(y + Math.sin(a) * (g - 14)), stroke: tone(i), 'stroke-width': 3, opacity: 0.35 })); }
        svg.append(grp); return { grp, x, y };
      });
      const chainG = svgEl('g', { mask: `url(#${id})` });
      const plates = svgEl('path', { d: cd, fill: 'none', stroke: 'var(--text-muted)', 'stroke-width': 13, 'stroke-dasharray': '15 5', opacity: 0.9 });
      const pins = svgEl('path', { d: cd, fill: 'none', stroke: 'var(--surface)', 'stroke-width': 4, 'stroke-dasharray': '4 16', 'stroke-linecap': 'round' });
      chainG.append(plates, pins); svg.append(chainG);
      const hubU = hub(stage, data, G.cx, G.cy, Math.min(118, G.R - g - 16));
      const S = items.map((it, i) => {
        const a = G.ang(i), [x, y] = G.pt(a), D = disc(stage, it, i, DS); D.at(x, y);
        const lab = label(stage, it, i, x, y, Math.cos(a), Math.sin(a), rho + 24, 300);
        return { D, lab, x, y, a };
      });
      const v = 2.4, tau = 10;
      const spin = (t) => (t <= 0 ? 0 : t - tau * (1 - Math.exp(-t / tau)));
      const reveal = (f) => {
        let r = fracOf(0) * ease(f, tm.a[0], 12);
        for (let i = 1; i < n; i++) { const tr = clamp(Math.round(tm.dw[i - 1] * 0.5), 12, 24); r = Math.max(r, lerp(fracOf(i - 1), fracOf(i), ease(f, tm.a[i] - tr, tr))); }
        return loop ? Math.max(r, lerp(fracOf(n - 1), 1, ease(f, tm.close, tm.closeLen))) : Math.max(r, lerp(fracOf(n - 1), fracOf(n - 1) + (arcL * 0.5) / L, ease(f, tm.close, 12)));
      };
      return (f) => {
        head(f); hubU && hubU(f, tm);
        mp.setAttribute('stroke-dashoffset', (1 - reveal(f)).toFixed(4));
        plates.setAttribute('stroke-dashoffset', f2(-v * f)); pins.setAttribute('stroke-dashoffset', f2(-v * f));
        sprockets.forEach((s, i) => {
          const on = spring(f, tm.a[i] - 6, 'bouncy');
          const ang = (v / g) * spin(f - tm.a[i]) * 180 / Math.PI;
          s.grp.setAttribute('transform', `rotate(${f2(ang)} ${f2(s.x)} ${f2(s.y)}) translate(${f2(s.x * (1 - on))} ${f2(s.y * (1 - on))}) scale(${on.toFixed(4)})`);
          s.grp.setAttribute('opacity', f >= tm.a[i] - 6 ? clamp(on * 1.4).toFixed(3) : 0);
        });
        S.forEach((s, i) => {
          const st = state(f, i, tm);
          s.D.set(st.act, 0.7 + 0.3 * spring(f, tm.a[i], 'bouncy'), st.enter, st.dim);
          // text: wipes open from the sprocket side
          const r = ease(f, tm.a[i] + 4, 16), side = Math.cos(s.a) < -0.35 ? 'left' : 'right';
          const cut = f2((1 - r) * 100);
          s.lab.style.clipPath = side === 'right' ? `inset(-10% ${cut}% -10% -10%)` : `inset(-10% -10% -10% ${cut}%)`;
          s.lab.style.opacity = f >= tm.a[i] + 4 ? lerp(lerp(0.5, 1, st.act), 1, st.back).toFixed(3) : 0;
        });
      };
    },
  };

  // 7 · Orbit: stages ride a tilted orbit; the stage being explained swings round to the front, sharp and large, the rest recede.
  V.orbit = {
    name: 'Orbit', min: 3, max: 8, limits: { title: 24, detail: 90 },
    note: 'Orbit: stages ride a tilted orbit round the centre. The orbit turns to bring each stage to the front, where it is large, sharp and lit, while the stages behind shrink, soften and fade. Its name and line sit under the front. With the loop on, the orbit brings stage 1 back to the front and keeps drifting.',
    duration: (n, P, items) => timing(items, P, { closeLen: 34, holdExtra: 20 }).end,
    build(stage, data, o) {
      const loop = data.loop !== 'off';
      const head = U.head(stage, data), items = data.items, n = items.length, tm = timing(items, o.P, { closeLen: 34, holdExtra: 20 });
      const cx = 960, cy = 570, RX = 580, RY = 185, DS = 112, step = TAU / n, FRONT = Math.PI / 2;
      const svg = svgLayer(stage);
      const back = svgEl('ellipse', { cx, cy, rx: RX, ry: RY, fill: 'color-mix(in srgb, var(--primary) 4%, transparent)', stroke: 'var(--border)', 'stroke-width': 3 });
      svg.append(back);
      let core = null;
      if (data.center) {
        core = el('div', 'cy-lab', `<div class="cy-k" style="--t:var(--primary)">Repeats</div><div class="cy-t">${esc(data.center)}</div>`);
        core.style.cssText = `left:${cx - 160}px;top:${cy}px;width:320px;text-align:center;transform:translateY(-50%);opacity:0`; stage.append(core);
      }
      const D = items.map((it, i) => disc(stage, it, i, DS));
      const labs = items.map((it, i) => {
        const l = el('div', 'cy-lab', `<div class="cy-t" style="font-size:40px">${esc(it.title)}</div>${it.detail ? `<div class="cy-d" style="font-size:25px">${esc(it.detail)}</div>` : ''}`);
        l.style.cssText = `left:${cx - 420}px;top:${cy + RY + 96}px;width:840px;text-align:center;opacity:0`; stage.append(l); return l;
      });
      // rotation so stage k sits at the front; each turn eases in and settles
      const rot = (f) => {
        let r = 0;
        for (let k = 1; k < n; k++) r += step * spring(f, tm.a[k] - 12, 'smooth');
        if (loop) {
          r += step * spring(f, tm.close, 'smooth');
          const t = f - tm.close - tm.closeLen;
          if (t > 0) r += t * (TAU / (14 * FPS)) * spring(f, tm.close + tm.closeLen, 'smooth');   // slow drift in the hold
        }
        return r;
      };
      return (f) => {
        head(f);
        const r = rot(f), inP = spring(f, 4, 'smooth');
        back.setAttribute('opacity', inP.toFixed(3));

        if (core) { core.style.opacity = spring(f, 8, 'smooth').toFixed(3); core.querySelector('.cy-k').style.opacity = loop ? spring(f, tm.close, 'smooth').toFixed(3) : 0; }
        D.forEach((d, i) => {
          const a = FRONT - i * step + r, x = cx + Math.cos(a) * RX, y = cy + Math.sin(a) * RY, z = Math.sin(a);   // z: 1 front, -1 back
          const near = (z + 1) / 2, front = Math.exp(-Math.pow(Math.atan2(Math.sin(a - FRONT), Math.cos(a - FRONT)) / (step * 0.4), 2));
          d.at(x, y);
          d.d.style.zIndex = String(10 + Math.round(near * 100));
          d.d.style.filter = front > 0.9 ? 'none' : `blur(${f2((1 - near) * 3.2)}px)`;
          const show = spring(f, 6 + i * 3, 'smooth');
          d.set(f >= tm.a[0] ? front : 0, (0.55 + 0.6 * near) * (0.7 + 0.3 * show), clamp(show * 1.4), lerp(0.4, 1, near));
        });
        const cur = tm.current(f), loopBack = loop && f >= tm.close;
        labs.forEach((l, i) => {
          // a name shows while its stage is at the front: in as it arrives, out as the orbit starts the next turn
          const on = loopBack ? i === 0 : i === cur, at = loopBack ? tm.close + 10 : tm.a[i];
          const next = loopBack ? Infinity : i + 1 < n ? tm.a[i + 1] - 12 : loop ? tm.close : Infinity;
          const pin = on ? spring(f, at, 'smooth') * (1 - spring(f, next, 'snappy')) : 0;
          l.style.opacity = pin.toFixed(3); l.style.transform = `translateY(${f2((1 - pin) * 24)}px)`;
          l.style.visibility = pin > 0.004 ? 'visible' : 'hidden';
        });
      };
    },
  };

  // 8 · Split Explain: the cycle on the left, the explanation on the right; a beam from the centre points at the stage being explained.
  V.split = {
    name: 'Split Explain', min: 3, max: 6, limits: { title: 18, detail: 160 },
    note: 'Split Explain: the cycle sits on the left with every stage named; the right side explains one stage at a time. A soft beam from the centre swings to the stage being explained, a leader line joins it to the explanation, and the explanation reveals line by line under a thin accent rule. With the loop on, the beam returns to stage 1 at the end.',
    duration: (n, P, items) => timing(items, P, { dwell: 1.25 }).end,
    build(stage, data, o) {
      const loop = data.loop !== 'off';
      const head = U.head(stage, data), items = data.items, n = items.length, tm = timing(items, o.P, { dwell: 1.25 });
      const G = ringGeo(n, 560, 640, 220), DS = 80, pad = (DS / 2 + 12) / G.R;
      const svg = svgLayer(stage);
      const beam = svgEl('path', { fill: 'var(--primary)', opacity: 0 });
      svg.append(svgEl('circle', { cx: G.cx, cy: G.cy, r: G.R, fill: 'none', stroke: 'var(--border)', 'stroke-width': 3 }), beam);
      const arcs = items.map((_, i) => {
        if (!loop && i === n - 1) return null;
        const p = svgEl('path', { d: arcD(G, G.ang(i) + pad, G.ang(i + 1) - pad), fill: 'none', stroke: tone((i + 1) % n), 'stroke-width': 5, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
        const [hx, hy] = G.pt(G.ang(i + 1) - pad), hd = svgEl('polygon', { points: headPts(hx, hy, G.ang(i + 1) - pad + Math.PI / 2, 14), fill: tone((i + 1) % n), opacity: 0 });
        svg.append(p, hd); return { p, hd, at: i + 1 < n ? tm.a[i + 1] - 14 : tm.close };
      });
      const leader = svgEl('path', { fill: 'none', stroke: 'var(--primary)', 'stroke-width': 2.5, 'stroke-dasharray': '2 8', 'stroke-linecap': 'round', opacity: 0 });
      const dot = svgEl('circle', { r: 6, fill: 'var(--primary)', opacity: 0 });
      svg.append(leader, dot);
      const hubU = hub(stage, data, G.cx, G.cy, 104);
      const S = items.map((it, i) => {
        const a = G.ang(i), [x, y] = G.pt(a), D = disc(stage, it, i, DS); D.at(x, y);
        const lab = label(stage, { title: it.title }, i, x, y, Math.cos(a), Math.sin(a), DS / 2 + 14, 200);
        const t = lab.querySelector('.cy-t'); t.style.fontSize = '22px'; t.innerHTML = `<span>${esc(it.title)}</span>`;
        return { D, lab, x, y, a };
      });
      const PX = 1140, PW = 684;
      const panels = items.map((it, i) => {
        const p = el('div', 'cy-lab', `<div class="cy-pk" style="--t:${tone(i)}">Stage ${i + 1} of ${n}</div><i class="sx-rule" style="display:block;height:3px;width:64px;border-radius:2px;margin:14px 0 18px;background:${tone(i)};transform-origin:0 50%"></i><div class="cy-pt">${esc(it.title)}</div>${it.detail ? `<div class="cy-pd">${esc(it.detail)}</div>` : ''}`);
        p.style.cssText = `left:${PX}px;width:${PW}px;top:640px;opacity:0`; stage.append(p);
        return { p, rule: p.querySelector('.sx-rule'), pd: p.querySelector('.cy-pd'), pt: p.querySelector('.cy-pt') };
      });
      const backAt = tm.close + 10;
      const beamAng = (f) => {
        let a = G.ang(0);
        for (let k = 1; k < n; k++) a += G.step * spring(f, tm.a[k] - 10, 'smooth');
        if (loop) a += G.step * spring(f, tm.close, 'smooth');
        return a;
      };
      return (f) => {
        head(f); hubU && hubU(f, tm);
        const ba = beamAng(f), bw = G.step * 0.42, R2 = G.R + DS / 2 + 10, bp = spring(f, tm.a[0] - 4, 'smooth');
        const [x0, y0] = G.pt(ba - bw / 2, R2), [x1, y1] = G.pt(ba + bw / 2, R2);
        beam.setAttribute('d', `M ${G.cx} ${G.cy} L ${f2(x0)} ${f2(y0)} A ${R2} ${R2} 0 0 1 ${f2(x1)} ${f2(y1)} Z`);
        beam.setAttribute('opacity', (0.09 * bp).toFixed(3));
        arcs.forEach((A) => { if (!A) return; const p = ease(f, A.at, 16); A.p.setAttribute('stroke-dashoffset', (1 - p).toFixed(4)); A.hd.setAttribute('opacity', p > 0.97 ? 1 : 0); });
        const back = loop && f >= backAt, cur = back ? 0 : tm.current(f), curAt = back ? backAt : tm.a[Math.max(0, cur)];
        S.forEach((s, i) => {
          const show = spring(f, 6 + i * 3, 'bouncy');
          const act = i === cur ? spring(f, curAt, 'smooth') : 0;
          s.D.set(act, (0.6 + 0.4 * show) * (1 + 0.08 * act), clamp(show * 1.4), lerp(0.55, 1, act));
          s.lab.style.opacity = clamp(spring(f, 10 + i * 3, 'smooth') * (i === cur ? 1 : 0.6)).toFixed(3);
        });
        // leader from the active disc to the explanation's accent rule
        if (cur >= 0) {
          const s = S[cur], k = spring(f, curAt, 'smooth');
          // Route on clear ground only: from where the stage name ends (or, for names on the left, from the disc along a lane
          // above / below the ring) out to a rail beyond every label, then across to the explanation. It never crosses a label or disc.
          const ex = PX - 24, ey = 640;
          const BUS = G.cx + G.R + DS / 2 + 14 + 200 + 40, LANE_T = G.cy - G.R - DS / 2 - 14 - 74, LANE_B = G.cy + G.R + DS / 2 + 14 + 74;
          // no text measuring (fonts may not be loaded on a single-frame render): start at the disc edge, on a line the stage's
          // own name never touches (names sit above, below or beside the disc by its placement)
          const lab = s.lab, R0 = DS / 2 + 8;
          let pts;
          if (Math.cos(s.a) < -0.35) { const up = Math.sin(s.a) <= 0.05, lane = up ? LANE_T : LANE_B; pts = [[s.x, s.y + (up ? -R0 : R0)], [s.x, lane], [BUS, lane], [BUS, ey], [ex, ey]]; }
          else if (lab._ax === 0 && lab._ay === 0.5) { const yb = s.y + R0 + 16; pts = [[s.x, s.y + R0], [s.x, yb], [BUS, yb], [BUS, ey], [ex, ey]]; }   // name beside the disc: leave under it
          else pts = [[s.x + R0, s.y], [BUS, s.y], [BUS, ey], [ex, ey]];
          leader.setAttribute('d', roundPath(pts.filter((q, j) => j === 0 || Math.hypot(q[0] - pts[j - 1][0], q[1] - pts[j - 1][1]) > 0.5)));
          leader.setAttribute('opacity', (0.8 * k).toFixed(3)); leader.setAttribute('stroke', tone(cur));
          dot.setAttribute('cx', f2(ex)); dot.setAttribute('cy', f2(ey)); dot.setAttribute('opacity', k.toFixed(3)); dot.setAttribute('fill', tone(cur));
        } else { leader.setAttribute('opacity', 0); dot.setAttribute('opacity', 0); }
        panels.forEach((P, i) => {
          const on = i === cur, at = on ? curAt : 0;
          const pin = on ? spring(f, at, 'smooth') : 0;
          P.p.style.opacity = pin.toFixed(3); P.p.style.visibility = pin > 0.004 ? 'visible' : 'hidden';
          P.p.style.transform = 'translateY(-50%)';
          P.rule.style.transform = `scaleX(${(on ? spring(f, at + 2, 'smooth') : 0).toFixed(4)})`;
          P.pt.style.transform = `translateY(${f2((1 - (on ? spring(f, at + 4, 'smooth') : 0)) * 18)}px)`;
          // the explanation reveals line by line: a soft mask edge moves down the paragraph
          if (P.pd) { const r = on ? ease(f, at + 10, 26) : 0, edge = r * 130 - 15; P.pd.style.webkitMaskImage = P.pd.style.maskImage = `linear-gradient(to bottom, #000 ${f2(edge)}%, transparent ${f2(edge + 18)}%)`; }
        });
      };
    },
  };

  // ── Guide text per variant: use / example / avoid / narration ──
  const META = {
    runner: ['The default cycle: a process that repeats and returns to its start, explained stage by stage.', 'The water cycle: Evaporation, Condensation, Precipitation, Collection.', 'Steps that end (use Process Steps), or more than 6 stages.', 'One sentence per stage, in order; the comet lands as you name each stage. End on the loop: "…and it starts again."'],
    sun: ['A cycle that rises, peaks and declines before it starts again.', 'Product life cycle: Launch, Growth, Maturity, Decline. Or a day: Wake, Work, Rest.', 'Loops where every stage is equal and nothing peaks; more than 5 stages.', 'Name each stage as the sun reaches it; the peak sits in the middle. Close with the reset as the moon runs back.'],
    ratchet: ['A cycle with real detail per stage, told one stage at a time (up to 8 stages).', 'A two-week sprint: Plan, Build, Review, Retro, each with a full sentence.', 'A quick overview where all stages should be read together.', 'Read the panel for each stage; the wheel clicks on as you move to the next. The recap lap at the end is the summary.'],
    current: ['Something that circulates and changes as it goes: material, money, energy or data.', 'Carbon cycle; money flow (Earn, Spend, Save, Invest); a data sync loop.', 'Loops where each stage is a separate task rather than a change to one flowing thing.', 'Follow the flow: "it moves from … to …". Each stage colours the stream as it passes.'],
    elastic: ['A feedback loop where each stage adds pull to the next: habits, growth loops, tension.', 'Habit loop: Cue, Craving, Response, Reward.', 'Formal or neutral processes (the springy band reads as energetic); more than 6 stages.', 'Name a stage as it hooks the band; the loop snapping closed is your "and that reinforces the first" line.'],
    orbit: ['A cycle of equal stages where each one takes centre stage in turn while the rest wait behind.', 'The four seasons; a release train; a weekly routine.', 'Stages that must be read together, or long explanations (keep the line under 90 characters).', 'Name the stage as it swings to the front; the orbit turns as you move on.'],
    split: ['A cycle where each stage needs a real explanation while the whole loop stays in view.', 'Plan, Do, Check, Act, each with a two-sentence explanation.', 'Quick overviews (use Loop Runner); more than 6 stages.', 'Read the explanation for each stage; the beam and the leader line move when you start the next one.'],
    chain: ['A flywheel: every stage drives the next, so momentum builds round the loop.', 'Growth flywheel: More users, More data, Better product, More users.', 'Loops where stages do not cause each other (use Loop Runner).', 'Say how each stage drives the next ("which leads to…"); when the chain joins, say the loop now runs by itself.'],
  };
  Object.entries(META).forEach(([id, [use, example, avoid, narration]]) => Object.assign(V[id], { use, example, avoid, narration }));

  const TESTS = {
    max: { kicker: 'K'.repeat(24), heading: 'H'.repeat(8) + ' heading at the forty-eight limit ok', center: 'Centre label at 24 chr', items: [...Array(8)].map((_, i) => ({ title: ('Stage title ' + (i + 1) + ' long').slice(0, 20).padEnd(20, 'x'), detail: 'A detail line that runs to the fifty-six character limit'.slice(0, 56), icon: i % 2 ? 'chart' : '' })) },
    'max-ratchet': { kicker: 'Sprint', heading: 'Long text for the panel variant', center: 'Two-week sprint', items: [...Array(8)].map((_, i) => ({ title: 'A stage title that runs to thirty-two'.slice(0, 32), detail: 'A full sentence of explanation for this stage that keeps going until it reaches the one hundred and forty character cap set.'.padEnd(140, '.').slice(0, 140), icon: 'flag' })) },
    min: { kicker: '', heading: '', center: '', items: [{ title: 'Plan', detail: '', icon: '' }, { title: 'Do', detail: '', icon: '' }, { title: 'Check', detail: '', icon: '' }] },
    unbroken: { kicker: 'Test', heading: 'Unbroken words', center: 'Supercalifragilistic', items: [{ title: 'WWWWWWWWWWWWWWWWWWWW', detail: 'https://example.com/a/very/long/link/with/no/spaces', icon: 'search' }, { title: 'Next', detail: 'Use <b>tags</b> & "quotes" as text', icon: '' }, { title: 'Last', detail: '', icon: 'check' }] },
    'empty-optional': { kicker: 'No details', heading: 'Only stage names', center: '', items: ['Sense', 'Think', 'Act', 'Learn'].map((t) => ({ title: t, detail: '', icon: '' })) },
    narration: { kicker: 'Science', heading: 'How water keeps moving', center: 'The water cycle', items: [
      { title: 'Evaporation', detail: 'The sun heats water into vapour', icon: 'star', secs: '' },
      { title: 'Condensation', detail: 'Vapour cools into clouds', icon: 'layers' },
      { title: 'Precipitation', detail: 'Clouds release rain or snow', icon: 'send' },
      { title: 'Collection', detail: 'Water gathers in rivers and seas', icon: 'heart' },
    ] },
  };

  TESTS['loop-off'] = { loop: 'off', kicker: 'Onboarding', heading: 'A first week that ends, not repeats', center: 'First week', items: [
    { title: 'Sign up', detail: 'Create the account in a minute', icon: 'user' },
    { title: 'Set up', detail: 'Connect the tools you already use', icon: 'layers' },
    { title: 'First win', detail: 'Ship one small result', icon: 'star' },
    { title: 'Review', detail: 'Check what worked with your coach', icon: 'check' },
  ] };

  const SET = {
    title: 'Cycle', item: 'Stage', newItem: { title: 'New stage', detail: '', icon: '' }, ph: ['Stage name', 'One short line (optional)'],
    storageKey: 'cycle-motion-data-v1', timed: true,
    back: 'index.html',
    purpose: 'Show a process that repeats: the last stage leads back to the first. The viewer should leave knowing the stages, their order, and that it loops.',
    narration: 'One item per stage, clockwise from the top, in the order you say them. Each stage stays up long enough to read; set secs on a stage to match a voiceover line. The centre label (optional) names the loop.',
    limits: { title: 20, detail: 56, kicker: 24, heading: 48 },
    fields: [{ key: 'center', label: 'Centre label (optional, ring variants)', max: 24, ph: 'e.g. The water cycle' }],
    fieldsTitle: 'Centre',
    // Loop on: the last stage links back to stage 1 and the cycle keeps moving in the hold. Off: it stops at the last stage.
    options: [{ key: 'loop', label: 'Loop back to stage 1', choices: [['on', 'On: close the loop and keep it moving'], ['off', 'Off: stop at the last stage']] }],
    optionsTitle: 'Loop',
    tests: TESTS,
    variants: [
      { id: 'runner', file: 'v1-loop-runner.html', name: 'Loop Runner' },
      { id: 'sun', file: 'v2-sun-arc.html', name: 'Sun Arc' },
      { id: 'ratchet', file: 'v3-ratchet-wheel.html', name: 'Ratchet Wheel' },
      { id: 'current', file: 'v4-living-current.html', name: 'Living Current' },
      { id: 'elastic', file: 'v5-elastic-band.html', name: 'Elastic Band' },
      { id: 'chain', file: 'v6-chain-drive.html', name: 'Chain Drive' },
      { id: 'orbit', file: 'v7-orbit.html', name: 'Orbit' },
      { id: 'split', file: 'v8-split-explain.html', name: 'Split Explain' },
    ],
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward', loop: 'on',
      kicker: 'Product loop', heading: 'How customer feedback improves the product', center: 'Feedback loop',
      items: [
        { title: 'Listen', detail: 'Collect feedback from support and reviews', icon: 'mail' },
        { title: 'Prioritise', detail: 'Rank requests by impact and effort', icon: 'chart' },
        { title: 'Build', detail: 'Ship the top fix in the next sprint', icon: 'layers' },
        { title: 'Tell users', detail: 'Close the loop with the people who asked', icon: 'send' },
      ],
    },
  };
  window.CycleFX = { variants: V, set: SET, mount: (id) => SM.mount(Object.assign({ id, set: SET }, V[id])) };
})();
