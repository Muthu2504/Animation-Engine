/* Explain layer — narration controls shared by every 27-11-2026 set.
 *
 * Model: show everything, then teach one item at a time.
 *   • Once explanations start, the camera eases in ONCE to frame the whole component (fitted to the canvas, ≤ 1.2×),
 *     stays still while each item is taught, and eases out ONCE at the end. No zoom-out / zoom-in between items.
 *   • Only an item with zoom: true gets a closer framing; the camera glides straight there and straight on.
 *   • Each item in turn: the others soften (strongly with focus), its note pops in with an arrow to the exact spot,
 *     and its explanation builds in the panel. Items cross-fade, so nothing jumps.
 *
 * Per item (all optional): explain (≤ 140 chars) · focus · note (≤ 60: text, number "+24%" which counts up, or
 * "img:<url>") · zoom · hold (0–15 s) · cue (s). Every explained item stays at least its reading time.
 *
 *   const sch = Explain.sequential(items, beatFrames)  or  Explain.afterFill(items, beatFrames, fillEnd)
 *   const xu  = Explain.attach(stage, items, (i) => itemElement(i), sch.windows, { panelTop, anchorOf, camera })
 *     anchorOf(i) → the exact element an arrow should point at (e.g. a bar's fill); defaults to the item element
 *     camera: false → leave framing to the variant's own camera (focus, notes and panel still work)
 * Pure function of the frame (seek-safe): springs are closed-form.
 */
(function () {
  'use strict';
  const FPS = 30, FIRST = 21, HOLD_MAX = 15;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (k) => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); };
  const outCubic = (k) => 1 - Math.pow(1 - clamp(k), 3);
  const outQuint = (k) => 1 - Math.pow(1 - clamp(k), 5);
  /** Damped spring step response 0 → 1 in closed form (z = 1: critically damped, no overshoot). */
  const spring = (tSec, w, z) => {
    if (tSec <= 0) return 0;
    if (z >= 1) return 1 - (1 + w * tSec) * Math.exp(-w * tSec);
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * tSec) * (Math.cos(wd * tSec) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * tSec));
  };
  const CAM = (fr) => spring(fr / FPS, 4.2, 1);              // camera: calm, no overshoot, ~1.1 s to settle
  const FADE = (fr) => spring(fr / FPS, 7, 1);               // focus / spotlight cross-fades
  const POP = (fr) => spring(fr / FPS, 12, 0.62);            // notes and badges: a small, friendly overshoot
  const PANEL = (fr) => spring(fr / FPS, 9, 0.8);
  const secs = (v, lo, hi) => { const x = Number(v); return v === '' || v == null || !Number.isFinite(x) ? null : clamp(x, lo, hi); };
  const has = (v) => String(v ?? '').trim() !== '';
  const flagged = (it) => !!(it.focus || it.zoom || has(it.note) || has(it.explain));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);
  const spanOf = (it, B) => Math.max(B + Math.round((secs(it.hold, 0, HOLD_MAX) || 0) * FPS),
    has(it.explain) ? Math.round((words(it.explain).length * 0.4 + 2.6) * FPS) : flagged(it) ? Math.round(2.8 * FPS) : 0);

  function sequential(items, B) {
    const starts = [], windows = []; let t = FIRST;
    items.forEach((it, i) => {
      const cue = secs(it.cue, 0, 600), s = cue != null ? Math.round(cue * FPS) : (i ? t : FIRST), len = Math.max(B, spanOf(it, B));
      starts.push(s); windows.push(flagged(it) ? { a: s + 18, b: s + len } : null); t = s + len;
    });
    return { starts, windows, end: t };
  }
  function afterFill(items, B, fillEnd) {
    const windows = []; let t = fillEnd;
    items.forEach((it) => {
      if (!flagged(it)) { windows.push(null); return; }
      const cue = secs(it.cue, 0, 600), s = cue != null ? Math.round(cue * FPS) : t, len = spanOf(it, B);
      windows.push({ a: s, b: s + len }); t = Math.max(t, s + len);
    });
    return { windows, end: t };
  }

  function noteKind(raw) {
    const n = String(raw || '').trim();
    if (!n) return null;
    if (/^img:/i.test(n)) return { kind: 'img', src: n.slice(4).trim() };
    const m = n.match(/^([+\-−~x×]?\s?[$€£₹]?)(\d[\d,]*(?:\.\d+)?)\s?(%|x|×|k|m|bn|s|ms|h|pts|pp)?$/i);
    if (m) return { kind: 'num', text: n, pre: m[1], val: Number(m[2].replace(/,/g, '')), dec: (m[2].split('.')[1] || '').length, suf: m[3] || '' };
    return { kind: 'text', text: n };
  }

  const NS = 'http://www.w3.org/2000/svg';
  const rectArea = (A, B) => Math.max(0, Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x)) * Math.max(0, Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y));
  const pad = (r, p) => ({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p });

  function attach(stage, items, targetOf, windows, opts = {}) {
    const anchorOf = opts.anchorOf || targetOf, useCam = opts.camera !== false;
    const cam = document.createElement('div'); cam.className = 'xp-cam';
    [...stage.children].forEach((c) => { if (!c.classList.contains('hd')) cam.append(c); });
    stage.append(cam);
    const spot = document.createElement('div'); spot.className = 'xp-spot'; stage.append(spot);
    const over = document.createElement('div'); over.className = 'xp-over'; stage.append(over);
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'xp-svg'); svg.setAttribute('viewBox', '0 0 1920 1080'); over.append(svg);
    const notes = items.map((it) => {
      const k = noteKind(it.note);
      if (!k) return null;
      const box = document.createElement('div'); box.className = `xp-note xp-${k.kind}`;
      // numbers: an invisible copy of the final value reserves the width, so counting never resizes the card
      box.innerHTML = k.kind === 'img' ? `<img src="${esc(k.src)}" alt="">` : k.kind === 'num' ? `<b><span class="xp-final">${esc(k.text)}</span><span class="xp-count"></span></b>` : `<span>${esc(k.text)}</span>`;
      over.append(box);
      const g = document.createElementNS(NS, 'g'); g.style.opacity = 0;
      g.innerHTML = '<path class="xp-glow"/><path class="xp-arrow"/><circle class="xp-anchor" r="6"/><circle class="xp-ping" r="10"/><path class="xp-head" d="M -13 -9 L 3 0 L -13 9 Q -9 0 -13 -9 Z"/>';
      svg.append(g);
      const [glow, line, anchor, ping, head] = g.children;
      return { k, box, g, count: box.querySelector('.xp-count'), glow, line, anchor, ping, head, place: null };
    });
    const panels = items.map((it, i) => {
      if (!has(it.explain)) return null;
      const p = document.createElement('div'); p.className = 'xp-panel';
      if (opts.panelTop != null) p.style.top = `${opts.panelTop}px`; else p.style.bottom = '56px';
      p.innerHTML = `<i class="xp-rule"></i><div class="xp-ph"><span>${esc(it.title)}</span></div><div class="xp-pt">${words(it.explain).map((w) => `<i>${esc(w)}</i>`).join(' ')}</div>`;
      over.append(p);
      return { p, rule: p.querySelector('.xp-rule'), lab: p.querySelector('.xp-ph span'), ws: [...p.querySelectorAll('.xp-pt i')], lines: null };
    });
    const live = windows.map((w, i) => (w ? i : -1)).filter((i) => i >= 0).sort((p, q) => windows[p].a - windows[q].a);
    if (!live.length) return () => {};
    const first = windows[live[0]].a, last = windows[live[live.length - 1]].b, endAt = last - 24;
    const anyFocus = items.some((it) => it.focus);
    /** How present item i is (0–1): fades in at its window, out at its end, so neighbours cross-fade. */
    const act = (i, f) => { const w = windows[i]; return w ? clamp(FADE(f - w.a) - FADE(f - w.b + 4)) : 0; };
    const session = (f) => clamp(CAM(f - first) - CAM(f - endAt));

    return function update(f) {
      cam.style.transform = 'none';
      const sr = stage.getBoundingClientRect(), ratio = 1920 / (sr.width || 1920);
      const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: (r.left - sr.left) * ratio, y: (r.top - sr.top) * ratio, w: r.width * ratio, h: r.height * ratio }; };
      const R = items.map((_, i) => box(targetOf(i)));
      const AN = items.map((_, i) => box(anchorOf(i)) || R[i]);   // measured here, untransformed — never after the camera moves
      const AV = (opts.avoid ? opts.avoid() : []).map(box).filter(Boolean);   // opts.avoid: extra no-go spots for notes (e.g. points along a chart line)
      const valid = R.filter(Boolean);
      if (!valid.length) return;
      // the space the component may use: below the heading, above the explanation panel
      const pn0 = panels.find(Boolean);
      const pTop = pn0 ? (opts.panelTop != null ? opts.panelTop : 1080 - 56 - (pn0.p.offsetHeight || 170)) : 1040;
      const top = 250, bottom = pTop - 36, midY = (top + bottom) / 2, availH = Math.max(200, bottom - top);
      const U = valid.reduce((u, r) => ({ x: Math.min(u.x, r.x), y: Math.min(u.y, r.y), x2: Math.max(u.x2, r.x + r.w), y2: Math.max(u.y2, r.y + r.h) }), { x: 1e9, y: 1e9, x2: -1e9, y2: -1e9 });
      const Uw = U.x2 - U.x, Uh = U.y2 - U.y;

      // ── camera: one calm move in to fit the whole component, glides to zoom items only, one move out
      let s = 1, tx = 0, ty = 0;
      if (useCam) {
        const anyNote = notes.some(Boolean), fit = clamp(Math.min(anyNote ? 1.1 : 1.2, (anyNote ? 1320 : 1720) / Math.max(1, Uw), availH / Math.max(1, Uh)), 0.6, 1.2);
        const base = { s: fit, x: (U.x + U.x2) / 2, y: (U.y + U.y2) / 2 };
        let st = { s: 1, x: 960, y: midY };                           // identity framing
        live.forEach((i) => {
          const w = windows[i]; if (f < w.a) return;
          let tg = base;
          if (items[i].zoom && R[i]) {
            const zs = clamp(Math.min(fit * 1.3, 1500 / Math.max(1, R[i].w), availH / Math.max(1, R[i].h)), fit, 1.5);
            tg = { s: zs, x: lerp(base.x, R[i].x + R[i].w / 2, 0.85), y: lerp(base.y, R[i].y + R[i].h / 2, 0.85) };
          }
          const k = CAM(f - w.a); st = { s: lerp(st.s, tg.s, k), x: lerp(st.x, tg.x, k), y: lerp(st.y, tg.y, k) };
        });
        const kOut = CAM(f - endAt); st = { s: lerp(st.s, 1, kOut), x: lerp(st.x, 960, kOut), y: lerp(st.y, midY, kOut) };
        s = st.s; tx = 960 - st.x * s; ty = midY - st.y * s;
        cam.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${s.toFixed(5)})`;
        dimHead(stage, clamp((s - 1.22) / 0.2));                   // the heading steps aside only for real close-ups
      }
      const map = (r) => (r ? { x: r.x * s + tx, y: r.y * s + ty, w: r.w * s, h: r.h * s } : null);

      // ── focus: who is being taught; everything else softens (cross-faded, never jumps)
      const A = items.map((_, i) => act(i, f)), ses = session(f);
      const lead = A.reduce((m, v, i) => (v > A[m] ? i : m), 0), a = A[lead] > 0.01 ? lead : -1;
      const strength = a >= 0 ? (items[a].focus ? 1 : anyFocus ? 0.7 : 0.8) : 0;
      items.forEach((_, i) => {
        const e = targetOf(i); if (!e) return;
        const d = ses * (1 - A[i]) * strength;
        e.style.filter = d > 0.005 ? `opacity(${(1 - 0.78 * d).toFixed(3)}) blur(${(2.2 * d).toFixed(2)}px) saturate(${(1 - 0.6 * d).toFixed(3)})` : '';
        // the item being taught gets a focus state: a soft accent ring and a lifted shadow (only when there is something to stand out from)
        if (items.length > 1 && e.style) {
          if (e.__xpBase == null) { const cs = getComputedStyle(e); e.__xpBase = cs.boxShadow === 'none' ? '' : cs.boxShadow; e.__xpCard = !!e.__xpBase || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor); if (cs.borderTopLeftRadius === '0px') e.style.borderRadius = '14px'; }
          const k = ses * A[i];
          // the taught item rises: a card gets a fine accent hairline and a long soft shadow; bare content (a bar row,
          // a small stat) sits on a surface tile that extends 16 px past it, so it floats above the softened rest
          const hair = `color-mix(in srgb, var(--primary) ${(38 * k).toFixed(1)}%, transparent)`, lift = `0 ${(26 * k).toFixed(1)}px ${(64 * k).toFixed(1)}px -14px color-mix(in srgb, var(--ink) ${(24 * k).toFixed(1)}%, transparent)`;
          const P = (16 * k).toFixed(2);
          e.style.boxShadow = k <= 0.005 ? e.__xpBase : e.__xpCard
            ? `0 0 0 1.5px ${hair}, ${lift}${e.__xpBase ? ', ' + e.__xpBase : ''}`
            : `0 0 0 ${P}px color-mix(in srgb, var(--surface) ${(100 * k).toFixed(1)}%, transparent), 0 0 0 ${(16 * k + 1.5).toFixed(2)}px ${hair}, ${lift}`;
        }
      });
      const T0 = a >= 0 ? map(R[a]) : null;
      if (T0 && (items[a].focus || items[a].zoom)) {
        const r0 = Math.max(T0.w, T0.h) * 0.6 + 50;
        spot.style.opacity = (A[a] * 0.85).toFixed(3);
        spot.style.background = `radial-gradient(circle at ${(T0.x + T0.w / 2).toFixed(0)}px ${(T0.y + T0.h / 2).toFixed(0)}px, transparent ${r0.toFixed(0)}px, color-mix(in srgb, var(--ink) 8%, transparent) ${(r0 * 2.4).toFixed(0)}px)`;
      } else spot.style.opacity = 0;

      // ── explanation panel for each taught item (they cross-fade, sharing the same spot)
      panels.forEach((pn, i) => {
        if (!pn) return;
        const w = windows[i]; if (!w || f < w.a - 2 || f > w.b + 12) { pn.p.style.opacity = 0; return; }
        const len = w.b - w.a, pin = PANEL(f - w.a - 2), ex = smooth((f - (w.b - 10)) / 12);
        pn.p.style.opacity = (clamp(pin * 1.4) * (1 - ex)).toFixed(3);
        pn.p.style.transform = `translate(-50%, ${(-ex * 12).toFixed(1)}px)`;
        pn.rule.style.transform = `scaleY(${outQuint((f - w.a) / 16).toFixed(4)})`;
        const lq = outCubic((f - w.a - 3) / 12); pn.lab.style.opacity = lq.toFixed(3); pn.lab.style.transform = `translateX(${((1 - lq) * -14).toFixed(1)}px)`;
        if (!pn.lines) { let row = -1, top = null; pn.lines = pn.ws.map((wd) => { if (wd.offsetTop !== top) { top = wd.offsetTop; row++; } return row; }); }
        pn.ws.forEach((wd, j) => { const q = outQuint((f - w.a - 8 - pn.lines[j] * 7) / 16); wd.style.opacity = q.toFixed(3); wd.style.transform = `translateY(${((1 - q) * 0.55).toFixed(3)}em)`; });
      });
      const pr = pn0 ? { x: 960 - 620, y: pTop, w: 1240, h: 1080 - pTop } : null;

      // ── notes with arrows: placed once per item (no side-switching), pointing at the exact anchor
      notes.forEach((n, i) => {
        if (!n) return;
        const w = windows[i];
        if (!w || f < w.a || f > w.b + 10 || !R[i]) { n.box.style.opacity = 0; n.g.style.opacity = 0; return; }
        const T = map(R[i]), An = map(AN[i]) || T, bw = n.box.offsetWidth, bh = n.box.offsetHeight;
        const isBar = T.w > T.h * 6, acx = isBar ? An.x + An.w : An.x + An.w / 2, acy = An.y + An.h / 2;   // a bar's fill end, or a dot's centre
        if (!n.place) {
          // choose the spot once: room for a real arrow, clear of every item, the heading and the panel
          const others = R.map((r, j) => (j === i ? null : map(r))).filter(Boolean);
          const C = [['tr', acx + 60, An.y - 150 - bh], ['br', acx + 60, An.y + An.h + 130], ['r', acx + 150, acy - bh / 2],
            ['tl', An.x - 40 - bw, An.y - 150 - bh], ['bl', An.x - 40 - bw, An.y + An.h + 130], ['l', T.x - 150 - bw, acy - bh / 2],
            ['t', acx - bw / 2, An.y - 160 - bh], ['b', acx - bw / 2, An.y + An.h + 140], ['end', T.x + T.w + 44, acy - bh / 2]].concat(isBar ? [['track', acx + 150, acy - bh / 2]] : []).map(([sd, x, y]) => {
            const cx = clamp(x, 48, 1872 - bw), cy = clamp(y, 260, 1040 - bh), r = { x: cx, y: cy, w: bw, h: bh };
            const ax = clamp(acx, cx, cx + bw), ay = clamp(acy, cy, cy + bh), len = sd === 'track' ? 120 : Math.hypot(acx - ax, acy - ay) || (sd === 'end' ? 120 : 0);
            // the arrow's path (sampled) must not cross the explanation panel either
            const crosses = pr && [0.2, 0.4, 0.6, 0.8].some((q) => { const px = lerp(ax, acx, q), py = lerp(ay, acy, q); return px > pr.x && px < pr.x + pr.w && py > pr.y - 10 && py < pr.y + pr.h; });
            const cutsOthers = others.reduce((n, o) => n + [0.25, 0.5, 0.75].filter((q) => { const px = lerp(ax, acx, q), py = lerp(ay, acy, q); return px > o.x && px < o.x + o.w && py > o.y && py < o.y + o.h; }).length, 0);
            const cutsAvoid = AV.reduce((n, o0) => { const o = map(o0); return n + [0.15, 0.3, 0.45, 0.6, 0.75].filter((q) => { const px = lerp(ax, acx, q), py = lerp(ay, acy, q); return px > o.x - 4 && px < o.x + o.w + 4 && py > o.y - 4 && py < o.y + o.h + 4; }).length; }, 0);
            const ownT = pad(T, 2), ownA = pad(An, 16);
            const cutsSelf = [0.2, 0.4, 0.6, 0.8].filter((q) => { const px = lerp(ax, acx, q), py = lerp(ay, acy, q); const inT = px > ownT.x && px < ownT.x + ownT.w && py > ownT.y && py < ownT.y + ownT.h; const inA = px > ownA.x && px < ownA.x + ownA.w && py > ownA.y && py < ownA.y + ownA.h; return inT && !inA && !isBar; }).length;
            const bad = (crosses ? 1e9 : 0) + cutsOthers * 3e4 + cutsAvoid * 3e5 + cutsSelf * 2e4 + (pr && rectArea(pad(r, 16), pr) > 0 ? 1e9 : 0) + (sd === 'track' ? rectArea(pad(r, 8), { x: T.x + T.w - 170, y: T.y, w: 170, h: Math.max(0, An.y - T.y - 2) }) * 50 : rectArea(pad(r, 18), pad(T, 10)) * 50) + (len < 110 ? (110 - len) * 4000 : 0) + (len > 520 ? (len - 520) * 400 : 0);
            return { sd, dx: cx - An.x, dy: cy - An.y, score: bad + AV.reduce((sum, o) => sum + rectArea(pad(r, 14), map(o)), 0) * 400 + others.reduce((sum, o) => sum + rectArea(pad(r, 12), o), 0) * 3 + (Math.abs(cx - x) + Math.abs(cy - y)) * 30 + len * 3 };
          }).sort((p, q) => p.score - q.score);
          n.place = C[0];
        }
        const bx = clamp(An.x + n.place.dx, 48, 1872 - bw), by = clamp(An.y + n.place.dy, 260, 1040 - bh);
        const pop = POP(f - w.a - 8), ex = smooth((f - (w.b - 12)) / 12);
        n.box.style.opacity = (clamp(pop * 1.5) * (1 - ex)).toFixed(3);
        n.box.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px) scale(${(0.86 + 0.14 * pop).toFixed(4)})`;
        if (n.k.kind === 'num') { const q = outQuint((f - w.a - 10) / 30); n.count.textContent = `${n.k.pre}${(n.k.val * q).toFixed(n.k.dec)}${n.k.suf}`; }
        // arrow: from the card's nearest edge to the anchor's end, a gentle arc, drawn like a pen stroke
        const sx = clamp(acx, bx, bx + bw), sy = clamp(acy, by, by + bh);
        // land exactly on the anchor's end: from above, below or beside it, never somewhere else on the item
        const above = by + bh <= An.y, below = by >= An.y + An.h;
        const longA = isBar, sideR = bx > acx;
        const tgx = above || below ? acx : longA ? (sideR ? acx + 14 : acx - 14) : (sideR ? An.x + An.w + 12 : An.x - 12), tgy = above ? An.y - 8 : below ? An.y + An.h + 8 : acy;
        const ddx = tgx - sx, ddy = tgy - sy, L = Math.hypot(ddx, ddy) || 1, nx = -ddy / L, ny = ddx / L, bow = Math.min(60, L * 0.18) * (ddx >= 0 ? 1 : -1);
        const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${(sx + ddx * 0.3 + nx * bow).toFixed(1)} ${(sy + ddy * 0.3 + ny * bow).toFixed(1)} ${(sx + ddx * 0.78 + nx * bow * 0.5).toFixed(1)} ${(sy + ddy * 0.78 + ny * bow * 0.5).toFixed(1)} ${tgx.toFixed(1)} ${tgy.toFixed(1)}`;
        n.line.setAttribute('d', d); n.glow.setAttribute('d', d);
        const total = n.line.getTotalLength(), draw = outQuint((f - w.a - 14) / 26);
        [n.line, n.glow].forEach((p) => { p.style.strokeDasharray = `${total.toFixed(1)} ${(total + 20).toFixed(1)}`; p.style.strokeDashoffset = (total * (1 - draw)).toFixed(1); });
        n.g.style.opacity = (clamp((f - w.a - 12) / 6) * (1 - ex)).toFixed(3);
        const at = n.line.getPointAtLength(total * draw), bk = n.line.getPointAtLength(Math.max(0, total * draw - 4));
        const ang = Math.atan2(at.y - bk.y, at.x - bk.x) * 180 / Math.PI, hs = clamp(draw * 3) * (0.8 + 0.2 * POP(f - w.a - 38));
        n.head.setAttribute('transform', `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${hs.toFixed(3)})`);
        n.anchor.setAttribute('cx', sx.toFixed(1)); n.anchor.setAttribute('cy', sy.toFixed(1)); n.anchor.setAttribute('r', (6 * clamp(POP(f - w.a - 12), 0, 1.25)).toFixed(2));
        const pg = clamp((f - w.a - 40) / 22);
        n.ping.setAttribute('cx', tgx.toFixed(1)); n.ping.setAttribute('cy', tgy.toFixed(1)); n.ping.setAttribute('r', (8 + 30 * outCubic(pg)).toFixed(1));
        n.ping.style.opacity = pg > 0 && pg < 1 ? (0.5 * (1 - pg)).toFixed(3) : 0;
      });
    };
  }

  /** Fade the scene heading by amount (0–1) for close-ups; call after the scene's own head(f). */
  function dimHead(stage, amt) { const h = stage.querySelector('.hd'); if (!h) return; const base = parseFloat(h.style.opacity || '1'); h.style.opacity = (base * (1 - 0.92 * clamp(amt))).toFixed(3); }

  window.Explain = { sequential, afterFill, attach, noteKind, flagged, dimHead, HOLD_MAX };
})();
