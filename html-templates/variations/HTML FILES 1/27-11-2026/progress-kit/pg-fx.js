/* Progress components — three sets, one per real component, sharing one kit:
 *   ProgressBarFX (src/components/ui/ProgressBar.tsx) · LoadingFX (ui/Loading.tsx) · CountdownFX (ui/Countdown.tsx).
 * Look, sizes, springs and frame beats are the components' own; variations differ only by staging and camera
 * (all-at-once, build-up with focus, pull-back reveal, camera track/pan, push-in, hero, grid).
 */
(function () {
  'use strict';
  const SM = window.StepsMotion, U = SM.U, K = window.StepsFX.kit;
  const { clamp, lerp, esc, el } = U;
  const { starts, durOf } = K;
  const FPS = 30, T0 = 10;

  // ── shared motion (Remotion springs from ../springs.js) ──
  const TABLE = window.REMOTION_SPRINGS;
  const spring = (f, at, name = 'smooth') => { const d = f - at, T = TABLE[name]; if (d <= 0) return 0; if (d >= T.length - 1) return 1; const i = Math.floor(d); return lerp(T[i], T[i + 1], d - i); };
  const linAt = (f, at, dur) => clamp((f - at) / Math.max(1, dur));
  const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 3);
  const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const val = (it) => { const m = String(it.detail ?? '').match(/-?\d+(\.\d+)?/); return m ? clamp(Number(m[0]), 0, 100) : 0; };   // not a number -> 0, never a false 100%
  const TONES = ['primary', 'secondary', 'positive', 'tertiary', 'quaternary'];
  const tone = (i) => `var(--${TONES[i % TONES.length]})`;
  const rise = (e, p, o = 1) => { e.style.opacity = (clamp(p) * o).toFixed(3); e.style.transform = `translateY(${((1 - p) * 24).toFixed(1)}px)`; };
  const popS = (e, p, o) => { e.style.opacity = clamp(o).toFixed(3); e.style.transform = `scale(${(0.6 + 0.4 * p).toFixed(4)})`; };
  const beats = (n, P) => starts(n, P).map((s) => Math.round(s * FPS));
  const activeF = (S, f) => { let k = -1; S.forEach((s, i) => { if (f >= s) k = i; }); return k; };
  const FILL = 36;

  // ── camera: a layer that frames point (px, py) at (960, 600) with zoom s; s = 1 at the centre = no move ──
  const camera = (stage) => { const c = el('div', 'kc-cam'); stage.append(c); return c; };
  const frame = (c, px, py, s) => { c.style.transform = `translate(${(960 - px * s).toFixed(1)}px, ${(600 - py * s).toFixed(1)}px) scale(${s.toFixed(4)})`; };
  const posIn = (e, root) => { let x = 0, y = 0, n = e; while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; };
  /** Track item centres pts[] beat by beat at zoom Z, then pull back to the full view after `end`. */
  const track = (c, f, S, pts, Z, end) => {
    const k = Math.max(0, activeF(S, f)), mv = k ? inOut(linAt(f, S[k] - 8, 22)) : 1, a = pts[Math.max(0, k - 1)], b = pts[k];
    const back = inOut(linAt(f, end, 36)), intro = inOut(linAt(f, 0, 24));
    const px = lerp(lerp(a.x, b.x, mv), 960, back), py = lerp(lerp(a.y, b.y, mv), 600, back), s = lerp(lerp(1, Z, intro), 1, back);
    frame(c, px, py, s);
    if (window.Explain) window.Explain.dimHead(c.closest('.stage') || c.parentNode, (s - 1) / Math.max(0.01, Z - 1));
  };

  // ════════════ ProgressBar ════════════
  const barRow = (it, i, segmented) => {
    const r = el('div', 'pb-row'); r.style.setProperty('--ac', tone(i));
    r.innerHTML = `<div class="pb-head"><span class="pb-l">${esc(it.title)}</span><span class="pb-v">0%</span></div>` +
      (segmented ? `<div class="pb-segs">${'<i><b></b></i>'.repeat(10)}</div>` : '<div class="pb-track"><b></b></div>');
    const v = r.querySelector('.pb-v'), fills = [...r.querySelectorAll('b')], value = val(it); const dec = /\.\d/.test(String(it.detail)) ? 1 : 0;   // 99.5 must not read as 100%
    // the arrow's target is where the colour actually stops: the fill inside the last filled segment, or the bar's fill
    const anchor = segmented ? r.querySelectorAll('.pb-segs i b')[Math.max(0, Math.ceil(value / 10) - 1)] : fills[0];
    return { r, anchor, set(p) { const frac = (value * p) / 100; v.textContent = `${(value * p).toFixed(dec)}%`; if (segmented) fills.forEach((b, s) => { b.style.width = `${(clamp(frac * 10 - s) * 100).toFixed(2)}%`; }); else fills[0].style.width = `${(frac * 100).toFixed(2)}%`; } };
  };
  const barList = (root, items, seg) => { const box = el('div', 'pb-list'); root.append(box); return { box, R: items.map((it, i) => { const r = barRow(it, i, seg); box.append(r.r); return r; }) }; };
  const allAtOnce = (R, f) => R.forEach((r, i) => { const at = T0 + i * 6; rise(r.r, spring(f, at, 'snappy')); r.set(easeOut(linAt(f, at + 6, FILL))); });
  const buildUp = (R, f, S) => { const k = activeF(S, f); R.forEach((r, i) => { const back = i < k ? spring(f, S[i + 1]) : 0; rise(r.r, spring(f, S[i], 'snappy'), 1 - 0.45 * back); r.set(easeOut(linAt(f, S[i] + 6, FILL))); }); };

  const ring = (it, i, size) => {
    const thick = 14, r = (size - thick) / 2, circ = 2 * Math.PI * r, c = el('div', 'pc'); c.style.cssText = `width:${size}px;--ac:${tone(i)}`;
    c.innerHTML = `<div class="pc-ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="pc-tr" stroke-width="${thick}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="pc-fill" stroke-width="${thick}"/></svg><div class="pc-v" style="font-size:${size >= 200 ? 40 : 32}px">0%</div></div><div class="pc-l">${esc(it.title)}</div>`;
    const fill = c.querySelector('.pc-fill'), v = c.querySelector('.pc-v'), value = val(it); const dec = /\.\d/.test(String(it.detail)) ? 1 : 0;
    return { c, set(p) { const x = value * p; fill.style.strokeDasharray = `${((circ * x) / 100).toFixed(2)} ${circ.toFixed(2)}`; fill.style.opacity = x > 0 ? 1 : 0; v.textContent = `${x.toFixed(dec)}%`; } };
  };
  const ringRow = (root, items, size) => { const row = el('div', 'pc-abs'); root.append(row); return { row, R: items.map((it, i) => { const r = ring(it, i, size); row.append(r.c); return r; }) }; };

  const stepsRow = (root, items) => {
    const box = el('div', 'ps'); root.append(box); const n = items.length;
    const R = items.map((it, i) => {
      const s = el('div', 'ps-step'); s.style.setProperty('--ac', tone(0));
      s.innerHTML = `${i < n - 1 ? '<i class="ps-line"><b></b></i>' : ''}<div class="ps-dot"><span class="ps-n">${i + 1}</span><span class="ps-ok">${U.icon('check', 32, 3)}</span></div><div class="ps-l">${esc(it.title)}</div>`;
      box.append(s);
      return { s, dot: s.querySelector('.ps-dot'), line: s.querySelector('.ps-line b'), n_: s.querySelector('.ps-n'), ok: s.querySelector('.ps-ok'), l: s.querySelector('.ps-l') };
    });
    const update = (f, S, D = S.map((s) => s + 6)) => {
      let done = 0; D.forEach((d) => { if (f >= d) done++; });
      R.forEach((e, i) => {
        e.s.style.opacity = clamp(spring(f, T0 + i * 4, 'snappy')).toFixed(3);
        const doneAt = D[i], dP = f >= doneAt ? spring(f, doneAt, 'bouncy') : 0, lineP = f >= doneAt ? linAt(f, doneAt + 2, 14) : 0;
        const actAt = i === 0 ? T0 : D[i - 1], act = i === done && f >= actAt ? spring(f, actAt, 'snappy') : 0, pulse = act > 0 ? 0.5 + 0.5 * Math.sin((f - actAt) / 5) : 0;
        e.dot.style.background = `color-mix(in srgb, var(--ac) ${(clamp(dP) * 100).toFixed(1)}%, var(--surface))`;
        e.dot.style.borderColor = `color-mix(in srgb, var(--ac) ${(Math.max(clamp(dP), act) * 100).toFixed(1)}%, var(--border))`;
        e.dot.style.boxShadow = `0 0 0 ${(act * (4 + pulse * 4)).toFixed(2)}px color-mix(in srgb, var(--ac) 25%, transparent)`;
        e.dot.style.transform = `scale(${(1 + (dP > 0 ? (dP - 1) * 0.6 : 0)).toFixed(4)})`;
        e.dot.style.color = act > 0.5 ? 'var(--ac)' : 'var(--text-muted)';
        e.n_.style.display = dP > 0.3 ? 'none' : ''; e.ok.style.display = dP > 0.3 ? 'grid' : 'none';
        if (e.line) e.line.style.width = `${(lineP * 100).toFixed(1)}%`;
        e.l.classList.toggle('on', i < done || act > 0.5); e.l.classList.toggle('act', act > 0.5);
      });
    };
    return { box, R, update };
  };

  // ── narration controls (../explain.js): focus / note + arrow / zoom / hold / cue on any item ──
  const XP = window.Explain, Bf = (P) => Math.round(K.beat(P) * FPS);
  const fillEnd = (n) => T0 + n * 6 + 6 + FILL + 12;
  /** Items enter one per beat; hold/cue reshape the beats. */
  const seqDur = (tail) => (n, P, items) => XP.sequential(items || [...Array(n)].map(() => ({})), Bf(P)).end + Math.round(tail * FPS);
  /** Everything fills together, then flagged items are explained in turn. */
  const fillDur = (tail) => (n, P, items) => Math.max(fillEnd(n) - 12 + tail, XP.afterFill(items || [], Bf(P), fillEnd(n)).end + 45);

  const PB = {};
  PB.barAll = { name: 'Bar · All at once', min: 1, max: 5, duration: fillDur(75),
    note: 'Bar · all at once: the ProgressBar as it ships — rows rise six frames apart and fill to their values with an ease-out while the numbers count.',
    build(stage, data, o) {
      const items = data.items, head = U.head(stage, data), L = barList(stage, items, false), sch = XP.afterFill(items, Bf(o.P), fillEnd(items.length));
      const xu = XP.attach(stage, items, (i) => L.R[i].r, sch.windows, { anchorOf: (i) => L.R[i].anchor });
      return (f) => { head(f); allAtOnce(L.R, f); xu(f); };
    } };
  PB.barFocus = { name: 'Bar · Build-up', min: 1, max: 5, duration: seqDur(1.8),
    note: 'Bar · build-up: one bar per beat; the bar being filled stays bright and the finished ones step back.',
    build(stage, data, o) {
      const items = data.items, head = U.head(stage, data), sch = XP.sequential(items, Bf(o.P)), L = barList(stage, items, false);
      const xu = XP.attach(stage, items, (i) => L.R[i].r, sch.windows, { anchorOf: (i) => L.R[i].anchor });
      return (f) => { head(f); buildUp(L.R, f, sch.starts); xu(f); };
    } };
  PB.barReveal = { name: 'Bar · Pull-back', min: 1, max: 5, duration: fillDur(90),
    note: 'Bar · pull-back: the camera starts close on the first bar as it fills, then pulls back to reveal the whole set filling.',
    build(stage, data, o) {
      const items = data.items, head = U.head(stage, data), cam = camera(stage), L = barList(cam, items, false), sch = XP.afterFill(items, Bf(o.P), fillEnd(items.length)); let p0 = null;
      const xu = XP.attach(stage, items, (i) => L.R[i].r, sch.windows, { anchorOf: (i) => L.R[i].anchor });
      return (f) => { head(f); if (!p0) { const q = posIn(L.R[0].r, cam); p0 = { x: q.x + q.w * 0.3, y: q.y + q.h / 2 }; }
        const k = inOut(linAt(f, T0 + 22, 40)); frame(cam, lerp(p0.x, 960, k), lerp(p0.y, 600, k), lerp(2.1, 1, k)); allAtOnce(L.R, f); xu(f); };
    } };
  PB.segAll = { name: 'Segmented · All at once', min: 1, max: 5, duration: fillDur(75),
    note: 'Segmented · all at once: the segmented ProgressBar — each meter charges segment by segment to its value, all rows together.',
    build(stage, data, o) {
      const items = data.items, head = U.head(stage, data), L = barList(stage, items, true), sch = XP.afterFill(items, Bf(o.P), fillEnd(items.length));
      const xu = XP.attach(stage, items, (i) => L.R[i].r, sch.windows, { anchorOf: (i) => L.R[i].anchor });
      return (f) => { head(f); allAtOnce(L.R, f); xu(f); };
    } };
  PB.segTrack = { name: 'Segmented · Camera track', min: 1, max: 5, duration: seqDur(2.2),
    note: 'Segmented · camera track: the camera sits close and moves down row by row, following the meter that is charging, then pulls back to show them all.',
    build(stage, data, o) {
      const items = data.items, n = items.length, head = U.head(stage, data), sch = XP.sequential(items, Bf(o.P)), S = sch.starts, cam = camera(stage), L = barList(cam, items, true); let pts = null;
      const xu = XP.attach(stage, items, (i) => L.R[i].r, sch.windows, { anchorOf: (i) => L.R[i].anchor, camera: false });
      return (f) => { head(f); if (!pts) pts = L.R.map((r) => { const q = posIn(r.r, cam); return { x: q.x + q.w / 2, y: q.y + q.h / 2 + 90 }; });
        track(cam, f, S, pts, 1.45, Math.max(S[n - 1] + 6 + FILL + 20, sch.end - 6)); buildUp(L.R, f, S); xu(f); };
    } };
  PB.circZoom = { name: 'Circular · Zoom-in', min: 1, max: 4, duration: fillDur(90),
    note: 'Circular · zoom-in: rings pop in six frames apart and sweep to their values while the camera eases slowly in.',
    build(stage, data, o) {
      const items = data.items, n = items.length, head = U.head(stage, data), cam = camera(stage), L = ringRow(cam, items, Math.min(240, (1200 - 40 * (n - 1)) / n)), sch = XP.afterFill(items, Bf(o.P), fillEnd(n));
      const xu = XP.attach(stage, items, (i) => L.R[i].c, sch.windows, { anchorOf: (i) => L.R[i].c.querySelector('.pc-ring') });
      return (f) => { head(f); frame(cam, 960, 600, 1 + 0.1 * inOut(linAt(f, T0 + 20, 150)));
        L.R.forEach((r, i) => { const at = T0 + i * 6; popS(r.c, spring(f, at, 'snappy'), linAt(f, at, 8)); r.set(easeOut(linAt(f, at + 6, FILL))); }); xu(f); };
    } };
  PB.circPan = { name: 'Circular · Camera pan', min: 1, max: 5, duration: seqDur(2.2),
    note: 'Circular · camera pan: close on one ring at a time; the camera pans along the row and each ring fills as it reaches the centre, then pulls back.',
    build(stage, data, o) {
      const items = data.items, n = items.length, head = U.head(stage, data), sch = XP.sequential(items, Bf(o.P)), S = sch.starts, cam = camera(stage), L = ringRow(cam, items, 240); let pts = null;
      const xu = XP.attach(stage, items, (i) => L.R[i].c, sch.windows, { anchorOf: (i) => L.R[i].c.querySelector('.pc-ring'), camera: false });
      return (f) => { head(f); if (!pts) pts = L.R.map((r) => { const q = posIn(r.c, cam); return { x: q.x + q.w / 2, y: q.y + q.h / 2 + 90 }; });
        track(cam, f, S, pts, 1.45, Math.max(S[n - 1] + 6 + FILL + 20, sch.end - 6));
        L.R.forEach((r, i) => { popS(r.c, spring(f, T0 + i * 4, 'snappy'), linAt(f, T0 + i * 4, 8)); r.set(easeOut(linAt(f, S[i] + 6, FILL))); }); xu(f); };
    } };
  PB.steps = { name: 'Steps', min: 2, max: 6, duration: seqDur(1.8),
    note: 'Steps: the steps ProgressBar — each beat completes the next dot with a check, the connector fills on, and the active step pulses.',
    build(stage, data, o) {
      const items = data.items, head = U.head(stage, data), sch = XP.sequential(items, Bf(o.P)), st = stepsRow(stage, items);
      const xu = XP.attach(stage, items, (i) => st.R[i].s, sch.windows, { panelTop: 720, anchorOf: (i) => st.R[i].dot });
      const D = sch.starts.map((s, i) => (i < items.length - 1 ? sch.starts[i + 1] : sch.end) - 6);   // complete as the explanation ends
      return (f) => { head(f); st.update(f, sch.starts, D); xu(f); };
    } };
  PB.stepsTrack = { name: 'Steps · Camera track', min: 2, max: 6, duration: seqDur(2.2),
    note: 'Steps · camera track: the camera stays close on the active step and travels along the line as each one completes, then pulls back.',
    build(stage, data, o) {
      const items = data.items, n = items.length, head = U.head(stage, data), sch = XP.sequential(items, Bf(o.P)), S = sch.starts, cam = camera(stage), st = stepsRow(cam, items); let pts = null;
      const D = S.map((s, k) => (k < n - 1 ? S[k + 1] : sch.end) - 6);
      const xu = XP.attach(stage, items, (i) => st.R[i].s, sch.windows, { camera: false, anchorOf: (i) => st.R[i].dot });
      return (f) => { head(f); if (!pts) pts = st.R.map((e) => { const q = posIn(e.s, cam); return { x: q.x + q.w / 2, y: q.y + 110 }; });
        track(cam, f, S, pts, 1.6, Math.max(S[n - 1] + 40, sch.end - 6)); st.update(f, S, D); xu(f); };
    } };

  // ════════════ Loading ════════════
  const statusAt = (S, f) => Math.max(0, activeF(S, f));
  const labelHTML = (text, local) => `${esc(text)}<span class="ld-dots">${'.'.repeat(Math.floor(local / 10) % 4)}</span>`;
  const statusLabel = (lab, items, S, f) => { const k = statusAt(S, f), local = Math.max(0, f - T0); lab.innerHTML = labelHTML(items[k].title, local); lab.style.opacity = k ? linAt(f, S[k] - 2, 6).toFixed(3) : 1; };
  const spinnerEl = (s = 160) => {
    const thick = 12, r = (s - thick) / 2, circ = 2 * Math.PI * r, w = el('div', 'ld');
    w.innerHTML = `<svg width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" class="ld-tr" stroke-width="${thick}"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" class="ld-arc" stroke-width="${thick}"/></svg><div class="ld-l"></div>`;
    const svg = w.querySelector('svg'), arc = w.querySelector('.ld-arc');
    return { w, lab: w.querySelector('.ld-l'), set(local) { svg.style.transform = `rotate(${local * 9}deg)`; arc.style.strokeDasharray = `${(circ * (0.425 + 0.275 * Math.sin(local / 9))).toFixed(2)} ${circ.toFixed(2)}`; } };
  };
  const LINES = [0.92, 0.78, 0.86, 0.55, 0.7, 0.4];
  const skeletonEl = (w = 560, lines = 4) => {
    const e = el('div', 'ld sk-wrap'); e.style.width = `${w}px`;
    e.innerHTML = `<div class="ld-l"></div><div class="sk-lines">${[...Array(lines)].map((_, i) => `<i class="sh-b" style="height:20px;width:${LINES[i % 6] * 100}%"></i>`).join('')}</div>`;
    const L = [...e.querySelectorAll('.sk-lines i')];
    return { w: e, lab: e.querySelector('.ld-l'), set(local) { L.forEach((b, i) => { b.style.opacity = (0.55 + 0.45 * Math.sin(local / 7 - i * 0.7) ** 2).toFixed(3); }); } };
  };
  const shimmerEl = () => {
    const e = el('div', 'ld sh-wrap');
    e.innerHTML = `<div class="ld-l"></div><div class="sh-card"><div class="sh-top"><i class="sh-b sh-av"></i><div class="sh-col"><i class="sh-b" style="height:20px;width:55%"></i><i class="sh-b" style="height:16px;width:35%"></i></div></div><i class="sh-b sh-media"></i><div class="sh-lines">${[0.92, 0.78, 0.86, 0.55].map((x) => `<i class="sh-b" style="height:20px;width:${x * 100}%"></i>`).join('')}</div><i class="sh-sweep"></i></div>`;
    const sw = e.querySelector('.sh-sweep');
    return { w: e, lab: e.querySelector('.ld-l'), set(local) { sw.style.left = `${((((local % 45) / 45) * 2 - 0.5) * 100).toFixed(2)}%`; } };
  };
  /** One loader in the middle; status line cycles the items; `cam(f)` gives its scale. */
  const single = (make, scaleAt) => function (stage, data, o) {
    const items = data.items, S = beats(items.length, o.P), head = U.head(stage, data), L = make(); L.w.classList.add('ld-c'); stage.append(L.w);
    return (f) => { head(f); const local = Math.max(0, f - T0); L.w.style.opacity = clamp(spring(f, T0, 'snappy')).toFixed(3); L.w.style.transform = `translate(-50%, -50%) scale(${scaleAt(f).toFixed(4)})`; L.set(local); statusLabel(L.lab, items, S, f); };
  };
  /** One loader per item in a row, entering one per beat, each with its own label. */
  const grid = (make, w) => function (stage, data, o) {
    const items = data.items.slice(0, 3), S = beats(items.length, o.P), head = U.head(stage, data), row = el('div', 'ld-grid'); stage.append(row);
    const L = items.map((it) => { const l = make(w); row.append(l.w); return l; });
    return (f) => { head(f); L.forEach((l, i) => { const local = Math.max(0, f - S[i]); rise(l.w, spring(f, S[i], 'snappy')); l.set(local); l.lab.innerHTML = labelHTML(items[i].title, local); }); };
  };
  const LD = {};
  LD.spinner = { name: 'Spinner', min: 1, max: 6, duration: (n, P) => durOf(n, P), note: 'Spinner: the Loading spinner set large — the arc breathes while it turns, and the status line under it changes with each item.', build: single(() => spinnerEl(), () => 1.5) };
  LD.spinnerPush = { name: 'Spinner · Push-in', min: 1, max: 6, duration: (n, P) => durOf(n, P), note: 'Spinner · push-in: the same spinner, with the camera pushing slowly in on it for the whole wait.', build: single(() => spinnerEl(), (f) => 1.1 + 0.7 * inOut(linAt(f, T0, 300))) };
  LD.dots = { name: 'Dots', min: 1, max: 6, duration: (n, P) => durOf(n, P), note: 'Dots: the Loading dots — three dots hop in a travelling wave above the status line, which changes with each item.',
    build: single(() => { const w = el('div', 'ld'); w.innerHTML = '<div class="ld-dotrow"><i></i><i></i><i></i></div><div class="ld-l"></div>'; const D = [...w.querySelectorAll('.ld-dotrow i')];
      return { w, lab: w.querySelector('.ld-l'), set(local) { D.forEach((e, i) => { const ph = (((local - i * 5) % 30) + 30) % 30, hop = ph < 15 ? Math.sin((ph / 15) * Math.PI) : 0; e.style.opacity = (0.45 + hop * 0.55).toFixed(3); e.style.transform = `translateY(${(-hop * 28.8).toFixed(1)}px) scale(${(1 + hop * 0.15).toFixed(3)})`; }); } }; }, () => 1.5) };
  LD.skeleton = { name: 'Skeleton', min: 1, max: 6, duration: (n, P) => durOf(n, P), note: 'Skeleton: the Loading skeleton — text-like lines pulse softly in a wave under the status line.', build: single(() => skeletonEl(), () => 1.4) };
  LD.skeletonGrid = { name: 'Skeleton · Grid', min: 1, max: 3, duration: (n, P) => durOf(n, P), note: 'Skeleton · grid: one skeleton block per item, side by side, each arriving on its beat with its own label.', build: grid((w) => skeletonEl(480), 480) };
  LD.shimmer = { name: 'Shimmer · Dolly', min: 1, max: 6, duration: (n, P) => durOf(n, P), note: 'Shimmer · dolly: the Loading shimmer card — a light band sweeps across the placeholders while the camera dollies slowly in.', build: single(() => shimmerEl(), (f) => 1.2 + 0.1 * inOut(linAt(f, T0, 240))) };
  LD.shimmerGrid = { name: 'Shimmer · Grid', min: 1, max: 3, duration: (n, P) => durOf(n, P), note: 'Shimmer · grid: one shimmer card per item in a row, each arriving on its beat with its own label.', build: grid(() => shimmerEl(), 0) };

  // ════════════ Countdown ════════════
  const COUNT_DELAY = 12;
  const secsFrom = (d) => { const v = Number(String(d ?? '').match(/\d+/)?.[0]); return Number.isFinite(v) && v >= 1 ? Math.min(30, v) : 5; };   // above 30 caps at 30; not a number → 5
  const clock = (from, f) => {
    const local = Math.max(0, f - T0 - COUNT_DELAY), el_ = Math.min(from, Math.floor(local / FPS)), rem = from - el_, done = rem === 0;
    return { local, el_, rem, done, t: done ? 1 : (local % FPS) / FPS, since: done ? local - from * FPS : local % FPS, total: clamp(local / (from * FPS)),
      color: done ? 'var(--positive)' : !done && rem <= 3 && from > 3 ? 'var(--secondary)' : 'var(--primary)', urgent: !done && rem <= 3 && from > 3 };
  };
  const fmt = (s, mmss) => (mmss ? `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : String(s));
  const ringCD = (sweep, scaleAt) => function (stage, data) {
    const it = data.items[0], from = secsFrom(it.detail), head = U.head(stage, data), s = 320, thick = 16, r = (s - thick) / 2, circ = 2 * Math.PI * r;
    const w = el('div', 'cd'); w.innerHTML = `<div class="cd-ring"><svg width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" class="ld-tr" stroke-width="${thick}"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" class="cd-arc" stroke-width="${thick}"/></svg><div class="cd-n"></div></div><div class="cd-l">${esc(it.title)}</div>`; stage.append(w);
    const arc = w.querySelector('.cd-arc'), num = w.querySelector('.cd-n'), mode = sweep || (from <= 5 ? 'per-tick' : 'total');
    return (f) => {
      head(f); const en = spring(f, T0, 'snappy'); w.style.opacity = linAt(f, T0, 8).toFixed(3); w.style.transform = `translate(-50%, -50%) scale(${((0.6 + 0.4 * en) * scaleAt(f)).toFixed(4)})`;
      const c = clock(from, f), left = c.done ? 0 : mode === 'per-tick' ? 1 - c.t : 1 - c.total, b = c.el_ > 0 || c.done ? 1 - easeOut(c.since / 9) : 0;
      arc.style.stroke = c.color; arc.style.strokeDasharray = `${(circ * left).toFixed(2)} ${circ.toFixed(2)}`; arc.style.opacity = left > 0.002 ? 1 : 0;
      num.textContent = c.done ? 'Go' : String(c.rem); num.style.color = c.done ? c.color : 'var(--text)'; num.style.transform = `scale(${(1 + b * 0.28).toFixed(4)})`;
    };
  };
  const flipCD = (mmss) => function (stage, data) {
    const it = data.items[0], from = secsFrom(it.detail), head = U.head(stage, data), text0 = fmt(from, mmss).padStart(mmss ? 5 : 2, '0');
    const W = mmss ? 640 : 320, gap = 12, colonW = mmss ? 40 : 0, digits = text0.replace(':', '').length, cw = (W - colonW - gap * (text0.length - 1)) / digits, chh = cw * 1.36;
    const w = el('div', 'cd'); const row = el('div', 'fl-row'); row.style.gap = `${gap}px`; w.append(row);
    const cells = text0.split('').map((ch) => {
      if (ch === ':') { const c = el('div', 'fl-colon', '<i></i><i></i>'); c.style.cssText = `width:${colonW}px;gap:${chh * 0.18}px`; row.append(c); return null; }
      const c = el('div', 'fl-card', '<b></b><i class="fl-mid"></i><i class="fl-top"></i>'); c.style.cssText = `width:${cw}px;height:${chh}px`; c.firstChild.style.fontSize = `${chh * 0.62}px`; row.append(c); return c;
    });
    w.append(el('div', 'cd-l', esc(it.title))); stage.append(w);
    return (f) => {
      head(f); const en = spring(f, T0, 'snappy'); w.style.opacity = linAt(f, T0, 8).toFixed(3); w.style.transform = `translate(-50%, -50%) scale(${(0.6 + 0.4 * en).toFixed(4)})`;
      const c = clock(from, f), pad = mmss ? 5 : 2, txt = fmt(c.rem, mmss).padStart(pad, '0'), prev = fmt(Math.min(from, c.rem + 1), mmss).padStart(pad, '0');
      const flipP = c.el_ > 0 ? easeOut(c.since / 10) : 1;
      cells.forEach((card, i) => { if (!card) return; const p = prev[i] !== txt[i] ? flipP : 1, b = card.firstChild;
        b.textContent = txt[i]; b.style.opacity = (0.3 + 0.7 * p).toFixed(3); b.style.color = c.urgent || c.done ? c.color : 'var(--text)';
        card.style.transform = `rotateX(${((1 - p) * -80).toFixed(2)}deg)`; });
    };
  };
  const barCD = function (stage, data) {
    const it = data.items[0], from = secsFrom(it.detail), head = U.head(stage, data);
    const w = el('div', 'cd cdb'); w.innerHTML = `<div class="cdb-head"><span class="cdb-l">${esc(it.title)}</span><span class="cdb-v"></span></div><div class="pb-track"><b></b></div>`; stage.append(w);
    const v = w.querySelector('.cdb-v'), fill = w.querySelector('.pb-track b');
    return (f) => { head(f); const en = spring(f, T0, 'snappy'); w.style.opacity = linAt(f, T0, 8).toFixed(3); w.style.transform = `translate(-50%, -50%) scale(${((0.6 + 0.4 * en) * 1.5).toFixed(4)})`;
      const c = clock(from, f); v.textContent = c.done ? 'Go' : fmt(c.rem, false); v.style.color = c.color; fill.style.width = `${((1 - c.total) * 100).toFixed(2)}%`; fill.style.background = c.color; };
  };
  const CD = {};
  const cdDur = () => T0 + COUNT_DELAY + secsOf('countdown') * FPS + 60;
  CD.ring = { name: 'Ring', min: 1, max: 1, duration: cdDur, note: 'Ring: the Countdown ring — the ring drains every second, the number beats on each tick, turns urgent for the last three and shows "Go" at zero.', build: ringCD('per-tick', () => 1) };
  CD.ringTotal = { name: 'Ring · Total sweep', min: 1, max: 1, duration: cdDur, note: 'Ring · total sweep: the ring drains once across the whole countdown instead of every second, while the number beats on each tick.', build: ringCD('total', () => 1) };
  CD.ringPush = { name: 'Ring · Push-in', min: 1, max: 1, duration: cdDur, note: 'Ring · push-in: the per-second ring with the camera pushing slowly in as time runs out, for building tension.', build: ringCD('per-tick', (f) => 1 + 0.35 * inOut(linAt(f, T0 + COUNT_DELAY, secsOf('countdown') * FPS))) };
  CD.flip = { name: 'Flip digits', min: 1, max: 1, duration: cdDur, note: 'Flip digits: the Countdown flip cards — the changing digit flips over on each second and turns urgent for the last three.', build: flipCD(false) };
  CD.flipClock = { name: 'Flip · Clock', min: 1, max: 1, duration: cdDur, note: 'Flip · clock: the flip cards in mm:ss with the colon, like a departure clock.', build: flipCD(true) };
  CD.bar = { name: 'Bar', min: 1, max: 1, duration: cdDur, note: 'Bar: the Countdown bar — the bar drains across the whole countdown while the seconds tick in the mono readout.', build: barCD };

  // ════════════ sets ════════════
  const MODE = { pace: 'normal', motion: 'default', order: 'forward' };
  const SETS = {
    bar: { V: PB, SET: { title: 'Progress Bar', item: 'Meter', newItem: { title: 'New task', detail: '60' }, ph: ['Label', 'Value 0–100'], storageKey: 'progress-bar-motion-data-v2',
      variants: [['barAll', 'v1-bar-all.html'], ['barFocus', 'v2-bar-buildup.html'], ['barReveal', 'v3-bar-pullback.html'], ['segAll', 'v4-segmented-all.html'], ['segTrack', 'v5-segmented-track.html'], ['circZoom', 'v6-circular-zoom.html'], ['circPan', 'v7-circular-pan.html'], ['steps', 'v8-steps.html'], ['stepsTrack', 'v9-steps-track.html']],
      defaults: Object.assign({ kicker: 'Onboarding', heading: 'Where new users drop off', items: [
        { title: 'Signed up', detail: '100', explain: 'Everyone who created an account this month.' },
        { title: 'Profile set up', detail: '76', focus: true, note: '−24%', hold: '1', explain: 'A quarter of new users never finish setting up their profile.' },
        { title: 'First project', detail: '48', focus: true, zoom: true, note: 'Biggest drop', hold: '3', explain: 'Half of them stop at the empty project screen: they do not know where to start.' },
        { title: 'Invited a teammate', detail: '31', note: 'Goal: 50%', explain: 'Teams that invite someone in week one stay three times longer.' },
      ] }, MODE) } },
    loading: { V: LD, SET: { title: 'Loading', item: 'Status', newItem: { title: 'Working' }, ph: ['Status line', '(not used)'], storageKey: 'loading-motion-data-v1',
      variants: [['spinner', 'v1-spinner.html'], ['spinnerPush', 'v2-spinner-push.html'], ['dots', 'v3-dots.html'], ['skeleton', 'v4-skeleton.html'], ['skeletonGrid', 'v5-skeleton-grid.html'], ['shimmer', 'v6-shimmer-dolly.html'], ['shimmerGrid', 'v7-shimmer-grid.html']],
      defaults: Object.assign({ kicker: 'Please wait', heading: 'Preparing your session', items: [{ title: 'Reading the session' }, { title: 'Checking channels' }, { title: 'Rendering the master' }] }, MODE) } },
    countdown: { V: CD, SET: { title: 'Countdown', item: 'Timer', newItem: { title: 'Starting in', detail: '5' }, ph: ['Label', 'Seconds (1–30)'], storageKey: 'countdown-motion-data-v1',
      variants: [['ring', 'v1-ring.html'], ['ringTotal', 'v2-ring-total.html'], ['ringPush', 'v3-ring-push.html'], ['flip', 'v4-flip.html'], ['flipClock', 'v5-flip-clock.html'], ['bar', 'v6-bar.html']],
      defaults: Object.assign({ kicker: 'Live', heading: 'The show starts soon', items: [{ title: 'Starting in', detail: '5' }] }, MODE) } },
  };
  // ── purpose, use cases, narration, limits and stress tests per set ──
  const meta = (V, M) => Object.entries(M).forEach(([id, [use, example, avoid, narration]]) => Object.assign(V[id], { use, example, avoid, narration }));
  meta(PB, {
    barAll: ['Several parallel tasks or goals shown together with their completion.', 'Course progress: Video 100%, Quiz 76%, Project 48%, Review 92%.', 'Comparing quantities that are not out of 100 (use a bar chart).', 'Say the overall picture first; the bars all fill together in about 1.5 s.'],
    barFocus: ['Walking through progress one item at a time while the narration explains each.', 'Capture is done, Edit is at 76%, Mix is halfway: one bar per sentence.', 'Showing everything at a glance (use All at once).', 'One bar per beat: say each label as its bar fills; finished bars step back.'],
    barReveal: ['Opening on one task, then revealing it is part of a bigger set.', 'Start close on Upload 100%, then pull back to the whole pipeline.', 'A single bar (nothing to reveal).', 'Mention the first bar, then the wider set as the camera pulls back.'],
    segAll: ['Progress counted in discrete chunks: levels, steps of 10%, battery-like capacity.', 'Storage used per drive, 10 segments each.', 'Precise values (each segment is 10%).', 'Round the story to tenths: about seven of ten segments.'],
    segTrack: ['Explaining each meter in turn up close, with a final overview.', 'Skill levels: Listening, Speaking, Reading, Writing, one per sentence.', 'Fast summaries; the camera needs a beat per row.', 'One meter per sentence; the final pull-back is the recap.'],
    circZoom: ['Two to four headline percentages that should feel like scores.', 'Uptime 99%, Accuracy 94%, Coverage 72%.', 'More than 4 values, or long labels (each ring is 240 px wide).', 'Read the scores in order; the camera eases in on the row.'],
    circPan: ['Presenting several scores one at a time, each with its own moment.', 'Quarterly target reached per region, one ring per region.', 'Quick comparisons where all values matter at once.', 'One ring per sentence; the pan arrives as you name it.'],
    steps: ['Where a process stands: which steps are done and which is current.', 'Order status: Placed, Packed, Shipped, Delivered.', 'Measured percentages (use bars); more than 6 steps.', 'Say each step as its dot checks; the pulsing step is now.'],
    stepsTrack: ['A step-by-step journey told up close.', 'Onboarding: Sign up, Verify, Set up profile, Invite team.', 'Long step names (labels wrap under a 64 px dot).', 'Name each step as the camera reaches it; the end shows the whole path.'],
  });
  meta(LD, {
    spinner: ['A generic working-on-it moment while something processes.', 'AI assistant thinking: Reading the document, Checking facts, Writing the answer.', 'Waits where you know the percentage (use a progress bar).', 'Each status line is one beat; keep them short and present tense (Reading...).'],
    spinnerPush: ['A wait that should build anticipation before a reveal.', 'Generating your report... right before the result appears.', 'Short or routine waits.', 'Use right before the big reveal; the push-in builds tension.'],
    dots: ['A light, friendly waiting state: typing, connecting, thinking.', 'Chat bot is typing; Connecting to the server.', 'Long processes with many stages.', 'Pair it with a chat or messaging scene.'],
    skeleton: ['Text content that is about to load.', 'An article or search results about to appear.', 'Image-heavy content (use shimmer).', 'Follow it with the real content scene.'],
    skeletonGrid: ['Several pieces of content loading side by side.', 'Three search results loading in parallel.', 'More than 3 items (only 3 fit side by side).', 'One status per item; each arrives on its beat.'],
    shimmer: ['A card or feed item loading (avatar, image, text).', 'A social post or profile card about to load.', 'Plain text content (use skeleton).', 'Follow it with the real card.'],
    shimmerGrid: ['A feed or gallery of cards loading together.', 'Three product cards loading on a shop page.', 'More than 3 cards.', 'Use before a scene that shows the loaded cards.'],
  });
  meta(CD, {
    ring: ['A short countdown to an event, or a think-about-it pause.', 'Starting in 5 before a live demo; a 10-second quiz timer.', 'Durations above 30 s.', 'Count along with the narration, or stay silent and let it tick.'],
    ringTotal: ['A longer countdown (6 to 30 s) where the whole time drains once.', 'You have 20 seconds to answer.', 'Very short 1 to 3 s counts (use the per-second ring).', 'Mention the total time once at the start.'],
    ringPush: ['Building tension toward a moment: a launch, a reveal, a deadline.', 'Product launch: 3, 2, 1, Go.', 'Calm, neutral pauses.', 'Let the last three seconds play without narration.'],
    flip: ['A mechanical, physical-feeling countdown in seconds.', 'A game show or event board countdown.', 'Clock-style times (use Flip clock).', 'Works with or without a voice count.'],
    flipClock: ['A clock-style mm:ss countdown, like a departure board.', 'Auction ending in 00:30; boarding closes in 00:20.', 'Durations over 30 s (not supported).', 'Read it as thirty seconds; the clock shows 00:30.'],
    bar: ['A countdown inside a UI or beside other content, taking little space.', 'A quiz answer timer under a question.', 'The countdown as the hero of the scene (use the ring).', 'Keep the label short (Time left).'],
  });
  const W = (n) => 'W'.repeat(n);
  Object.assign(SETS.bar.SET, {
    purpose: 'Show how complete something is (0 to 100%): tasks, goals, levels or the steps of a process.',
    narration: 'One item per task or step, in narration order. Values are percentages; the label says what is being completed.',
    limits: { title: 24, detail: 6, kicker: 24, heading: 48 },
    explain: true,
    tests: {
      // explainer scenario: where new users drop off — text note, number note, image note, focus, zoom, hold
      scenario: { kicker: 'Onboarding', heading: 'Where new users drop off', items: [
        { title: 'Signed up', detail: '100' },
        { title: 'Profile set up', detail: '76', focus: true, note: '−24%', hold: '1' },
        { title: 'First project', detail: '48', focus: true, zoom: true, note: 'Biggest drop: the empty-project screen', hold: '2' },
        { title: 'Invited a teammate', detail: '31', note: "img:data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='170'%3E%3Crect width='300' height='170' rx='16' fill='%23E8EEF7'/%3E%3Cpath d='M24 140 L90 96 L150 118 L276 34' stroke='%231D4ED8' stroke-width='10' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3Ccircle cx='276' cy='34' r='12' fill='%23CC4A10'/%3E%3C/svg%3E" },
      ] },
      max: { kicker: W(24), heading: 'Heading at its forty-eight character limit ok ok', items: [['Customer onboarding flow', '100'], ['Data migration to cloud', '0'], ['Security audit review', '3'], ['Mobile app redesign v2', '99.5'], ['Quarterly report draft', '50'], ['Sixth item (not shown)', '70']].map(([title, detail]) => ({ title, detail })) },
      wide: { kicker: 'Test', heading: 'Widest labels and odd values', items: [{ title: W(24), detail: 'abc' }, { title: 'MMMMMMMMMMMMMMMMMMMMMMMM', detail: '-20' }, { title: 'Overflow value', detail: '250' }, { title: 'Decimal', detail: '33.3' }] },
      min: { kicker: '', heading: '', items: [{ title: 'A', detail: '1' }] },
    },
  });
  Object.assign(SETS.loading.SET, {
    purpose: 'Show that something is in progress when the amount is unknown: thinking, loading, connecting.',
    narration: 'Each item is one status line, shown in turn. Keep them short and present tense.',
    limits: { title: 32, kicker: 24, heading: 48 },
    tests: {
      max: { kicker: W(24), heading: 'Heading at its forty-eight character limit ok ok', items: [...Array(6)].map((_, i) => ({ title: `Synchronising regional data set ${i + 1}`.slice(0, 32) })) },
      wide: { kicker: 'Test', heading: 'Widest status lines', items: [{ title: W(32) }, { title: 'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM' }, { title: 'Internationalisation in progress' }] },
      min: { kicker: '', heading: '', items: [{ title: 'Go' }] },
    },
  });
  Object.assign(SETS.countdown.SET, {
    purpose: 'Count down a short, known time (1 to 30 seconds) to an event, answer or reveal.',
    narration: 'One timer: the label says what is coming (Starting in); the detail is the seconds.',
    limits: { title: 32, detail: 2, kicker: 24, heading: 48 },
    tests: {
      max: { kicker: W(24), heading: 'Heading at its forty-eight character limit ok ok', items: [{ title: 'Doors to the main stage open in', detail: '30' }] },
      wide: { kicker: 'Test', heading: 'Widest label, invalid seconds', items: [{ title: W(32), detail: '99' }] },
      min: { kicker: '', heading: '', items: [{ title: '', detail: '1' }] },
    },
  });

  Object.values(SETS).forEach((s) => { s.SET.variants = s.SET.variants.map(([id, file]) => ({ id, file, name: s.V[id].name })); });
  function secsOf(key) { const S = SETS[key].SET; try { return secsFrom(JSON.parse(localStorage.getItem(S.storageKey)).items[0].detail); } catch (e) { return secsFrom(S.defaults.items[0].detail); } }
  const api = (key) => ({ variants: SETS[key].V, set: SETS[key].SET, mount: (id) => SM.mount(Object.assign({ id, set: SETS[key].SET }, SETS[key].V[id])) });
  window.ProgressBarFX = api('bar'); window.LoadingFX = api('loading'); window.CountdownFX = api('countdown');
})();
