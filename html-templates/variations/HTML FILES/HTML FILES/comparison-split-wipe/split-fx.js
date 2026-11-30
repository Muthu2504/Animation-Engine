/* Split Wipe (copy of comparison-motion / 01 · Split Wipe, original look) — with its use cases.
 * Look kept from the original: full-height side panes, a slider line with a ⟷ handle, pill rows, icon discs on the line, side tags.
 * Changed for a narrated comparison:
 *   · the line sweeps in once (smooth, no overshoot) and then stays still — no nudging to and fro
 *   · both sides are equal: each pane has its own soft colour (left / right), neither reads as "the answer"
 *   · one point at a time: the left point is explained (focused), then the right point answers it; earlier rows step back
 *   · optional judgement per row: "6 / 9 · weight 3 · key · right B · best A"
 *   · an ending: recap (key points stay lit) · best of each side · weighted scorecard · verdict
 * Items: item 1 = the two side names; items 2–6 = one row each (title = left point, detail = right point, icon).
 * Pure function of the frame (30 fps), seek-safe.
 */
(function () {
  'use strict';
  const SM = window.StepsMotion, U = SM.U, K = window.StepsFX.kit;
  const { clamp, lerp, esc, el } = U;
  const { expoOut, inOut, backOut, win, words, wordsAt, beat } = K;
  const FPS = 30;

  // ── side colours (editable): default = tertiary | quaternary; theme tokens; or a custom hex (text on it flips dark / light) ──
  const onColour = (hex) => { const h = hex.replace('#', ''), v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] > 0.45 ? '#0B1220' : '#FFFFFF'; };
  const paint = (stage, data) => [['colorA', 'sa', 'var(--tertiary)'], ['colorB', 'sb', 'var(--quaternary)']].forEach(([k, v, def]) => {
    const c = data[k], hex = data[k + 'Hex'], custom = c === 'custom' && /^#[0-9a-f]{6}$/i.test(hex || '');
    stage.style.setProperty('--' + v, custom ? hex : c && c !== 'default' && c !== 'custom' ? `var(--${c})` : def);
    if (custom) stage.style.setProperty('--on-' + v, onColour(hex)); else stage.style.removeProperty('--on-' + v);
  });

  // ── per-row judgement (one optional field, any order) ──
  //   "6 / 9" scores for left / right (out of 10) · "weight 3" how much the row counts · "key" a main point
  //   "right A" / "right B" which side is correct on this point · "best A" / "best B" the strongest point of that side
  const judgeOf = (r) => {
    const s = String((r && r.judge) || ''), sc = s.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/), w = s.match(/(?:weight|w|×)\s*(\d+(?:\.\d+)?)/i), rt = s.match(/(?:right|✓)\s*([AB])\b/i);
    return { a: sc ? Math.min(10, Number(sc[1])) : null, b: sc ? Math.min(10, Number(sc[2])) : null, w: w ? Math.max(0, Number(w[1])) : 1, key: /\bkey\b/i.test(s),
      right: rt ? (rt[1].toUpperCase() === 'A' ? 0 : 1) : -1, best: [/best\s*A\b/i.test(s), /best\s*B\b/i.test(s)] };
  };
  const ENDINGS = { recap: 0, best: 3.0, score: 4.0, verdict: 3.6, all: 7.6 };   // all = everything, step by step
  const endingOf = (d) => (d && ENDINGS[d.ending] != null ? d.ending : 'recap');
  const fmt1 = (x) => (Math.round(x * 10) / 10).toFixed(Math.abs(x - Math.round(x)) < 0.05 ? 0 : 1);
  const split = (data) => { const [h, ...rows] = data.items; return { L: h ? h.title : 'Before', R: h ? h.detail || 'After' : 'After', rows: rows.slice(0, 5) }; };
  const T1 = 1.5;                                                       // first point after the line has swept in
  const Bof = (P) => 0.72 * beat(P);                                     // one narration beat (one point)
  const dur = (n, P, items, data) => Math.round((T1 + 2 * Math.max(1, n - 1) * Bof(P) + 2.4 + ENDINGS[endingOf(data)]) * FPS);

  const V = {};
  V.split = {
    min: 2, max: 6,
    name: 'Split Wipe',
    note: 'Split wipe: the line sweeps in once and stays put, splitting the frame into two quietly coloured sides. Each row is explained in two beats: the left point slides out of the line and is marked as spoken, then the right point answers it. Optional per row: scores, a weight, a key point, right / wrong, the best point of a side. The ending summarises instead of repeating: the key points, the best of each side, the points each side won (gathered into one list per side), the weighted totals, or a verdict.',
    use: 'Two options explained side by side, point by point, ending with one clear takeaway: the key points, the best of each side, who won more points, a weighted total, or a verdict.',
    example: 'Petrol vs electric: a ✓ to the winner of each point; at the end each side’s won points gather into one list and one line says “Electric wins 3 of 5 points”.',
    avoid: 'More than 5 points; points longer than 26 characters.',
    narration: 'Row by row: the left point, then the right point; the ✓ lands as you finish the row. Then one sentence for the ending.',
    extra: { key: 'judge', ph: 'Optional: 6 / 9 · weight 3 · key · right B · best A', max: 48 },
    duration: dur,
    build(stage, data, o) {
      const { L, R, rows } = split(data), n = rows.length, head = U.head(stage, data), names = [L, R];
      paint(stage, data);
      const J = rows.map(judgeOf), ending = endingOf(data);
      const scored = J.some((j) => j.a != null), marked = J.some((j) => j.right >= 0), anyKey = J.some((j) => j.key);
      const tally = ending === 'score' && !scored && marked;           // "points won": each side's won points gather into one list
      let tot = [0, 0], wSide = -1;
      if (scored) { let ws = 0; J.forEach((j) => { if (j.a != null) { tot[0] += j.w * j.a; tot[1] += j.w * j.b; ws += j.w; } }); tot = tot.map((x) => (ws ? x / ws : 0)); }
      else if (marked) { J.forEach((j) => { if (j.right >= 0) tot[j.right] += j.w; }); }
      if (scored || marked) wSide = Math.abs(tot[0] - tot[1]) < 0.05 ? 2 : tot[1] > tot[0] ? 1 : 0;
      const weighted = J.some((j) => j.w !== 1);
      const B = Bof(o.P), at = (i, j) => T1 + (2 * i + j) * B, END = at(n, 0), E0 = END + 0.2;

      // layout: fixed once placed; the ending gets its own room below the rows
      const isAll = ending === 'all';
      const EX = ending === 'score' ? (tally ? 90 : 190) : ending === 'verdict' ? 150 : isAll ? (scored ? 200 : 150) : 0;
      const RP = n > 4 ? 100 : 112, PH = n > 4 ? 72 : 78, base = Math.max(320, 610 - (n * RP + EX) / 2), lastY = base + (n - 1) * RP;
      const panes = [0, 1].map((j) => { const p = el('div', `sw-pane sw-p${j}`); stage.append(p); return p; });
      const tags = names.map((lbl, j) => { const t = el('div', `sw-tag sw-t${j}`, `<i class="sw-dot"></i><span class="sw-tname">${esc(lbl)}</span><em class="sw-count"></em>`); t.style.top = `${base - 84}px`; stage.append(t); return t; });
      const line = el('div', 'sw-line'); stage.append(line);
      if (EX) line.style.height = `${lastY + PH + 26 - 210}px`;   // with an ending below, the line stops under the rows so the result sits on clean space
      const handle = el('div', 'sw-handle', '<b></b>'); handle.style.top = `${base + (n * RP) / 2 - 24}px`; stage.append(handle);
      // where each row's winning point goes when the points-won ending gathers them
      const slot = [0, 1].map((j) => { const m = {}; let k = 0; J.forEach((jd, i) => { if (jd.right === j) m[i] = k++; }); return { m, count: k }; });
      // with ✓ / ✕ (and not the points-won ending), each side reorders at the end: its ✓ points on top, its ✕ points below
      const reorder = marked && !tally;
      const ETS = isAll && reorder ? E0 + 1.7 : E0, EV = isAll ? ETS + (scored ? 3.2 : 0.3) : E0;   // totals start · verdict starts
      const order = [0, 1].map((j) => { const rank = (jd) => (jd.right === j ? 0 : jd.right >= 0 ? 1 : 2), idx = [...J.keys()].sort((a, b) => rank(J[a]) - rank(J[b]) || a - b), m = {}; idx.forEach((i, k) => { m[i] = k; }); return m; });
      const pills = [], discs = [];
      rows.forEach((r, i) => {
        const y = base + i * RP, jd = J[i];
        [r.title, r.detail].forEach((txt, j) => {
          const p = el('div', `sw-pill sw-k${j}`, '<i class="sw-bar"></i>'); Object.assign(p.style, { top: `${y}px`, height: `${PH}px` });
          const w = words(txt, 'sw-txt', 'wipe'); w.el.style.lineHeight = `${PH}px`; p.append(w.el);
          const tail = el('div', 'sw-tail'); let sc = null, mk = null, best = null;
          if (jd.best[j]) { best = el('span', 'sw-best', '★ Best point'); tail.append(best); }
          if (jd.a != null) { const v = j ? jd.b : jd.a; sc = el('span', `sw-score ${v >= 8 ? 'good' : v >= 5 ? 'mid' : 'low'}`, `<b>${esc(fmt1(v))}</b>/10`); tail.append(sc); }
          if (jd.right >= 0) { const ok = jd.right === j; mk = el('span', 'sw-mark ' + (ok ? 'ok' : 'no'), ok ? '✓' : '✕'); tail.append(mk); }
          if (sc || mk || best) { p.append(tail); w.el.style.paddingRight = `${(sc ? 112 : 0) + (mk ? 56 : 0) + (best ? 170 : 0) + 12}px`; }
          stage.append(p);
          const won = jd.right === j;
          pills.push({ p, w, bar: p.querySelector('.sw-bar'), i, j, s: at(i, j), sc, mk, best, key: jd.key, wrong: jd.right >= 0 && !won, won, dy: tally ? (won ? (slot[j].m[i] - i) * RP : 0) : reorder ? (order[j][i] - i) * RP : 0 });
        });
        const d = el('span', 'sw-disc' + (jd.key ? ' key' : ''), U.icon(r.icon || 'star', 24, 2)); d.style.top = `${y + PH / 2}px`; stage.append(d); discs.push(d);
      });

      // ── endings: one plain sentence, plus at most one number per side ──
      const ENDY = tally ? base + Math.max(1, slot[0].count, slot[1].count) * RP + 10 : lastY + PH + 46;
      const sideName = (j) => `<b class="sw-n${j}">${esc(names[j])}</b>`;
      let result = null, totals = null, verdict = null;
      if (ending === 'score' || (isAll && scored)) {
        if (scored) {
          totals = names.map((nm, j) => { const e = el('div', `sw-total sw-tt${j}${wSide === j ? ' win' : ''}`, `<span>${weighted ? 'Weighted score' : 'Average score'}</span><b class="sw-tv"></b><em>/10</em>`); e.style.top = `${ENDY}px`; stage.append(e); return { e, v: e.querySelector('.sw-tv') }; });
        }
        const line1 = wSide === 2 ? `Even: ${scored ? `${fmt1(tot[0])} each` : `${tot[0]} points each`}`
          : wSide >= 0 ? (scored ? `${sideName(wSide)} comes out ahead` : `${sideName(wSide)} wins ${tot[wSide]} of ${tot[0] + tot[1]} points`) : 'Add scores or “right A / B” to rows to get a result';
        result = el('div', 'sw-result', `<div class="sw-rline">${line1}</div>${scored && weighted ? '<span>weighted by how much each point matters</span>' : ''}`);
        result.style.top = `${scored ? ENDY + 100 : ENDY}px`; stage.append(result);
      }
      if (ending === 'verdict' || isAll) {
        const auto = wSide === 0 || wSide === 1 ? `${names[wSide]} is the better choice here` : wSide === 2 ? 'Both are equally good; pick by your situation' : '';
        const vt = String(data.verdict || '').trim() || auto || 'Choose the side that fits your situation';
        verdict = el('div', 'sw-verdict' + (wSide === 0 || wSide === 1 ? ` sw-w${wSide}` : ''), '<span class="sw-vtag">Verdict</span>');
        const vw = words(vt, 'sw-vtxt', 'wipe'); verdict.append(vw.el); verdict.vw = vw; verdict.style.top = `${isAll && scored ? ENDY + 100 : ENDY}px`; stage.append(verdict);
      }

      const focusOf = (s, t) => expoOut(win(t, s + 0.1, 0.45)) * (1 - expoOut(win(t, s + B, 0.45)));
      return (f) => {
        const t = f / FPS;
        head(f);
        // the line sweeps in once and settles at the centre (no overshoot); the handle leaves once it has done its job
        const sweep = expoOut(win(t, 0.2, 1.1)), x = lerp(1880, 960, sweep);
        line.style.transform = `translateX(${x.toFixed(1)}px)`; line.style.opacity = clamp(sweep * 3).toFixed(3);
        if (tally) line.style.height = `${lerp(lastY + PH + 26, ENDY - 18, inOut(win(t, E0 + 0.35, 0.9))) - 210}px`;   // the line shrinks with the gathered lists
        handle.style.transform = `translateX(${x.toFixed(1)}px) translateX(-50%)`; handle.style.opacity = (clamp(sweep * 3) * (1 - expoOut(win(t, T1 - 0.2, 0.5)))).toFixed(3);
        panes[1].style.clipPath = `inset(0 0 0 ${x.toFixed(1)}px)`; panes[0].style.clipPath = `inset(0 ${(1920 - x).toFixed(1)}px 0 0)`;
        panes.forEach((p) => { p.style.opacity = expoOut(win(t, 0.1, 0.8)).toFixed(3); });
        const back = expoOut(win(t, END + 0.1, 0.6)), gather = inOut(win(t, E0 + 0.35, 0.9)), out = expoOut(win(t, E0, 0.45));
        // what stays at the end: key rows (recap), the crowned cards (best), the won points (points won), everything else otherwise
        const keepOf = (k) => (ending === 'best' ? !!k.best : ending === 'recap' && anyKey ? k.key : tally ? k.won : true);
        const restOf = (k) => lerp(0.5, keepOf(k) ? 1 : tally ? 0 : 0.28, back);
        const sideF = [0, 0];
        pills.forEach((k) => {
          const shown = win(t, k.s, 0.5), rv = expoOut(shown), fo = focusOf(k.s, t), rest = restOf(k);
          sideF[k.j] = Math.max(sideF[k.j], fo);
          k.p.style.visibility = shown > 0 ? 'visible' : 'hidden';
          // card and text arrive together: a fade while gliding a few pixels outward from the line (no empty box, no broken words)
          const gx = (1 - rv) * (k.j ? -28 : 28);
          // while narrating, a spoken-before card only softens its text (its ✓ / ✕ stay at full strength); at the end whole cards fade
          const lvl = shown > 0 ? Math.max(t < END ? fo : 0, rest, t < END ? 1 - win(t, k.s + B, 0.45) * (1 - rest) : 0) : 0;
          // reorder: a card that changes place fades out where it is, then fades in at its new place (nothing crosses anything)
          const rq = win(t, E0 + 0.35, 0.9), moved = k.dy && !tally, swapped = moved && rq >= 0.5;
          const dip = moved ? (rq < 0.5 ? 1 - expoOut(clamp(rq / 0.4)) : expoOut(clamp((rq - 0.55) / 0.45))) : 1;
          k.p.style.opacity = (shown > 0 ? rv * (t < END ? 1 : lvl) * dip : 0).toFixed(3);
          k.w.el.style.opacity = (t < END ? lvl : 1).toFixed(3);
          k.p.style.setProperty('--f', fo.toFixed(3));
          const keepBar = ending === 'best' && k.best ? expoOut(win(t, E0 + 0.25 + k.j * 0.35, 0.5)) : 0;
          k.bar.style.transform = `scaleY(${Math.max(fo, keepBar).toFixed(3)})`;
          const ty = tally ? k.dy * gather : moved ? (swapped ? k.dy + (1 - expoOut(clamp((rq - 0.55) / 0.45))) * 10 : 0) : 0;
          k.p.style.transform = `translate(${gx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
          if (k.sc) k.sc.style.opacity = expoOut(win(t, k.s + 0.35, 0.4)).toFixed(3);
          if (k.mk) k.mk.style.opacity = (expoOut(win(t, at(k.i, 1) + 0.5, 0.4)) * (tally ? 1 - out : 1)).toFixed(3);
          if (k.best) { const q = ending === 'best' ? win(t, E0 + 0.25 + k.j * 0.35, 0.45) : win(t, at(k.i, 1) + 0.6, 0.45); k.best.style.opacity = expoOut(q).toFixed(3); }
        });
        // side names: the spoken side is underlined in its colour; in points-won the count joins the name
        tags.forEach((tg, j) => {
          tg.style.opacity = expoOut(win(t, 0.6 + j * 0.15, 0.5)).toFixed(3);
          tg.style.setProperty('--f', sideF[j].toFixed(3));
          const c = tg.querySelector('.sw-count'); c.textContent = tally ? `· won ${slot[j].count}` : ''; c.style.opacity = tally ? gather.toFixed(3) : 0;
        });
        panes.forEach((p, j) => p.style.setProperty('--deep', sideF[j].toFixed(3)));
        discs.forEach((d, i) => {
          const k = win(t, at(i, 0) - 0.15, 0.45), live = Math.max(focusOf(at(i, 0), t), focusOf(at(i, 1), t)), rest = restOf({ key: J[i].key, best: J[i].best[0] || J[i].best[1], won: true });
          d.style.opacity = (k > 0 ? clamp(k * 3) * (tally || reorder ? 1 - out : 1) * Math.max(t < END ? live : 0, rest, t < END ? 1 - win(t, at(i, 1) + B, 0.45) * (1 - rest) : 0) : 0).toFixed(3);
          d.style.setProperty('--f', live.toFixed(3));
        });
        if (totals) totals.forEach((x, j) => { const q = expoOut(win(t, ETS + 0.3 + j * 0.2, 0.5)), g = inOut(win(t, ETS + 0.3, 0.9)); x.e.style.opacity = q.toFixed(3); x.v.textContent = fmt1(tot[j] * g); });
        if (result) { const q = expoOut(win(t, ETS + (tally ? 1.2 : 1.3), 0.5)) * (isAll ? 1 - expoOut(win(t, EV - 0.1, 0.4)) : 1); result.style.opacity = q.toFixed(3); result.style.transform = `translateX(-50%) translateY(${((1 - q) * 10).toFixed(1)}px)`; }
        if (verdict) { const q = expoOut(win(t, isAll ? EV + 0.2 : E0 + 0.3, 0.6)); verdict.style.opacity = q.toFixed(3); verdict.style.transform = `translateX(-50%) translateY(${((1 - q) * 12).toFixed(1)}px)`; }
      };
    },
  };

  const SET = {
    title: 'Comparison · Split Wipe', item: 'Row', newItem: { title: 'Old way', detail: 'New way', icon: 'star' }, ph: ['Left side (row 1: left name)', 'Right side (row 1: right name)'],
    storageKey: 'comparison-split-wipe-copy-v1',
    purpose: 'A narrated A | B comparison: each point of the left side is explained, then the matching point of the right side, one idea at a time, ending with what the viewer should take away.',
    narration: 'Name both sides first, then for each row: the left point, a short pause, then the right point. Then the ending.',
    limits: { title: 26, detail: 26, kicker: 24, heading: 48 },
    optionsTitle: 'Ending and colours',
    options: [{ key: 'ending', label: 'End with', choices: [['recap', 'Recap: every row back (key points stay bright)'], ['best', 'The best point of each side'], ['score', 'Weighted scorecard and who comes out ahead'], ['verdict', 'A verdict card'], ['all', 'Everything, step by step: ✓ on top → totals → verdict']] }]
      .concat([['colorA', 'Left side colour'], ['colorB', 'Right side colour']].map(([key, label]) => ({ key, label, custom: true, choices: [
        ['default', 'Default (soft, equal)'], ['primary', 'Theme · primary'], ['secondary', 'Theme · secondary'], ['tertiary', 'Theme · tertiary'], ['quaternary', 'Theme · quaternary'],
        ['positive', 'Theme · green'], ['negative', 'Theme · red'], ['custom', 'Custom colour…']] }))),
    fieldsTitle: 'Verdict', fields: [{ key: 'verdict', label: 'Verdict line (End with: verdict). Empty = worked out from the scores', ph: 'Automate any report you send every week', max: 70 }],
    variants: [{ id: 'split', file: 'split-wipe.html', name: 'Split Wipe' }],
    back: 'index.html', backLabel: 'All use cases',
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward', ending: 'score',
      kicker: 'Before vs after', heading: 'Manual reports vs automated reports',
      items: [
        { title: 'Manual', detail: 'Automated', icon: 'layers' },
        { title: '3 days to build', detail: 'Ready in 5 minutes', icon: 'clock', judge: '3 / 9 · weight 3 · key' },
        { title: 'Copy-paste errors', detail: 'Checked on every sync', icon: 'shield', judge: '4 / 9 · weight 3' },
        { title: 'Stale by Monday', detail: 'Live, every hour', icon: 'chart', judge: '3 / 8 · weight 2' },
        { title: 'One person knows how', detail: 'Anyone can share it', icon: 'user', judge: '4 / 8 · weight 1' },
      ],
    },
  };
  // a use-case page sets window.CMP_PRESET = { id, data, guide } before this file loads
  const mount = (id) => {
    const P = window.CMP_PRESET || null;
    const set = P ? Object.assign({}, SET, { storageKey: `comparison-split-wipe-copy-${P.id}-v1`, defaults: Object.assign({ pace: 'normal', motion: 'default', order: 'forward' }, P.data) }) : SET;
    SM.mount(Object.assign({ id, set }, V[id], P && P.guide ? P.guide : {}));
  };
  window.SplitWipeFX = { variants: V, set: SET, mount };
})();
