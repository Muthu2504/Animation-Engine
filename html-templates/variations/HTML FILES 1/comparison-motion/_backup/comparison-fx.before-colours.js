/* Comparison — one content, five ways to show "this vs that". Reuses the process-steps shell + motion kit.
 * Items: item 1 = the two side names (title = left side, detail = right side). Items 2+ = one row each
 * (title = left point, detail = right point, icon = the aspect). Both sides are equal: nothing picks a winner.
 * Every variant is narrated the same way: per row, the left point is spoken (focused), then the right point.
 * Signature motions (../MOTION-LEDGER.md): divider wipe · table scan · balance swing · card flip · versus clash.
 */
(function () {
  'use strict';
  const SM = window.StepsMotion, U = SM.U, K = window.StepsFX.kit;
  const { clamp, lerp, esc, el } = U;
  const { expoOut, inOut, backOut, win, words, wordsAt, drawIcon, durOf, starts, activeAt, beat, fx } = K;
  const FPS = 30;
  const split = (data) => { const [h, ...rows] = data.items; return { L: h ? h.title : 'Before', R: h ? h.detail || 'After' : 'After', rows: rows.slice(0, 5) }; };
  const dur = (n, P) => durOf(Math.max(1, n - 1), P, 2.2);
  const pop = (e, t, a, s = 2.4) => { const k = win(t, a, 0.45); e.style.opacity = clamp(k * 3).toFixed(3); e.style.transform = `scale(${backOut(k, s).toFixed(3)})`; };
  // Narration timing shared by every variant: each row is two beats — the left point, then the right point. The point
  // being spoken has focus for one beat; after its beat it steps back (rest); at END every point comes back together.
  const NARR = (n, P, T1) => {
    const B = 0.72 * beat(P), at = (i, j) => T1 + (2 * i + j) * B, END = at(n, 0);
    const focus = (s, t) => expoOut(win(t, s + 0.1, 0.4)) * (1 - expoOut(win(t, s + B, 0.4)));
    const rest = (t, s) => { const r = lerp(0.42, 1, expoOut(win(t, END + 0.1, 0.6))); return Math.max(r, 1 - win(t, s + B, 0.4) * (1 - r)); };
    return { B, at, END, focus, rest };
  };
  const ndur = (T1) => (n, P) => Math.round((T1 + 2 * n * 0.72 * beat(P) + 2.2) * FPS);   // END + resolve + hold
  // Side label chip: outline at rest, fills with the side's colour while that side is being spoken (.cs-fill opacity).
  const sideChip = (lbl, j) => el('div', `cs-chip ${j ? 'sb' : 'sa'}`, `<i class="cs-dot"></i><span>${esc(lbl)}</span><b class="cs-fill"><i class="cs-dot"></i><span>${esc(lbl)}</span></b>`);
  const V = {};

  // 1 · SPLIT WIPE — a narrated A | B comparison. One fixed divider is drawn once and never moves. Both sides have equal
  //     weight (their own colour, neither one "wins"). Each row is told in two beats: the left point wipes out of the
  //     divider and takes focus while it is explained, then the right point wipes out the other way and the focus
  //     crosses over. Earlier rows step back; at the end every row comes back so the whole comparison reads at once.
  V.split = {
    min: 2, max: 6,
    name: 'Split Wipe',
    note: 'Split wipe: a fixed divider splits the frame into two equal sides. Each row is narrated in two beats: the left point wipes out of the divider and is focused, then the right point answers it. At the end all rows return together.',
    use: 'Two options explained side by side, point by point: the voice-over talks about one side, then the other.',
    example: 'Manual vs automated reports: "Manual takes 3 days to build..." then "...automated is ready in 5 minutes."',
    avoid: 'One side is simply wrong and you want to show the fix (use Flip Cards); more than 5 points.',
    narration: 'Row by row: "With manual reports, it takes 3 days..." (left lights up), then "...automated reports are ready in 5 minutes." (right lights up).',
    duration: ndur(1.4),
    build(stage, data, o) {
      const { L, R, rows } = split(data), n = rows.length, head = U.head(stage, data);
      const B = 0.72 * beat(o.P), T1 = 1.4, at = (i, j) => T1 + (2 * i + j) * B, END = at(n, 0);
      // panels hug the content and the block sits centred under the heading; nothing re-lays out once it is placed
      const RH = n > 4 ? 68 : 76, GAP = n > 4 ? 14 : 18, PH = 112 + n * RH + (n - 1) * GAP + 48, PT = 240 + Math.max(0, (790 - PH) / 2);
      const y0 = PT + 112;
      const panels = [0, 1].map((j) => { const p = el('div', `cs-panel cs-p${j}`, '<i class="cs-tint"></i>'); Object.assign(p.style, { top: `${PT}px`, height: `${PH}px` }); stage.append(p); return p; });
      const divider = el('div', 'cs-divider'); Object.assign(divider.style, { top: `${PT}px`, height: `${PH}px` }); stage.append(divider);
      const chips = [L, R].map((lbl, j) => { const c = el('div', `cs-chip cs-c${j}`, `<i class="cs-dot"></i><span>${esc(lbl)}</span><b class="cs-fill"><i class="cs-dot"></i><span>${esc(lbl)}</span></b>`); c.style.top = `${PT + 34}px`; stage.append(c); return c; });
      const cards = [], discs = [];
      rows.forEach((r, i) => {
        const y = y0 + i * (RH + GAP);
        [r.title, r.detail].forEach((txt, j) => {
          const c = el('div', `cs-card cs-k${j}`, '<i class="cs-ring"></i><i class="cs-bar"></i>');
          const w = words(txt, 'cs-txt', 'wipe'); c.append(w.el); Object.assign(c.style, { top: `${y}px`, height: `${RH}px` }); w.el.style.lineHeight = `${RH}px`; c.querySelector('.cs-bar').style.top = c.querySelector('.cs-bar').style.bottom = `${RH / 2 - 14}px`; stage.append(c);
          cards.push({ c, w, ring: c.querySelector('.cs-ring'), i, j, s: at(i, j) });
        });
        const d = el('span', 'cs-disc', U.icon(r.icon || 'star', 24, 2.2)); d.style.top = `${y + RH / 2}px`; stage.append(d); discs.push(d);
      });
      // focus = the point being spoken right now; it holds for one beat, then hands over
      const focusOf = (s, t) => expoOut(win(t, s + 0.1, 0.4)) * (1 - expoOut(win(t, s + B, 0.4)));
      return (f) => {
        const t = f / FPS;
        head(f);
        const intro = expoOut(win(t, 0.25, 0.8)), back = expoOut(win(t, END + 0.1, 0.6));
        panels.forEach((p, j) => { p.style.opacity = expoOut(win(t, 0.15 + j * 0.1, 0.6)).toFixed(3); });
        divider.style.transform = `scaleY(${intro.toFixed(4)})`;
        const rest = lerp(0.42, 1, back), sideF = [0, 0];
        cards.forEach((k) => {
          const shown = win(t, k.s, 0.55), rv = expoOut(shown), fo = focusOf(k.s, t);
          sideF[k.j] = Math.max(sideF[k.j], fo);
          k.c.style.visibility = shown > 0 ? 'visible' : 'hidden';
          const edge = ((1 - rv) * 100).toFixed(2);   // out of the divider: left card opens leftwards, right card rightwards
          k.c.style.clipPath = rv >= 0.999 ? 'none' : (k.j ? `inset(-40px ${edge}% -40px -40px)` : `inset(-40px -40px -40px ${edge}%)`);
          k.c.style.opacity = (shown > 0 ? Math.max(fo, rest, 1 - win(t, k.s + B, 0.4) * (1 - rest)) : 0).toFixed(3);
          k.ring.style.opacity = fo.toFixed(3);
          wordsAt(k.w, t, k.s + 0.12, 0, 0.05);
        });
        chips.forEach((c, j) => { c.style.opacity = expoOut(win(t, 0.45 + j * 0.12, 0.5)).toFixed(3); c.querySelector('.cs-fill').style.opacity = sideF[j].toFixed(3); });
        panels.forEach((p, j) => { p.firstChild.style.opacity = sideF[j].toFixed(3); });
        discs.forEach((d, i) => {
          const k = win(t, at(i, 0) - 0.15, 0.45), live = Math.max(focusOf(at(i, 0), t), focusOf(at(i, 1), t));
          d.style.opacity = (k > 0 ? clamp(k * 3) * Math.max(live, rest, 1 - win(t, at(i, 1) + B, 0.4) * (1 - rest)) : 0).toFixed(3);
          d.style.transform = `translate(-50%, -50%) scale(${(k >= 1 ? 1 : backOut(k, 1.8)).toFixed(4)})`;
          d.classList.toggle('on', live > 0.5);
        });
      };
    },
  };

  // 2 · TABLE SCAN — a clean two-column table. A soft band scans down to the row being explained, and inside it a
  //     spotlight sits on the left cell while that point is spoken, then glides across to the right cell. Rows are
  //     written in only when their turn comes; earlier rows step back; at the end the full table is shown.
  V.columns = {
    min: 2, max: 6,
    name: 'Table Scan',
    note: 'Table scan: a two-column table. A band scans down to the row being explained; inside it a spotlight sits on the left point, then glides across to the right point. At the end the whole table is shown.',
    use: 'Feature-by-feature comparisons that should read like a spec table: plan A vs plan B, tool X vs tool Y.',
    example: 'Free vs Pro plan: storage, team seats, support, exports.',
    avoid: 'Emotional before / after stories (use Flip Cards); long sentences (keep points under 26 characters).',
    narration: 'Per row: say the left point while its cell is lit, then the right point as the spotlight slides across.',
    duration: ndur(1.3),
    build(stage, data, o) {
      const { L, R, rows } = split(data), n = rows.length, head = U.head(stage, data), N = NARR(n, o.P, 1.3);
      const RH = n > 4 ? 76 : 84, HH = 88, TX = 96, TW = 1728, GX = 120, CW = (TW - GX) / 2;
      const TH = HH + n * RH + 20, TY = 240 + Math.max(0, (790 - TH) / 2), XA = TX + GX, XB = TX + GX + CW;
      const box = (cls, x, y, w, h) => { const e = el('div', cls); Object.assign(e.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` }); stage.append(e); return e; };
      const table = box('ts-table', TX, TY, TW, TH);
      const band = box('ts-band', TX + 10, 0, TW - 20, RH - 10);
      const spots = [0, 1].map((j) => box(`ts-spot ${j ? 'sb' : 'sa'}`, 0, 0, CW - 24, RH - 22));
      const hline = box('ts-hline', TX + 24, TY + HH, TW - 48, 2), vline = box('ts-vline', XB - 1, TY + 22, 2, TH - 44);
      const chips = [L, R].map((lbl, j) => { const c = sideChip(lbl, j); Object.assign(c.style, { left: `${(j ? XB : XA) + 30}px`, top: `${TY + 20}px` }); stage.append(c); return c; });
      const rowY = (i) => TY + HH + i * RH;
      const lines = [], discs = [], cells = [];
      rows.forEach((r, i) => {
        const y = rowY(i);
        if (i < n - 1) lines.push(box('ts-line', TX + 24, y + RH - 1, TW - 48, 1.5));
        const d = el('span', 'cs-disc', U.icon(r.icon || 'star', 24, 2.2)); Object.assign(d.style, { left: `${TX + GX / 2 + 4}px`, top: `${y + RH / 2}px` }); stage.append(d); discs.push(d);
        [r.title, r.detail].forEach((txt, j) => {
          const w = words(txt, 'ts-cell', 'mask'); Object.assign(w.el.style, { left: `${(j ? XB : XA) + 44}px`, top: `${y}px`, width: `${CW - 88}px`, lineHeight: `${RH}px` });
          stage.append(w.el); cells.push({ w, i, j, s: N.at(i, j) });
        });
      });
      return (f) => {
        const t = f / FPS;
        head(f);
        const intro = expoOut(win(t, 0.15, 0.7));
        table.style.opacity = intro.toFixed(3); table.style.transform = `translateY(${((1 - intro) * 30).toFixed(1)}px)`;
        hline.style.transform = `scaleX(${expoOut(win(t, 0.4, 0.7)).toFixed(4)})`; vline.style.transform = `scaleY(${expoOut(win(t, 0.5, 0.8)).toFixed(4)})`;
        const sideF = [0, 0];
        cells.forEach((c) => {
          const fo = N.focus(c.s, t); sideF[c.j] = Math.max(sideF[c.j], fo);
          c.w.el.style.opacity = (t < c.s ? 1 : Math.max(fo, N.rest(t, c.s))).toFixed(3);
          wordsAt(c.w, t, c.s + 0.1, 0, 0.05);
        });
        chips.forEach((c, j) => { c.style.opacity = expoOut(win(t, 0.45 + j * 0.12, 0.5)).toFixed(3); c.querySelector('.cs-fill').style.opacity = sideF[j].toFixed(3); });
        lines.forEach((ln, i) => { ln.style.transform = `scaleX(${expoOut(win(t, N.at(i, 0) + 0.2, 0.8)).toFixed(4)})`; });
        discs.forEach((d, i) => {
          const k = win(t, N.at(i, 0) - 0.1, 0.45), live = Math.max(N.focus(N.at(i, 0), t), N.focus(N.at(i, 1), t));
          d.style.opacity = (k > 0 ? clamp(k * 3) * Math.max(live, N.rest(t, N.at(i, 1))) : 0).toFixed(3);
          d.style.transform = `translate(-50%, -50%) scale(${(k >= 1 ? 1 : backOut(k, 1.8)).toFixed(4)})`;
          d.classList.toggle('on', live > 0.5);
        });
        // the band + spotlight: band glides row to row; the spotlight crosses A → B inside a row and returns B → A diagonally on the way down
        const k = activeAt(rows.map((_, i) => N.at(i, 0) - 0.25), t);
        const show = k >= 0 ? expoOut(win(t, N.at(0, 0) - 0.25, 0.4)) * (1 - expoOut(win(t, N.END, 0.5))) : 0;
        band.style.opacity = spots[0].style.opacity = show.toFixed(3);
        if (k >= 0) {
          const enter = k > 0 ? expoOut(win(t, N.at(k, 0) - 0.25, 0.55)) : 1, cross = expoOut(win(t, N.at(k, 1) - 0.12, 0.55));
          const y = lerp(rowY(Math.max(0, k - 1)), rowY(k), enter);
          const x = (k > 0 ? lerp(XB, XA, enter) : XA) + (XB - XA) * cross;
          const wB = k > 0 ? Math.max(cross, 1 - enter) : cross;
          band.style.transform = `translateY(${(y + 5).toFixed(1)}px)`;
          spots.forEach((s) => { s.style.transform = `translate(${(x + 12).toFixed(1)}px, ${(y + 11).toFixed(1)}px)`; });
          spots[0].style.opacity = (show * (1 - wB)).toFixed(3); spots[1].style.opacity = (show * wB).toFixed(3);
        } else spots[1].style.opacity = 0;
      };
    },
  };

  // 3 · BALANCE — the two sides are weighed, not judged. Each point drops into its pan and the beam dips under it;
  //     when the other side answers, its point drops in and the beam swings back to level. Points stack in each pan.
  V.balance = {
    min: 2, max: 6,
    name: 'Balance',
    note: 'Balance: a beam scale weighs the two sides. Each point drops into its pan and the beam dips under it; when the other side answers, the beam swings back to level. Points stack up in each pan.',
    use: 'Weighing a trade-off where both sides have real value: pros vs cons, cost vs benefit, rent vs buy.',
    example: 'Rent vs buy: "Flexible to move" is weighed against "Builds equity".',
    avoid: 'When one side is clearly right: the level beam would undersell it (use Flip Cards).',
    narration: 'Per row: say the left point as it drops (beam dips left), then the right point as it lands (beam levels).',
    duration: ndur(1.3),
    build(stage, data, o) {
      const { L, R, rows } = split(data), n = rows.length, head = U.head(stage, data), N = NARR(n, o.P, 1.3);
      const CX = 960, CY = 330, ARM = 500, ROD = 540, CH = n > 4 ? 48 : 54, CG = 8;
      const stand = el('div', 'bl-stand'), beam = el('div', 'bl-beam'); stage.append(stand, beam);
      const pans = [L, R].map((lbl, j) => {
        const p = el('div', `bl-pan ${j ? 'sb' : 'sa'}`, `<i class="bl-str" style="height:${ROD}px"></i><div class="bl-dish" style="top:${ROD}px"></div>`);
        const c = sideChip(lbl, j); c.classList.add('bl-lbl'); c.style.top = `${ROD + 34}px`; p.append(c); stage.append(p); return { p, c };
      });
      const LAND = 0.42;
      const chips = rows.flatMap((r, i) => [0, 1].map((j) => {
        const e = el('div', `bl-chip ${j ? 'sb' : 'sa'}`, '<i class="bl-ring"></i>'); e.style.height = `${CH}px`;
        const w = words(j ? r.detail : r.title, 'bl-txt', 'drop'); w.el.style.lineHeight = `${CH}px`; e.append(w.el); stage.append(e);
        return { e, w, ring: e.firstChild, i, j, s: N.at(i, j) };
      }));
      // left point lands → beam dips left (−); right point lands → back to level (+). Damped swing, ends level.
      const angle = (t) => { let a = 0; chips.forEach((c) => { const q = t - (c.s + LAND); if (q > 0) a += (c.j ? 5.5 : -5.5) * (1 - Math.exp(-4.2 * q) * Math.cos(q * 11)); }); return a * Math.PI / 180; };
      return (f) => {
        const t = f / FPS;
        head(f);
        const a = angle(t), intro = expoOut(win(t, 0.1, 0.8));
        stand.style.opacity = intro.toFixed(3);
        beam.style.opacity = intro.toFixed(3);
        beam.style.transform = `translate(${CX}px, ${CY}px) rotate(${a.toFixed(5)}rad) scaleX(${intro.toFixed(4)})`;
        const ends = [-1, 1].map((s) => ({ x: CX + s * ARM * Math.cos(a) * intro, y: CY + s * ARM * Math.sin(a) }));
        const sideF = [0, 0];
        pans.forEach(({ p }, j) => { p.style.transform = `translate(${ends[j].x.toFixed(1)}px, ${ends[j].y.toFixed(1)}px)`; p.style.opacity = expoOut(win(t, 0.3, 0.6)).toFixed(3); });
        chips.forEach((c) => {
          const e = ends[c.j], slot = e.y + ROD - 4 - (c.i + 1) * (CH + CG) + CG;
          const q = clamp((t - c.s) / LAND), fall = q * q;                                // gravity: accelerates into the pan
          const bounce = q >= 1 ? Math.abs(Math.sin((t - c.s - LAND) * 16)) * 9 * Math.exp(-7 * (t - c.s - LAND)) : 0;
          const y = slot - (1 - fall) * 170 - bounce;
          const fo = N.focus(c.s, t); sideF[c.j] = Math.max(sideF[c.j], fo);
          c.e.style.transform = `translate(${e.x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`;
          c.e.style.opacity = (q > 0 ? clamp(q * 3) * Math.max(fo, N.rest(t, c.s)) : 0).toFixed(3);
          c.ring.style.opacity = fo.toFixed(3);
          wordsAt(c.w, t, c.s + 0.05, 0, 0.04);
        });
        pans.forEach(({ c }, j) => { c.style.opacity = 1; c.querySelector('.cs-fill').style.opacity = sideF[j].toFixed(3); });
      };
    },
  };

  // 4 · FLIP CARDS — a mistake → fix story. A split header names the two sides (✕ wrong | → | ✓ right). Each card
  //     arrives showing the mistake; once it has been said, the card turns over in 3D to show the right way, and a
  //     "How" line then spells out what to do to make it right. Three beats per card: wrong → right → how.
  V.flip = {
    min: 2, max: 6,
    name: 'Flip Cards',
    note: 'Flip cards: a mistake → fix story. Each card arrives showing what goes wrong, flips over in 3D to show the right way, then a "How" line says what to do to make it right.',
    use: 'Correcting a common mistake or myth: show what people do wrong, flip to what is right, then say how to do it.',
    example: 'Wrong: "Emailing spreadsheets" → Right: "One live dashboard" · How: "Share → Copy link".',
    avoid: 'Neutral trade-offs where neither side is wrong (use Split Wipe, Table Scan or Balance).',
    narration: 'Per card: "Many teams still ... " (mistake) → card flips → "Instead, ..." (right way) → "To do it, ..." (how).',
    extra: { key: 'how', ph: 'How to make it right (shown on the back)', max: 34 },
    duration: (n, P) => { const B = 0.72 * beat(P); return Math.round((1.6 + n * 2.6 * B + 2.2) * FPS); },
    build(stage, data, o) {
      const { L, R, rows } = split(data), n = rows.length, head = U.head(stage, data);
      const B = 0.72 * beat(o.P), T1 = 1.6, s0 = (i) => T1 + i * 2.6 * B, s1 = (i) => s0(i) + B, END = s0(n);
      const ease = (a, d) => expoOut(win(a, 0, d));
      const focus = (s, len, t) => expoOut(win(t, s + 0.1, 0.4)) * (1 - expoOut(win(t, s + len, 0.4)));
      const rest = (t, done) => { const r = lerp(0.45, 1, expoOut(win(t, END + 0.1, 0.6))); return Math.max(r, 1 - win(t, done, 0.4) * (1 - r)); };
      // layout: the header and the grid share the heading's column (x 96 → 1824); the whole block is centred vertically
      const X0 = 96, W = 1728, G = 32, HH = 60, HG = 36;
      const cols = n > 3 ? Math.ceil(n / 2) : n, nr = Math.ceil(n / cols), CW = (W - (cols - 1) * G) / cols, CH = nr > 1 ? 268 : 320;
      const block = HH + HG + nr * CH + (nr - 1) * G, HY = 236 + Math.max(0, (790 - block) / 2), Y0 = HY + HH + HG;
      const X = (i) => X0 + (i % cols) * (CW + G) + (Math.floor(i / cols) === nr - 1 ? (cols * nr - n) * (CW + G) / 2 : 0);
      const CROSS = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`, CHECK = U.icon('check', 16, 3), ARROW = `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`;
      const hd = el('div', 'fl-head', `<div class="fl-half h0"><b></b><i class="fl-mark">${CROSS}</i><span>${esc(L)}</span></div>
        <div class="fl-half h1"><b></b><i class="fl-mark">${CHECK}</i><span>${esc(R)}</span></div><div class="fl-arrow">${ARROW}</div>`);
      hd.style.top = `${HY}px`; stage.append(hd);
      const fills = [...hd.querySelectorAll('.fl-half b')];
      const face = (side, lbl, mark, icon, tail) => `<div class="fl-face fl-${side}"><i class="fl-ring"></i>
        <div class="fl-top"><i class="fl-mark">${mark}</i><span class="fl-tag">${esc(lbl)}</span><span class="fl-ic">${U.icon(icon, 24, 2.2)}</span></div><div class="fl-t"></div>${tail}</div>`;
      const cards = rows.map((r, i) => {
        const c = el('div', 'fl-card');
        Object.assign(c.style, { width: `${CW}px`, height: `${CH}px`, left: `${X(i)}px`, top: `${Y0 + Math.floor(i / cols) * (CH + G)}px` });
        const how = String(r.how || '').trim();
        const tail = how ? `<div class="fl-how"><i>HOW</i><em>${esc(how)}</em></div>` : `<div class="fl-was">Instead of: ${esc(r.title)}</div>`;
        c.innerHTML = face('front', L, CROSS, r.icon || 'star', '') + face('back', R, CHECK, r.icon || 'star', tail);
        const a = words(r.title, 'fl-txt', 'blur'), b = words(r.detail, 'fl-txt', 'blur');
        c.querySelector('.fl-front .fl-t').append(a.el); c.querySelector('.fl-back .fl-t').append(b.el);
        stage.append(c);
        return { c, a, b, tail: c.querySelector('.fl-how, .fl-was'), faces: [...c.querySelectorAll('.fl-face')], rings: [...c.querySelectorAll('.fl-ring')], i };
      });
      return (f) => {
        const t = f / FPS;
        head(f);
        const hk = ease(t - 0.2, 0.6);
        hd.style.opacity = hk.toFixed(3); hd.style.transform = `translateY(${((1 - hk) * 16).toFixed(1)}px)`;
        const sideF = [0, 0];
        cards.forEach((cd) => {
          const a = s0(cd.i), b = s1(cd.i), done = b + 1.6 * B;
          const enter = ease(t - (a - 0.15), 0.6), q = inOut(win(t, b - 0.25, 0.75)), lift = Math.sin(Math.PI * q);
          const fo = [focus(a, B, t), focus(b, 1.6 * B, t)]; sideF[0] = Math.max(sideF[0], fo[0]); sideF[1] = Math.max(sideF[1], fo[1]);
          // opacity lives on the faces: opacity on the 3D parent would flatten it and break the back face
          const dim = t < done ? 1 : rest(t, done);
          cd.faces.forEach((fc) => { fc.style.opacity = (enter * dim).toFixed(3); });
          cd.rings.forEach((rg, j) => { rg.style.opacity = fo[j].toFixed(3); });
          cd.c.style.visibility = enter > 0 ? 'visible' : 'hidden';
          cd.c.style.transform = `perspective(1800px) translateY(${((1 - enter) * 36).toFixed(1)}px) rotateY(${(q * 180).toFixed(2)}deg) translateZ(${(lift * 60).toFixed(1)}px)`;
          wordsAt(cd.a, t, a, 0, 0.05); wordsAt(cd.b, t, b + 0.2, 0, 0.05);
          const hw = ease(t - (b + 0.75 * B), 0.5);               // the "how" lands once the right way has been said
          cd.tail.style.opacity = hw.toFixed(3); cd.tail.style.transform = `translateY(${((1 - hw) * 12).toFixed(1)}px)`;
        });
        fills.forEach((fl, j) => { fl.style.opacity = sideF[j].toFixed(3); });
      };
    },
  };

  // 5 · VERSUS — the two sides charge in from the edges, meet in the middle with a VS hit, and spring back to their
  //     corners. Then each point is called out under its own side, one at a time, left then right.
  V.versus = {
    min: 2, max: 6,
    name: 'Versus',
    note: 'Versus: the two sides charge in, meet in the middle with a VS hit and spring back to their corners. Each point is then called out under its own side, left then right, one at a time.',
    use: 'An energetic head-to-head opener: two products, two teams, two strategies.',
    example: 'In-house team vs agency: cost, speed, control, scale.',
    avoid: 'Calm, careful explanations: the clash sets a competitive tone.',
    narration: 'Open on the two names ("Manual versus automated"), then per row: left point, then right point.',
    duration: ndur(1.6),
    build(stage, data, o) {
      const { L, R, rows } = split(data), n = rows.length, head = U.head(stage, data), N = NARR(n, o.P, 1.6);
      const RH = n > 4 ? 60 : 68, GAP = n > 4 ? 12 : 16, TY = 250, TH = 120;
      const tiles = [L, R].map((lbl, j) => { const e = el('div', `vs-tile ${j ? 'vs-r sb' : 'vs-l sa'}`, `<i class="vs-glow"></i><span>${esc(lbl)}</span>`); e.style.top = `${TY}px`; e.style.fontSize = `${lbl.length > 18 ? 30 : lbl.length > 13 ? 34 : 40}px`; stage.append(e); return e; });
      const badge = el('div', 'vs-badge', 'VS'), ring = el('i', 'vs-ring');
      badge.style.top = ring.style.top = `${TY + TH / 2}px`; stage.append(ring, badge);
      const y0 = TY + TH + 56;
      const pills = rows.flatMap((r, i) => [0, 1].map((j) => {
        const e = el('div', `vs-pill ${j ? 'vs-pr sb' : 'vs-pl sa'}`, '<i class="vs-pring"></i>');
        Object.assign(e.style, { top: `${y0 + i * (RH + GAP)}px`, height: `${RH}px` });
        const w = words(j ? r.detail : r.title, 'vs-txt', 'slide'); w.el.style.lineHeight = `${RH}px`; e.append(w.el); stage.append(e);
        return { e, w, ring: e.firstChild, j, s: N.at(i, j) };
      }));
      const HIT = 0.8;
      return (f) => {
        const t = f / FPS;
        head(f);
        const run = win(t, 0.15, HIT - 0.15), charge = run * run, q = t - HIT;          // accelerates into the hit, then springs back
        const off = t < HIT ? lerp(-1150, 40, charge) : 40 * Math.exp(-4.5 * q) * Math.cos(q * 10);
        const sideF = [0, 0];
        pills.forEach((p) => {
          const k = expoOut(win(t, p.s, 0.5)), fo = N.focus(p.s, t); sideF[p.j] = Math.max(sideF[p.j], fo);
          p.e.style.visibility = k > 0 ? 'visible' : 'hidden';
          p.e.style.opacity = (clamp(k * 2) * Math.max(fo, N.rest(t, p.s))).toFixed(3);
          p.e.style.transform = `translateX(${((1 - k) * (p.j ? -40 : 40)).toFixed(1)}px)`;
          p.ring.style.opacity = fo.toFixed(3);
          wordsAt(p.w, t, p.s + 0.08, 0, 0.05);
        });
        tiles.forEach((e, j) => {
          e.style.transform = `translateX(${((j ? -1 : 1) * off).toFixed(1)}px)`;
          e.firstChild.style.opacity = sideF[j].toFixed(3);
        });
        const h = win(t, HIT, 0.55);
        ring.style.opacity = h > 0 && h < 1 ? (1 - h).toFixed(3) : 0; ring.style.transform = `translate(-50%, -50%) scale(${(0.3 + 3.2 * expoOut(h)).toFixed(3)})`;
        pop(badge, t, HIT, 2.6);
      };
    },
  };

  const SET = {
    title: 'Comparison', item: 'Row', newItem: { title: 'Old way', detail: 'New way', icon: 'star' }, ph: ['Left side (row 1: left name)', 'Right side (row 1: right name)'],
    storageKey: 'comparison-data-v2',
    purpose: 'Helps the viewer understand a choice: each point of side A is shown and explained, then the matching point of side B, so they can follow the comparison one idea at a time. Pick the variant by the story: neutral options (Split Wipe, Table Scan), a trade-off (Balance), a mistake and its fix (Flip Cards), or a head-to-head (Versus).',
    narration: 'Name both sides first, then for each row: the left point, a short pause, then the right point.',
    limits: { title: 26, detail: 26, kicker: 24, heading: 48 },
    tests: {
      max: { kicker: 'Stress test · long text', heading: 'Self-hosted platform vs managed cloud service', items: [
        { title: 'Self-hosted platform', detail: 'Managed cloud service', icon: 'layers' },
        { title: 'Weeks of setup and tuning', detail: 'Running in under an hour', icon: 'clock', how: 'Pick a region and deploy now' },
        { title: 'You patch every server', detail: 'Patched for you overnight', icon: 'shield' },
        { title: 'Fixed hardware capacity', detail: 'Scales up with demand', icon: 'chart' },
        { title: 'Full control of the data', detail: 'Data held by the vendor', icon: 'user' },
        { title: 'One upfront licence cost', detail: 'Monthly usage billing', icon: 'star' } ] },
      min: { kicker: 'Two options', heading: 'Rent vs buy', items: [
        { title: 'Rent', detail: 'Buy', icon: 'layers' },
        { title: 'Flexible to move', detail: 'Builds equity', icon: 'clock' },
        { title: 'No repair bills', detail: 'Yours to change', icon: 'shield' } ] },
    },
    variants: [
      { id: 'split', file: 'v1-split-wipe.html', name: 'Split Wipe' },
      { id: 'columns', file: 'v2-verdict-columns.html', name: 'Table Scan' },
      { id: 'balance', file: 'v3-balance.html', name: 'Balance' },
      { id: 'flip', file: 'v4-flip-cards.html', name: 'Flip Cards' },
      { id: 'versus', file: 'v5-versus.html', name: 'Versus' },
    ],
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward',
      kicker: 'Before vs after', heading: 'Manual reports vs automated reports',
      items: [
        { title: 'Manual', detail: 'Automated', icon: 'layers' },
        { title: '3 days to build', detail: 'Ready in 5 minutes', icon: 'clock', how: 'Connect the data source once' },
        { title: 'Copy-paste errors', detail: 'Checked on every sync', icon: 'shield', how: 'Turn on sync checks' },
        { title: 'Stale by Monday', detail: 'Live, every hour', icon: 'chart', how: 'Set refresh to hourly' },
        { title: 'One person knows how', detail: 'Anyone can share it', icon: 'user', how: 'Share the dashboard link' },
      ],
    },
  };
  window.ComparisonFX = { variants: V, set: SET, mount: (id) => SM.mount(Object.assign({ id, set: SET }, V[id])) };
})();
