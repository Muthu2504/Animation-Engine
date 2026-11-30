/* Flowchart — our Flowchart component (src/components/diagrams/Flowchart.tsx + flowLayout.ts), staged six ways.
 * Shared look: start / end pills, process boxes with an icon disc, decision diamonds, each kind in its own tint;
 * grey elbow links with rounded corners and arrowheads; yes / no pills on branches; the node in focus turns solid
 * with a glow, visited nodes keep a deeper tint, and nodes off the route step back. Layout is automatic
 * (layers by longest path, back links ignored for layering, loops routed round the outside), as in flowLayout.ts.
 * Item = one node: title = node text, detail = where it goes next: "2" (one link), "yes:3 no:5" (a decision, one
 * word per branch), empty = an end. The first item is the start. icon = optional icon for process boxes.
 * Set field: path = node numbers the token walks (optional; default = the first branch at every decision).
 */
(function () {
  'use strict';
  const SM = window.StepsMotion, U = SM.U;
  const { clamp, lerp, esc, el } = U;
  const FPS = 30;
  const TABLE = window.REMOTION_SPRINGS;
  const spring = (f, at, name = 'smooth') => { const d = f - at, T = TABLE[name]; if (d <= 0) return 0; if (d >= T.length - 1) return T[T.length - 1]; const i = Math.floor(d); return lerp(T[i], T[i + 1], d - i); };
  const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const ease = (f, at, dur) => inOut(clamp((f - at) / Math.max(1, dur)));
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
  const f2 = (v) => (+v).toFixed(2);
  const words = (s) => (String(s || '').trim().match(/\S+/g) || []).length;
  // Node shapes come from the shape library (flow-shapes.js): basic flowchart symbols, technical parts, and any shape the
  // dev team registers with FlowShapes.add(). The object is live, so shapes added later are picked up too.
  const KINDS = window.FlowShapes.shapes;
  const FLOWS = ['ltr', 'rtl', 'ttb', 'btt'];
  /** The flow direction: the editor's "Flow starts from" option, else the variant's own default. */
  const flowOf = (data, def) => (FLOWS.includes(data.flow) ? data.flow : def);
  const toneOfLabel = (l) => (/^(yes|y|true|ok|pass|valid|approved?|success)$/i.test(l) ? 'var(--positive)' : /^(no|n|false|fail(ed)?|invalid|denied|reject(ed)?|error)$/i.test(l) ? 'var(--negative)' : 'var(--text-muted)');

  // ── Model: parse links, layer, place, route. Pure numbers (no DOM), so duration() can use it too. ──
  // dir: ltr / rtl (layers run across) or ttb / btt (layers run down / up). u = along the flow, v = across it.
  function model(items, data, dir) {
    const n = items.length;
    const N = items.map((it, i) => ({ i, it, out: [], inn: [] }));
    items.forEach((it, i) => {
      String(it.detail || '').split(/[\s,;]+/).forEach((tok) => {
        tok = tok.trim(); if (!tok) return;
        const m = tok.match(/^(.*?)[:=>→-]+(\d+)$/) || tok.match(/^()(\d+)$/); if (!m) return;
        const to = parseInt(m[2], 10) - 1;
        if (to < 0 || to >= n || to === i || N[i].out.some((e) => e.to === to)) return;
        N[i].out.push({ to, label: m[1].slice(0, 10) });
      });
    });
    N.forEach((nd) => {
      const auto = nd.out.length >= 2 ? 'decision' : nd.i === 0 ? 'start' : nd.out.length === 0 ? 'end' : 'process';
      nd.kind = KINDS[nd.it.kind] ? nd.it.kind : auto;
      const def = (nd.def = KINDS[nd.kind]);
      nd.tone = def.tone;
      nd.branch = nd.out.length >= 2;   // a node with 2+ links behaves as a decision whatever its shape
      nd.tag = [nd.i === 0 && nd.kind !== 'start' ? 'Start' : '', def.noTag ? '' : def.label].filter(Boolean).join(' · ');
      nd.icon = def.vertex || def.square ? '' : nd.it.icon || def.icon || '';
    });
    // back links: a link into a node still on the DFS stack
    const st = new Array(n).fill(0), back = new Set();
    const visit = (u) => { st[u] = 1; N[u].out.forEach((e) => { if (st[e.to] === 1) back.add(u + '>' + e.to); else if (!st[e.to]) visit(e.to); }); st[u] = 2; };
    visit(0); for (let i = 0; i < n; i++) if (!st[i]) visit(i);
    const E = [];
    N.forEach((nd) => nd.out.forEach((o, k) => { const e = { id: E.length, from: nd.i, to: o.to, label: o.label, k, back: back.has(nd.i + '>' + o.to) }; e.tone = o.label ? toneOfLabel(o.label) : 'var(--primary)'; E.push(e); N[o.to].inn.push(e); }));
    const layer = new Array(n).fill(0);
    for (let pass = 0; pass < n; pass++) { let ch = false; E.forEach((e) => { if (!e.back && layer[e.from] + 1 > layer[e.to]) { layer[e.to] = layer[e.from] + 1; ch = true; } }); if (!ch) break; }
    // manual placement: "step,lane" (step 1 = first column/row of the flow, lane 0 = centre, -1 / 1 = either side)
    const fixed = new Array(n).fill(null);
    N.forEach((nd) => {
      const m = String(nd.it.place || '').match(/^\s*(\d+)\s*(?:[,;\s]\s*(-?\d+(?:\.\d+)?))?\s*$/);
      if (m) { layer[nd.i] = Math.max(0, parseInt(m[1], 10) - 1); if (m[2] != null) fixed[nd.i] = parseFloat(m[2]); }
    });
    E.forEach((e) => { if (layer[e.to] <= layer[e.from]) e.back = true; });
    const L = Math.max(...layer) + 1, groups = [...Array(L)].map(() => []);
    N.forEach((nd) => groups[layer[nd.i]].push(nd.i));
    const pos = new Array(n).fill(0);
    groups.forEach((g, l) => {
      if (l) g.sort((a, b) => { const bc = (x) => { const p = N[x].inn.filter((e) => !e.back).map((e) => pos[e.from]); return p.length ? p.reduce((s, v) => s + v, 0) / p.length : x; }; return bc(a) - bc(b) || a - b; });
      const free = g.filter((id) => fixed[id] == null);
      free.forEach((id, k) => { pos[id] = k - (free.length - 1) / 2; });
      g.forEach((id) => { if (fixed[id] != null) pos[id] = fixed[id]; });
    });
    const lanes = groups.map((g) => (g.length ? Math.max(...g.map((id) => pos[id])) - Math.min(...g.map((id) => pos[id])) : 0));
    const spread = Math.max(1, ...lanes), hasBack = E.some((e) => e.back);
    const hasNotes = items.some((it) => String(it.note || '').trim());
    const across = dir === 'ltr' || dir === 'rtl';
    const colW = across ? 1728 / L : 1728 / Math.max(1, spread + 1);
    const tight = !across && L >= 4, tighter = !across && L >= 6;
    const H = (a, b, c) => (tighter ? c : tight ? b : a);
    N.forEach((nd) => { nd.w = nd.def.vertex ? Math.min(across ? 250 : 300, colW - 56) : Math.min(300, colW - 56); });
    // one type size for the whole chart (set by the narrowest box), decisions a step smaller
    const boxW = Math.min(...N.filter((nd) => !nd.def.vertex && !nd.def.square).map((nd) => nd.w).concat([300]));
    const FS = boxW < 236 ? 19 : boxW < 270 ? 21 : 22, DFS = Math.min(FS - 1, 20);
    // height from the text (estimated, never measured: fonts may not be loaded yet) so two or three lines always fit
    // narrow boxes drop the icon so the text keeps whole words
    N.forEach((nd) => { const tx = nd.def.text || {}; if (nd.icon && nd.w * (1 - (tx.l ?? 0.07) - (tx.r ?? 0.07)) - 54 < 150) nd.icon = ''; });
    N.forEach((nd) => {
      const def = nd.def, tx = def.text || {}, dec = !!def.vertex, fs = dec || def.square ? DFS : FS, lh = fs * 1.22;
      const textW = nd.w * (1 - (tx.l ?? 0.07) - (tx.r ?? 0.07)) - (nd.icon ? 54 : 0);
      const lines = clamp(Math.ceil((String(nd.it.title || '').length * fs * 0.56 * 1.12) / Math.max(60, textW)), 1, 3);
      const base = dec ? H(150, 120, 104) : def.pill ? H(84, 72, 62) : H(100, 84, 74);
      nd.fs = fs;
      // shapes that narrow (diamond, triangles) give the text only a share of their height (th)
      nd.h = Math.round(tx.th ? Math.max(base, (lines * lh) / tx.th + 8) : Math.max(base, lines * lh + 34 + (tx.t || 0) + (tx.b || 0)));
      if (def.square) { nd.h = Math.max(96, Math.round((lines * lh) / 0.55)); nd.w = nd.h; }
      nd.hu = across ? nd.w / 2 : nd.h / 2; nd.hv = across ? nd.h / 2 : nd.w / 2;
    });
    let vt = 0, vb = 0, cap = null, gutter = across ? Math.max(40, colW - Math.max(...N.map((nd) => nd.w))) : 40;
    if (across) {
      const top = 290, bottom = (hasBack ? 920 : 990) - (hasNotes ? 130 : 0), vc = (top + bottom) / 2, gap = spread > 0 ? Math.min(240, (bottom - top - 150) / spread) : 0;
      N.forEach((nd) => { nd.u = 96 + colW * (layer[nd.i] + 0.5); nd.v = vc + pos[nd.i] * gap; });
      if (hasNotes) cap = { mode: 'band', x: 96, y: hasBack ? 900 : 880, w: 1728 };
    } else {
      const top = 250, bottom = hasBack ? 968 : 1010, left = 96, right = (hasBack ? 1600 : 1824) - (hasNotes ? 500 : 0), maxH = Math.max(...N.map((nd) => nd.h));
      // rows stack by their real heights with one even gap, so tall decisions never touch the next row
      const rowH = groups.map((g) => Math.max(40, ...g.map((id) => N[id].h)));
      const sumH = rowH.reduce((a, b) => a + b, 0), gap = L > 1 ? clamp((bottom - top - sumH) / (L - 1), hasBack ? 46 : 34, 110) : 0; gutter = gap;
      const total = sumH + gap * (L - 1); let cur = Math.max(top, (top + bottom) / 2 - total / 2); /* never rides up under the heading */ const uOf = rowH.map((h) => { const u = cur + h / 2; cur += h + gap; return u; });
      const vgap = spread > 0 ? Math.min(560, (right - left - 320) / spread) : 0, vc = (left + right) / 2;
      N.forEach((nd) => { nd.u = uOf[layer[nd.i]]; nd.v = vc + pos[nd.i] * vgap; });
      void maxH;
      vt = top; vb = bottom;
      if (hasNotes) cap = { mode: 'col', x: 1384, y: 630, w: 440 };
    }
    const laneV = Math.max(...N.map((nd) => nd.v + nd.hv)) + (across ? 44 : 70);
    const scr = dir === 'ltr' ? (u, v) => [u, v] : dir === 'rtl' ? (u, v) => [1920 - u, v] : dir === 'ttb' ? (u, v) => [v, u] : (u, v) => [v, vt + vb - u];
    E.forEach((e) => {
      const A = N[e.from], B = N[e.to], dv = B.v - A.v; let P;
      if (e.back) {
        // a decision with a free lower corner drops straight to the loop lane; anything else leaves through the gap after it,
        // so the loop never crosses a node on the same row
        const lowerUsed = E.some((x) => x.from === A.i && !x.back && N[x.to].v - A.v > 4);
        if (A.def.vertex && !lowerUsed) P = [[A.u, A.v + A.hv], [A.u, laneV], [B.u, laneV], [B.u, B.v + B.hv]];
        else { const g = A.u + A.hu + Math.min(30, gutter * 0.42); P = [[A.u + A.hu, A.v], [g, A.v], [g, laneV], [B.u, laneV], [B.u, B.v + B.hv]]; }
      }
      else if ((A.def.vertex || A.branch) && Math.abs(dv) > 4) P = [[A.u, A.v + Math.sign(dv) * A.hv], [A.u, B.v], [B.u - B.hu, B.v]];
      else if (Math.abs(dv) <= 4) P = [[A.u + A.hu, A.v], [B.u - B.hu, B.v]];
      else { const mid = (A.u + A.hu + B.u - B.hu) / 2; P = [[A.u + A.hu, A.v], [mid, A.v], [mid, B.v], [B.u - B.hu, B.v]]; }
      e.pts = P.map(([u, v]) => scr(u, v));
      const segs = e.pts.slice(1).map((p, i) => Math.hypot(p[0] - e.pts[i][0], p[1] - e.pts[i][1]));
      e.len = segs.reduce((s, v) => s + v, 0);
      const d0 = Math.min(42, segs[0] * 0.5); e.labelAt = pointAlong(e.pts, d0 / e.len);
    });
    N.forEach((nd) => { const [x, y] = scr(nd.u, nd.v); nd.x = x; nd.y = y; });
    return { N, E, L, groups, layer, across, dir, cap, edge: (a, b) => E.find((e) => e.from === a && e.to === b) };
  }
  function pointAlong(pts, t) {
    const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = segs.reduce((s, v) => s + v, 0);
    let rem = tot * clamp(t);
    for (let i = 0; i < segs.length; i++) {
      if (rem <= segs[i] || i === segs.length - 1) { const k = segs[i] ? clamp(rem / segs[i]) : 0; const a = pts[i], b = pts[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2(b[1] - a[1], b[0] - a[0])]; }
      rem -= segs[i];
    }
    return [pts[0][0], pts[0][1], 0];
  }
  const roundD = (pts, r = 16) => {
    let d = `M ${f2(pts[0][0])} ${f2(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1], [x, y] = pts[i], [nx, ny] = pts[i + 1];
      const l1 = Math.hypot(x - px, y - py), l2 = Math.hypot(nx - x, ny - y), rr = Math.min(r, l1 / 2, l2 / 2);
      const ax = x - ((x - px) / (l1 || 1)) * rr, ay = y - ((y - py) / (l1 || 1)) * rr, bx = x + ((nx - x) / (l2 || 1)) * rr, by = y + ((ny - y) / (l2 || 1)) * rr;
      d += ` L ${f2(ax)} ${f2(ay)} Q ${f2(x)} ${f2(y)} ${f2(bx)} ${f2(by)}`;
    }
    const e = pts[pts.length - 1]; return d + ` L ${f2(e[0])} ${f2(e[1])}`;
  };
  const headPts = (x, y, dir, len = 15) => { const bx = x - Math.cos(dir) * len, by = y - Math.sin(dir) * len, px = -Math.sin(dir) * len * 0.55, py = Math.cos(dir) * len * 0.55; return `${f2(x)},${f2(y)} ${f2(bx + px)},${f2(by + py)} ${f2(bx - px)},${f2(by - py)}`; };

  /** Route the token walks: the user's `path` if every hop is a link, else automatic.
   *  first: the first branch at every decision. loop: the second branch the first time a decision is met, then the first. */
  function routeOf(M, data, mode = 'first') {
    const user = String(data.path || '').split(/[\s,;>→-]+/).map((s) => parseInt(s, 10) - 1).filter((v) => v >= 0 && v < M.N.length);
    if (user.length >= 2 && user[0] === 0 && user.every((v, i) => i === 0 || M.edge(user[i - 1], v))) return user;
    const seen = new Map(), out = [0];
    let u = 0;
    for (let guard = 0; guard < M.N.length * 3; guard++) {
      const o = M.N[u].out; if (!o.length) break;
      const visits = seen.get(u) || 0; seen.set(u, visits + 1);
      let pick = o[0];
      if (mode === 'loop' && o.length > 1 && visits === 0) pick = o[1];
      if (mode === 'first' && (seen.get(pick.to) || 0) > 0) { const alt = o.find((x) => !seen.get(x.to) && x.to !== 0); if (!alt) break; pick = alt; }
      if ((seen.get(pick.to) || 0) > 1) break;
      out.push(pick.to); u = pick.to;
    }
    return out;
  }
  /** Build timing: layer by layer. Walk timing: travel per link (by length), then a read dwell per node (or its secs). */
  function timesOf(M, P, items, route, o = {}) {
    const stg = Math.round(12 * P.stagger), app = new Array(M.N.length).fill(0);
    M.groups.forEach((g, l) => g.forEach((id, k) => { app[id] = 10 + l * stg + k * 4; }));
    const edgeAt = M.E.map((e) => Math.max(app[e.from], app[e.to]) + 6);
    const built = Math.max(...app, ...edgeAt) + 22;
    const arr = [], trav = [], dwell = [];
    let t = built + 10;
    route.forEach((id, j) => {
      if (j) { const e = M.edge(route[j - 1], id); const tr = Math.round(clamp(e.len / 22, 14, 34)); trav.push(tr); t += tr; }
      arr.push(t);
      const it = items[id], secs = parseFloat(it.secs);
      let dw = secs > 0 ? Math.round(secs * FPS) : Math.round(clamp(words(it.title) / 3.2, 1.0, 3.5) * FPS * P.hold);
      if (o.decisionExtra && M.N[id].branch && j < route.length - 1) dw += o.decisionExtra;
      dwell.push(dw); t += dw;
    });
    return { app, edgeAt, built, arr, trav, dwell, walkEnd: t, end: t + Math.round(Math.max(1.6, 2.2 * P.hold) * FPS) };
  }

  // ── Rendering pieces ──────────────────────────────────────
  /** One node element drawn from its shape definition (also used by the shapes page). */
  function nodeEl(nd) {
    const def = nd.def, w = nd.w, h = nd.h, tx = def.text || {}, d = def.d(w, h), deco = def.decor ? def.decor(w, h) : '';
    const e = el('div', `fc-node fc-${nd.kind}${def.open ? ' fc-open' : ''}`,
      `<svg class="fc-shape" width="${f2(w)}" height="${f2(h)}" viewBox="0 0 ${f2(w)} ${f2(h)}"><path class="fc-b" d="${d}"${def.dash ? ' stroke-dasharray="9 7"' : ''}/><path class="fc-f" d="${d}"/>${deco ? `<path class="fc-x" d="${deco}"/>` : ''}</svg>`
      + `${nd.tag ? `<span class="fc-kind">${esc(nd.tag)}</span>` : ''}<div class="fc-in">${nd.icon ? `<span class="fc-ic">${window.FlowShapes.icon(nd.icon, 22, 2.2)}</span>` : ''}<span class="fc-t">${esc(nd.it.title)}</span></div>`
      + `<svg class="fc-dimsvg" width="${f2(w)}" height="${f2(h)}" viewBox="0 0 ${f2(w)} ${f2(h)}"><path class="fc-d" d="${d}"/></svg>`);
    e.style.cssText = `width:${f2(w)}px;height:${f2(h)}px`;
    e.style.setProperty('--t', nd.tone);
    const inn = e.querySelector('.fc-in');
    // the text box follows the shape's own insets
    let top = tx.t || 0, bottom = tx.b || 0;
    if (def.textAt === 'top') bottom = h * 0.48; else if (def.textAt === 'bottom') top = h * 0.46;
    else if (tx.th) { top = (h * (1 - tx.th)) / 2; bottom = top; }
    inn.style.cssText = `left:${f2(w * (tx.l ?? 0.07))}px;right:${f2(w * (tx.r ?? 0.07))}px;top:${f2(top)}px;bottom:${f2(bottom)}px;font-size:${nd.fs}px${def.align === 'left' ? ';justify-content:flex-start;text-align:left' : ''}`;
    return e;
  }
  function nodes(stage, M) {
    return M.N.map((nd) => {
      const e = nodeEl(nd);
      e.style.left = f2(nd.x - nd.w / 2) + 'px'; e.style.top = f2(nd.y - nd.h / 2) + 'px';
      stage.append(e);
      const fill = e.querySelector('.fc-f'), dim = e.querySelector('.fc-d'), deco = e.querySelector('.fc-x'), inn = e.querySelector('.fc-in'), ic = e.querySelector('.fc-ic'), tag = e.querySelector('.fc-kind');
      return {
        nd, e, inn,
        /** enter 0..1 entrance, act 0..1 focus (solid + glow), lit 0..1 visited tint, dimK 0..1 stepped back, rot extra rotation (deg). */
        set({ enter = 1, act = 0, lit = 0, dimK = 0, s = 1, rot = 0 } = {}) {
          e.style.visibility = enter > 0.004 ? 'visible' : 'hidden';
          e.style.opacity = clamp(enter * 1.4).toFixed(3);
          e.style.transform = `rotate(${f2(rot)}deg) scale(${((0.7 + 0.3 * enter) * s * (1 + 0.05 * act)).toFixed(4)})`;
          fill.style.opacity = clamp(Math.max(act, lit * 0.22)).toFixed(3);
          dim.style.opacity = (clamp(dimK) * 0.62).toFixed(3);
          if (tag) tag.style.opacity = (1 - 0.45 * clamp(dimK)).toFixed(3);   // the tag sits above the scrim and dims as a whole
          const on = act > 0.5;
          inn.style.color = on ? 'var(--on-accent)' : 'var(--text)';
          if (deco) deco.style.stroke = on ? 'var(--on-accent)' : '';
          if (ic) { ic.style.color = on ? 'var(--on-accent)' : 'var(--t)'; ic.style.background = on ? 'color-mix(in srgb, var(--on-accent) 22%, transparent)' : ''; }
          e.style.filter = act > 0.02 ? `drop-shadow(0 ${f2(10 * act)}px ${f2(26 * act)}px color-mix(in srgb, var(--t) ${Math.round(55 * act)}%, transparent))` : 'none';
        },
      };
    });
  }
  function edges(stage, svg, M) {
    return M.E.map((e) => {
      const d = roundD(e.pts), last = e.pts[e.pts.length - 1], prev = e.pts[e.pts.length - 2], ang = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
      const base = svgEl('path', { d, fill: 'none', stroke: 'var(--muted)', 'stroke-width': 3.5, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
      if (e.back) base.setAttribute('stroke-dasharray', '1');
      const head = svgEl('polygon', { points: headPts(last[0], last[1], ang), fill: 'var(--muted)', opacity: 0 });
      const lit = svgEl('path', { d, fill: 'none', stroke: e.tone === 'var(--text-muted)' ? 'var(--primary)' : e.tone, 'stroke-width': 6, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 });
      const litHead = svgEl('polygon', { points: headPts(last[0], last[1], ang, 17), fill: lit.getAttribute('stroke'), opacity: 0 });
      svg.append(base, lit, head, litHead);
      let pill = null;
      if (e.label) { pill = el('div', 'fc-pill', esc(e.label)); pill.style.setProperty('--t', e.tone); pill.style.left = f2(e.labelAt[0]) + 'px'; pill.style.top = f2(e.labelAt[1]) + 'px'; pill.style.opacity = 0; stage.append(pill); }
      return {
        e, base, lit, head, litHead, pill,
        /** draw 0..1 base line, glow 0..1 lit overlay, o overall opacity, dashed = faded alternative route. */
        set({ draw = 1, glow = 0, o = 1, dashed = false, litColor } = {}) {
          base.setAttribute('stroke-dashoffset', (1 - draw).toFixed(4));
          if (dashed) { base.setAttribute('stroke-dasharray', '0.012 0.014'); base.setAttribute('stroke-dashoffset', '0'); }
          else if (draw >= 1) base.setAttribute('stroke-dasharray', '1');
          base.setAttribute('opacity', o.toFixed(3));
          head.setAttribute('opacity', draw > 0.98 ? o.toFixed(3) : 0);
          if (litColor) { lit.setAttribute('stroke', litColor); litHead.setAttribute('fill', litColor); }
          lit.setAttribute('stroke-dashoffset', (1 - glow).toFixed(4));
          lit.setAttribute('opacity', glow > 0 ? o.toFixed(3) : 0);
          litHead.setAttribute('opacity', glow > 0.98 ? o.toFixed(3) : 0);
          if (pill) { const p = clamp((draw - 0.25) / 0.4); pill.style.opacity = (p * o).toFixed(3); pill.style.transform = `translate(-50%,-50%) scale(${(0.7 + 0.3 * p).toFixed(4)})`; }
        },
      };
    });
  }
  function token(svg, color = 'var(--primary)') {
    const trail = [...Array(7)].map((_, k) => { const c = svgEl('circle', { r: 13 - k * 1.4, fill: color, opacity: 0 }); svg.append(c); return c; });
    trail[0].style.filter = `drop-shadow(0 0 12px ${color})`;
    const hist = [];
    return {
      at(x, y, o = 1) {
        hist.unshift([x, y]); if (hist.length > 22) hist.pop();
        trail.forEach((c, k) => { const p = hist[Math.min(hist.length - 1, k * 3)]; c.setAttribute('cx', f2(p[0])); c.setAttribute('cy', f2(p[1])); c.setAttribute('opacity', (o * (k ? 0.5 * (1 - k / 7) : 1)).toFixed(3)); });
      },
      hide() { hist.length = 0; trail.forEach((c) => c.setAttribute('opacity', 0)); },
    };
  }
  const svgLayer = (stage) => { const s = svgEl('svg', { class: 'fc-svg', viewBox: '0 0 1920 1080' }); stage.append(s); return s; };
  /** Token position along the route at frame f, plus which hop / node it is on. */
  function walker(M, route, T) {
    return (f) => {
      if (f < T.arr[0] - 8) return null;
      for (let j = 0; j < route.length; j++) {
        if (j === 0 && f < T.arr[0]) { const nd = M.N[route[0]]; return { x: nd.x, y: nd.y, hop: -1, k: 0, node: -1 }; }   // waiting on the start
        if (f < T.arr[j]) {   // travelling hop j-1 → j
          const e = M.edge(route[j - 1], route[j]), k = inOut(clamp(1 - (T.arr[j] - f) / T.trav[j - 1]));
          const [x, y] = pointAlong(e.pts, k); return { x, y, hop: j - 1, k, node: -1 };
        }
        if (j === route.length - 1 || f < T.arr[j] + T.dwell[j]) { const nd = M.N[route[j]]; return { x: nd.x, y: nd.y, hop: j - 1, k: 1, node: j }; }
      }
      return null;
    };
  }
  /** Shared state for a walk: which hops are done, which node is current. */
  const walkState = (f, route, T) => {
    let cur = -1; T.arr.forEach((a, j) => { if (f >= a) cur = j; });
    return cur;
  };

  /** Explanation caption: shows a node's note while the token is on it. It lives in its own reserved area (a band under an
   *  across chart, a column beside a vertical one), so it never covers the chart. Editorial look: tone rule, quiet label,
   *  the sentence revealed line by line. */
  function caption(stage, M) {
    if (!M.cap) return () => {};
    const c = el('div', `fc-cap fc-cap-${M.cap.mode}`, `<i class="fc-cap-rule"></i><div class="fc-cap-k"></div><div class="fc-cap-t"></div>`);
    c.style.left = M.cap.x + 'px'; c.style.top = M.cap.y + 'px'; c.style.width = M.cap.w + 'px'; c.style.opacity = 0;
    stage.append(c);
    const k = c.querySelector('.fc-cap-k'), t = c.querySelector('.fc-cap-t'), rule = c.querySelector('.fc-cap-rule');
    let shown = -2;
    return (f, id, at) => {
      const nd = id >= 0 ? M.N[id] : null, note = nd ? String(nd.it.note || '').trim() : '';
      if (!note) { c.style.opacity = 0; c.style.visibility = 'hidden'; return; }
      if (shown !== id) { shown = id; k.textContent = nd.it.title; t.textContent = note; c.style.setProperty('--t', nd.tone); }
      const p = spring(f, at + 2, 'smooth'), r = ease(f, at + 6, 24), edge = r * 130 - 15;
      c.style.visibility = 'visible'; c.style.opacity = p.toFixed(3);
      rule.style.transform = `scaleX(${p.toFixed(4)})`;
      k.style.transform = `translateY(${f2((1 - p) * 10)}px)`;
      t.style.webkitMaskImage = t.style.maskImage = `linear-gradient(to bottom, #000 ${f2(edge)}%, transparent ${f2(edge + 18)}%)`;
    };
  }

  // ── Variants ────────────────────────────────────────────
  const V = {};
  const LIM = { title: 28, detail: 24 };
  const buildAll = (f, M, T, NH, EH, o = {}) => {
    NH.forEach((h) => { h._enter = spring(f, T.app[h.nd.i], 'bouncy'); });
    EH.forEach((h, i) => { h._draw = ease(f, T.edgeAt[i], 14); });
  };
  /** The standard walk look: token on the route, current node solid, visited tinted, route lights behind the token, off-route steps back at the end. */
  function walkLook(f, M, route, T, NH, EH, tok, o = {}) {
    buildAll(f, M, T, NH, EH);
    const W = walker(M, route, T)(f), cur = walkState(f, route, T);
    const onRoute = new Set(route), hopDone = (j) => f >= T.arr[j + 1];
    const endBack = spring(f, T.walkEnd - 10, 'smooth');
    const offK = spring(f, T.arr[0], 'smooth') * 0.75;
    NH.forEach((h) => {
      const i = h.nd.i, visitedAt = route.map((id, j) => (id === i ? j : -1)).filter((j) => j >= 0);
      const isCur = cur >= 0 && route[cur] === i && W && W.node === cur;
      const act = isCur ? spring(f, T.arr[cur], 'snappy') : 0;
      const lit = visitedAt.some((j) => f >= T.arr[j]) ? 1 : 0;
      const dimK = onRoute.has(i) ? 0 : offK;
      h.set({ enter: h._enter, act: Math.max(act, o.endLit && lit ? endBack * 0.0 : 0), lit, dimK, rot: o.rot ? o.rot(i, f) : 0 });
    });
    EH.forEach((h) => {
      const e = h.e; let glow = 0;
      route.forEach((id, j) => { if (j && route[j - 1] === e.from && id === e.to) { glow = Math.max(glow, hopDone(j - 1) ? 1 : (W && W.hop === j - 1 && W.node < 0 ? W.k : 0)); } });
      const onR = route.some((id, j) => j && route[j - 1] === e.from && id === e.to);
      h.set({ draw: h._draw, glow, o: onR ? 1 : lerp(1, 0.4, offK), dashed: !!(o.dashOff && !onR && offK > 0.5) });
    });
    if (W) tok.at(W.x, W.y, clamp((f - T.arr[0] + 8) / 6)); else tok.hide();
    if (o.cap) { const on = W && W.node >= 0; o.cap(f, on ? route[W.node] : -1, on ? T.arr[W.node] : 0); }
    return { W, cur };
  }

  // 1 · Token Walk (across): the component as it ships, a token walks the route.
  V.walk = {
    name: 'Token Walk', min: 3, max: 10, limits: LIM, dir: 'across',
    note: 'Token Walk: the flowchart builds left to right, layer by layer, then a glowing token walks the route. Each node lights as the token reaches it, the links it has used stay lit, and the branches it skipped step back.',
    duration: (n, P, items, data) => { const M = model(items, data, flowOf(data, 'ltr')); return timesOf(M, P, items, routeOf(M, data)).end; },
    build(stage, data, o) {
      const head = U.head(stage, data), items = data.items, M = model(items, data, flowOf(data, 'ltr')), route = routeOf(M, data), T = timesOf(M, o.P, items, route);
      const svg = svgLayer(stage), EH = edges(stage, svg, M), NH = nodes(stage, M), tok = token(svg), cap = caption(stage, M);
      return (f) => { head(f); walkLook(f, M, route, T, NH, EH, tok, { cap }); };
    },
  };

  // 2 · Decision Weigh (down): at every decision the diamond rocks between its branches, then tips to the answer.
  V.weigh = {
    name: 'Decision Weigh', min: 3, max: 8, limits: LIM, dir: 'down',
    note: 'Decision Weigh: a top-down chart. The token runs down the route; at each decision it stops and the diamond rocks toward one branch, then the other (both branches flicker), before it tips to the answer. The chosen branch lights; the other fades to a dashed line.',
    duration: (n, P, items, data) => { const M = model(items, data, flowOf(data, 'ttb')); return timesOf(M, P, items, routeOf(M, data), { decisionExtra: 40 }).end; },
    build(stage, data, o) {
      const head = U.head(stage, data), items = data.items, M = model(items, data, flowOf(data, 'ttb')), route = routeOf(M, data), T = timesOf(M, o.P, items, route, { decisionExtra: 40 });
      const svg = svgLayer(stage), EH = edges(stage, svg, M), NH = nodes(stage, M), tok = token(svg), cap = caption(stage, M);
      const weighs = [];   // { node, at, dir(+1 toward chosen), chosen edge, others }
      route.forEach((id, j) => {
        const nd = M.N[id]; if (!nd.branch || j === route.length - 1) return;
        const ch = M.edge(id, route[j + 1]), side = Math.sign((M.N[ch.to].x - nd.x) || 1);
        weighs.push({ id, at: T.arr[j] + 4, side, ch, others: M.E.filter((e) => e.from === id && e !== ch) });
      });
      const rot = (i, f) => {
        let r = 0;
        weighs.forEach((w) => {
          if (w.id !== i || f < w.at) return;
          const t = f - w.at;
          if (t < 34) r += 9 * Math.sin(t * 0.37) * Math.exp(-t / 60) * (t < 8 ? t / 8 : 1);
          else r += w.side * 6 * (1 - spring(f, w.at + 34, 'bouncy')) + w.side * 6 * Math.exp(-(t - 34) / 6) * Math.sin(Math.min(t - 34, 30) * 0.5);
        });
        return r;
      };
      return (f) => {
        head(f);
        walkLook(f, M, route, T, NH, EH, tok, { rot, dashOff: true, cap });
        weighs.forEach((w) => {
          if (f < w.at || f > w.at + 40) return;
          const fl = 0.5 + 0.5 * Math.sin((f - w.at) * 0.6);
          [w.ch, ...w.others].forEach((e) => { const h = EH[e.id]; h.lit.setAttribute('opacity', (0.35 * fl).toFixed(3)); h.lit.setAttribute('stroke-dashoffset', 0); });
        });
      };
    },
  };

  // 3 · Blueprint Draft: the chart is drafted node by node on a grid, like a technical drawing, then inked; the grid lifts away.
  V.draft = {
    name: 'Blueprint Draft', min: 3, max: 10, limits: LIM, dir: 'across',
    note: 'Blueprint Draft: a drafting grid fades in and the chart is drawn one node at a time in your narration order. Construction lines mark where the node goes, a pen traces its exact shape, then the node inks in with its colour and the text writes in; the pencil outline lifts once the ink is down. Links are drawn from nodes already on the page. At the end the grid lifts away.',
    duration: (n, P, items, data) => draftTimes(model(items, data, flowOf(data, 'ltr')), P, items).end,
    build(stage, data, o) {
      const head = U.head(stage, data), items = data.items, M = model(items, data, flowOf(data, 'ltr')), T = draftTimes(M, o.P, items);
      const grid = el('div', 'fc-grid'); stage.prepend(grid);
      const svg = svgLayer(stage), guides = svgEl('g'); svg.append(guides);
      const EH = edges(stage, svg, M);
      const outlines = M.N.map((nd) => {
        const p = svgEl('path', { d: nd.def.d(nd.w, nd.h), transform: `translate(${f2(nd.x - nd.w / 2)} ${f2(nd.y - nd.h / 2)})`, fill: 'color-mix(in srgb, var(--primary) 4%, transparent)', stroke: 'var(--primary)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-dasharray': '1', 'stroke-dashoffset': 1, pathLength: 1, opacity: 0 });
        svg.append(p);
        // construction lines: a horizontal and vertical hairline through the node, a little longer than the box
        const g = svgEl('g', { opacity: 0 });
        g.append(svgEl('line', { x1: f2(nd.x - nd.w / 2 - 36), y1: f2(nd.y), x2: f2(nd.x + nd.w / 2 + 36), y2: f2(nd.y), stroke: 'var(--primary)', 'stroke-width': 1, 'stroke-dasharray': '4 6' }));
        g.append(svgEl('line', { x1: f2(nd.x), y1: f2(nd.y - nd.h / 2 - 30), x2: f2(nd.x), y2: f2(nd.y + nd.h / 2 + 30), stroke: 'var(--primary)', 'stroke-width': 1, 'stroke-dasharray': '4 6' }));
        guides.append(g);
        return { p, g };
      });
      const NH = nodes(stage, M);
      const cap = caption(stage, M);
      const nib = svgEl('g', { opacity: 0 });
      nib.append(svgEl('circle', { r: 11, fill: 'color-mix(in srgb, var(--primary) 18%, transparent)' }), svgEl('circle', { r: 5, fill: 'var(--primary)' }));
      svg.append(nib);
      return (f) => {
        head(f);
        grid.style.opacity = (spring(f, 0, 'smooth') * (1 - spring(f, T.inkAt, 'smooth'))).toFixed(3);
        let pen = null;
        NH.forEach((h, i) => {
          const s = T.start[i], O = outlines[i], tr = ease(f, s + 4, T.trace - 4);
          const guide = spring(f, s, 'smooth') * (1 - spring(f, s + T.trace + 10, 'smooth'));
          O.g.setAttribute('opacity', (0.55 * guide).toFixed(3));
          O.p.setAttribute('stroke-dashoffset', (1 - tr).toFixed(4));
          const ink = spring(f, s + T.trace - 2, 'smooth');
          O.p.setAttribute('opacity', f >= s ? (1 - spring(f, s + T.trace + 8, 'smooth')).toFixed(3) : 0);
          if (tr > 0 && tr < 1) { const len = O.p.getTotalLength(), q = O.p.getPointAtLength(len * tr), nd = M.N[i]; pen = [q.x + nd.x - nd.w / 2, q.y + nd.y - nd.h / 2]; }
          const cur = f >= s && f < (i + 1 < NH.length ? T.start[i + 1] : T.inkAt);
          h.set({ enter: 1, act: 0, lit: 0, dimK: 0 });
          h.e.style.opacity = ink.toFixed(3); h.e.style.visibility = ink > 0.004 ? 'visible' : 'hidden';
          h.e.style.transform = `scale(${(0.97 + 0.03 * ink).toFixed(4)})`;
          // the node being drafted keeps a soft glow (no solid fill, so its text stays readable)
          const glow = cur ? ink : 0;
          h.e.style.filter = glow > 0.02 ? `drop-shadow(0 8px 22px color-mix(in srgb, var(--t) ${Math.round(40 * glow)}%, transparent))` : 'none';
          const w = ease(f, s + T.trace + 2, 16); h.inn.style.clipPath = `inset(-20% ${f2((1 - w) * 100)}% -20% -20%)`;
        });
        EH.forEach((h, i) => {
          const at = T.edgeAt[i], d = ease(f, at, 16);
          h.set({ draw: d, glow: 0, o: 1 });
          if (d > 0 && d < 1) { const q = pointAlong(h.e.pts, d); pen = [q[0], q[1]]; }
        });
        let dn = -1; T.start.forEach((s0, i) => { if (f >= s0) dn = i; });
        if (f >= T.inkAt) dn = -1;
        cap(f, dn, dn >= 0 ? T.start[dn] + T.trace : 0);
        if (pen) { nib.setAttribute('transform', `translate(${f2(pen[0])} ${f2(pen[1])})`); nib.setAttribute('opacity', 1); } else nib.setAttribute('opacity', 0);
      };
    },
  };
  function draftTimes(M, P, items) {
    const trace = 24, start = [], edgeAt = M.E.map(() => 0);
    let t = 14;
    items.forEach((it, i) => {
      start.push(t);
      const secs = parseFloat(it.secs);
      let dw = secs > 0 ? Math.round(secs * FPS) : Math.round(clamp(words(it.title) / 3.2, 1.2, 3.5) * FPS * P.hold) + trace;
      // links into this node from nodes already drawn, and from it to nodes already drawn, ink after it lands
      let k = 0;
      M.E.forEach((e, j) => { if ((e.to === i && e.from < i) || (e.from === i && e.to < i)) { edgeAt[j] = t + trace + 6 + k * 8; k++; } });
      t += Math.max(dw, trace + 18 + k * 8);
    });
    const inkAt = t;
    return { trace, start, edgeAt, inkAt, end: inkAt + Math.round(Math.max(1.8, 2.4 * P.hold) * FPS) };
  }

  // 4 · All Outcomes: the token splits at every decision, so every route runs at once to its outcome.
  V.outcomes = {
    name: 'All Outcomes', min: 3, max: 10, limits: LIM, dir: 'across',
    note: 'All Outcomes: one token leaves the start; at every decision it stretches and splits into one token per branch, so every route runs at the same time. Each end node is stamped as its token arrives (green for yes routes, red for no routes), then all outcomes glow together.',
    duration: (n, P, items, data) => outcomeTimes(model(items, data, flowOf(data, 'ltr')), P, items).end,
    build(stage, data, o) {
      const head = U.head(stage, data), items = data.items, M = model(items, data, flowOf(data, 'ltr')), T = outcomeTimes(M, o.P, items);
      const svg = svgLayer(stage), EH = edges(stage, svg, M), NH = nodes(stage, M);
      const toks = T.hops.map((hp) => { const tk = token(svg, hp.color); return tk; });
      const terminal = (nd) => nd.kind === 'end' || (nd.out.length && M.E.filter((e) => e.from === nd.i).every((e) => e.back));
      const stamps = M.N.filter((nd) => terminal(nd) && T.reach[nd.i] != null).map((nd) => {
        const b = el('div', 'fc-badge', `${U.icon(T.tone[nd.i] === 'var(--negative)' ? 'shield' : 'check', 18, 2.6)} ${nd.kind === 'end' ? 'Outcome' : 'Loops back'}`);
        b.style.setProperty('--t', T.tone[nd.i]); b.style.left = f2(nd.x) + 'px'; b.style.top = f2(nd.y - nd.h / 2 - 26) + 'px'; b.style.opacity = 0; stage.append(b);
        return { b, nd };
      });
      return (f) => {
        head(f); buildAll(f, M, T, NH, EH);
        const all = spring(f, T.allAt, 'smooth');
        NH.forEach((h) => {
          const at = T.reach[h.nd.i], here = at != null && f >= at;
          const act = here ? (terminal(h.nd) ? Math.max(spring(f, at, 'snappy') * (1 - spring(f, at + 30, 'smooth')), all) : spring(f, at, 'snappy') * (1 - spring(f, at + 18, 'smooth'))) : 0;
          h.set({ enter: h._enter, act, lit: here ? 1 : 0, dimK: at == null ? 0.7 * spring(f, T.go, 'smooth') : 0 });
        });
        EH.forEach((h, i) => { const hp = T.hops.find((x) => x.e === i); h.set({ draw: h._draw, glow: hp ? ease(f, hp.at, hp.dur) : 0, o: hp ? 1 : lerp(1, 0.35, spring(f, T.go, 'smooth')) }); });
        T.hops.forEach((hp, k) => {
          if (f < hp.at || f > hp.at + hp.dur + 2) { toks[k].hide(); return; }
          const k1 = ease(f, hp.at, hp.dur), [x, y] = pointAlong(M.E[hp.e].pts, k1);
          toks[k].at(x, y, 1);
        });
        stamps.forEach((s) => { const p = spring(f, T.reach[s.nd.i] + 4, 'bouncy'); s.b.style.opacity = clamp(p * 1.5).toFixed(3); s.b.style.transform = `translate(-50%,-100%) scale(${(0.5 + 0.5 * p).toFixed(4)})`; });
      };
    },
  };
  function outcomeTimes(M, P, items) {
    const B = timesOf(M, P, items, [0]);
    const go = B.built + 10, reach = new Array(M.N.length).fill(null), tone = new Array(M.N.length).fill('var(--positive)'), hops = [];
    reach[0] = go;
    const q = [0], dur = 26;
    while (q.length) {
      const u = q.shift(), at = reach[u] + (M.N[u].branch ? 16 : 6);
      M.E.forEach((e) => {
        if (e.from !== u || e.back || reach[e.to] != null) return;
        reach[e.to] = at + dur; tone[e.to] = e.label ? (toneOfLabel(e.label) === 'var(--negative)' ? 'var(--negative)' : tone[u]) : tone[u];
        hops.push({ e: e.id, at, dur, color: tone[e.to] === 'var(--negative)' ? 'var(--negative)' : 'var(--primary)' }); q.push(e.to);
      });
    }
    const last = Math.max(...reach.filter((v) => v != null));
    const allAt = last + 30;
    return Object.assign({}, B, { go, reach, tone, hops, allAt, end: allAt + Math.round(Math.max(2, 2.6 * P.hold) * FPS) });
  }

  // 5 · Switch Points: run one scenario, flip the switch at a decision, run the other; both outcomes stay.
  V.switch = {
    name: 'Switch Points', min: 3, max: 10, limits: LIM, dir: 'across',
    note: 'Switch Points: a what-if. The token runs scenario A down the first branch to its end. Then, at the first decision on that route, a switch lever flips like railway points, route A fades to a dashed ghost, and a second token runs scenario B down the other branch. Both outcomes are tagged A and B.',
    duration: (n, P, items, data) => switchTimes(model(items, data, flowOf(data, 'ltr')), P, items, data).end,
    build(stage, data, o) {
      const head = U.head(stage, data), items = data.items, M = model(items, data, flowOf(data, 'ltr')), S = switchTimes(M, o.P, items, data);
      const svg = svgLayer(stage), EH = edges(stage, svg, M), NH = nodes(stage, M), tA = token(svg, 'var(--primary)'), tB = token(svg, 'var(--secondary)'), cap = caption(stage, M);
      const lever = S.dec != null ? (() => {
        const nd = M.N[S.dec], top = svgLayer(stage), g = svgEl('g'); top.append(g);
        const cands = [[nd.x + nd.w / 2, nd.y, 1, 0], [nd.x - nd.w / 2, nd.y, -1, 0], [nd.x, nd.y - nd.h / 2, 0, -1], [nd.x, nd.y + nd.h / 2, 0, 1]];
        const used = M.E.filter((e) => e.from === S.dec || e.to === S.dec).map((e) => (e.from === S.dec ? e.pts[0] : e.pts[e.pts.length - 1]));
        const best = cands.map((c) => ({ c, d: Math.min(...used.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1]))) })).sort((x, y) => y.d - x.d)[0].c;
        const px = best[0] + best[2] * 40, py = best[1] + best[3] * 40;
        // railway points lever: a base plate, an arm on a pivot, a knob at the tip
        g.append(svgEl('rect', { x: px - 22, y: py - 9, width: 44, height: 18, rx: 6, fill: 'color-mix(in srgb, var(--secondary) 18%, var(--surface))', stroke: 'var(--secondary)', 'stroke-width': 2.5 }));
        const arm = svgEl('line', { x1: px, y1: py, x2: px, y2: py - 46, stroke: 'var(--secondary)', 'stroke-width': 7, 'stroke-linecap': 'round' });
        const knob = svgEl('circle', { r: 10, fill: 'var(--secondary)' });
        g.append(arm, knob, svgEl('circle', { cx: px, cy: py, r: 6, fill: 'var(--surface)', stroke: 'var(--secondary)', 'stroke-width': 3 }));
        arm._knob = knob;
        const aOf = (e) => { const q = M.E[e].pts[0]; return Math.atan2(q[1] - nd.y, q[0] - nd.x); };
        return { g, arm, nd: { x: px, y: py }, a0: aOf(S.eA), a1: aOf(S.eB) };
      })() : null;
      const tag = (txt, id, color) => { const nd = M.N[id], b = el('div', 'fc-badge', txt); b.style.setProperty('--t', color); b.style.left = f2(nd.x) + 'px'; b.style.top = f2(nd.y - nd.h / 2 - 26) + 'px'; b.style.opacity = 0; stage.append(b); return b; };
      const tagA = tag('Scenario A', S.A[S.A.length - 1], 'var(--primary)'), tagB = S.B ? tag('Scenario B', S.B[S.B.length - 1], 'var(--secondary)') : null;
      return (f) => {
        head(f);
        const ghost = S.B ? spring(f, S.flipAt, 'smooth') : 0;
        const r = walkLook(f, M, S.A, S.TA, NH, EH, tA, { cap });
        if (S.B && f >= S.flipAt) {
          // route A becomes a ghost; route B lights behind token B
          const W = walker(M, S.B, S.TB)(f), onB = new Set(S.B);
          S.A.forEach((id, j) => { if (j) { const h = EH[M.edge(S.A[j - 1], id).id]; const inB = S.B.some((b, k) => k && S.B[k - 1] === h.e.from && b === h.e.to); if (!inB) { h.lit.setAttribute('opacity', (1 - 0.75 * ghost).toFixed(3)); h.lit.setAttribute('stroke-dasharray', ghost > 0.5 ? '0.012 0.012' : '1'); } } });
          S.B.forEach((id, j) => { if (!j) return; const h = EH[M.edge(S.B[j - 1], id).id]; const done = f >= S.TB.arr[j], mov = W && W.hop === j - 1 && W.node < 0 ? W.k : 0; if (done || mov) h.set({ draw: 1, glow: done ? 1 : mov, o: 1, litColor: 'var(--secondary)' }); });
          NH.forEach((h) => { const i = h.nd.i; if (!onB.has(i)) return; const k = S.B.indexOf(i); const here = f >= S.TB.arr[k]; const isCur = W && W.node === k; h.set({ enter: 1, act: isCur ? spring(f, S.TB.arr[k], 'snappy') : 0, lit: here ? 1 : 0, dimK: 0 }); });
          if (W && f >= S.TB.arr[S.TB.arr.findIndex((v) => v >= 0)]) tB.at(W.x, W.y, 1); else tB.hide();
          const capOn = W && W.node >= 0 && S.TB.arr[W.node] >= 0; cap(f, capOn ? S.B[W.node] : -1, capOn ? S.TB.arr[W.node] : 0);
        } else tB.hide();
        if (lever) {
          const p = spring(f, S.flipAt - 18, 'snappy'), a = lerp(lever.a0, lever.a1, S.B ? spring(f, S.flipAt - 6, 'bouncy') : 0);
          lever.g.setAttribute('opacity', clamp(p).toFixed(3));
          const tx = lever.nd.x + Math.cos(a) * 46, ty = lever.nd.y + Math.sin(a) * 46;
          lever.arm.setAttribute('x2', f2(tx)); lever.arm.setAttribute('y2', f2(ty)); lever.arm._knob.setAttribute('cx', f2(tx)); lever.arm._knob.setAttribute('cy', f2(ty));
        }
        const pa = spring(f, S.TA.walkEnd - 6, 'bouncy'); tagA.style.opacity = clamp(pa * 1.5).toFixed(3); tagA.style.transform = `translate(-50%,-100%) scale(${(0.5 + 0.5 * pa).toFixed(4)})`;
        if (tagB) { const pb = spring(f, S.TB.walkEnd - 6, 'bouncy'); tagB.style.opacity = clamp(pb * 1.5).toFixed(3); tagB.style.transform = `translate(-50%,-100%) scale(${(0.5 + 0.5 * pb).toFixed(4)})`; }
        void r;
      };
    },
  };
  function switchTimes(M, P, items, data) {
    const A = routeOf(M, data), TA = timesOf(M, P, items, A);
    const j = A.findIndex((id, k) => k < A.length - 1 && M.N[id].branch);
    if (j < 0) return { A, TA, B: null, dec: null, flipAt: TA.end, end: TA.end };
    const dec = A[j], eA = M.edge(dec, A[j + 1]).id, alt = M.N[dec].out.find((x) => x.to !== A[j + 1]);
    const B = A.slice(0, j + 1); let u = alt.to; const seen = new Set(B);
    while (u != null && !seen.has(u)) { B.push(u); seen.add(u); const nx = M.N[u].out.find((x) => !seen.has(x.to)); u = nx ? nx.to : null; }
    const flipAt = TA.walkEnd + 24;
    const TB = timesOf(M, P, items, B.slice(j)); const shift = flipAt + 14 - TB.arr[0];
    ['arr'].forEach((k) => { TB[k] = TB[k].map((v) => v + shift); }); TB.walkEnd += shift;
    TB.arr = [...Array(j).fill(-1), ...TB.arr]; TB.trav = [...Array(j).fill(1), ...TB.trav]; TB.dwell = [...Array(j).fill(0), ...TB.dwell];
    return { A, TA, B, TB, dec, eA, eB: M.edge(dec, alt.to).id, flipAt, end: TB.walkEnd + Math.round(Math.max(1.8, 2.4 * P.hold) * FPS) };
  }

  // 6 · Loop & Retry: the token takes the loop, a counter stamps each attempt, then it leaves by the exit branch.
  V.loop = {
    name: 'Loop & Retry', min: 3, max: 10, limits: LIM, dir: 'across',
    note: 'Loop & Retry: for logic that repeats until a test passes. The token takes the loop the first time (round the outside link and back), an attempt counter stamps 1, 2… on the node it returns to, and the loop link keeps a glowing trail for each lap. Then the test passes and the token leaves by the exit branch.',
    duration: (n, P, items, data) => { const M = model(items, data, flowOf(data, 'ltr')); return timesOf(M, P, items, routeOf(M, data, 'loop')).end; },
    build(stage, data, o) {
      const head = U.head(stage, data), items = data.items, M = model(items, data, flowOf(data, 'ltr')), route = routeOf(M, data, 'loop'), T = timesOf(M, o.P, items, route);
      const svg = svgLayer(stage), EH = edges(stage, svg, M), NH = nodes(stage, M), tok = token(svg), cap = caption(stage, M);
      // the node the loop returns to, and each time the token arrives there
      const backHops = route.map((id, j) => (j && M.edge(route[j - 1], id).back ? j : -1)).filter((j) => j > 0);
      const reNode = backHops.length ? route[backHops[0]] : null;
      const visits = reNode == null ? [] : route.map((id, j) => (id === reNode ? T.arr[j] : -1)).filter((v) => v >= 0);
      let badge = null;
      if (reNode != null) { const nd = M.N[reNode]; badge = el('div', 'fc-badge', `${U.icon('clock', 18, 2.6)} <span>Attempt 1</span>`); badge.style.setProperty('--t', 'var(--secondary)'); badge.style.left = f2(nd.x) + 'px'; badge.style.top = f2(nd.y - nd.h / 2 - 26) + 'px'; badge.style.opacity = 0; stage.append(badge); }
      const laps = backHops.map((j) => { const e = M.edge(route[j - 1], route[j]); const p = svgEl('path', { d: roundD(e.pts), fill: 'none', stroke: 'var(--secondary)', 'stroke-width': 14, 'stroke-linecap': 'round', opacity: 0 }); p.style.filter = 'blur(6px)'; svg.prepend(p); return { p, at: T.arr[j] }; });
      return (f) => {
        head(f);
        walkLook(f, M, route, T, NH, EH, tok, { cap });
        laps.forEach((l) => l.p.setAttribute('opacity', (0.35 * spring(f, l.at, 'smooth')).toFixed(3)));
        if (badge) {
          let k = 0; visits.forEach((v) => { if (f >= v) k++; });
          const last = visits[Math.max(0, k - 1)] || 0, p = spring(f, last, 'bouncy');
          badge.querySelector('span').textContent = `Attempt ${Math.max(1, k)}`;
          badge.style.opacity = k ? clamp(p * 1.5).toFixed(3) : 0;
          badge.style.transform = `translate(-50%,-100%) scale(${(0.6 + 0.4 * p).toFixed(4)})`;
        }
      };
    },
  };

  // ── Guide text per variant ──
  const META = {
    walk: ['The default flowchart: logic with a decision, walked along the route that actually happens.', 'Checkout: Order placed → Check payment → Paid? yes → Pack → Ship.', 'No decisions at all (use Process Steps); more than 8 nodes or 5 layers.', 'One sentence per node on the route, in order; the token waits on each node while you say it.'],
    weigh: ['A rule or eligibility check where the decision is the point of the story.', 'Loan check: Income over limit? → Credit score OK? → Approve.', 'Wide charts: this one runs top to bottom, so keep it to 4 layers and 7 nodes.', 'At each decision, say the question while the diamond rocks, then the answer as it tips.'],
    draft: ['Designing logic from scratch: "let\'s map out how this should work".', 'Planning a support triage flow with the team; drafting an algorithm.', 'Walking a route that already exists (use Token Walk).', 'Introduce the nodes in item order; each is drawn as you name it, links ink as both ends exist.'],
    outcomes: ['Showing every possible result of the logic at once.', 'What can happen to a parcel: Delivered, Returned, Lost.', 'Charts with loops (loop links are not followed) or one single route.', 'Say "every case runs at once" as the token splits; then name each outcome as it is stamped.'],
    switch: ['A what-if: the same logic with two answers at one decision.', 'Scenario A: payment succeeds. Scenario B: payment fails → retry email.', 'Charts without a decision on the route.', 'Tell scenario A first; at the switch, say "but what if…" and tell B.'],
    loop: ['Logic that repeats until a check passes: retries, validation, while-loops.', 'Ask for password → Valid? no → Show hint → back to Ask; yes → Sign in.', 'Charts with no loop link (it then plays like Token Walk).', 'Narrate the first attempt failing, the loop back, then the pass and exit.'],
  };
  Object.entries(META).forEach(([id, [use, example, avoid, narration]]) => Object.assign(V[id], { use, example, avoid, narration }));

  const TESTS = {
    max: { kicker: 'K'.repeat(24), heading: 'Heading at its forty-eight character limit ok ok', items: [
      { title: 'A start node at the limit xx', detail: '2' },
      { title: 'A process step at the limit', detail: '3', icon: 'search' },
      { title: 'A decision at the limit ok?', detail: 'yesyesyesy:4 nonononono:5' },
      { title: 'A process on the yes branch', detail: '6', icon: 'check' },
      { title: 'A process on the no branch x', detail: '7', icon: 'mail' },
      { title: 'Second decision at limit ok?', detail: 'yes:8 no:2' },
      { title: 'An end node at the limit xxx', detail: '' },
      { title: 'Another end at the limit xxx', detail: '' },
    ] },
    min: { kicker: '', heading: '', items: [{ title: 'Start', detail: '2' }, { title: 'OK?', detail: 'yes:3 no:3' }, { title: 'End', detail: '' }] },
    unbroken: { kicker: 'Test', heading: 'Unbroken words', items: [{ title: 'WWWWWWWWWWWWWWWWWWWWWWWWWWWW', detail: '2' }, { title: 'https://example.com/a/b/c/d', detail: 'yes:3 no:4' }, { title: 'Use <b> & "quotes"', detail: '' }, { title: 'End', detail: '' }] },
    'empty-optional': { kicker: 'Plain', heading: 'No icons, no labels', items: [{ title: 'Begin', detail: '2' }, { title: 'Work', detail: '3' }, { title: 'Done?', detail: '4 2' }, { title: 'Finish', detail: '' }] },
    narration: { kicker: 'Support', heading: 'How a ticket gets resolved', items: [
      { title: 'Ticket arrives', detail: '2' },
      { title: 'Auto-tag topic', detail: '3', icon: 'search' },
      { title: 'Known issue?', detail: 'yes:4 no:5' },
      { title: 'Send help article', detail: '6', icon: 'mail' },
      { title: 'Assign an agent', detail: '6', icon: 'user' },
      { title: 'Resolved', detail: '' },
    ] },
  };

  // a system explanation that mixes technical shapes (also the example for the LLM contract in the README)
  TESTS['tech-shapes'] = { kicker: 'Architecture', heading: 'How an upload becomes a thumbnail', items: [
    { title: 'User picks a photo', detail: '2', kind: 'mobile', note: 'The app sends the photo over HTTPS.' },
    { title: 'API gateway', detail: '3', kind: 'api', note: 'The gateway checks who is calling.' },
    { title: 'Signed in?', detail: 'yes:4 no:9', kind: 'auth', note: 'Only signed-in users can upload.' },
    { title: 'Save original', detail: '5', kind: 'storage', note: 'The file lands in the storage bucket.' },
    { title: 'Upload event', detail: '6', kind: 'event', note: 'Storage fires an event for every new file.' },
    { title: 'Job queue', detail: '7', kind: 'queue', note: 'The event waits in a queue so nothing is lost.' },
    { title: 'Resize function', detail: '8', kind: 'function', note: 'A function makes three thumbnail sizes.' },
    { title: 'Thumbnail ready', detail: '', kind: 'notify', note: 'The user gets a push when it is done.' },
    { title: 'Ask to sign in', detail: '1', kind: 'io', note: 'Sign in, then try again.' },
  ] };

  const SET = {
    title: 'Flowchart', item: 'Node', newItem: { title: 'New step', detail: '', icon: '' }, ph: ['Node text', 'Goes to: 3  ·  yes:3 no:5  ·  empty = end'],
    storageKey: 'flowchart-motion-data-v2', timed: true, back: 'index.html',
    purpose: 'Show logic that branches: a decision decides what happens next, and the viewer follows the route that is taken.',
    narration: 'One item per node; the first node is the start. "Goes to" holds the next node number; a decision lists one word per branch (yes:3 no:5); empty = an end; a link back to an earlier node makes a loop. Pick a node type (database, API, queue…) or leave it automatic. Position (optional) pins a node to a step and lane, e.g. 3,-1. The explanation shows under the chart while the token is on that node.',
    limits: { title: 28, detail: 24, kicker: 24, heading: 48 },
    fields: [{ key: 'path', label: 'Route the token walks (optional node numbers)', max: 40, ph: 'e.g. 1,2,3,5,6' }],
    fieldsTitle: 'Route',
    // per-node extras: shape / role, manual position, and the explanation the caption shows
    itemFields: [
      { key: 'kind', label: 'Node type', choices: [] },   // filled from the shape library when the page mounts
      { key: 'place', ph: 'Position (optional): step,lane  e.g. 3,-1', max: 8 },
      { key: 'note', ph: 'Explanation while the token is here (optional)', max: 90 },
    ],
    // where the flow starts: each variant has a default; any of the four directions can be chosen
    options: [{ key: 'flow', label: 'Flow starts from', choices: [['auto', 'Variant default'], ['ltr', 'Left (runs right)'], ['rtl', 'Right (runs left)'], ['ttb', 'Top (runs down)'], ['btt', 'Bottom (runs up)']] }],
    optionsTitle: 'Direction',
    tests: TESTS,
    variants: [
      { id: 'walk', file: 'v1-token-walk.html', name: 'Token Walk' },
      { id: 'weigh', file: 'v2-decision-weigh.html', name: 'Decision Weigh' },
      { id: 'draft', file: 'v3-blueprint-draft.html', name: 'Blueprint Draft' },
      { id: 'outcomes', file: 'v4-all-outcomes.html', name: 'All Outcomes' },
      { id: 'switch', file: 'v5-switch-points.html', name: 'Switch Points' },
      { id: 'loop', file: 'v6-loop-retry.html', name: 'Loop & Retry' },
      { id: 'walk-ttb', file: 'v1-token-walk-from-top.html', name: 'From top' },
      { id: 'walk-btt', file: 'v1-token-walk-from-bottom.html', name: 'From bottom' },
      { id: 'walk-rtl', file: 'v1-token-walk-from-right.html', name: 'From right' },
    ],
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward', flow: 'auto',
      kicker: 'System flow', heading: 'What happens when you open the app', path: '',
      items: [
        { title: 'User opens the app', detail: '2', kind: 'user', note: 'The phone sends a request with the saved session token.' },
        { title: 'API gateway', detail: '3', kind: 'api', note: 'Every call passes the gateway first.' },
        { title: 'Token valid?', detail: 'yes:4 no:7', note: 'The gateway checks the token is real and not expired.' },
        { title: 'Load profile', detail: '5', kind: 'database', note: 'Profile and settings are read from the user database.' },
        { title: 'Log the visit', detail: '6', kind: 'queue', note: 'An event goes on the queue for analytics, without slowing the user down.' },
        { title: 'Show dashboard', detail: '', note: 'The user lands on their own dashboard.' },
        { title: 'Show sign-in screen', detail: '1', kind: 'io', note: 'The user signs in again, and the request starts over.' },
      ],
    },
  };
  const FLOW_NAME = { ltr: 'from left', rtl: 'from right', ttb: 'from top', btt: 'from bottom' };
  /** mount(id) uses the editor's flow option; mount(id, 'ttb') pins a direction for that page (the direction showcase pages). */
  const kindChoices = () => [['', 'Type: automatic']].concat(Object.values(KINDS).map((d) => [d.key, `${d.group === 'tech' ? 'Tech' : d.group === 'basic' ? 'Basic' : 'Custom'} · ${d.label || (d.key === 'process' ? 'Process' : d.key === 'decision' ? 'Decision' : d.key)}`]));
  const mount = (id, flow) => {
    SET.itemFields[0].choices = kindChoices();
    const v = V[id];
    if (!flow) return SM.mount(Object.assign({ id, set: SET }, v));
    const pin = (data) => Object.assign({}, data, { flow });
    return SM.mount(Object.assign({ set: SET }, v, {
      id: id + '-' + flow, name: `${v.name} · ${FLOW_NAME[flow]}`,
      duration: (n, P, items, data) => v.duration(n, P, items, pin(data)),
      build: (stage, data, o) => v.build(stage, pin(data), o),
    }));
  };
  /** Build one node for display outside a chart (the shapes page). */
  const shapeNode = (kind, title, w = 260) => {
    const def = KINDS[kind], nd = { kind, def, tone: def.tone, w, h: 0, fs: 20, it: { title }, tag: def.noTag ? '' : def.label, icon: def.vertex || def.square ? '' : def.icon || '' };
    const tx = def.text || {}, base = def.vertex ? 140 : def.pill ? 80 : 96;
    nd.h = Math.round(tx.th ? Math.max(base, (2 * 24) / tx.th + 8) : base + (tx.t || 0) + (tx.b || 0));
    if (def.square) { nd.w = nd.h = 110; }
    return nodeEl(nd);
  };
  window.FlowFX = { variants: V, set: SET, mount, shapeNode, shapes: KINDS };
})();
