/* Stats explainer: one number and what it means, for LLM-narrated explainer videos.
 * Built on the look of src/components/data/StatCounter.tsx, DeltaBadge.tsx and numbers.tsx (StableNumber, 42-frame count).
 * Brief: ../stats-motion/STATS-USE-CASES.md (roles, data shapes, domains, hooks, enter → build → land/hold → exit).
 *
 * Every variant has four phases: Enter (frame comes in) → Build (value forms, in sync with the narration) →
 * Land + hold (context chip, source, explain layer up to 15 s) → Exit (fade, shrink to a corner chip, or hold).
 * Tone (calm / confident / dramatic / technical / energetic) sets easing and overshoot for the whole scene;
 * calm never bounces (health, money advice). Pure function of the frame (seek-safe).
 */
(function () {
  'use strict';
  const SM = window.StepsMotion, U = SM.U, K = window.StepsFX.kit, XP = window.Explain;
  const { clamp, lerp, esc, el } = U;
  const FPS = 30, T0 = 6, B0 = 14, COUNT = 42, EXIT = 16;

  // ── motion ──
  const springZ = (t, w, z) => {
    if (t <= 0) return 0;
    if (z >= 1) return 1 - (1 + w * t) * Math.exp(-w * t);
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
  };
  const lin = (f, a, d) => clamp((f - a) / Math.max(1, d));
  const outCubic = (k) => 1 - Math.pow(1 - k, 3), outQuint = (k) => 1 - Math.pow(1 - k, 5);
  const inOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const smooth = (k) => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); };
  const TONES = {
    calm: { k: 1.15, w: 7, z: 1, ease: outQuint, enter: (p) => ({ o: p, t: `translateY(${((1 - p) * 24).toFixed(1)}px)` }) },
    confident: { k: 1, w: 10, z: 0.78, ease: outCubic, enter: (p) => ({ o: Math.min(1, p * 1.6), t: `scale(${(0.92 + 0.08 * p).toFixed(4)})` }) },
    dramatic: { k: 1.35, w: 4.5, z: 1, ease: inOutCubic, enter: (p) => ({ o: p, t: `scale(${(1.06 - 0.06 * p).toFixed(4)})` }) },
    technical: { k: 1, w: 14, z: 1, ease: (k) => 1 - Math.pow(1 - k, 2), step: true, rule: true, enter: (p) => ({ o: p > 0.05 ? 1 : 0, t: 'none' }) },
    energetic: { k: 0.75, w: 13, z: 0.6, ease: outCubic, enter: (p) => ({ o: Math.min(1, p * 2), t: `scale(${(0.85 + 0.15 * p).toFixed(4)})` }) },
  };
  const toneOf = (d) => TONES[d.tone] || TONES.confident;
  const sp = (T, fr) => springZ(fr / FPS, T.w, T.z);
  const countLen = (T) => Math.round(COUNT * T.k);
  const prog = (T, f, at, len = countLen(T)) => { let k = lin(f, at, len); if (T.step) k = Math.floor((k * len) / 2) / (len / 2); return T.ease(k); };
  const show = (e, p, shift = 18) => { if (!e) return; e.style.opacity = clamp(p).toFixed(3); e.style.transform = `translateY(${((1 - clamp(p)) * shift).toFixed(1)}px)`; };
  const accentOf = (d) => `var(--${['primary', 'secondary', 'positive', 'negative', 'text'].includes(d.accent) ? d.accent : 'primary'})`;

  // ── numbers (numbers.tsx rules: real minus, fixed decimals, grouping only when the writer used it) ──
  const NUM = /^(.*?)([-−]?)(\d[\d,]*(?:\.\d+)?)(.*)$/;
  function parse(s) {
    s = String(s ?? '').trim(); const m = s.match(NUM);
    if (!m) return { ok: false, raw: s };
    const d = m[3], val = Number(d.replace(/,/g, ''));
    const grp = d.includes(',') ? (/\d,\d\d,\d{3}/.test(d) || m[1].includes('₹') ? 'in' : 'us') : 'none';
    return { ok: Number.isFinite(val), raw: s, pre: m[1], neg: !!m[2], val, dec: Math.min(2, (d.split('.')[1] || '').length), grp, suf: m[4] };
  }
  const fmtN = (P, v) => `${P.neg && v > 0 ? '−' : ''}${Math.abs(v).toLocaleString(P.grp === 'in' ? 'en-IN' : 'en-US', { minimumFractionDigits: P.dec, maximumFractionDigits: P.dec, useGrouping: P.grp !== 'none' })}`;
  const full = (P) => (P.ok ? `${P.pre}${fmtN(P, P.val)}${P.suf}` : P.raw);
  const aff = (s) => (s ? `<span class="sx-aff${/\d/.test(s) ? ' full' : ''}">${esc(s)}</span>` : '');
  const sameUnit = (a, b) => a.ok && b.ok && a.pre.trim() === b.pre.trim() && a.suf.trim().toLowerCase() === b.suf.trim().toLowerCase();
  const numHTML = (P) => (P.ok ? `${aff(P.pre)}<span class="sx-n"><span class="sx-fin">${esc(fmtN(P, P.val))}</span><span class="sx-cnt">${esc(fmtN(P, 0))}</span></span>${aff(P.suf)}`
    : `<span class="sx-n"><span>${esc(P.raw || '—')}</span></span>`);

  /** Context chip: "+22% vs last year" / "▼ 8% this month" becomes a DeltaBadge (coloured by meaning); anything else a plain pill. */
  function badge(text, data, col) {
    text = String(text ?? '').trim(); if (!text) return null;
    const m = text.match(/^([+\-−▲▼])\s?(\d[\d,]*(?:\.\d+)?)\s?(%|×|x|pp|pts)?\s*(.*)$/);
    const e = el('div', 'sx-ctx'); let P = null;
    if (m) {
      const dir = '+▲'.includes(m[1]) ? 1 : -1, good = (data.good || 'up') === 'up' ? dir > 0 : dir < 0;
      P = parse(m[2]); P.pre = ''; P.suf = m[3] || '';
      e.innerHTML = `<span class="sx-pill" style="--bc:var(--${good ? 'positive' : 'negative'})"><svg viewBox="0 0 10 10" style="${dir < 0 ? 'transform:rotate(180deg)' : ''}"><polygon points="5,1 9.5,9 0.5,9" fill="currentColor"/></svg>` +
        `<span class="sx-dv">${dir > 0 ? '+' : '−'}<span class="sx-n"><span class="sx-fin">${esc(fmtN(P, P.val))}</span><span class="sx-cnt">0</span></span>${esc(P.suf === 'pp' || P.suf === 'pts' ? ' ' + P.suf : P.suf)}</span></span>${m[4] ? `<span class="sx-cl">${esc(m[4])}</span>` : ''}`;
    } else e.innerHTML = `<span class="sx-pill plain"${col ? ` style="--bc:${col}"` : ''}>${esc(text)}</span>`;
    const pill = e.querySelector('.sx-pill'), cl = e.querySelector('.sx-cl'), cnt = e.querySelector('.sx-cnt');
    return { e, set(f, at, T) {
      e.style.opacity = '1'; const p = springZ((f - at) / FPS, 12, T.z >= 1 ? 1 : 0.6);
      pill.style.opacity = Math.min(1, p * 2).toFixed(3); pill.style.transform = `scale(${(0.4 + 0.6 * p).toFixed(4)})`;
      if (cnt && P) cnt.textContent = fmtN(P, P.val * outCubic(lin(f, at + 4, 24)));
      if (cl) { const q = springZ((f - at - 6) / FPS, 9, 1); cl.style.opacity = q.toFixed(3); cl.style.transform = `translateX(${((1 - q) * -12).toFixed(1)}px)`; }
    } };
  }

  /** The StatCounter block: number (counting, width-stable), label, context chip, source line. */
  function hero(root, it, data, opt = {}) {
    const P = parse(it.detail), T = toneOf(data), h = el('div', 'sx-hero');
    h.style.setProperty('--ac', accentOf(data)); root.append(h);
    const num = el('div', 'sx-num', numHTML(P)); h.append(num);
    const rule = T.rule && !opt.noRule ? el('div', 'sx-rule') : null; if (rule) h.append(rule);
    const lab = it.title && !opt.noLabel ? el('div', 'sx-lab', esc(it.title)) : null; if (lab) h.append(lab);
    const B = opt.noCtx ? null : badge(opt.ctx != null ? opt.ctx : it.context, data, opt.ctxCol); if (B) h.append(B.e);
    const TS = opt.noTrend ? null : trendOf(data), ch = TS ? chart(TS.vals, TS.labels, TS.texts, { W: opt.chartW || 1200, H: TS.mark ? 440 : 380, mark: TS.mark, xName: data.xAxis, yName: data.yAxis, pre: P.ok ? P.pre : '', suf: P.ok && !/\d/.test(P.suf) ? P.suf : '' }) : null;
    if (ch) { ch.el.classList.add('slot'); h.append(ch.el); num.style.fontSize = '150px'; }
    const src = data.metric && !opt.noSrc ? el('div', 'sx-src', esc(data.metric)) : null; if (src) h.append(src);
    const cnt = num.querySelector('.sx-cnt');
    return { h, num, rule, lab, B, src, P, T, chart: ch, set(p, from = 0) { if (cnt && P.ok) cnt.textContent = fmtN(P, lerp(from, P.val, p)); }, val(v) { if (cnt && P.ok) cnt.textContent = fmtN(P, v); } };
  }
  /** Trend slot (data.trend = "12, 15, 11, 21", data.trendLabels = "Q1, Q2, Q3, Q4"): null when empty, so it can be added or removed anywhere. */
  function trendOf(data) {
    const toks = String(data.trend || '').split(',').map((t) => t.trim()).filter(Boolean), P = toks.map(parse).filter((x) => x.ok);
    if (P.length < 2 || P.length !== toks.length) return null;
    const labs = String(data.trendLabels || '').split(',').map((t) => t.trim());
    const mk = String(data.trendMark || '').match(/^\s*(\d+)\s*[,:–-]\s*(.+)$/), mi = mk ? Number(mk[1]) - 1 : -1;
    return { vals: P.map((x) => (x.neg ? -x.val : x.val)), texts: toks, labels: P.map((_, i) => labs[i] || String(i + 1)), mark: mi >= 0 && mi < P.length ? { i: mi, label: mk[2].trim() } : null };
  }
  /** Line chart in the LineGraph look (src/components/data/LineGraph.tsx): smooth monotone curve, soft area fade, glow under the line,
   *  dashed gridlines from zero, baseline, dots that pop as the reveal passes, the end value at the tip — plus x / y axis names.
   *  Seek-safe: draw(k, a) with k = reveal progress, a = axes in. */
  let CHN = 0;
  const nice4 = (range) => { const raw = range / 4, mag = Math.pow(10, Math.floor(Math.log10(raw || 1))), m = raw / mag; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * mag; };
  const monotone = (P) => { const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
    for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
    return P.map((q, i) => (i ? (() => { const p0 = P[i - 1], dx = (q[0] - p0[0]) / 3; return `C${(p0[0] + dx).toFixed(1)} ${(p0[1] + m[i - 1] * dx).toFixed(1)} ${(q[0] - dx).toFixed(1)} ${(q[1] - m[i] * dx).toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`; })() : `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`)).join(' '); };
  function chart(vals, labels, texts, o = {}) {
    const n = vals.length, W = o.W || 1200, H = o.H || 400, id = `sxc${++CHN}`, endT = String(texts[n - 1] || ''), pre0 = (o.pre || '').trim(), pre = pre0.length <= 2 && !/[A-Za-z]/.test(pre0) ? pre0 : '', suf = String(o.suf || '').length <= 6 ? o.suf || '' : '';
    const lo = Math.min(0, ...vals), hi = Math.max(...vals), st = nice4((hi - lo) || 1), y0 = Math.floor(lo / st) * st, y1 = Math.max(y0 + st, Math.ceil(hi / st) * st);
    const td = Math.min(2, (String(+st.toFixed(6)).split('.')[1] || '').length), tf = (v) => `${pre}${v.toLocaleString('en-IN', { minimumFractionDigits: td, maximumFractionDigits: td })}${suf}`;
    const ticks = []; for (let v = y0; v <= y1 + st / 1000; v += st) ticks.push(+v.toFixed(6));
    const tw = Math.max(...ticks.map((t) => tf(t).length)) * 12.4 + 18, L = (o.yName ? 58 : 0) + tw, R = W - (endT.length * 19 + 36), Tp = o.mark ? 120 : 52, Bt = H - (o.xName ? 98 : 58), PW = R - L - 24;
    const X = (i) => L + 12 + (n > 1 ? (i / (n - 1)) * PW : PW / 2), Y = (v) => Bt - ((v - y0) / (y1 - y0)) * (Bt - Tp);
    const pts = vals.map((v, i) => [X(i), Y(v)]);
    // LineGraph "mark": ring on the point, dashed guide to the baseline, a callout card on the side the line is not heading to, and an arrow into the point
    let mkSVG = '', MK = null;
    if (o.mark) { const i = o.mark.i, mx = pts[i][0], my = pts[i][1], vt = String(texts[i] || ''), lb = o.mark.label, w = Math.max(vt.length * 19, lb.length * 12.6) + 40, h = 88;
      const prev = vals[Math.max(0, i - 1)], next = vals[Math.min(n - 1, i + 1)], rising = i === n - 1 ? true : i === 0 ? next < vals[0] : next >= prev;
      const cy = Math.max(0, my - h - 40), hits = (x) => pts.reduce((c, q, j) => c + (j !== i && q[0] + 46 > x && q[0] - 46 < x + w && q[1] + 14 > cy && q[1] - 50 < cy + h ? 1 : 0), 0);
      const cands = (rising ? [mx - w - 56, mx + 56] : [mx + 56, mx - w - 56]).concat([mx - w / 2]).map((x) => clamp(x, L, W - w)), cx = cands.reduce((b0, x) => (hits(x) < hits(b0) ? x : b0), cands[0]), sx = cx + w / 2 < mx ? cx + w - 22 : cx + 22, sy = cy + h, ex = mx + (sx < mx ? -15 : 15), ey = my - 8;
      const ang = sx < mx ? 0 : Math.PI, hx = (a) => (ex + 16 * Math.cos(ang + a)).toFixed(1), hy = (a) => (ey + 16 * Math.sin(ang + a)).toFixed(1);
      mkSVG = `<g class="mk"><line class="mg" x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${my.toFixed(1)}" y2="${Bt}"/><circle class="mh" cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="22"/><circle class="mr" cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="10"/>` +
        `<path class="ma" d="M${sx.toFixed(1)} ${sy.toFixed(1)} Q${sx.toFixed(1)} ${ey.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><polygon class="mah" points="${ex.toFixed(1)},${ey.toFixed(1)} ${hx(Math.PI - 0.5)},${hy(Math.PI - 0.5)} ${hx(Math.PI + 0.5)},${hy(Math.PI + 0.5)}"/>` +
        `<g class="mc"><rect class="mb" x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="14"/><text class="mv" x="${(cx + 20).toFixed(1)}" y="${(cy + 38).toFixed(1)}">${esc(vt)}</text><text class="ml" x="${(cx + 20).toFixed(1)}" y="${(cy + 70).toFixed(1)}">${esc(lb)}</text></g></g>`;
      MK = { mx, my }; }
    const line = monotone(pts), area = `${line} L${pts[n - 1][0].toFixed(1)} ${Bt} L${pts[0][0].toFixed(1)} ${Bt} Z`;
    const e = el('div', 'sx-chart', `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="overflow:visible"><defs><clipPath id="${id}c"><rect class="rv" x="0" y="${-H}" width="0" height="${H * 3}"/></clipPath>` +
      `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style="stop-color:var(--ac);stop-opacity:.32"/><stop offset="100%" style="stop-color:var(--ac);stop-opacity:0"/></linearGradient></defs>` +
      `<g class="axes">${ticks.map((v, i) => `${i ? `<line class="gl" x1="${L}" x2="${R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/>` : ''}<text class="yt" x="${L - 14}" y="${(Y(v) + 7).toFixed(1)}">${esc(tf(v))}</text>`).join('')}` +
      `<line class="ax" x1="${L}" x2="${R}" y1="${Bt}" y2="${Bt}"/>${o.yName ? `<text class="an" transform="translate(24 ${((Tp + Bt) / 2).toFixed(1)}) rotate(-90)">${esc(o.yName)}</text>` : ''}${o.xName ? `<text class="an" x="${((L + R) / 2).toFixed(1)}" y="${H - 12}">${esc(o.xName)}</text>` : ''}</g>` +
      `${pts.map((q, i) => `<text class="tx" x="${q[0].toFixed(1)}" y="${Bt + 40}">${esc(labels[i])}</text>`).join('')}` +
      `<g clip-path="url(#${id}c)"><path d="${area}" fill="url(#${id}g)"/><path d="${line}" class="glow"/><path d="${line}" class="ln"/></g>` +
      `${pts.slice(1).map((q, i) => [...Array(8)].map((_, k) => { const a = pts[i], t = (k + 0.5) / 8; return `<circle class="smp" cx="${lerp(a[0], q[0], t).toFixed(1)}" cy="${lerp(a[1], q[1], t).toFixed(1)}" r="5"/>`; }).join('')).join('')}` +
      `${pts.map((q, i) => `<g class="pt"><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${i === n - 1 ? 10 : 8}" class="dt${i === n - 1 ? ' last' : ''}"/>${i < n - 1 && !(o.mark && o.mark.i === i) ? `<text class="pv" x="${q[0].toFixed(1)}" y="${((o.below || []).includes(i) ? q[1] + 40 : q[1] - 22).toFixed(1)}">${esc(texts[i])}</text>` : ''}</g>`).join('')}` +
      `${mkSVG}` +
      `<text class="tv" x="${(pts[n - 1][0] + 18).toFixed(1)}" y="${(pts[n - 1][1] + 11).toFixed(1)}">${esc(endT)}</text></svg>`);
    const ax = e.querySelector('.axes'), rv = e.querySelector('.rv'), dots = [...e.querySelectorAll('.dt')], tx = [...e.querySelectorAll('.tx')], tv = e.querySelector('.tv'), G = [...e.querySelectorAll('.pt')];
    const pv = G.map((g) => g.querySelector('.pv')), mk = e.querySelector('.mk');
    const back = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2));
    return { el: e, dots, G, avoid: () => [...e.querySelectorAll('.smp, .tv, .dt, .tx, .an, .pv, .mb')], draw(k, a, m = k) {
      k = clamp(k); ax.style.opacity = clamp(a).toFixed(3); rv.setAttribute('width', (L + 12 + k * PW + 8).toFixed(1));
      dots.forEach((c, j) => { const q = back(clamp(((n > 1 ? k * (n - 1) : k) - j) * 3 + 1)); c.style.opacity = clamp(q * 2).toFixed(3); c.style.transform = `scale(${q.toFixed(4)})`; c.style.transformOrigin = `${pts[j][0]}px ${pts[j][1]}px`; tx[j].style.opacity = clamp(((n > 1 ? k * (n - 1) : k) - j) * 3 + 1.4).toFixed(3); });
      pv.forEach((t, j) => { if (t) t.style.opacity = clamp(((n > 1 ? k * (n - 1) : k) - j) * 3 + 0.4).toFixed(3); });
      tv.style.opacity = clamp((k - 0.9) * 10).toFixed(3);
      if (mk) { const p = back(clamp(m * 2.2)), c = clamp((m - 0.15) * 3), ar = outCubic(clamp((m - 0.4) / 0.5));
        mk.style.opacity = clamp(m * 4).toFixed(3);
        mk.querySelector('.mg').style.opacity = (0.7 * clamp(m * 3)).toFixed(3);
        [mk.querySelector('.mh'), mk.querySelector('.mr')].forEach((x) => { x.style.transform = `scale(${p.toFixed(4)})`; x.style.transformOrigin = `${MK.mx}px ${MK.my}px`; });
        const g = mk.querySelector('.mc'); g.style.opacity = c.toFixed(3); g.style.transform = `translateY(${((1 - c) * 14).toFixed(1)}px)`;
        mk.querySelector('.ma').setAttribute('stroke-dashoffset', (1 - ar).toFixed(4)); mk.querySelector('.mah').style.opacity = ar > 0.92 ? 1 : 0; }
    } };
  }
  /** Shrinks text that is wider than its room (long values never overflow). */
  const fitW = (e, maxW) => { const w = e.scrollWidth; if (w > maxW) e.style.fontSize = `${(parseFloat(getComputedStyle(e).fontSize) * maxW) / w}px`; };
  /** Places the block: below the heading, above the explanation panel; scales it down if it cannot fit. */
  function place(stage, pos, cy, bottom) {
    const hd = stage.querySelector('.hd'), top0 = hd ? hd.offsetTop + hd.offsetHeight + 40 : 56;
    const h = pos.offsetHeight, s = Math.min(1, (bottom - top0) / h, 1800 / Math.max(1, pos.offsetWidth)), hh = h * s;
    pos.style.top = `${clamp(cy - hh / 2, top0, bottom - hh).toFixed(1)}px`; pos.style.transform = `translateX(-50%) scale(${s.toFixed(4)})`;
  }
  const mkPos = (stage) => { const p = el('div', 'sx-pos'); stage.append(p); return p; };
  const head = (stage, data) => ((data.kicker || data.heading) ? U.head(stage, Object.assign({}, data, { metric: '' })) : () => {});
  const anyFlag = (items) => items.some((it) => it.focus || it.zoom || String(it.note || '').trim() || String(it.explain || '').trim());
  const Bf = (P) => Math.round(K.beat(P) * FPS);

  /** Exit (phase 4): fade + drift up, or the number shrinks into a corner chip that can carry into the next scene. */
  function exiter(stage, D, data, numEl, rest) {
    let geo = null;
    return (f) => {
      const e = data.exit === 'hold' ? 0 : smooth(lin(f, D - EXIT, EXIT - 2)), cam = stage.querySelector('.xp-cam') || stage;
      stage.querySelectorAll('.sx-pos').forEach((x) => { x.style.opacity = data.exit === 'chip' ? '1' : (1 - e).toFixed(3); });
      cam.style.translate = data.exit === 'fade' && e > 0 ? `0 ${(-16 * e).toFixed(1)}px` : '';
      if (e <= 0) return;
      if (data.exit === 'chip' && numEl) {
        if (!geo) { const prev = numEl.style.transform; numEl.style.transform = 'none'; const sr = stage.getBoundingClientRect(), k = sr.width / 1920, r = numEl.getBoundingClientRect(), pos = numEl.closest('.sx-pos');
          const s = pos ? pos.getBoundingClientRect().width / pos.offsetWidth : 1; geo = { dx: (1920 - 120 - ((r.left + r.width) - sr.left) / k) / s, dy: (110 - ((r.top + r.height / 2) - sr.top) / k) / s, c: Math.max(0.12, 72 / (r.height / k)) }; numEl.style.transform = prev; }
        numEl.style.transformOrigin = '100% 50%'; numEl.style.transform = `translate(${(geo.dx * e).toFixed(1)}px, ${(geo.dy * e).toFixed(1)}px) scale(${(1 - (1 - geo.c) * e).toFixed(4)})`;
        rest.forEach((x) => { if (x) x.style.opacity = (parseFloat(x.style.opacity || '1') * (1 - e)).toFixed(3); });
        stage.querySelectorAll('.sx-chart').forEach((x) => { x.style.opacity = (parseFloat(x.style.opacity || '1') * (1 - e)).toFixed(3); });
        const hd = stage.querySelector('.hd'); if (hd) hd.style.opacity = (parseFloat(hd.style.opacity || '1') * (1 - e)).toFixed(3);
      } else {
        [...stage.querySelectorAll('.hd, .xp-panel')].forEach((x) => { x.style.opacity = (parseFloat(x.style.opacity || '1') * (1 - e)).toFixed(3); });
      }
    };
  }

  // ── schedules ──
  const LAND_MAX = B0 + Math.round(COUNT * 1.35);                 // the slowest tone has landed by here (≈ 2.4 s)
  const single = (startExplain) => ({
    dur: (n, P, items) => { const sch = XP.afterFill(items || [], Bf(P), startExplain); return Math.max(startExplain + 96, sch.end + 24) + EXIT; },
    sch: (items, P) => XP.afterFill(items, Bf(P), startExplain),
  });
  const S1 = single(LAND_MAX + 14);
  /** Common single-stat scaffold: heading, positioned block, explain layer, exit. */
  function scaffold(stage, data, o, build, S = S1, opts = {}) {
    const items = data.items, hd = head(stage, data), pos = mkPos(stage), flag = anyFlag(items);
    const parts = build(pos);
    place(stage, pos, opts.cy != null ? opts.cy : flag ? 420 : 530, flag ? 830 : 1020);
    const sch = S.sch(items, o.P), D = S.dur(items.length, o.P, items);
    const slotAvoid = () => [...pos.querySelectorAll('.sx-chart.slot .smp, .sx-chart.slot .tv, .sx-chart.slot .dt, .sx-chart.slot .tx, .sx-chart.slot .an')];
    const xu = XP.attach(stage, items, (i) => (parts.targetOf ? parts.targetOf(i) : parts.num), sch.windows, { camera: false, anchorOf: parts.anchorOf, avoid: () => [...slotAvoid(), ...(parts.avoid ? parts.avoid() : [])] });
    const ex = exiter(stage, D, data, parts.num, parts.rest || []);
    return (f) => { hd(f); parts.update(f); xu(f); ex(f); };
  }
  /** Phase 1–3 of a plain hero: enter by tone, count, label, chip at landing, source. */
  function heroUpdate(H, f, { countAt = B0, enterAt = T0, labelAt = B0 + 8, count = true } = {}) {
    const T = H.T, L = countAt + countLen(T), e = T.enter(sp(T, f - enterAt));
    H.num.style.opacity = e.o.toFixed(3); H.num.style.transform = e.t;
    if (H.rule) H.rule.style.width = `${(outCubic(lin(f, enterAt, 14)) * H.num.offsetWidth).toFixed(1)}px`;
    H.set(count ? prog(T, f, countAt) : 1);
    show(H.lab, sp(T, f - labelAt)); if (H.B) H.B.set(f, L - 8, T); show(H.src, sp(T, f - L - 4), 10);
    slotDraw(H, f, L);
    return L;
  }
  /** The trend slot draws after the number lands: axes first, then the line point by point. */
  function slotDraw(H, f, L) { if (!H.chart) return; const a = lin(f, L - 4, 12); H.chart.el.style.opacity = a.toFixed(3); H.chart.draw(prog(H.T, f, L + 4, 48), a, lin(f, L + 32, 24)); }

  const V = {};
  // 1 ─ Count Land: the default hook / proof
  V.countLand = { name: 'Count Land', min: 1, max: 1, duration: S1.dur,
    note: 'Count land: the number counts up and decelerates onto its value (the narrator’s stressed word); the label rises under it and the change chip pops on landing.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => { const H = hero(pos, data.items[0], data); fitW(H.num, 1640);
      return { num: H.num, rest: [H.lab, H.B && H.B.e, H.src], update: (f) => heroUpdate(H, f) }; }); } };

  // 2 ─ Digit Roll: odometer digits, left digits lock first
  V.digitRoll = { name: 'Digit Roll', min: 1, max: 1, duration: S1.dur,
    note: 'Digit roll: starts from the smallest number with the same digits (1,00,000) and rolls up to the value; each digit spins on its own reel and locks from left to right, like an odometer.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const H = hero(pos, data.items[0], data), P = H.P, cols = [];
      if (P.ok) {
        const s = fmtN(P, P.val), digits = [...s].filter((c) => /\d/.test(c)).length; let j = 0;
        H.num.classList.add('roll');
        H.num.innerHTML = aff(P.pre) + [...s].map((c) => { if (!/\d/.test(c)) return `<span>${esc(c)}</span>`; const d = Number(c), lead = j === 0 && digits > 1 && d > 0, cyc = lead ? 0 : 1 + Math.round((2 * Math.max(0, j - 1)) / Math.max(1, digits - 2)), st = lead ? 1 : 0; j++;
          return `<span class="sx-dg" data-c="${cyc}" data-d="${d}" data-s="${st}"><span>${[...Array((cyc + 1) * 10)].map((_, k) => `<i>${k % 10}</i>`).join('')}</span></span>`; }).join('') + aff(P.suf);
        H.num.querySelectorAll('.sx-dg').forEach((g, i) => cols.push({ s: g.firstChild, fin: Number(g.dataset.c) * 10 + Number(g.dataset.d), st: Number(g.dataset.s), i }));
      }
      fitW(H.num, 1640);
      const T = H.T, CF = countLen(T), n = cols.length;
      return { num: H.num, rest: [H.lab, H.B && H.B.e, H.src], update: (f) => {
        heroUpdate(H, f, { count: false });
        cols.forEach((c) => { const len = Math.round(CF * (0.55 + (0.45 * c.i) / Math.max(1, n - 1))), k = prog(T, f, B0, len); c.s.style.transform = `translateY(${(-(c.st + k * (c.fin - c.st)) * 1.05).toFixed(3)}em)`; });
      } };
    }); } };

  // 3 ─ Type Reveal: the label types first (sets up the question), then the number punches in above it
  V.typeReveal = { name: 'Type Reveal', min: 1, max: 1, duration: S1.dur,
    note: 'Type reveal: the line types out first in the centre, then the number punches in above it and the line steps down to make room. Good for “1 in 4” and question hooks.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const it = data.items[0], H = hero(pos, it, data), label = String(it.title || ''), n = label.length; fitW(H.num, 1640);
      const T = H.T, TS = T0 + 2, TE = TS + Math.ceil(n / 1.6), PU = TE + 8; let sh = null;
      return { num: H.num, rest: [H.lab, H.B && H.B.e, H.src], update: (f) => {
        if (sh == null) sh = (H.num.offsetHeight + 16) / 2;
        const p = sp(T, f - PU), c = Math.round(clamp((f - TS) * 1.6, 0, n)), caret = f < TE + 14 && Math.floor(f / 8) % 2 === 0;
        if (H.lab) { H.lab.style.opacity = f >= TS ? 1 : 0; H.lab.innerHTML = `${esc(label.slice(0, c))}${caret ? '<i class="sx-caret"></i>' : ''}<span style="color:transparent">${esc(label.slice(c))}</span>`; H.lab.style.transform = `translateY(${(-(H.lab ? sh : 0) * (1 - p)).toFixed(1)}px)`; }
        H.num.style.opacity = lin(f, PU, 4).toFixed(3); H.num.style.transform = `scale(${(1.25 - 0.25 * p).toFixed(4)})`; H.set(prog(T, f, PU, 18));
        if (H.rule) H.rule.style.width = `${(outCubic(lin(f, PU, 14)) * H.num.offsetWidth).toFixed(1)}px`;
        if (H.B) H.B.set(f, PU + 18, T); show(H.src, sp(T, f - PU - 24), 10); slotDraw(H, f, PU + 18);
      } };
    }); } };

  // 4 ─ Mask Wipe: a clean reveal, no counting (exact figures that must read precisely)
  V.maskWipe = { name: 'Mask Wipe', min: 1, max: 1, duration: S1.dur,
    note: 'Mask wipe: a thin accent edge sweeps across and reveals the exact figure, then the line wipes in after it. No counting: for precise prices and measurements.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const H = hero(pos, data.items[0], data), edge = el('i', 'sx-edge'); H.num.append(edge); fitW(H.num, 1640);
      const T = H.T, CF = countLen(T);
      return { num: H.num, rest: [H.lab, H.B && H.B.e, H.src], update: (f) => {
        heroUpdate(H, f, { count: false }); H.num.style.opacity = f >= B0 ? 1 : 0; H.num.style.transform = 'none';
        const k = prog(T, f, B0, CF), k2 = prog(T, f, B0 + 10, CF);
        H.num.style.clipPath = `inset(-12% ${((1 - k) * 100).toFixed(2)}% -12% -2%)`; edge.style.left = `${(k * 100).toFixed(2)}%`; edge.style.opacity = (Math.sin(Math.PI * clamp(k)) > 0.05 ? 1 : 0).toString();
        if (H.lab) { H.lab.style.opacity = f >= B0 + 10 ? 1 : 0; H.lab.style.transform = 'none'; H.lab.style.clipPath = `inset(0 ${((1 - k2) * 100).toFixed(2)}% 0 0)`; }
      } };
    }); } };

  // 5 ─ Scale Settle: the number arrives large and settles to size with a depth echo (dramatic hooks)
  V.scaleSettle = { name: 'Scale Settle', min: 1, max: 1, duration: S1.dur,
    note: 'Scale settle: the number starts large and soft, settles into place while it counts, and leaves a fading echo behind it for depth. Made for dramatic hooks.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const H = hero(pos, data.items[0], data), ghost = el('div', 'sx-ghost', esc(full(H.P))); H.num.prepend(ghost); fitW(H.num, 1640);
      const T = H.T, CF = countLen(T);
      return { num: H.num, rest: [H.lab, H.B && H.B.e, H.src], update: (f) => {
        heroUpdate(H, f); const p = sp(Object.assign({}, T, { z: 1, w: T.w * 0.7 }), f - B0), k = lin(f, B0, CF * 1.2);
        H.num.style.opacity = lin(f, B0, CF * 0.45).toFixed(3); H.num.style.transform = `scale(${(1.5 - 0.5 * p).toFixed(4)})`;
        ghost.style.opacity = (0.22 * (1 - k) * (f >= B0 ? 1 : 0)).toFixed(3); ghost.style.transform = `scale(${(1 + 1.2 * outCubic(k)).toFixed(4)})`;
      } };
    }); } };

  // 6 ─ Ticker Pulse: frequency stats ("every 8 minutes"): a clock ring sweeps and pulses on every cycle
  V.tickerPulse = { name: 'Ticker Pulse', min: 1, max: 1, duration: S1.dur,
    note: 'Ticker pulse: for “every N minutes” facts. After the number lands, a clock ring sweeps round and pulses on every cycle, so the viewer feels it keep happening.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const ring = el('div', 'sx-ring', `<svg class="ring" width="240" height="240"><circle cx="120" cy="120" r="108" fill="none" stroke="color-mix(in srgb, var(--text-muted) 22%, transparent)" stroke-width="12"/><circle class="arc" cx="120" cy="120" r="108" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round"/></svg>${U.icon('clock', 84, 2)}<i class="sx-pulse"></i>`);
      pos.append(ring); const H = hero(pos, data.items[0], data, { chartW: 760 }); H.h.style.alignItems = 'flex-start'; H.h.style.textAlign = 'left'; ring.style.setProperty('--ac', accentOf(data)); fitW(H.num, 1200);
      const arc = ring.querySelector('.arc'), pulse = ring.querySelector('.sx-pulse'), C = 2 * Math.PI * 108, PER = 40, T = H.T;
      return { num: H.num, rest: [ring, H.lab, H.B && H.B.e, H.src], update: (f) => {
        const L = heroUpdate(H, f), e = T.enter(sp(T, f - T0)); ring.style.opacity = e.o.toFixed(3); ring.style.transform = e.t;
        const u = Math.max(0, f - L), cyc = Math.floor(u / PER), ph = (u % PER) / PER;
        arc.style.strokeDasharray = `${(C * (f < L ? prog(T, f, B0) : ph)).toFixed(1)} ${C.toFixed(1)}`;
        const q = cyc >= 1 || f >= L ? lin(u % PER, 0, 22) : 1; pulse.style.opacity = ((1 - q) * 0.5).toFixed(3); pulse.style.transform = `scale(${(1 + 0.45 * q).toFixed(4)})`;
        if (f >= L) H.num.style.transform = `scale(${(1 + 0.025 * (1 - lin(u % PER, 0, 10))).toFixed(4)})`;
      } };
    }); } };

  // 7 ─ From → To: change between two values; the delta is worked out when the units match
  const S_FT = single(LAND_MAX + 18 + Math.round(COUNT * 1.35) + 14);
  V.fromTo = { name: 'From → To', min: 2, max: 2, duration: S_FT.dur,
    note: 'From → to: the old value lands in the centre, steps aside and is struck through; the new value counts on from the old one and the change chip (worked out for you) pops.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const [a, b] = data.items, PA = parse(a.detail), PB = parse(b.detail), T = toneOf(data);
      let ctx = String(b.context || '').trim();
      if (sameUnit(PA, PB) && PA.val !== 0) { const sa = PA.neg ? -PA.val : PA.val, sb = PB.neg ? -PB.val : PB.val, r = sb / sa, pct = ((sb - sa) / Math.abs(sa)) * 100;
        const d = r >= 2 ? `▲ ${r.toFixed(1)}×` : `${pct >= 0 ? '+' : '−'}${Math.abs(pct).toFixed(Math.abs(pct) < 10 ? 1 : 0)}%`; ctx = `${d} ${ctx || `vs ${a.title || 'before'}`}`.trim(); }
      const row = el('div', 'sx-ft'); pos.append(row);
      const old = el('div', 'sx-old'); old.style.setProperty('--ac', accentOf(data)); row.append(old);
      const oh = hero(old, a, data, { noCtx: true, noSrc: true, noRule: true, noTrend: true }); old.append(el('i', 'sx-strike'));
      const arrow = el('div', 'sx-arrow', '<svg width="120" height="48" viewBox="0 0 120 48"><path d="M4 24 H108" stroke="currentColor" stroke-width="6" stroke-linecap="round" fill="none" pathLength="1" stroke-dasharray="1" class="sh"/><path d="M92 8 L112 24 L92 40" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none" class="hd2"/></svg>'); row.append(arrow);
      const H = hero(row, b, data, { ctx, noTrend: true }); fitW(H.num, 900); fitW(oh.num, 560);
      const strike = old.querySelector('.sx-strike'), shaft = arrow.querySelector('.sh'), tip = arrow.querySelector('.hd2');
      const CF = countLen(T), A1 = B0 + CF, MV = A1 + 10, NB = A1 + 18; let g = null;
      return { num: H.num, targetOf: (i) => (i ? H.num : oh.num), rest: [old, arrow, H.lab, H.B && H.B.e, H.src], update: (f) => {
        if (!g) g = { dx: row.offsetWidth / 2 - (old.offsetLeft + old.offsetWidth / 2), s: 1.5 };
        const e = T.enter(sp(T, f - T0)), m = sp(Object.assign({}, T, { z: 1 }), f - MV);
        old.style.opacity = e.o.toFixed(3); old.style.transform = `translateX(${(g.dx * (1 - m)).toFixed(1)}px) scale(${(g.s - (g.s - 1) * m).toFixed(4)})`;
        oh.set(prog(T, f, B0)); oh.num.style.color = `color-mix(in srgb, var(--text-muted) ${(m * 100).toFixed(1)}%, var(--ac))`;
        strike.style.width = `${(outCubic(lin(f, MV + 10, 12)) * 108).toFixed(1)}%`;
        arrow.style.opacity = '1'; const ar = outCubic(lin(f, NB - 4, 14)); shaft.style.strokeDashoffset = (1 - ar).toFixed(3); tip.style.opacity = ar > 0.85 ? 1 : 0;
        const p = sp(T, f - NB), ne = T.enter(p); H.num.style.opacity = ne.o.toFixed(3); H.num.style.transform = ne.t;
        H.set(prog(T, f, NB), PB.ok && PA.ok && sameUnit(PA, PB) ? PA.val : 0); show(H.lab, sp(T, f - NB - 8));
        if (H.B) H.B.set(f, NB + CF - 8, T); show(H.src, sp(T, f - NB - CF - 4), 10);
      } };
    }, S_FT, { cy: anyFlag(data.items) ? 430 : 520 }); } };

  // 8 ─ Sequence · Recap: 2–4 headline stats; show all, then teach one by one
  const fillEndSeq = (n) => T0 + n * 8 + Math.round(COUNT * 1.35) + 16;
  const seqDur = (n, P, items) => { const sch = XP.afterFill(items || [], Bf(P), fillEndSeq(n)); return Math.max(fillEndSeq(n) + 75, sch.end + 30) + EXIT; };
  V.sequence = { name: 'Sequence · Recap', min: 2, max: 4, duration: seqDur,
    note: 'Sequence · recap: two to four headline stats as cards. All of them rise and count in, then the camera moves in once and each is taught in turn while the others soften.',
    build(stage, data, o) {
      const items = data.items, n = items.length, T = toneOf(data), hd = head(stage, data), pos = mkPos(stage), wrap = el('div', 'sx-cards'); pos.append(wrap);
      const w = Math.min(520, (1680 - 40 * (n - 1)) / n);
      const C = items.map((it) => { const c = el('div', 'sx-card'); c.style.width = `${w}px`; c.style.setProperty('--ac', accentOf(data)); wrap.append(c);
        const H = hero(c, it, Object.assign({}, data, { metric: '' }), { noTrend: true }); H.h.style.alignItems = 'flex-start'; H.h.style.textAlign = 'left'; H.num.style.transformOrigin = '0 60%'; return { c, H }; });
      C.forEach(({ H }) => fitW(H.num, w - 80));
      place(stage, pos, anyFlag(items) ? 430 : 560, anyFlag(items) ? 830 : 1020);
      const sch = XP.afterFill(items, Bf(o.P), fillEndSeq(n)), D = seqDur(n, o.P, items);
      const xu = XP.attach(stage, items, (i) => C[i].c, sch.windows, { anchorOf: (i) => C[i].H.num });
      const ex = exiter(stage, D, Object.assign({}, data, { exit: data.exit === 'chip' ? 'fade' : data.exit }), null, []);
      return (f) => { hd(f); C.forEach(({ c, H }, i) => { const at = T0 + i * 8, e = T.enter(sp(T, f - at)); c.style.opacity = e.o.toFixed(3); c.style.transform = e.t;
        H.set(prog(T, f, at + 8)); show(H.lab, sp(T, f - at - 14), 12); if (H.B) H.B.set(f, at + 8 + countLen(T) - 6, T); }); xu(f); ex(f); };
    } };

  // 9 ─ Compare: 2–3 values side by side with bars to the same scale; the ratio is worked out
  const fillEndCmp = (n) => T0 + n * 6 + Math.round(COUNT * 1.35) + 16;
  const cmpDur = (n, P, items) => { const sch = XP.afterFill(items || [], Bf(P), fillEndCmp(n)); return Math.max(fillEndCmp(n) + 75, sch.end + 30) + EXIT; };
  V.compare = { name: 'Compare', min: 2, max: 3, duration: cmpDur,
    note: 'Compare: two or three values side by side; bars to the same scale rise while the numbers count, the largest takes the accent and the ratio chip is worked out for you.',
    build(stage, data, o) {
      const items = data.items, n = items.length, T = toneOf(data), hd = head(stage, data), pos = mkPos(stage), Ps = items.map((it) => parse(it.detail));
      const vals = Ps.map((P) => (P.ok ? (P.neg ? 0 : P.val) : 0)), mx = Math.max(...vals), mn = Math.min(...vals), wi = vals.indexOf(mx);
      const wrapE = el('div', 'sx-cmp-wrap'); pos.append(wrapE); wrapE.style.setProperty('--ac', accentOf(data));
      const unit = Ps.every((P) => sameUnit(P, Ps[0]));
      const chip = unit && mn > 0 && mx !== mn ? badge(`${items[wi].title || 'Largest'}: ${(mx / mn).toFixed(1)}× ${items[vals.indexOf(mn)].title || 'smallest'}`, data, accentOf(data)) : null;
      if (chip) wrapE.append(chip.e);
      const row = el('div', 'sx-cmp'), names = el('div', 'sx-names'); wrapE.append(row, names);
      const flag = anyFlag(items), maxH = flag ? 300 : 380, stp = niceStep((mx || 1) * 2.5), top = Math.max(stp, Math.ceil(mx / stp) * stp);
      const yax = el('div', 'sx-yax'); yax.style.height = `${maxH}px`; row.append(yax);
      for (let v = 0; v <= top + stp / 1000; v += stp) { const b = `${((v / top) * maxH).toFixed(1)}px`, g = el('i', 'sx-gl'), t = el('span', 'sx-yt', esc(v.toLocaleString('en-IN', { maximumFractionDigits: 2 }))); g.style.bottom = b; t.style.bottom = b; yax.append(g, t); }
      if (data.yAxis) yax.append(el('div', 'sx-yname', esc(data.yAxis)));
      const xname = data.xAxis ? el('div', 'sx-xname', esc(data.xAxis)) : null;
      const C = items.map((it, i) => { const col = el('div', 'sx-col' + (i === wi && mx !== mn ? ' win' : '')); row.append(col);
        const H = hero(col, it, Object.assign({}, data, { metric: '' }), { noLabel: true, noRule: true, noTrend: true }), bar = el('div', 'sx-bar'); bar.style.height = `${Math.max(8, (vals[i] / top) * maxH).toFixed(1)}px`; col.append(bar);
        const nm = el('div', 'sx-lab', esc(it.title)); names.append(nm); fitW(H.num, 340); return { col, H, bar, nm }; });
      if (xname) wrapE.append(xname);
      place(stage, pos, flag ? 440 : 560, flag ? 830 : 1020);
      const sch = XP.afterFill(items, Bf(o.P), fillEndCmp(n)), D = cmpDur(n, o.P, items);
      const xu = XP.attach(stage, items, (i) => C[i].col, sch.windows, { anchorOf: (i) => C[i].H.num, camera: false });
      const ex = exiter(stage, D, Object.assign({}, data, { exit: data.exit === 'chip' ? 'fade' : data.exit }), null, []);
      return (f) => { hd(f); yax.style.opacity = lin(f, T0, 12).toFixed(3); if (xname) xname.style.opacity = lin(f, T0 + 4, 12).toFixed(3); C.forEach(({ H, bar, nm }, i) => { const at = T0 + i * 6, p = prog(T, f, at + 6), e = T.enter(sp(T, f - at));
        H.num.style.opacity = e.o.toFixed(3); H.set(p); bar.style.transform = `scaleY(${p.toFixed(4)})`; show(nm, sp(T, f - at - 4), 10); });
        if (chip) chip.set(f, fillEndCmp(n) - 14, T); xu(f); ex(f); };
    } };

  // 10 ─ 1 in X: part of a whole as people / dots
  V.ratio = { name: '1 in X', min: 1, max: 1, duration: S1.dur,
    note: '1 in X: part of a whole as people. Every unit fades in, then the share lights up one by one and the number lands beside it. Takes “1 in 4”, “3 out of 10” or “25%”.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const it = data.items[0], raw = String(it.detail || ''), T = toneOf(data);
      const m = raw.match(/(\d+(?:\.\d+)?)\s*(?:in|out of|of|\/)\s*(\d+)/i), pc = raw.match(/(\d+(?:\.\d+)?)\s*%/);
      let a = 1, b = 4; if (m) { a = Number(m[1]); b = Math.max(1, Number(m[2])); } else if (pc) { a = Number(pc[1]); b = 100; }
      let N = b, on = Math.round(a), icons = b <= 20; if (!icons) { N = 100; on = Math.round((a / b) * 100); }
      on = clamp(on, 0, N);
      const cols = icons ? (N <= 10 ? N : Math.ceil(N / 2)) : 10, sz = icons ? Math.min(130, Math.floor(760 / cols) - 12) : 30;
      const grid = el('div', 'sx-units'); grid.style.cssText = `grid-template-columns:repeat(${cols}, ${sz}px);gap:${icons ? 12 : 14}px`; pos.append(grid);
      const units = [...Array(N)].map((_, i) => { const u = el('div', 'sx-u', icons ? U.icon('user', sz, 1.8) : `<i class="sx-dot" style="width:${sz}px;height:${sz}px;display:block;background:currentColor"></i>`); grid.append(u); return u; });
      grid.style.setProperty('--ac', accentOf(data));
      const H = hero(pos, it, data, { chartW: 760 }); H.h.style.alignItems = 'flex-start'; H.h.style.textAlign = 'left'; fitW(H.num, 760); if (H.lab) H.lab.style.maxWidth = '760px';
      const st = N > 20 ? 0.4 : 1.5, HL = T0 + Math.round(N * st) + 8, hs = Math.min(5, 36 / Math.max(1, on)), LN = HL + Math.round(on * hs);
      return { num: H.num, anchorOf: () => units[Math.max(0, on - 1)], rest: [grid, H.lab, H.B && H.B.e, H.src], update: (f) => {
        grid.style.opacity = '1'; units.forEach((u, i) => { const p = lin(f, T0 + i * st, 8), q = i < on ? springZ((f - HL - i * hs) / FPS, 12, T.z >= 1 ? 1 : 0.6) : 0;
          u.style.opacity = p.toFixed(3); u.style.color = `color-mix(in srgb, var(--ac) ${(clamp(q) * 100).toFixed(1)}%, color-mix(in srgb, var(--text-muted) 35%, transparent))`; u.style.transform = `scale(${(1 + 0.12 * Math.sin(Math.PI * clamp(q))).toFixed(4)})`; });
        heroUpdate(H, f, { countAt: Math.max(B0, LN - countLen(T)), enterAt: LN - 14, labelAt: LN - 6, count: !m && !!pc });
      } };
    }); } };

  // scale helpers (target / range / threshold)
  const placeTag = (e, x, W) => { e.style.left = `${x.toFixed(1)}px`; e.style.transform = `translateX(${x < 90 ? 0 : x > W - 90 ? -100 : -50}%)`; };
  const niceStep = (span) => { const r = span / 5, p = Math.pow(10, Math.floor(Math.log10(r || 1))), q = r / p; return (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * p; };
  const scaleBox = (H, data) => { const s = el('div', 'sx-scale'); H.h.insertBefore(s, H.B ? H.B.e : (H.chart ? H.chart.el : H.src)); if (data && data.xAxis) s.append(el('div', 'sx-sname', esc(data.xAxis))); return s; };

  // 11 ─ Target: progress to a goal (or past it)
  V.target = { name: 'Target', min: 1, max: 1, duration: S1.dur,
    extra: { key: 'goal', ph: 'Goal, same unit (e.g. ₹50 L)', max: 14 },
    note: 'Target: the value counts up while a bar fills toward the goal marker; past the goal the overshoot takes the warning or success colour, and the chip says how close (or how far over) it is.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const it = data.items[0], P = parse(it.detail), G = parse(it.goal), ok = sameUnit(P, G) && G.val > 0, v = P.ok ? P.val : 0, g = ok ? G.val : v || 1;
      const over = v > g, top = over ? v * 1.08 : g, pct = (v / g) * 100;
      const ctx = !ok ? it.context : over ? `+${(pct - 100).toFixed(pct - 100 < 10 ? 1 : 0)}% over goal` : `${pct.toFixed(pct < 10 ? 1 : 0)}% of goal`;
      const H = hero(pos, it, Object.assign({}, data, { good: over ? data.good : 'up' }), { ctx: over ? ctx : '' }); fitW(H.num, 1300);
      const sc = scaleBox(H, data), W = 1300, tr = el('div', 'sx-track'), fill = el('div', 'sx-fill'), ov = el('div', 'sx-over'); tr.append(fill, ov); sc.append(tr);
      const gx = (g / top) * W, mk = el('div', 'sx-mark'), tag = el('div', 'sx-tag', `Goal ${esc(full(ok ? G : P))}`); mk.style.left = `${gx}px`; placeTag(tag, gx, W); sc.append(mk, tag);
      const plain = !over && ctx ? badge(ctx, data) : null; if (plain) H.h.insertBefore(plain.e, H.src);
      ov.style.left = `${gx}px`; ov.style.background = `var(--${(data.good || 'up') === 'up' ? 'positive' : 'negative'})`;
      const T = H.T;
      return { num: H.num, anchorOf: () => fill, rest: [sc, H.lab, H.B && H.B.e, plain && plain.e, H.src], update: (f) => {
        const L = heroUpdate(H, f), p = prog(T, f, B0), x = (v * p / top) * W, se = sp(T, f - T0 - 4);
        sc.style.opacity = se.toFixed(3); fill.style.width = `${Math.min(x, gx).toFixed(1)}px`; ov.style.width = `${Math.max(0, x - gx).toFixed(1)}px`;
        mk.style.opacity = tag.style.opacity = lin(f, T0 + 8, 10).toFixed(3); if (plain) plain.set(f, L - 8, T);
      } };
    }); } };

  // 12 ─ Range: an estimate or spread ("₹1,800–2,400 per sq ft")
  V.range = { name: 'Range', min: 1, max: 1, duration: S1.dur, limits: { detail: 18 },
    note: 'Range: for estimates and spreads. Both ends count in, then a band opens from the middle on a measured scale so the viewer sees the spread, not one fake number.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const it = data.items[0], raw = String(it.detail || ''), m = raw.match(/^(.*?)(\d[\d,]*(?:\.\d+)?)\s*(?:–|-|—|to)\s*(\d[\d,]*(?:\.\d+)?)(.*)$/i);
      const H = hero(pos, it, data); const T = H.T; let lo = 0, hi = 0, PL = null, PH = null;
      if (m) { PL = parse(m[2]); PH = parse(m[3]); if (PH.grp === 'none' && PL.grp !== 'none') PH.grp = PL.grp; if (PL.grp === 'none' && PH.grp !== 'none') PL.grp = PH.grp; PL.pre = PH.pre = ''; PL.suf = PH.suf = ''; lo = Math.min(PL.val, PH.val); hi = Math.max(PL.val, PH.val);
        H.num.innerHTML = `${aff(m[1])}<span class="sx-n"><span class="sx-fin">${esc(fmtN(PL, PL.val))}</span><span class="sx-cnt a"></span></span><span>–</span><span class="sx-n"><span class="sx-fin">${esc(fmtN(PH, PH.val))}</span><span class="sx-cnt b"></span></span>${aff(m[4])}`; }
      fitW(H.num, 1300);
      const W = 1300, sc = scaleBox(H, data), span = Math.max(hi - lo, hi * 0.1 || 1), st = niceStep(span * 2.2);
      const d0 = Math.max(lo >= 0 ? 0 : -Infinity, Math.floor((lo - span * 0.6) / st) * st), d1 = Math.ceil((hi + span * 0.6) / st) * st, X = (v) => ((v - d0) / Math.max(1e-9, d1 - d0)) * W;
      const tr = el('div', 'sx-track'), band = el('div', 'sx-band'), mid = el('div', 'sx-mid'); sc.append(tr, band, mid); band.style.background = accentOf(data);
      const ticks = []; for (let v = d0; v <= d1 + 1e-9; v += st) { const t = el('div', 'sx-tk', esc(PL ? fmtN(Object.assign({}, PL, { dec: st < 1 ? PL.dec : 0, neg: false }), v) : String(v))); placeTag(t, X(v), W); sc.append(t); ticks.push(t); }
      const ca = H.num.querySelector('.sx-cnt.a'), cb = H.num.querySelector('.sx-cnt.b'), xm = X((lo + hi) / 2);
      return { num: H.num, anchorOf: () => band, rest: [sc, H.lab, H.B && H.B.e, H.src], update: (f) => {
        heroUpdate(H, f, { count: false }); const p = prog(T, f, B0); if (ca) { ca.textContent = fmtN(PL, PL.val * p); cb.textContent = fmtN(PH, PH.val * p); }
        sc.style.opacity = sp(T, f - T0 - 4).toFixed(3); ticks.forEach((t, i) => { t.style.opacity = lin(f, T0 + 6 + i * 2, 8).toFixed(3); });
        const k = sp(Object.assign({}, T, { z: Math.max(T.z, 0.8) }), f - B0 - 14), a = lerp(xm, X(lo), k), b = lerp(xm, X(hi), k);
        band.style.left = `${a.toFixed(1)}px`; band.style.width = `${Math.max(0, b - a).toFixed(1)}px`; band.style.opacity = f >= B0 + 14 ? 1 : 0; mid.style.left = `${xm.toFixed(1)}px`; mid.style.opacity = lin(f, B0 + 30, 8).toFixed(3);
      } };
    }); } };

  // 13 ─ Threshold: a reading against safe / warning / danger zones
  const zoneCols = (n, good) => { const c = n <= 1 ? ['positive'] : n === 2 ? ['positive', 'negative'] : n === 3 ? ['positive', 'secondary', 'negative'] : ['positive', 'secondary', 'mix', 'negative'];
    const L = c.map((x) => (x === 'mix' ? 'color-mix(in srgb, var(--secondary) 50%, var(--negative))' : `var(--${x})`)); while (L.length < n) L.push('var(--negative)'); return good === 'up' ? L.slice(0, n).reverse() : L.slice(0, n); };
  const dOf = (x) => Math.min(2, (String(x).split('.')[1] || '').length);
  V.threshold = { name: 'Threshold', min: 1, max: 1, duration: S1.dur,
    extra: { key: 'zones', ph: 'Zones: Normal 100, High 126, Very high (mark a middle good zone with *)', max: 60 },
    note: 'Threshold: a reading against zones (normal, high, very high). The needle travels to the value while it counts, settles in its zone, and the zone lights up with how far past the line it is.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const it = data.items[0], P = parse(it.detail), v = P.ok ? (P.neg ? -P.val : P.val) : 0;
      const Z = String(it.zones || '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const m = s.match(/^(.*?)\s*(\d[\d,]*(?:\.\d+)?)?\s*$/); const nm = (m[1] || '').trim(); return { good: /\*$/.test(nm), name: nm.replace(/\*$/, '').trim() || 'Zone', to: m[2] ? Number(m[2].replace(/,/g, '')) : null }; });
      if (!Z.length) Z.push({ name: 'Below', to: v || 1 }, { name: 'Above', to: null });
      if (Z[Z.length - 1].to != null) Z.push({ name: 'Above', to: null });
      const bounds = Z.filter((z) => z.to != null).map((z) => z.to), last = bounds[bounds.length - 1] || 1, d0 = 0, d1 = Math.max(last * 1.35, v * 1.12), W = 1300, X = (x) => clamp((x - d0) / (d1 - d0)) * W;
      const zi = Z.findIndex((z) => z.to == null || v < z.to), gi = Z.findIndex((z) => z.good), cols = gi < 0 ? zoneCols(Z.length, data.good || 'down') : Z.map((_, i) => [`var(--positive)`, `var(--secondary)`, `var(--negative)`][Math.min(2, Math.abs(i - gi))]);
      const ctx = zi > 0 ? `${Z[zi].name} · ${fmtN(Object.assign({}, P, { neg: false }), Math.abs(v - bounds[zi - 1]))} above ${fmtN(Object.assign({}, P, { neg: false, dec: dOf(bounds[zi - 1]) }), bounds[zi - 1])}` : `${Z[0].name}`;
      const H = hero(pos, it, Object.assign({}, data, { accent: data.accent || 'text' }), { ctx: '' }); fitW(H.num, 1300);
      const sc = scaleBox(H, data), segs = [], names = [];
      Z.forEach((z, i) => { const a = X(i ? bounds[i - 1] : d0), b = z.to == null ? W : X(z.to), s = el('div', 'sx-zone' + (i === Z.length - 1 ? ' last' : '')); s.style.cssText = `left:${a}px;width:${b - a}px;background:${cols[i]}`; sc.append(s); segs.push(s);
        const n = el('div', 'sx-zn', esc(z.name)); n.style.cssText = `left:${a}px;width:${b - a}px`; sc.append(n); names.push(n);
        if (z.to != null) { const t = el('div', 'sx-zb', esc(fmtN(Object.assign({}, P, { neg: false, dec: dOf(z.to) }), z.to))); t.style.left = `${b}px`; sc.append(t); } });
      const needle = el('div', 'sx-needle'); sc.append(needle);
      const chip = badge(ctx, data, cols[Math.max(0, zi)]); H.h.insertBefore(chip.e, H.src);
      const T = H.T;
      return { num: H.num, anchorOf: () => needle, rest: [sc, H.lab, chip.e, H.src], update: (f) => {
        const L = heroUpdate(H, f), p = prog(T, f, B0), on = lin(f, L, 10);
        sc.style.opacity = sp(T, f - T0 - 4).toFixed(3); needle.style.left = `${X(d0 + (v - d0) * p).toFixed(1)}px`; needle.style.opacity = lin(f, B0 - 4, 6).toFixed(3);
        segs.forEach((s, i) => { s.style.opacity = (i === zi ? 1 : 1 - 0.6 * on).toFixed(3); }); names.forEach((n, i) => { n.style.color = i === zi && on > 0.5 ? cols[i] : ''; n.style.fontWeight = i === zi && on > 0.5 ? '800' : ''; });
        chip.set(f, L - 4, T);
      } };
    }); } };


  // ═════════ Supporting elements: the big number plus what the narration adds around it ═════════
  const PAL = ['primary', 'secondary', 'positive', 'tertiary', 'quaternary'].map((c) => `var(--${c})`);
  const supHTML = (it) => { const P = parse(it.detail); return { P, html: `${String(it.detail || '').trim() ? `<div class="sx-sv">${numHTML(P)}</div>` : ''}<div class="sx-st">${esc(it.title)}</div>` }; };

  // 14 ─ Hero + Support: big number, change chip, label, then a row of small numbers with small text
  const S_SUP = single(LAND_MAX + 4 + 18 + 24 + 12);
  V.support = { name: 'Hero + Support', min: 2, max: 4, duration: S_SUP.dur, limits: { title: 40 },
    note: 'Hero + support: the big number lands with its change chip and line, then a row of two or three small numbers with short text rises under a divider: the details the narrator adds next.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const [h0, ...rest] = data.items, H = hero(pos, h0, data); fitW(H.num, 1500);
      const row = el('div', 'sx-sups'); H.h.append(row);
      const S = rest.map((it) => { const x = supHTML(it), e = el('div', 'sx-sup', x.html); row.append(e); return { e, P: x.P, cnt: e.querySelector('.sx-cnt') }; });
      return { num: H.num, targetOf: (i) => (i ? S[i - 1].e : H.num), rest: [H.lab, H.B && H.B.e, H.src, row], update: (f) => {
        const L = heroUpdate(H, f); row.style.opacity = '1'; row.style.borderTopColor = `color-mix(in srgb, var(--border) ${(lin(f, L - 4, 10) * 100).toFixed(0)}%, transparent)`;
        S.forEach((x, i) => { const at = L + 4 + i * 6; show(x.e, sp(H.T, f - at), 16); if (x.cnt && x.P.ok) x.cnt.textContent = fmtN(x.P, x.P.val * prog(H.T, f, at, 24)); });
      } };
    }, S_SUP); } };

  // 15 ─ Hero + Breakdown: the total, then what it is made of (stacked bar + legend with small numbers)
  const S_BD = single(LAND_MAX + 5 * 9 + 30);
  V.breakdown = { name: 'Hero + Breakdown', min: 2, max: 6, duration: S_BD.dur, limits: { title: 40 },
    note: 'Hero + breakdown: the total lands first, then a stacked bar fills part by part, left to right, and each part’s name, amount and share appear in the legend as its piece arrives.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const [h0, ...parts] = data.items, H = hero(pos, h0, data); fitW(H.num, 1500);
      const Ps = parts.map((x) => parse(x.detail)), vals = Ps.map((P) => (P.ok && !P.neg ? P.val : 0)), sum = vals.reduce((a, b) => a + b, 0) || 1, HP = parse(h0.detail);
      const total = Ps[0] && sameUnit(HP, Ps[0]) && HP.val > sum ? HP.val : sum;
      const wrap = el('div', 'sx-bd'), bar = el('div', 'sx-stack'), leg = el('div', 'sx-legend'); wrap.append(bar, leg); H.h.insertBefore(wrap, H.B ? H.B.e : H.src);
      const segs = parts.map((x, i) => { const g = el('i', 'sx-seg'); g.style.background = PAL[i % PAL.length]; bar.append(g);
        const li = el('div', 'sx-li', `<i style="background:${PAL[i % PAL.length]}"></i><b>${esc(x.title)}</b><span>${esc(full(Ps[i]))}</span><em>${Math.round((vals[i] / total) * 100)}%</em>`); leg.append(li); return { g, li, w: (vals[i] / total) * 100 }; });
      return { num: H.num, targetOf: (i) => (i ? segs[i - 1].li : H.num), anchorOf: (i) => (i ? segs[i - 1].g : H.num), rest: [H.lab, H.B && H.B.e, H.src, wrap], update: (f) => {
        const L = heroUpdate(H, f); wrap.style.opacity = '1'; bar.style.opacity = lin(f, L - 12, 8).toFixed(3);
        segs.forEach((x, i) => { const at = L - 4 + i * 9; x.g.style.width = `${(x.w * prog(H.T, f, at, 16)).toFixed(3)}%`; show(x.li, sp(H.T, f - at - 4), 12); });
      } };
    }, S_BD); } };

  // 16 ─ Hero + Trend: the line draws through the period and the big number follows it to the latest value
  const TR = 72, S_TR = single(B0 + TR + 34);
  V.trend = { name: 'Hero + Trend', min: 3, max: 8, duration: S_TR.dur, limits: { title: 12 },
    note: 'Hero + trend: a small line chart draws period by period while the big number travels with it, landing on the latest value; the change since the first period is worked out for the chip.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const items = data.items, n = items.length, Ps = items.map((x) => parse(x.detail)), vals = Ps.map((P) => (P.ok ? (P.neg ? -P.val : P.val) : 0)), last = items[n - 1];
      let chip = last.context || '';
      if (Ps.every((P) => sameUnit(P, Ps[0])) && vals[0] !== 0) { const pct = ((vals[n - 1] - vals[0]) / Math.abs(vals[0])) * 100; chip = `${pct >= 0 ? '+' : '−'}${Math.abs(pct).toFixed(Math.abs(pct) < 10 ? 1 : 0)}% since ${items[0].title || 'the start'}`; }
      const H = hero(pos, { detail: last.detail, title: last.title, context: '' }, data, { ctx: chip, noTrend: true }); fitW(H.num, 1300);
      const TM = trendOf(Object.assign({}, data, { trend: vals.join(',') })), C = chart(vals, items.map((x) => x.title), Ps.map(full), { W: 1200, H: TM && TM.mark ? 440 : 380, mark: TM && TM.mark, below: items.map((x, i) => (String(x.note || '').trim() ? i : -1)), xName: data.xAxis, yName: data.yAxis, pre: Ps[0].ok ? Ps[0].pre : '', suf: Ps[0].ok && !/\d/.test(Ps[0].suf) ? Ps[0].suf : '' });
      H.h.insertBefore(C.el, H.src); H.num.style.fontSize = '150px'; if (H.B) H.B.e.style.marginBottom = '6px';
      const dots = C.dots, G = C.G, svg = C.el;
      return { num: H.num, targetOf: (i) => G[i], anchorOf: (i) => dots[i], avoid: () => [...C.avoid(), H.B && H.B.e, H.lab].filter(Boolean), rest: [H.lab, H.B && H.B.e, H.src, svg], update: (f) => {
        const T = H.T, e = T.enter(sp(T, f - T0)); H.num.style.opacity = e.o.toFixed(3); H.num.style.transform = e.t; if (H.rule) H.rule.style.width = `${(outCubic(lin(f, T0, 14)) * H.num.offsetWidth).toFixed(1)}px`;
        svg.style.opacity = '1'; svg.style.setProperty('--ac', accentOf(data)); const k = prog(T, f, B0, TR), u = k * (n - 1), i = Math.min(n - 2, Math.floor(u));
        H.val(Math.abs(lerp(vals[i], vals[i + 1], u - i))); C.draw(k, lin(f, T0, 12), lin(f, B0 + TR - 4, 26));
        const L = B0 + TR; show(H.lab, sp(T, f - L + 10)); if (H.B) H.B.set(f, L - 4, T); show(H.src, sp(T, f - L - 4), 10);
      } };
    }, S_TR); } };

  // 17 ─ Hero + Facts: the number on the left, supporting points on the right, one per narration beat
  const factsS = { sch: (items, P) => XP.sequential(items, Bf(P)), dur: (n, P, items) => XP.sequential(items || [...Array(n)].map(() => ({})), Bf(P)).end + 50 + EXIT };
  V.facts = { name: 'Hero + Facts', min: 2, max: 4, duration: factsS.dur, limits: { title: 48 },
    note: 'Hero + facts: the number lands on the left, then each supporting point (an optional small number and a short line) slides in on the right on its own narration beat; the current point is bright, earlier ones step back.',
    build(stage, data, o) { const SS = XP.sequential(data.items, Bf(o.P)).starts; return scaffold(stage, data, o, (pos) => {
      const [h0, ...rest] = data.items, H = hero(pos, h0, data, { chartW: 760 }); H.h.style.alignItems = 'flex-start'; H.h.style.textAlign = 'left'; H.num.style.transformOrigin = '0 60%'; if (H.lab) H.lab.style.maxWidth = '760px'; fitW(H.num, 800);
      const list = el('div', 'sx-facts'); list.style.setProperty('--ac', accentOf(data)); pos.append(list);
      const R = rest.map((it, i) => { const x = supHTML(it), e = el('div', 'sx-fact', `<span class="sx-fi">${i + 1}</span><div>${x.html}</div>`); list.append(e); return { e, P: x.P, cnt: e.querySelector('.sx-cnt') }; });
      return { num: H.num, targetOf: (i) => (i ? R[i - 1].e : H.num), rest: [H.lab, H.B && H.B.e, H.src, list], update: (f) => {
        heroUpdate(H, f, { enterAt: SS[0] - 10, countAt: SS[0] - 4, labelAt: SS[0] + 4 }); list.style.opacity = '1';
        let act = 0; SS.forEach((s, i) => { if (f >= s) act = i; }); const endK = lin(f, SS[SS.length - 1] + 150, 20);
        R.forEach((x, i) => { const at = SS[i + 1], p = sp(H.T, f - at), dim = i + 1 < act ? 1 - 0.45 * (1 - endK) : 1;
          x.e.style.opacity = (clamp(p) * dim).toFixed(3); x.e.style.transform = `translateX(${((1 - clamp(p)) * 48).toFixed(1)}px)`; if (x.cnt && x.P.ok) x.cnt.textContent = fmtN(x.P, x.P.val * prog(H.T, f, at + 4, 24)); });
      } };
    }, factsS, { cy: anyFlag(data.items) ? 430 : 540 }); } };

  // 18 ─ Stat Sentence: the number inside the narrator's sentence, counted and marked where it is said
  const sentWords = (it) => String((it && it.title) || '').trim().split(/\s+/).filter(Boolean).length + 1;
  const sentAt = (items) => T0 + sentWords(items && items[0]) * 3 + Math.round(COUNT * 1.35) + 22;
  const sentS = { sch: (items, P) => XP.afterFill(items, Bf(P), sentAt(items)), dur: (n, P, items) => single(sentAt(items)).dur(n, P, items) };
  V.sentence = { name: 'Stat Sentence', min: 1, max: 1, duration: sentS.dur, limits: { title: 80 },
    note: 'Stat sentence: the narrator’s line builds word by word in large type; the number sits inside it (where you put #), counts as it is reached, then a marker sweeps under it.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const it = data.items[0], P = parse(it.detail), T = toneOf(data); let words = String(it.title || '').trim().split(/\s+/).filter(Boolean); if (!words.some((w) => w.includes('#'))) words = ['#', ...words];
      const box = el('div', 'sx-sent'); box.style.setProperty('--ac', accentOf(data)); pos.append(box);
      box.innerHTML = words.map((w) => (w.includes('#') ? `<span class="sx-w">${esc(w.split('#')[0])}<span class="sx-hl"><i class="sx-mk"></i><span class="sx-hn">${numHTML(P)}</span></span>${esc(w.split('#').slice(1).join('#'))}</span>` : `<span class="sx-w">${esc(w)}</span>`)).join(' ');
      const Wd = [...box.querySelectorAll('.sx-w')], hi = words.findIndex((w) => w.includes('#')), hl = box.querySelector('.sx-hl'), mk = box.querySelector('.sx-mk'), cnt = box.querySelector('.sx-cnt');
      const B = badge(it.context, data); if (B) pos.append(B.e);
      const TS = trendOf(data), ch = TS ? chart(TS.vals, TS.labels, TS.texts, { W: 1200, H: TS.mark ? 440 : 380, mark: TS.mark, xName: data.xAxis, yName: data.yAxis }) : null; if (ch) { ch.el.classList.add('slot'); ch.el.style.setProperty('--ac', accentOf(data)); pos.append(ch.el); }
      const src = data.metric ? el('div', 'sx-src', esc(data.metric)) : null; if (src) pos.append(src);
      const CA = T0 + hi * 3 + 4, L = CA + countLen(T);
      return { num: hl, rest: [box, B && B.e, src], update: (f) => {
        box.style.opacity = '1';
        Wd.forEach((w, i) => { const p = sp(T, f - T0 - i * 3); w.style.opacity = clamp(p * 1.4).toFixed(3); w.style.transform = `translateY(${((1 - clamp(p)) * 0.35).toFixed(3)}em)`; });
        if (cnt && P.ok) cnt.textContent = fmtN(P, P.val * prog(T, f, CA)); mk.style.width = `${(outCubic(lin(f, L - 6, 14)) * 104).toFixed(1)}%`;
        if (B) B.set(f, L + 2, T); show(src, sp(T, f - L - 8), 10); if (ch) { const a = lin(f, L + 2, 12); ch.el.style.opacity = a.toFixed(3); ch.draw(prog(T, f, L + 10, 48), a, lin(f, L + 52, 26)); }
      } };
    }, sentS); } };


  // ═════════ More explainer formats: share, score, ranking, familiar size, waterfall, rating, live count ═════════
  // 19 ─ Donut Share: one share on a ring, or 2–5 slices of a whole (DonutRing look: slim ring, slices sweep clockwise)
  const S_DN = single(LAND_MAX + 5 * 12 + 24);
  V.donut = { name: 'Donut Share', min: 1, max: 5, duration: S_DN.dur, limits: { title: 28, detail: 10 },
    note: 'Donut share: a slim ring. One value sweeps its share of the whole; two to five values sweep in clockwise one after another, with a legend of name, amount and share. The centre counts the first share.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const items = data.items, n = items.length, T = toneOf(data), Ps = items.map((x) => parse(x.detail)), raw = Ps.map((P) => (P.ok && !P.neg ? P.val : 0));
      const one = n === 1, tot = raw.reduce((a, b) => a + b, 0) || 1, fr = one ? [clamp(raw[0] / 100)] : raw.map((v) => v / tot);
      const SZ = 520, R0 = SZ / 2, th = R0 * 0.18, r = R0 - th / 2, cols = one ? [accentOf(data)] : items.map((_, i) => PAL[i % PAL.length]);
      let acc = 0; const segs = fr.map((x, i) => { const s0 = acc; acc += x; return { s0, x, c: cols[i] }; });
      const wrap = el('div', 'sx-donut' + (one ? ' one' : '')); wrap.style.setProperty('--ac', accentOf(data)); pos.append(wrap);
      const box = el('div', 'sx-dring', `<svg width="${SZ}" height="${SZ}" viewBox="0 0 ${SZ} ${SZ}"><circle cx="${R0}" cy="${R0}" r="${r}" class="trk" stroke-width="${th}"/>${segs.map((x) => `<circle cx="${R0}" cy="${R0}" r="${r}" class="sl" style="stroke:${x.c}" stroke-width="${th}" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 ${R0} ${R0})"/>`).join('')}</svg>`);
      box.style.cssText = `width:${SZ}px;height:${SZ}px`; wrap.append(box);
      const arcs = [...box.querySelectorAll('.sl')], anc = segs.map((x) => { const a = (x.s0 + x.x / 2) * 2 * Math.PI - Math.PI / 2, i = el('i', 'sx-anc'); i.style.left = `${R0 + r * Math.cos(a)}px`; i.style.top = `${R0 + r * Math.sin(a)}px`; box.append(i); return i; });
      const lead = one ? Ps[0] : parse(`${Math.round(fr[0] * 100)}%`), ctr = el('div', 'sx-ctr', `<div class="sx-cv">${numHTML(lead)}</div>${one ? '' : `<div class="sx-cl2">${esc(items[0].title)}</div>`}`); box.append(ctr);
      const ccnt = ctr.querySelector('.sx-cnt'); fitW(ctr.querySelector('.sx-cv'), SZ - th * 2 - 70);
      const side = el('div', 'sx-dside'); wrap.append(side); let lab = null, B = null; const rows = [];
      if (one) { lab = el('div', 'sx-lab', esc(items[0].title)); side.append(lab); B = badge(items[0].context, data); if (B) side.append(B.e); }
      else items.forEach((x, i) => { const rw = el('div', 'sx-li', `<i style="background:${cols[i]}"></i><b>${esc(x.title)}</b><span>${esc(full(Ps[i]))}</span>${Ps[i].ok && Ps[i].suf.trim() === '%' ? '' : `<em>${Math.round(fr[i] * 100)}%</em>`}`); side.append(rw); rows.push(rw); });
      const CF = countLen(T);
      return { num: ctr, targetOf: (i) => (one ? box : rows[i]), anchorOf: (i) => anc[i], rest: [wrap], update: (f) => {
        wrap.style.opacity = '1'; const e = T.enter(sp(T, f - T0)); box.style.opacity = e.o.toFixed(3); box.style.transform = e.t;
        segs.forEach((x, i) => { const at = B0 + i * 12, k = prog(T, f, at, one ? CF : 20), len = Math.max(0, x.x * 100 * k - (one ? 0 : 0.5)); arcs[i].setAttribute('stroke-dasharray', `${len.toFixed(3)} 100`); arcs[i].setAttribute('stroke-dashoffset', (-x.s0 * 100).toFixed(3)); if (rows[i]) show(rows[i], sp(T, f - at - 4), 12); });
        if (ccnt && lead.ok) ccnt.textContent = fmtN(lead, lead.val * prog(T, f, B0, one ? CF : 20));
        if (one) { show(lab, sp(T, f - B0 - 10)); if (B) B.set(f, B0 + CF - 8, T); }
      } };
    }, S_DN); } };

  // 20 ─ Gauge: a score on a semi-circle scale (Gauge look: thick rounded arc, knob, min / max), coloured by how good it is
  V.gauge = { name: 'Gauge', min: 1, max: 1, duration: S1.dur,
    extra: { key: 'range', ph: 'Scale min–max (e.g. 300–900; empty = 0–100)', max: 24 },
    note: 'Gauge: a score on a semi-circle scale. The arc sweeps from the minimum while the number counts; its colour moves from warning to good as it goes, and the knob settles on the value.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const it = data.items[0], H = hero(pos, it, data, { chartW: 900 }), P = H.P, v = P.ok ? (P.neg ? -P.val : P.val) : 0, T = H.T;
      const m = String(it.range || '').match(/(-?\d[\d,]*(?:\.\d+)?)\s*(?:–|-|—|to)\s*(-?\d[\d,]*(?:\.\d+)?)/), num0 = (x) => Number(x.replace(/,/g, ''));
      const mn = m ? num0(m[1]) : 0, mx = m ? num0(m[2]) : 100, q = clamp((v - mn) / ((mx - mn) || 1));
      const zc = (x) => { const g = (data.good || 'up') === 'up' ? x : 1 - x; return g < 0.4 ? 'var(--negative)' : g < 0.7 ? 'var(--secondary)' : 'var(--positive)'; };
      const GW = 700, GH = 400, cx = GW / 2, cy = 360, th = 56, r = 300 - th / 2, arc = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
      const gw = el('div', 'sx-gauge', `<svg width="${GW}" height="${GH}" viewBox="0 0 ${GW} ${GH}"><path d="${arc}" class="trk" stroke-width="${th}"/><path d="${arc}" class="fil" stroke-width="${th}" pathLength="1" stroke-dasharray="0 1"/><circle class="kn" r="13"/>` +
        `<text class="gt" x="${cx - r}" y="${cy + 48}">${esc(mn.toLocaleString('en-IN'))}</text><text class="gt" x="${cx + r}" y="${cy + 48}">${esc(mx.toLocaleString('en-IN'))}</text></svg>`);
      gw.style.cssText = `width:${GW}px;height:${GH}px`; H.h.prepend(gw); const nb = el('div', 'sx-gnum'); nb.append(H.num); gw.append(nb); H.num.style.fontSize = '128px'; fitW(H.num, 2 * (r - th) - 40);
      const fil = gw.querySelector('.fil'), kn = gw.querySelector('.kn');
      return { num: H.num, anchorOf: () => kn, rest: [gw, H.lab, H.B && H.B.e, H.src], update: (f) => {
        heroUpdate(H, f); gw.style.opacity = T.enter(sp(T, f - T0)).o.toFixed(3);
        const k = q * prog(T, f, B0), th0 = Math.PI + Math.PI * k; fil.setAttribute('stroke-dasharray', `${k.toFixed(4)} 1`); fil.style.stroke = zc(k);
        kn.setAttribute('cx', (cx + r * Math.cos(th0)).toFixed(1)); kn.setAttribute('cy', (cy + r * Math.sin(th0)).toFixed(1)); kn.style.opacity = f >= B0 ? 1 : 0;
      } };
    }); } };

  // 21 ─ Ranking: 3–6 items sorted for you; revealed from the bottom of the list up to #1, the leader in the accent
  const rkEnd = (n) => B0 + n * 14 + 30, rkDur = (n, P, items) => Math.max(rkEnd(n) + 66, XP.afterFill(items || [], Bf(P), rkEnd(n)).end + 30) + EXIT;
  V.ranking = { name: 'Ranking', min: 3, max: 6, duration: rkDur, limits: { title: 24, detail: 10 },
    note: 'Ranking: three to six items, sorted for you. They are revealed in order, number one first and on down the list, each bar growing to its value; the leader takes the accent.',
    build(stage, data, o) {
      const items = data.items, n = items.length, T = toneOf(data), hd = head(stage, data), pos = mkPos(stage), Ps = items.map((x) => parse(x.detail));
      const vals = Ps.map((P) => (P.ok && !P.neg ? P.val : 0)), order = [...items.keys()].sort((a, b) => vals[b] - vals[a]), mx = Math.max(...vals) || 1;
      const box = el('div', 'sx-rank'); box.style.setProperty('--ac', accentOf(data)); pos.append(box); const rows = [];
      order.forEach((idx, rk) => { const e = el('div', 'sx-rk' + (rk === 0 ? ' lead' : ''), `<span class="sx-rn">${rk + 1}</span><span class="sx-rl">${esc(items[idx].title)}</span><span class="sx-rt"><i></i></span><span class="sx-rv">${esc(full(Ps[idx]))}</span>`); box.append(e); rows[idx] = { e, rk, bar: e.querySelector('.sx-rt i'), w: vals[idx] / mx }; });
      const xn = data.xAxis ? el('div', 'sx-xname', esc(data.xAxis)) : null; if (xn) { xn.style.marginTop = '6px'; box.append(xn); }
      const flag = anyFlag(items); place(stage, pos, flag ? 430 : 540, flag ? 830 : 1020);
      const fe = rkEnd(n), sch = XP.afterFill(items, Bf(o.P), fe), D = rkDur(n, o.P, items);
      const xu = XP.attach(stage, items, (i) => rows[i].e, sch.windows, { anchorOf: (i) => rows[i].bar, camera: false });
      const ex = exiter(stage, D, Object.assign({}, data, { exit: data.exit === 'chip' ? 'fade' : data.exit }), null, []);
      return (f) => { hd(f); if (xn) xn.style.opacity = lin(f, T0, 12).toFixed(3);
        rows.forEach((x) => { const at = B0 + x.rk * 14, p = sp(T, f - at); x.e.style.opacity = clamp(p * 1.4).toFixed(3); x.e.style.transform = `translateX(${((1 - clamp(p)) * -40).toFixed(1)}px)`; x.bar.style.width = `${(x.w * 100 * prog(T, f, at + 4, 22)).toFixed(2)}%`; });
        xu(f); ex(f); };
    } };

  // 22 ─ Size Compare: a big quantity in familiar terms ("2,400 sq ft ≈ 2.7 badminton courts")
  const S_EQ = single(LAND_MAX + 14 + 12 * 7 + 12);
  V.sizeCompare = { name: 'Size Compare', min: 1, max: 1, duration: S_EQ.dur,
    extra: { key: 'equals', ph: 'In familiar terms: 2.7 badminton courts', max: 40 },
    note: 'Size compare: makes a big or abstract quantity feel real. After the value lands, a row of tiles fills one by one (a part-tile for a fraction) while “≈ 2.7 badminton courts” counts up underneath.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const it = data.items[0], H = hero(pos, it, data); fitW(H.num, 1500); const T = H.T;
      const m = String(it.equals || '').match(/^\s*[≈~]?\s*(\d[\d,]*(?:\.\d+)?)\s*[×x]?\s*(.*)$/), q = m ? Number(m[1].replace(/,/g, '')) : 0, noun = m ? m[2].trim() : '';
      const unit = q > 20 ? Math.ceil(q / 10) : 1, N = q > 0 ? Math.ceil(q / unit) : 0, QP = parse(m ? m[1] : '0');
      const cap = el('div', 'sx-eqc', `≈ <b>${numHTML(QP)}</b> ${esc(noun)}${unit > 1 ? `<small>1 tile = ${esc(unit.toLocaleString('en-IN'))}</small>` : ''}`), row = el('div', 'sx-eq');
      const tiles = [...Array(N)].map((_, i) => { const t = el('i', 'sx-tile', '<span></span>'); row.append(t); return { t, f: t.firstChild, w: clamp(q / unit - i) }; });
      H.h.insertBefore(cap, H.B ? H.B.e : H.src); H.h.insertBefore(row, H.B ? H.B.e : H.src); const ccnt = cap.querySelector('.sx-cnt');
      return { num: H.num, anchorOf: () => (tiles.length ? tiles[tiles.length - 1].t : H.num), rest: [H.lab, H.B && H.B.e, H.src, cap, row], update: (f) => {
        const L = heroUpdate(H, f); show(cap, sp(T, f - L - 2), 14); row.style.opacity = '1'; if (ccnt && QP.ok) ccnt.textContent = fmtN(QP, QP.val * prog(T, f, L + 6, Math.min(60, 10 + N * 7)));
        tiles.forEach((x, i) => { const at = L + 6 + i * 7, p = springZ((f - at) / FPS, 12, T.z >= 1 ? 1 : 0.6); x.t.style.opacity = clamp(p * 2).toFixed(3); x.t.style.transform = `scale(${(0.6 + 0.4 * p).toFixed(4)})`; x.f.style.width = `${(x.w * 100 * prog(T, f, at + 3, 12)).toFixed(1)}%`; });
      } };
    }, S_EQ); } };

  // 23 ─ Waterfall: how a start value becomes a total through gains and losses (WaterfallChart look)
  const wfEnd = (n) => B0 + n * 12 + 30, wfDur = (n, P, items) => Math.max(wfEnd(n) + 70, XP.afterFill(items || [], Bf(P), wfEnd(n)).end + 30) + EXIT;
  V.waterfall = { name: 'Waterfall', min: 3, max: 7, duration: wfDur, limits: { title: 16, detail: 12 },
    note: 'Waterfall: how a starting value becomes a total. The first bar is the start, each “+” or “−” step floats up or down from the running total, and a last item with no value becomes the total, worked out for you.',
    build(stage, data, o) {
      const items = data.items, n = items.length, T = toneOf(data), hd = head(stage, data), pos = mkPos(stage), Ps = items.map((x) => parse(x.detail));
      const sv = (i) => (Ps[i].ok ? (/^\s*[−-]/.test(String(items[i].detail)) || Ps[i].neg ? -1 : 1) * Ps[i].val : 0);
      const pre0 = Ps[0].ok ? Ps[0].pre.replace(/[−+-]/g, '') : '', suf0 = Ps[0].ok ? Ps[0].suf : '', fv = (v) => `${v < 0 ? '−' : ''}${pre0}${Math.abs(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}${suf0}`;
      let run = 0; const bars = items.map((it, i) => { const total = i === n - 1 && !String(it.detail || '').trim();
        if (i === 0) { run = sv(0); return { kind: 'anchor', a: 0, b: run, t: fv(run) }; }
        if (total) return { kind: 'total', a: 0, b: run, t: fv(run) };
        const d = sv(i), a = run; run += d; return { kind: d >= 0 ? 'up' : 'down', a, b: run, t: String(it.detail).trim() }; });
      const lo = Math.min(0, ...bars.map((x) => Math.min(x.a, x.b))), hi = Math.max(...bars.map((x) => Math.max(x.a, x.b))), st = nice4((hi - lo) || 1), y0 = Math.floor(lo / st) * st, y1 = Math.max(y0 + st, Math.ceil(hi / st) * st);
      const W = 1400, Hh = 560, tf = (v) => `${pre0}${v.toLocaleString('en-IN')}${suf0}`, ticks = []; for (let v = y0; v <= y1 + st / 1000; v += st) ticks.push(+v.toFixed(6));
      const L = (data.yAxis ? 58 : 0) + Math.max(...ticks.map((t) => tf(t).length)) * 12.4 + 20, R = W - 20, Tp = 60, Bt = Hh - (data.xAxis ? 100 : 60), slot = (R - L) / n, bw = Math.min(150, slot * 0.58);
      const Y = (v) => Bt - ((v - y0) / (y1 - y0)) * (Bt - Tp), X = (i) => L + slot * i + (slot - bw) / 2;
      const col = { anchor: 'var(--text-muted)', up: 'var(--positive)', down: 'var(--negative)', total: accentOf(data) };
      const svg = `<svg width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" style="overflow:visible"><g class="axes">${ticks.map((v, i) => `${i ? `<line class="gl" x1="${L}" x2="${R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/>` : ''}<text class="yt" x="${L - 14}" y="${(Y(v) + 7).toFixed(1)}">${esc(tf(v))}</text>`).join('')}<line class="ax" x1="${L}" x2="${R}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}"/>` +
        `${data.yAxis ? `<text class="an" transform="translate(24 ${((Tp + Bt) / 2).toFixed(1)}) rotate(-90)">${esc(data.yAxis)}</text>` : ''}${data.xAxis ? `<text class="an" x="${((L + R) / 2).toFixed(1)}" y="${Hh - 12}">${esc(data.xAxis)}</text>` : ''}</g>` +
        bars.map((x, i) => { const top = Y(Math.max(x.a, x.b)), h = Math.max(3, Math.abs(Y(x.a) - Y(x.b))), org = Y(x.kind === 'down' ? Math.max(x.a, x.b) : Math.min(x.a, x.b));
          return `<g class="wf"><rect class="wb" x="${X(i).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="10" style="fill:${col[x.kind]};transform-origin:${(X(i) + bw / 2).toFixed(1)}px ${org.toFixed(1)}px"/>` +
            `<text class="wv" x="${(X(i) + bw / 2).toFixed(1)}" y="${(top - 14).toFixed(1)}" style="fill:${x.kind === 'up' || x.kind === 'down' ? col[x.kind] : 'var(--text)'}">${esc(x.t)}</text>` +
            `${i < n - 1 ? `<line class="wc" x1="${(X(i) + bw).toFixed(1)}" x2="${X(i + 1).toFixed(1)}" y1="${Y(x.b).toFixed(1)}" y2="${Y(x.b).toFixed(1)}"/>` : ''}<text class="tx" x="${(X(i) + bw / 2).toFixed(1)}" y="${(Bt + 40).toFixed(1)}">${esc(items[i].title)}</text></g>`; }).join('') + '</svg>';
      const box = el('div', 'sx-chart sx-wf', svg); box.style.setProperty('--ac', accentOf(data)); pos.append(box);
      const G = [...box.querySelectorAll('.wf')], ax = box.querySelector('.axes'), flag = anyFlag(items); place(stage, pos, flag ? 440 : 560, flag ? 830 : 1020);
      const fe = wfEnd(n), sch = XP.afterFill(items, Bf(o.P), fe), D = wfDur(n, o.P, items);
      const xu = XP.attach(stage, items, (i) => G[i], sch.windows, { anchorOf: (i) => G[i].querySelector('.wb'), camera: false });
      const ex = exiter(stage, D, Object.assign({}, data, { exit: data.exit === 'chip' ? 'fade' : data.exit }), null, []);
      return (f) => { hd(f); ax.style.opacity = lin(f, T0, 12).toFixed(3);
        G.forEach((g, i) => { const at = B0 + i * 12, k = prog(T, f, at, 16), rb = g.querySelector('.wb'); rb.style.transform = `scaleY(${k.toFixed(4)})`; rb.style.opacity = f >= at ? 1 : 0;
          g.querySelector('.wv').style.opacity = lin(f, at + 10, 8).toFixed(3); g.querySelector('.tx').style.opacity = lin(f, at, 8).toFixed(3); const c = g.querySelector('.wc'); if (c) c.style.opacity = lin(f, at + 14, 8).toFixed(3); });
        xu(f); ex(f); };
    } };

  // 24 ─ Rating: stars fill to the score while it counts (Rating look), with the review count under it
  const STAR = '12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3';
  V.rating = { name: 'Rating', min: 1, max: 1, duration: S1.dur,
    extra: { key: 'count', ph: 'e.g. from 12,480 reviews', max: 30 },
    note: 'Rating: the score counts up while the stars fill one after another (the last one partly), then the line and the review count settle under it. Takes “4.8” or “4.8/5”.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const it = data.items[0], raw = String(it.detail || ''), mxs = Number((raw.match(/\/\s*(\d+)/) || [])[1]) || 5, stars = Math.min(10, mxs);
      const H = hero(pos, { detail: raw.split('/')[0], title: it.title, context: it.context }, data), T = H.T, v = clamp(H.P.ok ? H.P.val : 0, 0, mxs);
      H.num.append(el('span', 'sx-of', `/${mxs}`));
      const ss = stars > 5 ? 64 : 92, row = el('div', 'sx-stars'); row.style.setProperty('--ss', `${ss}px`);
      const S = [...Array(stars)].map(() => { const e = el('span', 'sx-star', `<svg viewBox="0 0 24 24"><polygon class="trk" points="${STAR}"/></svg><span class="f"><svg viewBox="0 0 24 24"><polygon class="fil" points="${STAR}"/></svg></span>`); row.append(e); return { e, f: e.querySelector('.f') }; });
      H.h.insertBefore(row, H.num.nextSibling); const cnt = it.count ? el('div', 'sx-cnt2', esc(it.count)) : null; if (cnt) H.h.insertBefore(cnt, H.lab ? H.lab.nextSibling : H.B ? H.B.e : H.src);
      return { num: H.num, anchorOf: () => S[Math.max(0, Math.ceil(v) - 1)].e, rest: [row, H.lab, cnt, H.B && H.B.e, H.src], update: (f) => {
        const L = heroUpdate(H, f), p = prog(T, f, B0) * v * (stars / mxs); row.style.opacity = '1';
        S.forEach((x, i) => { const w = clamp(p - i); x.f.style.width = `${(w * 100).toFixed(1)}%`; const pop = w > 0 && w < 1 ? 1.08 : 1; x.e.style.transform = `scale(${pop})`; x.e.style.opacity = lin(f, T0 + i * 2, 8).toFixed(3); });
        show(cnt, sp(T, f - L), 10);
      } };
    }); } };

  // 25 ─ Live Counter: a running total that ticks up in real time while the viewer watches ("since you started watching")
  V.live = { name: 'Live Counter', min: 1, max: 1, duration: S1.dur,
    note: 'Live counter: a running total that ticks up at its real rate while the viewer watches (a rate like “12/s” or “3,400/min”), under a LIVE marker. A hook that makes a rate feel physical.',
    build(stage, data, o) { return scaffold(stage, data, o, (pos) => {
      const it = data.items[0], raw = String(it.detail || ''), m = raw.match(/(\d[\d,]*(?:\.\d+)?)\s*(?:\/|per|every|a|an)?\s*(s|sec|second|min|minute|h|hr|hour|day)s?\b/i);
      const per = { s: 1, sec: 1, second: 1, min: 60, minute: 60, h: 3600, hr: 3600, hour: 3600, day: 86400 }, rate = m ? Number(m[1].replace(/,/g, '')) / (per[m[2].toLowerCase()] || 1) : (parse(raw).val || 1);
      const D = S1.dur(1, o.P, data.items), fin = Math.round((rate * Math.max(0, D - B0)) / FPS);
      const ctx = it.context || (rate >= 1 ? `≈ ${(+rate.toFixed(1)).toLocaleString('en-IN')} every second` : `≈ ${(+(rate * 60).toFixed(1)).toLocaleString('en-IN')} every minute`);
      const H = hero(pos, { detail: fin.toLocaleString('en-IN'), title: it.title, context: ctx }, data), T = H.T;
      const pill = el('div', 'sx-live', '<i></i>LIVE · since this video started'); H.h.prepend(pill);
      return { num: H.num, rest: [pill, H.lab, H.B && H.B.e, H.src], update: (f) => {
        heroUpdate(H, f, { count: false }); H.val(Math.floor((rate * Math.max(0, f - B0)) / FPS)); show(pill, sp(T, f - T0), 10);
        pill.firstChild.style.opacity = (0.35 + 0.65 * (0.5 + 0.5 * Math.cos(f / 5))).toFixed(3);
      } };
    }); } };

  // ═════════ 26 ─ One Stat: one template for every stat use case (see ONE-STAT-USE-CASES.md) ═════════
  // Item 1 is the big number. The shape of its value decides how it builds:
  //   "₹4 Cr → ₹19 Cr" change (the old value is shown, the new one counts on from it, the change chip is worked out)
  //   "₹1,800–2,400"   range (both ends count, a band opens on a scale)
  //   "3 in 10"        part of a whole (people light up beside the number)
  //   "Every 3 min"    frequency (a clock ring sweeps and pulses)
  //   anything else    counts up and lands.
  // Optional slots, each shown only when it is filled: goal (progress bar), zones (reading on a scale), equals (≈ a familiar size),
  // trend (line chart with an optional callout). Items 2–6 are the "more numbers"; the "Numbers 2–6 show as" option lays them out as
  // a row of small numbers, points one per beat, parts of the big number, compare bars, or a ranked list.
  const shapeOf = (raw) => {
    raw = String(raw || '').trim(); let m = raw.match(/^(.+?)\s*(?:→|->)\s*(.+)$/);
    if (m) return { kind: 'change', a: m[1].trim(), b: m[2].trim() };
    m = raw.match(/(\d+(?:\.\d+)?)\s*(?:in|out of)\s*(\d+)/i); if (m) return { kind: 'ratio', a: Number(m[1]), b: Math.max(1, Number(m[2])) };
    m = raw.match(/^([^\d−-]*?)(\d[\d,]*(?:\.\d+)?)\s*(?:–|—|-|to)\s*(\d[\d,]*(?:\.\d+)?)(.*)$/i); if (m) return { kind: 'range', m };
    if (/^every\b/i.test(raw)) return { kind: 'every' };
    return { kind: 'count' };
  };
  const MORE = { row: 7, points: 26, parts: 9, bars: 12, ranked: 12 };
  const moreOf = (data) => (data && MORE[data.more] ? data.more : 'row');
  const oneStart = (items, data) => { items = items || []; const n = Math.max(0, items.length - 1), k = shapeOf(items[0] && items[0].detail).kind;
    return LAND_MAX + 14 + (k === 'change' ? 12 : k === 'ratio' ? 16 : 0) + (data && trendOf(data) ? 60 : 0) + (n ? 10 + n * MORE[moreOf(data)] + 16 : 0); };
  const oneDur = (n, P, items, data) => { const s = oneStart(items, data), sch = XP.afterFill(items || [], Bf(P), s); return Math.max(s + 96, sch.end + 24) + EXIT; };
  V.oneStat = { name: 'One Stat', min: 1, max: 6, duration: oneDur, limits: { title: 60, detail: 18 },
    note: 'One stat, every use case: the big number counts and lands with its line and chip; the shape of the value picks the build (change “A → B”, range “A–B”, “1 in X”, “Every N min”), and only the slots you fill appear: goal bar, zones, ≈ familiar size, trend chart, and up to five more numbers as a row, points, parts, bars or a ranking.',
    build(stage, data, o) {
      const items = data.items, it = items[0], sh = shapeOf(it.detail), more = moreOf(data), rest = items.slice(1), T = toneOf(data), s0 = oneStart(items, data);
      const S = { sch: (its, P) => XP.afterFill(its, Bf(P), s0), dur: (n, P, its) => oneDur(n, P, its, data) };
      const side = sh.kind === 'ratio' || sh.kind === 'every' || (more === 'points' && rest.length > 0);
      return scaffold(stage, data, o, (pos) => {
        pos.style.setProperty('--ac', accentOf(data));
        // ── the value: change works out its own chip ──
        let PA = null, PB = null, hv = it, ctx = String(it.context || '').trim(), ctxCol = null;
        if (sh.kind === 'change') { PA = parse(sh.a); PB = parse(sh.b); hv = Object.assign({}, it, { detail: sh.b });
          if (sameUnit(PA, PB) && PA.val !== 0 && !/^[+\-−▲▼]/.test(ctx)) { const sa = PA.neg ? -PA.val : PA.val, sb = PB.neg ? -PB.val : PB.val, r = sb / sa, pct = ((sb - sa) / Math.abs(sa)) * 100;
            ctx = `${r >= 2 ? `▲ ${r.toFixed(1)}×` : `${pct >= 0 ? '+' : '−'}${Math.abs(pct).toFixed(Math.abs(pct) < 10 ? 1 : 0)}%`} ${ctx || 'since then'}`.trim(); } }
        const VP = parse(hv.detail), v = VP.ok ? (VP.neg ? -VP.val : VP.val) : 0, plainNum = sh.kind === 'count' || sh.kind === 'change';
        // ── goal slot (works out "76% of goal" / "+22% over goal" when there is no chip) ──
        const G = parse(data.goal), goalOn = plainNum && VP.ok && G.ok && G.val > 0 && (sameUnit(VP, G) || (!G.pre.trim() && !G.suf.trim()));
        const over = goalOn && v > G.val, gTop = goalOn ? (over ? v * 1.08 : G.val) : 1;
        if (goalOn && !ctx) { const pct = (v / G.val) * 100; ctx = over ? `+${(pct - 100).toFixed(pct - 100 < 10 ? 1 : 0)}% over goal` : `${pct.toFixed(pct < 10 ? 1 : 0)}% of goal`; }
        // ── zones slot (works out "Diabetes · 14 above 126" when there is no chip) ──
        const ZZ = String(data.zones || '').split(',').map((s) => s.trim()).filter(Boolean), zonesOn = plainNum && !goalOn && VP.ok && ZZ.length > 0;
        let Z = [], zb = [], zi = 0, zcols = [], zd1 = 1;
        if (zonesOn) { Z = ZZ.map((s) => { const m = s.match(/^(.*?)\s*(\d[\d,]*(?:\.\d+)?)?\s*$/), nm = (m[1] || '').trim(); return { good: /\*$/.test(nm), name: nm.replace(/\*$/, '').trim() || 'Zone', to: m[2] ? Number(m[2].replace(/,/g, '')) : null }; });
          if (Z[Z.length - 1].to != null) Z.push({ name: 'Above', to: null });
          zb = Z.filter((z) => z.to != null).map((z) => z.to); zd1 = Math.max((zb[zb.length - 1] || 1) * 1.35, v * 1.12);
          zi = Math.max(0, Z.findIndex((z) => z.to == null || v < z.to)); const gi = Z.findIndex((z) => z.good);
          zcols = gi < 0 ? zoneCols(Z.length, data.good || 'down') : Z.map((_, i) => ['var(--positive)', 'var(--secondary)', 'var(--negative)'][Math.min(2, Math.abs(i - gi))]);
          if (!ctx) { ctx = zi > 0 ? `${Z[zi].name} · ${fmtN(Object.assign({}, VP, { neg: false }), Math.abs(v - zb[zi - 1]))} above ${fmtN(Object.assign({}, VP, { neg: false, dec: dOf(zb[zi - 1]) }), zb[zi - 1])}` : Z[0].name; ctxCol = zcols[zi]; } }

        // ── beside the number: people for "X in Y", a clock ring for "Every …" ──
        let lead = null, units = [], on = 0, N = 0, ring = null, HL = 0, LN = 0, hs = 0, stq = 0;
        if (sh.kind === 'ratio') { lead = el('div', 'sx-units'); N = sh.b; on = Math.round(sh.a); const icons = N <= 20; if (!icons) { N = 100; on = Math.round((sh.a / sh.b) * 100); } on = clamp(on, 0, N);
          const cols = icons ? (N <= 10 ? N : Math.ceil(N / 2)) : 10, sz = icons ? Math.min(130, Math.floor(760 / cols) - 12) : 30;
          lead.style.cssText = `grid-template-columns:repeat(${cols}, ${sz}px);gap:${icons ? 12 : 14}px`;
          units = [...Array(N)].map(() => { const u = el('div', 'sx-u', icons ? U.icon('user', sz, 1.8) : `<i class="sx-dot" style="width:${sz}px;height:${sz}px;display:block;background:currentColor"></i>`); lead.append(u); return u; });
          stq = N > 20 ? 0.4 : 1.5; HL = T0 + Math.round(N * stq) + 8; hs = Math.min(5, 36 / Math.max(1, on)); LN = HL + Math.round(on * hs); }
        if (sh.kind === 'every') { lead = ring = el('div', 'sx-ring', `<svg class="ring" width="240" height="240"><circle cx="120" cy="120" r="108" fill="none" stroke="color-mix(in srgb, var(--text-muted) 22%, transparent)" stroke-width="12"/><circle class="arc" cx="120" cy="120" r="108" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round"/></svg>${U.icon('clock', 84, 2)}<i class="sx-pulse"></i>`); }
        if (lead) pos.append(lead);

        // ── the big number (StatCounter block) ──
        const H = hero(pos, hv, data, { ctx, ctxCol, chartW: side ? 820 : 1200 }), W = 1300;
        if (side) { H.h.style.alignItems = 'flex-start'; H.h.style.textAlign = 'left'; H.num.style.transformOrigin = '0 60%'; if (H.lab) H.lab.style.maxWidth = '820px'; }
        const stacked = rest.length && more !== 'points';
        if (H.chart && stacked) H.num.style.fontSize = '120px'; else if (stacked) H.num.style.fontSize = '150px';
        let fr = null; if (sh.kind === 'change') { fr = el('div', 'sx-from', `<span class="sx-fw">from</span><span class="sx-fo">${esc(full(PA))}<i class="sx-strike"></i></span>`); H.h.insertBefore(fr, H.num); }
        const eqT = String(data.equals || '').trim().replace(/^(≈|~|about)\s*/i, ''), eq = eqT ? el('div', 'sx-eq', `<b>≈</b> ${esc(eqT)}`) : null;
        if (eq) H.h.insertBefore(eq, H.B ? H.B.e : H.chart ? H.chart.el : H.src);

        // ── scale slots under the number: goal bar, zones, or the range band ──
        let GS = null;
        if (goalOn) { const sc = scaleBox(H, data), tr = el('div', 'sx-track'), fill = el('div', 'sx-fill'), ov = el('div', 'sx-over'); tr.append(fill, ov); sc.append(tr);
          const gx = (G.val / gTop) * W, mk = el('div', 'sx-mark'), tag = el('div', 'sx-tag', `Goal ${esc(full(G))}`); mk.style.left = `${gx}px`; placeTag(tag, gx, W); sc.append(mk, tag);
          ov.style.left = `${gx}px`; ov.style.background = `var(--${(data.good || 'up') === 'up' ? 'positive' : 'negative'})`;
          GS = { sc, anchor: fill, upd: (f, cur) => { const x = (Math.max(0, cur) / gTop) * W; sc.style.opacity = sp(T, f - T0 - 4).toFixed(3); fill.style.width = `${Math.min(x, gx).toFixed(1)}px`; ov.style.width = `${Math.max(0, x - gx).toFixed(1)}px`; mk.style.opacity = tag.style.opacity = lin(f, T0 + 8, 10).toFixed(3); } }; }
        if (zonesOn) { const sc = scaleBox(H, data), X = (x) => clamp(x / zd1) * W, segs = [], names = [];
          Z.forEach((z, i) => { const a = X(i ? zb[i - 1] : 0), b = z.to == null ? W : X(z.to), s = el('div', 'sx-zone' + (i === Z.length - 1 ? ' last' : '')); s.style.cssText = `left:${a}px;width:${b - a}px;background:${zcols[i]}`; sc.append(s); segs.push(s);
            const n = el('div', 'sx-zn', esc(z.name)); n.style.cssText = `left:${a}px;width:${b - a}px`; sc.append(n); names.push(n);
            if (z.to != null) { const t = el('div', 'sx-zb', esc(fmtN(Object.assign({}, VP, { neg: false, dec: dOf(z.to) }), z.to))); t.style.left = `${b}px`; sc.append(t); } });
          const needle = el('div', 'sx-needle'); sc.append(needle);
          GS = { sc, anchor: needle, upd: (f, cur, L) => { const onz = lin(f, L, 10); sc.style.opacity = sp(T, f - T0 - 4).toFixed(3); needle.style.left = `${X(cur).toFixed(1)}px`; needle.style.opacity = lin(f, B0 - 4, 6).toFixed(3);
            segs.forEach((s, i) => { s.style.opacity = (i === zi ? 1 : 1 - 0.6 * onz).toFixed(3); }); names.forEach((n, i) => { n.style.color = i === zi && onz > 0.5 ? zcols[i] : ''; n.style.fontWeight = i === zi && onz > 0.5 ? '800' : ''; }); } }; }
        let RG = null;
        if (sh.kind === 'range') { const m = sh.m, PL = parse(m[2]), PH = parse(m[3]); if (PH.grp === 'none' && PL.grp !== 'none') PH.grp = PL.grp; if (PL.grp === 'none' && PH.grp !== 'none') PL.grp = PH.grp; PL.pre = PH.pre = PL.suf = PH.suf = '';
          const lo = Math.min(PL.val, PH.val), hi = Math.max(PL.val, PH.val);
          H.num.innerHTML = `${aff(m[1])}<span class="sx-n"><span class="sx-fin">${esc(fmtN(PL, PL.val))}</span><span class="sx-cnt a"></span></span><span>–</span><span class="sx-n"><span class="sx-fin">${esc(fmtN(PH, PH.val))}</span><span class="sx-cnt b"></span></span>${aff(m[4])}`;
          const sc = scaleBox(H, data), span = Math.max(hi - lo, hi * 0.1 || 1), st = niceStep(span * 2.2);
          const d0 = Math.max(lo >= 0 ? 0 : -Infinity, Math.floor((lo - span * 0.6) / st) * st), d1 = Math.ceil((hi + span * 0.6) / st) * st, X = (x) => ((x - d0) / Math.max(1e-9, d1 - d0)) * W;
          const tr = el('div', 'sx-track'), band = el('div', 'sx-band'), mid = el('div', 'sx-mid'); sc.append(tr, band, mid); band.style.background = accentOf(data);
          const ticks = []; for (let x = d0; x <= d1 + 1e-9; x += st) { const t = el('div', 'sx-tk', esc(fmtN(Object.assign({}, PL, { dec: st < 1 ? PL.dec : 0, neg: false }), x))); placeTag(t, X(x), W); sc.append(t); ticks.push(t); }
          const ca = H.num.querySelector('.sx-cnt.a'), cb = H.num.querySelector('.sx-cnt.b'), xm = X((lo + hi) / 2);
          RG = { sc, anchor: band, upd: (f) => { const p = prog(T, f, B0); ca.textContent = fmtN(PL, PL.val * p); cb.textContent = fmtN(PH, PH.val * p);
            sc.style.opacity = sp(T, f - T0 - 4).toFixed(3); ticks.forEach((t, i) => { t.style.opacity = lin(f, T0 + 6 + i * 2, 8).toFixed(3); });
            const k = sp(Object.assign({}, T, { z: Math.max(T.z, 0.8) }), f - B0 - 14), a = lerp(xm, X(lo), k), b = lerp(xm, X(hi), k);
            band.style.left = `${a.toFixed(1)}px`; band.style.width = `${Math.max(0, b - a).toFixed(1)}px`; band.style.opacity = f >= B0 + 14 ? 1 : 0; mid.style.left = `${xm.toFixed(1)}px`; mid.style.opacity = lin(f, B0 + 30, 8).toFixed(3); } }; }
        fitW(H.num, side ? 820 : 1500);

        // ── numbers 2–6 ──
        let box = null, R = [], heroRow = null;
        if (rest.length) {
          if (more === 'row' || more === 'points') {
            box = el('div', more === 'row' ? 'sx-sups' : 'sx-facts');
            rest.forEach((x, i) => { const s = supHTML(x), e = el('div', more === 'row' ? 'sx-sup' : 'sx-fact', more === 'row' ? s.html : `<span class="sx-fi">${i + 1}</span><div>${s.html}</div>`); box.append(e); R.push({ e, P: s.P, cnt: e.querySelector('.sx-cnt') }); });
            if (more === 'row') H.h.insertBefore(box, H.src); else pos.append(box);
          } else if (more === 'parts') {
            const Ps = rest.map((x) => parse(x.detail)), vals = Ps.map((P) => (P.ok && !P.neg ? P.val : 0)), sum = vals.reduce((a, b) => a + b, 0) || 1, total = Ps[0] && sameUnit(VP, Ps[0]) && v > sum ? v : sum;
            box = el('div', 'sx-bd'); const bar = el('div', 'sx-stack'), leg = el('div', 'sx-legend'); box.append(bar, leg); H.h.insertBefore(box, H.src); box.bar = bar;
            rest.forEach((x, i) => { const g = el('i', 'sx-seg'); g.style.background = PAL[i % PAL.length]; bar.append(g);
              const li = el('div', 'sx-li', `<i style="background:${PAL[i % PAL.length]}"></i><b>${esc(x.title)}</b><span>${esc(full(Ps[i]))}</span><em>${Math.round((vals[i] / total) * 100)}%</em>`); leg.append(li); R.push({ e: li, g, w: (vals[i] / total) * 100 }); });
          } else {
            // compare bars / ranking: the big number is one of the rows (in the accent), every bar on the same scale
            const all = [Object.assign({}, hv, { title: String(data.barName || '').trim() || hv.title })].concat(rest), Ps = all.map((x) => parse(x.detail)), vals = Ps.map((P) => (P.ok && !P.neg ? P.val : 0)), mx = Math.max(...vals) || 1;
            const order = more === 'ranked' ? [...all.keys()].sort((a, b) => vals[b] - vals[a]) : [...all.keys()];
            box = el('div', 'sx-rank sx-one-rank' + (more === 'bars' ? ' nr' : '')); const rows = [];
            order.forEach((idx, rk) => { const e = el('div', 'sx-rk' + (idx === 0 ? ' lead' : ''), `<span class="sx-rn">${rk + 1}</span><span class="sx-rl">${esc(all[idx].title || '')}</span><span class="sx-rt"><i></i></span><span class="sx-rv">${esc(full(Ps[idx]))}</span>`); box.append(e); rows[idx] = { e, rk, g: e.querySelector('.sx-rt i'), w: vals[idx] / mx }; });
            H.h.insertBefore(box, H.src); heroRow = rows[0]; R = rows.slice(1); box.rows = rows;
          }
        }

        const rest0 = [lead, fr, H.lab, eq, H.B && H.B.e, GS && GS.sc, RG && RG.sc, box, H.src];
        return { num: H.num, rest: rest0,
          targetOf: (i) => (i ? R[i - 1].e : H.num), anchorOf: (i) => (i ? R[i - 1].g || R[i - 1].e : H.num),
          avoid: () => [H.lab, H.B && H.B.e, eq].filter(Boolean),
          update: (f) => {
            let L, cur = v;
            if (sh.kind === 'ratio') {
              lead.style.opacity = '1'; units.forEach((u, i) => { const p = lin(f, T0 + i * stq, 8), q = i < on ? springZ((f - HL - i * hs) / FPS, 12, T.z >= 1 ? 1 : 0.6) : 0;
                u.style.opacity = p.toFixed(3); u.style.color = `color-mix(in srgb, var(--ac) ${(clamp(q) * 100).toFixed(1)}%, color-mix(in srgb, var(--text-muted) 35%, transparent))`; u.style.transform = `scale(${(1 + 0.12 * Math.sin(Math.PI * clamp(q))).toFixed(4)})`; });
              L = heroUpdate(H, f, { countAt: Math.max(B0, LN - countLen(T)), enterAt: LN - 14, labelAt: LN - 6, count: false });
            } else if (sh.kind === 'change') {
              L = heroUpdate(H, f, { countAt: B0 + 12, labelAt: B0 + 16, count: false });
              const a0 = sameUnit(PA, PB) ? PA.val : 0, p = prog(T, f, B0 + 12); H.set(p, a0); cur = lerp(a0, PB.val, p) * (PB.neg ? -1 : 1);
              const e = T.enter(sp(T, f - T0)); fr.style.opacity = e.o.toFixed(3); fr.querySelector('.sx-strike').style.width = `${(outCubic(lin(f, L - 6, 12)) * 108).toFixed(1)}%`;
            } else if (sh.kind === 'range') { L = heroUpdate(H, f, { count: false }); RG.upd(f); }
            else { L = heroUpdate(H, f); cur = v * prog(T, f, B0); }
            if (ring) { const e = T.enter(sp(T, f - T0)), arc = ring.querySelector('.arc'), pulse = ring.querySelector('.sx-pulse'), C = 2 * Math.PI * 108, PER = 40;
              ring.style.opacity = e.o.toFixed(3); ring.style.transform = e.t; const u = Math.max(0, f - L), cyc = Math.floor(u / PER), ph = (u % PER) / PER;
              arc.style.strokeDasharray = `${(C * (f < L ? prog(T, f, B0) : ph)).toFixed(1)} ${C.toFixed(1)}`;
              const q = cyc >= 1 || f >= L ? lin(u % PER, 0, 22) : 1; pulse.style.opacity = ((1 - q) * 0.5).toFixed(3); pulse.style.transform = `scale(${(1 + 0.45 * q).toFixed(4)})`;
              if (f >= L) H.num.style.transform = `scale(${(1 + 0.025 * (1 - lin(u % PER, 0, 10))).toFixed(4)})`; }
            if (GS) GS.upd(f, cur, L);
            show(eq, sp(T, f - L + 2), 12);
            if (!box) return;
            const M0 = L + 10 + (H.chart ? 50 : 0), st = MORE[more];
            if (more === 'row') { box.style.borderTopColor = `color-mix(in srgb, var(--border) ${(lin(f, M0 - 8, 10) * 100).toFixed(0)}%, transparent)`;
              R.forEach((x, i) => { const at = M0 + i * st; show(x.e, sp(T, f - at), 16); if (x.cnt && x.P.ok) x.cnt.textContent = fmtN(x.P, x.P.val * prog(T, f, at, 24)); }); }
            else if (more === 'points') { box.style.opacity = lin(f, M0 - 10, 10).toFixed(3); let act = -1; R.forEach((_, i) => { if (f >= M0 + i * st) act = i; }); const endK = lin(f, M0 + R.length * st + 40, 20);
              R.forEach((x, i) => { const at = M0 + i * st, p = sp(T, f - at), dim = i < act ? 1 - 0.45 * (1 - endK) : 1;
                x.e.style.opacity = (clamp(p) * dim).toFixed(3); x.e.style.transform = `translateX(${((1 - clamp(p)) * 48).toFixed(1)}px)`; if (x.cnt && x.P.ok) x.cnt.textContent = fmtN(x.P, x.P.val * prog(T, f, at + 4, 24)); }); }
            else if (more === 'parts') { box.bar.style.opacity = lin(f, M0 - 8, 8).toFixed(3);
              R.forEach((x, i) => { const at = M0 + i * st; x.g.style.width = `${(x.w * prog(T, f, at, 16)).toFixed(3)}%`; show(x.e, sp(T, f - at - 4), 12); }); }
            else box.rows.forEach((x) => { const at = M0 + x.rk * st, p = sp(T, f - at); x.e.style.opacity = clamp(p * 1.4).toFixed(3); x.e.style.transform = `translateX(${((1 - clamp(p)) * -40).toFixed(1)}px)`; x.g.style.width = `${(x.w * 100 * prog(T, f, at + 4, 22)).toFixed(2)}%`; });
          } };
      }, S);
    } };

  // ── guidance: role, use, example, avoid, narration (STATS-USE-CASES.md §1–§5) ──
  const meta = {
    countLand: ['Hook or proof: one number is the point of the sentence.', '“Revenue hit ₹21 crore this year” with +38% vs last year.', 'Several numbers that need comparing (use Compare or Sequence).', 'Stress the number; it lands on that word about 1.6 s in. Hold at least 1.5 s.'],
    digitRoll: ['Counts and totals that feel mechanical or cumulative: users, units, kilometres.', '1,25,000 homes delivered this year.', 'Percentages under 10 or values with no digits.', 'Say the number as the last reel locks.'],
    typeReveal: ['Hooks that set up a question before the answer; ratios like “1 in 4”.', '“How many adults will face a mental-health issue? 1 in 4.”', 'Labels over 60 characters (they type too long).', 'Read the line as it types, pause, then say the number on the punch.'],
    maskWipe: ['Exact figures that must read precisely: prices, measurements, scores.', '₹8,500 per sq ft average flat price.', 'Hooks that need drama (use Scale Settle).', 'Say the figure as the edge crosses it.'],
    scaleSettle: ['The opening hook of the video: a huge or shocking number.', '1.4 billion people live in India.', 'Small, routine numbers; health risks (keep those calm).', 'Let the number land in silence for a beat, then explain.'],
    tickerPulse: ['Frequency: something that keeps happening (“every 8 minutes”).', 'A customer places an order every 3 minutes.', 'Totals and percentages.', 'Say “every …”, then let one or two pulses play without narration.'],
    fromTo: ['Change between two values: before and after, last year and this year.', 'Revenue went from ₹4 Cr in 2021 to ₹19 Cr in 2024.', 'Values in different units (the change chip is then left out).', 'Say the old value, then “to” as the new one starts counting.'],
    sequence: ['A recap: 2 to 4 headline numbers to remember.', 'Where the salary goes: rent, EMI, food.', 'Numbers that must be compared to the same scale (use Compare).', 'Introduce all of them, then one sentence per card.'],
    compare: ['A vs B (or A, B, C): which is bigger, and by how much.', 'Average 2BHK rent: Bengaluru ₹32k vs Pune ₹18k.', 'More than 3 items or different units.', 'Name the winner first; the ratio chip lands at the end.'],
    ratio: ['Part of a whole that should feel human: “1 in 4”, “3 out of 10”.', '3 in 10 adults have high blood pressure.', 'Ratios with very large totals that do not round to 100 dots.', 'Say the ratio as the last unit lights up.'],
    target: ['Progress to a goal, or overspending past a limit.', '₹38 L of a ₹50 L fundraiser; ₹61k spent of a ₹50k budget.', 'No clear goal (use Count Land).', 'Say the value, then the goal; the chip says how close.'],
    range: ['Estimates, ranges and spreads: costs, salaries, timelines.', 'Construction costs ₹1,800–2,400 per sq ft.', 'A single exact value.', 'Say “between … and …” as the band opens.'],
    support: ['The big number plus 2–3 small numbers the narrator mentions right after it.', '₹2.4 Cr saved on fuel: 1,200 trucks rerouted, 14% shorter routes, 6 months to pay back.', 'Supporting numbers that compete with the hero (use Compare).', 'Say the big number, then one sentence per small number; explain each with focus.'],
    breakdown: ['A total and what it is made of: costs, budgets, time, sources.', '₹48 L to build a house: materials, labour, approvals, finishing.', 'More than 5 parts, or parts in different units.', 'Say the total, then name the parts in order as each piece fills.'],
    trend: ['A value over time where the latest number is the point: quarters, years, months.', 'Revenue by quarter: Q1 ₹12 Cr to Q4 ₹21 Cr.', 'Fewer than 3 periods (use From → To); more than 8.', 'Walk through the periods; land on the latest value as the line ends.'],
    facts: ['A headline number backed by 2–3 supporting points, said one by one.', '94% felt better: 1,200 patients, 3× faster recovery, no serious side effects.', 'Long paragraphs (each point ≤ 48 characters).', 'One point per sentence; each appears on its beat.'],
    sentence: ['When the number is part of the narrator’s sentence and should read as one line.', 'Delivery times fell by 42% in just six months.', 'More than 80 characters, or two numbers in one sentence.', 'Put # where the number goes; it counts as the narrator says it.'],
    threshold: ['A reading against safe / warning / danger zones.', 'Fasting blood sugar 140 mg/dL: diabetes range above 126.', 'Values with no meaningful zones.', 'Say the reading, then which zone it falls in.'],
  };
  Object.assign(meta, {
    donut: ['A share of one whole: one percentage, or 2–5 parts that add up.', '64% of customers pay by UPI; or a spending split: housing, food, transport.', 'Parts that do not add up to a whole (use Compare or Ranking); more than 5 parts.', 'Say the share as the arc sweeps; name the parts in order.'],
    gauge: ['A score or level on a known scale: credit score, satisfaction, risk, speed.', 'A credit score of 742 on the 300–900 scale.', 'A plain number with no scale (use Count Land).', 'Say the score, then what it means; the colour does the judging.'],
    ranking: ['Who leads and in what order: top 3 to top 6.', 'Most-used payment methods: UPI, cards, cash, wallets, net banking.', 'Two values (use Compare); more than 6 items.', 'Name number one first, then go down the list.'],
    sizeCompare: ['Making a big or abstract quantity feel real by comparing it to something familiar.', '2,400 sq ft: about 2.7 badminton courts.', 'Comparisons the viewer would not recognise.', 'Say the number, then “that is about …” as the tiles fill.'],
    waterfall: ['How a start value becomes an end value: revenue to profit, salary to savings.', 'Revenue ₹100 Cr, minus materials, salaries and tax, plus other income: profit ₹30 Cr.', 'No running total (use Ranking or Compare).', 'One step per sentence, left to right; land on the total.'],
    rating: ['A review score or satisfaction rating out of 5 (or 10).', '4.8 stars from 12,480 reviews.', 'Scores on other scales (use Gauge).', 'Say the score; the stars fill as you say it.'],
    oneStat: ['Any stat in the narration: hook, proof, size, change, comparison, share, ranking, target, zone, frequency, range, recap. Fill only the slots the sentence needs.', 'Revenue hit ₹21 crore (+38%), up from ₹9 crore in FY21; or ₹38 L of a ₹50 L goal; or 140 mg/dL in the diabetes zone.', 'Filling every slot at once: one role per scene, at most one scale or chart plus the more-numbers.', 'Stress the number; it lands about 1.6 s in. Then say each extra (goal, zone, trend, more numbers) in the order it appears.'],
    live: ['A rate that should feel physical: how many things happen while the viewer watches.', '12 orders a second: the counter keeps running for the whole scene.', 'Totals that do not grow over time.', 'Introduce the rate, then stay quiet for a second and let the count run.'],
  });
  Object.entries(meta).forEach(([id, [use, example, avoid, narration]]) => Object.assign(V[id], { use, example, avoid, narration }));

  // ── defaults: each variant ships with a real-world default from a different domain ──
  const one = (o, it) => Object.assign({ kicker: '', heading: '', metric: '', tone: 'confident', accent: 'primary', good: 'up', exit: 'fade' }, o, { items: [it] });
  const DEF = {
    countLand: one({ tone: 'confident', trend: '9, 11, 12, 15, 21', trendLabels: 'FY21, FY22, FY23, FY24, FY25', trendMark: '4, New plant opened', xAxis: 'Financial year', yAxis: 'Revenue (₹ Cr)' }, { detail: '₹21 Cr', title: 'revenue this financial year, the best year yet', context: '+38% vs last year' }),
    digitRoll: one({ tone: 'technical' }, { detail: '1,25,000', title: 'homes delivered under the scheme this year', context: '+18% vs last year' }),
    typeReveal: one({ tone: 'calm', accent: 'secondary' }, { detail: '1 in 4', title: 'people will face a mental-health issue in their lifetime', context: '' }),
    maskWipe: one({ tone: 'confident', kicker: 'Real estate' }, { detail: '₹8,500/sq ft', title: 'average flat price in the city centre', context: '+6% this year' }),
    scaleSettle: one({ tone: 'dramatic', accent: 'secondary' }, { detail: '1.4 billion', title: 'people live in India', context: '' }),
    tickerPulse: one({ tone: 'energetic' }, { detail: 'Every 3 min', title: 'a customer places an order on the store', context: '480 orders a day' }),
    fromTo: Object.assign(one({ tone: 'confident', kicker: 'Growth', heading: 'Revenue in three years', accent: 'positive' }, {}), { items: [{ detail: '₹4 Cr', title: 'in 2021' }, { detail: '₹19 Cr', title: 'in 2024', context: 'in 3 years', explain: 'Most of the growth came from repeat customers, not new ones.' }] }),
    sequence: Object.assign(one({ tone: 'calm', kicker: 'Monthly budget', heading: 'Where a ₹90k salary goes' }, {}), { items: [
      { detail: '₹32k', title: 'Rent for a 2BHK', context: '36% of pay', explain: 'Rent takes over a third: the biggest single cost.' },
      { detail: '₹18k', title: 'Home-loan EMI', context: '20% of pay', explain: 'The EMI is fixed for the next twelve years.' },
      { detail: '₹12k', title: 'Groceries and food', context: '−8% vs last month', explain: 'Cooking at home cut food costs this month.' }] }),
    compare: Object.assign(one({ tone: 'confident', kicker: 'Cost of living', heading: 'Average 2BHK rent per month', xAxis: 'City', yAxis: 'Rent (₹ thousand / month)' }, {}), { items: [
      { detail: '₹32k', title: 'Bengaluru', focus: true, explain: 'Bengaluru rent is nearly double, driven by the tech corridors.' }, { detail: '₹18k', title: 'Pune' }] }),
    ratio: one({ tone: 'calm', accent: 'negative' }, { detail: '3 in 10', title: 'adults have high blood pressure', context: 'Most do not know it' }),
    target: Object.assign(one({ tone: 'confident', kicker: 'Fundraiser', heading: 'New school library', accent: 'positive' }, {}), { items: [{ detail: '₹38 L', goal: '₹50 L', title: 'raised so far, from 1,200 donors' }] }),
    range: one({ tone: 'technical', kicker: 'Construction', heading: 'Building a house in 2025', xAxis: 'Cost per sq ft (₹)' }, { detail: '₹1,800–2,400', title: 'cost per sq ft, depending on materials and finish', context: 'Labour is about 30% of it' }),
    threshold: Object.assign(one({ tone: 'calm', kicker: 'Blood test', heading: 'Fasting blood sugar', accent: 'text', good: 'down', xAxis: 'Fasting blood sugar (mg/dL)' }, {}), { items: [{ detail: '140 mg/dL', zones: 'Normal 100, Pre-diabetes 126, Diabetes', title: 'your fasting reading this morning', explain: 'Above 126 on a fasting test is in the diabetes range. A doctor will confirm with a second test.' }] }),
  };

  Object.assign(DEF, {
    support: Object.assign(one({ tone: 'confident', kicker: 'Logistics', accent: 'positive' }, {}), { items: [
      { detail: '₹2.4 Cr', title: 'saved on fuel costs this year', context: '+18% vs target' },
      { detail: '1,200', title: 'trucks rerouted', explain: 'Rerouting 1,200 trucks around the city centre did most of the work.' },
      { detail: '14%', title: 'shorter routes on average' }, { detail: '6 months', title: 'to pay back the software' }] }),
    breakdown: Object.assign(one({ tone: 'technical', kicker: 'Construction', heading: 'Where the money goes' }, {}), { items: [
      { detail: '₹48 L', title: 'to build a 2,000 sq ft house' }, { detail: '₹26 L', title: 'Materials', explain: 'Materials are over half the cost: cement, steel and bricks.' },
      { detail: '₹14 L', title: 'Labour' }, { detail: '₹3 L', title: 'Approvals' }, { detail: '₹5 L', title: 'Finishing' }] }),
    trend: Object.assign(one({ tone: 'confident', kicker: 'Quarterly results', heading: 'Revenue this year', accent: 'positive', xAxis: 'Quarter, FY 2025', yAxis: 'Revenue (₹ Cr)' }, {}), { items: [
      { detail: '₹12 Cr', title: 'Q1' }, { detail: '₹15 Cr', title: 'Q2' }, { detail: '₹11 Cr', title: 'Q3', note: 'Monsoon dip' }, { detail: '₹21 Cr', title: 'Q4' }] }),
    facts: Object.assign(one({ tone: 'calm', kicker: 'Clinical trial', accent: 'positive' }, {}), { items: [
      { detail: '94%', title: 'of patients felt better within 6 weeks' }, { detail: '1,200', title: 'patients across 14 hospitals' },
      { detail: '3×', title: 'faster recovery than standard care' }, { detail: '', title: 'No serious side effects reported' }] }),
    sentence: one({ tone: 'confident', accent: 'positive', good: 'down' }, { detail: '42%', title: 'Delivery times fell by # in just six months', context: '−42% vs last year' }),
  });

  Object.assign(DEF, {
    donut: Object.assign(one({ tone: 'calm', kicker: 'Household budget', heading: 'How a monthly budget splits' }, {}), { items: [
      { detail: '45%', title: 'Housing', explain: 'Housing takes almost half: rent or the home-loan EMI.' }, { detail: '20%', title: 'Food' }, { detail: '15%', title: 'Transport' }, { detail: '10%', title: 'Health' }, { detail: '10%', title: 'Savings' }] }),
    gauge: one({ tone: 'calm', kicker: 'Credit check', good: 'up' }, { detail: '742', range: '300–900', title: 'credit score: good, close to excellent', context: '+38 points in 6 months' }),
    ranking: Object.assign(one({ tone: 'confident', kicker: 'Payments', heading: 'How people pay in stores', xAxis: 'Share of payments (%)' }, {}), { items: [
      { detail: '14%', title: 'Cards' }, { detail: '64%', title: 'UPI', explain: 'UPI is now used for almost two in three store payments.' }, { detail: '12%', title: 'Cash' }, { detail: '6%', title: 'Wallets' }, { detail: '4%', title: 'Net banking' }] }),
    sizeCompare: one({ tone: 'technical', kicker: 'New clinic' }, { detail: '2,400 sq ft', equals: '2.7 badminton courts', title: 'the plot for the new clinic' }),
    waterfall: Object.assign(one({ tone: 'confident', kicker: 'Annual results', heading: 'From revenue to profit', yAxis: 'Amount (₹ Cr)' }, {}), { items: [
      { detail: '₹100 Cr', title: 'Revenue' }, { detail: '−₹42 Cr', title: 'Materials' }, { detail: '−₹23 Cr', title: 'Salaries', explain: 'Salaries are the second-biggest cost.' }, { detail: '+₹5 Cr', title: 'Other income' }, { detail: '−₹10 Cr', title: 'Tax' }, { detail: '', title: 'Profit' }] }),
    rating: one({ tone: 'confident', accent: 'secondary' }, { detail: '4.8', count: 'from 12,480 reviews', title: 'average rating on the app store', context: '+0.3 since the redesign' }),
    live: one({ tone: 'energetic', accent: 'primary' }, { detail: '12/s', title: 'orders placed on the store since you started watching' }),
  });

  const OS = (o, ...its) => Object.assign(one(o, its[0]), { items: its });
  DEF.oneStat = OS({ tone: 'confident', more: 'row', metric: 'Source: annual report, FY25', trend: '9, 11, 12, 15, 21', trendLabels: 'FY21, FY22, FY23, FY24, FY25', trendMark: '4, New plant opened', xAxis: 'Financial year', yAxis: 'Revenue (₹ Cr)' },
    { detail: '₹21 Cr', title: 'revenue this financial year, the best year yet', context: '+38% vs last year' });

  // ── use-case presets (?test=) — the same template across domains (§3) + stress cases (§8) ──
  const W = (n) => 'W'.repeat(n);
  const SINGLE_USES = {
    hook: one({ tone: 'dramatic', accent: 'secondary' }, { detail: '11 hrs', title: 'the average adult spends looking at screens every day' }),
    finance: one({ tone: 'calm', kicker: 'Your loan', good: 'down' }, { detail: '₹45,000', title: 'monthly EMI on a ₹50 L home loan', context: '38% of take-home pay' }),
    quarter: one({ tone: 'confident', kicker: 'Q3 results', accent: 'positive' }, { detail: '₹21 Cr', title: 'revenue in Q3, the best quarter yet', context: '+40% vs Q2' }),
    area: one({ tone: 'technical', kicker: 'Floor plan' }, { detail: '1,250 sq ft', title: 'carpet area of a typical 2BHK flat', context: 'About 116 m²' }),
    construction: one({ tone: 'technical', kicker: 'Site update', accent: 'secondary' }, { detail: '4,800', title: 'bricks laid this week on the east wing', context: '+12% vs plan' }),
    medicine: one({ tone: 'calm', kicker: 'Clinical trial', accent: 'positive' }, { detail: '94%', title: 'of patients reported fewer symptoms after 6 weeks', context: '+31% vs placebo' }),
    saas: one({ tone: 'energetic', kicker: 'Growth', accent: 'positive' }, { detail: '3.2%', title: 'of free users upgrade to a paid plan', context: '+0.8 pp this quarter' }),
    withTrend: one({ tone: 'confident', kicker: 'Q4 results', accent: 'positive', trend: '12, 15, 11, 21', trendLabels: 'Q1, Q2, Q3, Q4', trendMark: '3, Monsoon dip', xAxis: 'Quarter, FY 2025', yAxis: 'Revenue (₹ Cr)' }, { detail: '₹21 Cr', title: 'revenue in Q4, the best quarter yet', context: '+75% since Q1' }),
    chip: one({ tone: 'confident', exit: 'chip' }, { detail: '₹19 Cr', title: 'exit: the number shrinks into a corner chip for the next scene', context: '+38% vs last year' }),
    max: one({ kicker: W(24), heading: 'Heading at its forty-eight character limit ok ok', metric: 'Source: a long source line for the stress test, seventy chars max ok' }, { detail: '₹1,25,00,000', title: 'A label at the full sixty character limit for the stress test', context: '+12.5% a context line at forty chars ok' }),
    zero: one({ good: 'down' }, { detail: '0', title: 'reported incidents this year', context: '−100% vs last year' }),
    negative: one({ good: 'down', accent: 'negative' }, { detail: '−₹4,000', title: 'change in monthly spending', context: '−8% vs last month' }),
    text: one({}, { detail: 'Record', title: 'a value with no number still renders' }),
  };
  const TESTS = {
    fromTo: { time: Object.assign(one({ tone: 'energetic', kicker: 'Productivity', heading: 'Time to file taxes', good: 'down', accent: 'positive' }, {}), { items: [{ detail: '6 hrs', title: 'the old way' }, { detail: '40 min', title: 'with the new flow', context: '7× faster' }] }),
      inflation: Object.assign(one({ tone: 'calm', kicker: 'Prices', heading: 'A litre of milk', good: 'down', accent: 'negative' }, {}), { items: [{ detail: '₹42', title: 'in 2019' }, { detail: '₹58', title: 'in 2025' }] }),
      decline: Object.assign(one({ tone: 'technical', kicker: 'Performance', heading: 'Page load time', good: 'down', accent: 'positive' }, {}), { items: [{ detail: '4.2 s', title: 'before' }, { detail: '0.8 s', title: 'after caching' }] }) },
    sequence: { recap: Object.assign(one({ tone: 'confident', kicker: 'Recap', heading: '3 numbers to remember' }, {}), { items: [{ detail: '94%', title: 'recovered in 6 weeks' }, { detail: '3×', title: 'faster than standard care' }, { detail: '₹1,200', title: 'cost per patient' }] }),
      max: Object.assign(one({ kicker: W(24), heading: 'Heading at its forty-eight character limit ok ok' }, {}), { items: [{ detail: '₹1,25,000', title: W(28), context: '+12.5% context' }, { detail: '99.9%', title: 'Uptime' }, { detail: '0', title: 'Incidents' }, { detail: '1.43B', title: 'People' }] }) },
    compare: { three: Object.assign(one({ tone: 'confident', kicker: 'Nutrition', heading: 'Protein per 100 g', xAxis: 'Food', yAxis: 'Protein (g per 100 g)' }, {}), { items: [{ detail: '31 g', title: 'Chicken breast' }, { detail: '25 g', title: 'Paneer' }, { detail: '9 g', title: 'Cooked dal' }] }),
      equal: Object.assign(one({ tone: 'calm', heading: 'Equal values (no false winner)' }, {}), { items: [{ detail: '50%', title: 'Team A' }, { detail: '50%', title: 'Team B' }] }),
      outlier: Object.assign(one({ tone: 'technical', heading: 'One outlier' }, {}), { items: [{ detail: '100', title: 'Largest' }, { detail: '3', title: 'Tiny' }] }) },
    ratio: { percent: one({ tone: 'confident', accent: 'primary' }, { detail: '25%', title: 'of homes run on rooftop solar in the town' }), one4: one({ tone: 'calm', accent: 'secondary' }, { detail: '1 in 4', title: 'people will face a mental-health issue' }), big: one({ tone: 'calm' }, { detail: '1 in 11', title: 'adults has diabetes' }) },
    target: { budget: Object.assign(one({ tone: 'technical', kicker: 'Budget vs actual', heading: 'Spent this month', good: 'down', accent: 'negative' }, {}), { items: [{ detail: '₹61k', goal: '₹50k', title: 'spent against a ₹50k budget' }] }),
      project: Object.assign(one({ tone: 'confident', kicker: 'Construction', heading: 'Tower B progress' }, {}), { items: [{ detail: '9 floors', goal: '14 floors', title: 'built of 14, on schedule' }] }) },
    range: { salary: one({ tone: 'confident', kicker: 'Careers' }, { detail: '₹6–12 LPA', title: 'starting salary for a data analyst', context: 'Depends on city and skills' }), time: one({ tone: 'calm', kicker: 'Recovery' }, { detail: '6–8 weeks', title: 'to heal a simple fracture' }) },
    threshold: { bmi: Object.assign(one({ tone: 'calm', kicker: 'Health check', heading: 'Body mass index', good: 'down', xAxis: 'BMI (kg/m²)' }, {}), { items: [{ detail: '27.4', zones: 'Underweight 18.5, Healthy* 25, Overweight 30, Obese', title: 'your BMI' }] }),
      aqi: Object.assign(one({ tone: 'technical', kicker: 'Air quality', heading: 'Delhi AQI today', good: 'down', xAxis: 'Air quality index' }, {}), { items: [{ detail: '312', zones: 'Good 50, Moderate 100, Poor 200, Very poor 300, Severe', title: 'air quality index at 9 am' }] }) },
  };
  Object.assign(TESTS, {
    support: { saas: Object.assign(one({ tone: 'energetic', kicker: 'Launch week', accent: 'positive' }, {}), { items: [{ detail: '48,000', title: 'sign-ups in the first week', context: '+3× vs plan' }, { detail: '62%', title: 'activated on day one' }, { detail: '4.8', title: 'average app rating' }] }),
      max: Object.assign(one({ kicker: W(24), heading: 'Heading at its forty-eight character limit ok ok' }, {}), { items: [{ detail: '₹1,25,00,000', title: W(40), context: '+12.5% a context line at forty chars ok' }, { detail: '99.95%', title: W(40) }, { detail: '1,25,000', title: 'Second support line at forty chars ok ok' }, { detail: '', title: 'A text-only support' }] }) },
    breakdown: { budget: Object.assign(one({ tone: 'calm', kicker: 'Monthly budget', heading: 'Where a ₹90k salary goes' }, {}), { items: [{ detail: '₹90k', title: 'monthly take-home pay' }, { detail: '₹32k', title: 'Rent' }, { detail: '₹18k', title: 'Home-loan EMI' }, { detail: '₹12k', title: 'Food' }, { detail: '₹8k', title: 'Travel' }, { detail: '₹20k', title: 'Savings' }] }),
      time: Object.assign(one({ tone: 'confident', kicker: 'A working day', heading: 'Where 9 hours go' }, {}), { items: [{ detail: '9 hrs', title: 'at work' }, { detail: '4 hrs', title: 'Meetings' }, { detail: '3 hrs', title: 'Focused work' }, { detail: '2 hrs', title: 'Email and chat' }] }) },
    trend: { years: Object.assign(one({ tone: 'calm', kicker: 'Users', heading: 'Monthly active users', xAxis: 'Year', yAxis: 'Users (millions)' }, {}), { items: [{ detail: '2.1M', title: '2020' }, { detail: '3.4M', title: '2021' }, { detail: '5.0M', title: '2022' }, { detail: '6.2M', title: '2023' }, { detail: '8.9M', title: '2024' }, { detail: '12.4M', title: '2025' }] }),
      decline: Object.assign(one({ tone: 'technical', kicker: 'Air quality', heading: 'Average AQI by month', good: 'down', xAxis: 'Month, winter 2025', yAxis: 'Air quality index' }, {}), { items: [{ detail: '310', title: 'Nov' }, { detail: '280', title: 'Dec' }, { detail: '240', title: 'Jan' }, { detail: '190', title: 'Feb' }, { detail: '150', title: 'Mar' }] }) },
    facts: { construction: Object.assign(one({ tone: 'technical', kicker: 'Site update' }, {}), { items: [{ detail: '72%', title: 'of Tower B is complete' }, { detail: '9 of 14', title: 'floors built' }, { detail: '0', title: 'safety incidents this month' }, { detail: '', title: 'On track for a March handover' }] }) },
    sentence: { hook: one({ tone: 'dramatic', accent: 'secondary' }, { detail: '11 hours', title: 'The average adult spends # a day looking at screens.' }),
      finance: one({ tone: 'calm', good: 'down' }, { detail: '₹45,000', title: 'Your EMI of # takes over a third of your pay', context: '38% of take-home pay' }) },
  });
  Object.assign(TESTS, {
    donut: { single: one({ tone: 'confident', accent: 'positive' }, { detail: '64%', title: 'of customers pay by UPI', context: '+12 pp vs last year' }),
      two: Object.assign(one({ tone: 'calm', heading: 'Where electricity is used at home' }, {}), { items: [{ detail: '62%', title: 'Cooling' }, { detail: '38%', title: 'Everything else' }] }) },
    gauge: { satisfaction: one({ tone: 'confident' }, { detail: '72%', title: 'customer satisfaction this quarter' }), risk: one({ tone: 'technical', good: 'down', kicker: 'Fire risk' }, { detail: '68', range: '0–100', title: 'forest fire-risk index today' }) },
    ranking: { cities: Object.assign(one({ tone: 'calm', heading: 'Average 2BHK rent', xAxis: 'Rent per month (₹ thousand)' }, {}), { items: [{ detail: '₹32k', title: 'Bengaluru' }, { detail: '₹18k', title: 'Pune' }, { detail: '₹45k', title: 'Mumbai' }, { detail: '₹22k', title: 'Hyderabad' }] }),
      max: Object.assign(one({ heading: 'Six items, longest names' }, {}), { items: [{ detail: '1,25,000', title: W(24) }, { detail: '99', title: 'Second' }, { detail: '0', title: 'Zero' }, { detail: '50', title: 'Equal A' }, { detail: '50', title: 'Equal B' }, { detail: '7', title: 'Small' }] }) },
    sizeCompare: { land: one({ tone: 'dramatic', kicker: 'Land' }, { detail: '1.4 km²', equals: '196 football pitches', title: 'the area of the new city park' }), water: one({ tone: 'calm', kicker: 'Water' }, { detail: '135 L', equals: '9 buckets', title: 'water one person uses a day' }) },
    waterfall: { salary: Object.assign(one({ tone: 'calm', kicker: 'Monthly salary', heading: 'From salary to savings', yAxis: 'Amount (₹ thousand)' }, {}), { items: [{ detail: '₹90k', title: 'Salary' }, { detail: '−₹32k', title: 'Rent' }, { detail: '−₹18k', title: 'EMI' }, { detail: '−₹20k', title: 'Living' }, { detail: '', title: 'Savings' }] }) },
    rating: { ten: one({ tone: 'calm' }, { detail: '8.6/10', title: 'average course rating', count: 'from 3,200 students' }) },
    live: { upi: one({ tone: 'dramatic', accent: 'secondary' }, { detail: '3,400/min', title: 'new accounts opened since you started watching' }) },
  });
  ['countLand', 'digitRoll', 'typeReveal', 'maskWipe', 'scaleSettle', 'tickerPulse'].forEach((id) => { TESTS[id] = SINGLE_USES; });
  // One Stat: every role (§1), shape (§2), domain (§3) and stress case (§8) on the same variant
  TESTS.oneStat = {
    hook: OS({ tone: 'dramatic', accent: 'secondary' }, { detail: '11 hrs', title: 'the average adult spends looking at screens every day' }),
    proof: OS({ tone: 'calm', kicker: 'Clinical trial', accent: 'positive', metric: 'Source: trial report, 2025' }, { detail: '94%', title: 'of patients reported fewer symptoms after 6 weeks', context: '+31% vs placebo' }),
    size: OS({ tone: 'technical', kicker: 'New clinic', equals: '2.7 badminton courts' }, { detail: '2,400 sq ft', title: 'the plot for the new clinic' }),
    change: OS({ tone: 'confident', kicker: 'Growth', accent: 'positive' }, { detail: '₹4 Cr → ₹19 Cr', title: 'revenue from 2021 to 2024', context: 'in 3 years' }),
    timeSaved: OS({ tone: 'energetic', kicker: 'Productivity', good: 'down', accent: 'positive' }, { detail: '6 hrs → 40 min', title: 'to file your taxes with the new flow', context: '9× faster' }),
    trend: SINGLE_USES.withTrend,
    compare: OS({ tone: 'confident', kicker: 'Cost of living', more: 'bars', barName: 'Bengaluru' }, { detail: '₹32k', title: 'average 2BHK rent in Bengaluru, the highest of the three', explain: 'Bengaluru rent is nearly double Pune, driven by the tech corridors.' }, { detail: '₹22k', title: 'Hyderabad' }, { detail: '₹18k', title: 'Pune' }),
    ranking: OS({ tone: 'confident', kicker: 'Payments', more: 'ranked', barName: 'UPI' }, { detail: '64%', title: 'of store payments are made with UPI', context: '+12 pp vs last year' }, { detail: '14%', title: 'Cards' }, { detail: '12%', title: 'Cash' }, { detail: '6%', title: 'Wallets' }, { detail: '4%', title: 'Net banking' }),
    parts: OS({ tone: 'technical', kicker: 'Construction', more: 'parts' }, { detail: '₹48 L', title: 'to build a 2,000 sq ft house' }, { detail: '₹26 L', title: 'Materials', explain: 'Materials are over half the cost: cement, steel and bricks.' }, { detail: '₹14 L', title: 'Labour' }, { detail: '₹3 L', title: 'Approvals' }, { detail: '₹5 L', title: 'Finishing' }),
    oneInX: OS({ tone: 'calm', accent: 'negative' }, { detail: '3 in 10', title: 'adults have high blood pressure', context: 'Most do not know it' }),
    target: OS({ tone: 'confident', kicker: 'Fundraiser', accent: 'positive', goal: '₹50 L' }, { detail: '₹38 L', title: 'raised so far for the school library, from 1,200 donors' }),
    overBudget: OS({ tone: 'technical', kicker: 'Budget vs actual', good: 'down', accent: 'negative', goal: '₹50k' }, { detail: '₹61k', title: 'spent this month against a ₹50k budget' }),
    zone: OS({ tone: 'calm', kicker: 'Blood test', accent: 'text', good: 'down', zones: 'Normal 100, Pre-diabetes 126, Diabetes', xAxis: 'Fasting blood sugar (mg/dL)' }, { detail: '140 mg/dL', title: 'your fasting blood sugar this morning', explain: 'Above 126 on a fasting test is in the diabetes range. A doctor will confirm with a second test.' }),
    bmi: OS({ tone: 'calm', kicker: 'Health check', good: 'down', accent: 'text', zones: 'Underweight 18.5, Healthy* 25, Overweight 30, Obese', xAxis: 'BMI (kg/m²)' }, { detail: '27.4', title: 'your body mass index' }),
    frequency: OS({ tone: 'energetic' }, { detail: 'Every 3 min', title: 'a customer places an order on the store', context: '480 orders a day' }),
    range: OS({ tone: 'technical', kicker: 'Construction', xAxis: 'Cost per sq ft (₹)' }, { detail: '₹1,800–2,400', title: 'cost per sq ft to build, depending on materials', context: 'Labour is about 30% of it' }),
    support: OS({ tone: 'confident', kicker: 'Logistics', accent: 'positive' }, { detail: '₹2.4 Cr', title: 'saved on fuel costs this year', context: '+18% vs target' }, { detail: '1,200', title: 'trucks rerouted', explain: 'Rerouting 1,200 trucks around the city centre did most of the work.' }, { detail: '14%', title: 'shorter routes on average' }, { detail: '6 months', title: 'to pay back the software' }),
    points: OS({ tone: 'calm', kicker: 'Clinical trial', accent: 'positive', more: 'points' }, { detail: '94%', title: 'of patients felt better within 6 weeks' }, { detail: '1,200', title: 'patients across 14 hospitals' }, { detail: '3×', title: 'faster recovery than standard care' }, { detail: '', title: 'No serious side effects reported' }),
    recap: OS({ tone: 'confident', kicker: 'Recap', heading: '3 numbers to remember' }, { detail: '94%', title: 'recovered in 6 weeks' }, { detail: '3×', title: 'faster than standard care' }, { detail: '₹1,200', title: 'cost per patient' }),
    finance: OS({ tone: 'calm', kicker: 'Your loan', good: 'down', metric: 'Based on a 20-year loan at 8.5%' }, { detail: '₹45,000', title: 'monthly EMI on a ₹50 L home loan', context: '38% of take-home pay' }),
    quarter: SINGLE_USES.quarter,
    area: OS({ tone: 'technical', kicker: 'Floor plan', equals: '9 car parking spaces' }, { detail: '1,250 sq ft', title: 'carpet area of a typical 2BHK flat', context: 'About 116 m²' }),
    construction: OS({ tone: 'technical', kicker: 'Site update', accent: 'secondary', goal: '14 floors' }, { detail: '9 floors', title: 'of Tower B built, on schedule for March' }),
    saas: OS({ tone: 'energetic', kicker: 'Growth', accent: 'positive', trend: '2.1, 2.4, 2.6, 3.2', trendLabels: 'Q1, Q2, Q3, Q4', xAxis: 'Quarter, FY 2025', yAxis: 'Upgrade rate (%)' }, { detail: '3.2%', title: 'of free users upgrade to a paid plan', context: '+0.6 pp this quarter' }),
    sport: OS({ tone: 'energetic', kicker: 'Final over', accent: 'secondary' }, { detail: '183', title: 'runs off 120 balls, a new team record', context: '+24 vs the old record' }, { detail: '14', title: 'sixes' }, { detail: '152.5', title: 'strike rate' }),
    climate: OS({ tone: 'technical', kicker: 'Climate', good: 'down', accent: 'negative', trend: '400, 408, 414, 421', trendLabels: '2015, 2018, 2021, 2024', xAxis: 'Year', yAxis: 'CO₂ (ppm)' }, { detail: '421 ppm', title: 'carbon dioxide in the air, the highest on record', context: '+5% since 2015' }),
    chipExit: SINGLE_USES.chip, max: SINGLE_USES.max, zero: SINGLE_USES.zero, negative: SINGLE_USES.negative, text: SINGLE_USES.text,
  };

  const FILES = [['oneStat', 'v00-one-stat.html'], ['countLand', 'v01-count-land.html'], ['digitRoll', 'v02-digit-roll.html'], ['typeReveal', 'v03-type-reveal.html'], ['maskWipe', 'v04-mask-wipe.html'], ['scaleSettle', 'v05-scale-settle.html'], ['tickerPulse', 'v06-ticker-pulse.html'], ['fromTo', 'v07-from-to.html'], ['sequence', 'v08-sequence.html'], ['compare', 'v09-compare.html'], ['ratio', 'v10-one-in-x.html'], ['target', 'v11-target.html'], ['range', 'v12-range.html'], ['threshold', 'v13-threshold.html'], ['support', 'v14-hero-support.html'], ['breakdown', 'v15-hero-breakdown.html'], ['trend', 'v16-hero-trend.html'], ['facts', 'v17-hero-facts.html'], ['sentence', 'v18-stat-sentence.html'], ['donut', 'v19-donut-share.html'], ['gauge', 'v20-gauge.html'], ['ranking', 'v21-ranking.html'], ['sizeCompare', 'v22-size-compare.html'], ['waterfall', 'v23-waterfall.html'], ['rating', 'v24-rating.html'], ['live', 'v25-live-counter.html']];
  const SET = {
    title: 'Stats explainer', item: 'Stat', ph: ['Label (what the number means)', 'Value (₹21 Cr, 94%, 1 in 4)'], newItem: { title: 'what this number means', detail: '42%' },
    purpose: 'One number and what it means, timed to the narration: enter → build → land and hold → exit. The hook, the proof, a change, a share, a target, a range or a reading.',
    narration: 'One stat per sentence. The value is the stressed word; the label is the rest of the sentence (≤ 60 chars). Context chip: “+22% vs last year” colours itself by meaning.',
    limits: { title: 60, detail: 12, kicker: 24, heading: 48 },
    explain: true,
    fieldsTitle: 'Trend and chart axes (optional)',
    fields: [
      { key: 'trend', label: 'Trend: values, comma-separated (empty = no chart)', ph: '12, 15, 11, 21', max: 80 },
      { key: 'trendLabels', label: 'Trend labels on the x axis', ph: 'Q1, Q2, Q3, Q4', max: 80 },
      { key: 'trendMark', label: 'Callout on a point: point number, note', ph: '3, Monsoon dip', max: 40 },
      { key: 'xAxis', label: 'X-axis name', ph: 'e.g. Quarter, FY 2025', max: 36 },
      { key: 'yAxis', label: 'Y-axis name, with the unit', ph: 'e.g. Revenue (₹ Cr)', max: 36 },
    ],
    options: [
      { key: 'tone', label: 'Tone (easing for the whole scene)', choices: [['confident', 'Confident: business, product'], ['calm', 'Calm: health, money advice (no bounce)'], ['dramatic', 'Dramatic: hooks, news'], ['technical', 'Technical: data, construction'], ['energetic', 'Energetic: sport, social']] },
      { key: 'accent', label: 'Number colour (by meaning)', choices: [['primary', 'Primary'], ['secondary', 'Highlight'], ['positive', 'Good news'], ['negative', 'Bad news / risk'], ['text', 'Plain']] },
      { key: 'good', label: 'A change is good when it goes', choices: [['up', 'Up (revenue, savings)'], ['down', 'Down (cost, time, risk)']] },
      { key: 'exit', label: 'Exit', choices: [['fade', 'Fade up'], ['chip', 'Shrink to a corner chip'], ['hold', 'Hold (no exit)']] },
    ],
  };
  SET.variants = FILES.map(([id, file]) => ({ id, file, name: V[id].name }));

  function mount(id) {
    const v = V[id], set = Object.assign({}, SET, { storageKey: `stats-explainer-${id}-v3`, defaults: DEF[id], tests: TESTS[id] });
    if (id === 'oneStat') Object.assign(set, { ph: ['Label (what the number means)', 'Value: ₹21 Cr · ₹4 Cr → ₹19 Cr · 1 in 4 · ₹1,800–2,400 · Every 3 min'], fieldsTitle: 'Slots (fill only what the sentence needs)',
      fields: [{ key: 'goal', label: 'Goal or limit, same unit (adds a progress bar)', ph: '₹50 L', max: 16 }, { key: 'zones', label: 'Zones: name + upper bound, comma-separated (adds a zone scale; * marks a good middle zone)', ph: 'Normal 100, Pre-diabetes 126, Diabetes', max: 70 },
        { key: 'equals', label: 'Familiar size (adds an ≈ line)', ph: '2.7 badminton courts', max: 40 }, { key: 'barName', label: 'Short name of the big number in compare bars / ranking', ph: 'Bengaluru', max: 24 }].concat(SET.fields),
      options: [{ key: 'more', label: 'Numbers 2–6 show as', choices: [['row', 'A row of small numbers'], ['points', 'Points, one per beat (beside)'], ['parts', 'Parts of the big number (stacked bar)'], ['bars', 'Compare bars, same scale'], ['ranked', 'Ranked list, sorted']] }].concat(SET.options) });
    SM.mount(Object.assign({ id, set, extra: { key: 'context', ph: 'Context chip (optional): +22% vs last year', max: 40 } }, v, { limits: Object.assign({}, v.limits, id === 'compare' || id === 'sequence' ? { title: 28, detail: 10 } : {}) }));
    // "Try a use case": links to the ?test= presets for this variant (never saved)
    const g = document.querySelector('.guide'), cur = new URLSearchParams(location.search).get('test');
    if (g && TESTS[id]) { const d = el('div', 'sx-try', `<b>Try a use case (not saved)</b><a href="?"${!cur ? ' class="on"' : ''}>default</a>${Object.keys(TESTS[id]).map((k) => `<a href="?test=${k}"${cur === k ? ' class="on"' : ''}>${esc(k)}</a>`).join('')}`); g.append(d); }
  }
  window.StatsExplainFX = { variants: V, set: SET, defaults: DEF, tests: TESTS, mount };
})();
