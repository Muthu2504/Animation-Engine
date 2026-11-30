/* Comparison · Classic — the original comparison look (pill rows, glass panes, slider handle, beam scale, flip cards
 * with icon discs, VS tiles) rebuilt with the narration rules of the reworked set (../comparison-motion):
 *  · one point at a time: per row the left point is spoken (focused), then the right point; earlier rows step back,
 *    and at the end every row comes back together
 *  · both sides equal (no "winner" styling); Flip Cards is the one mistake → fix story (red ✕ → green ✓ + How)
 *  · nothing moves once placed (the slider handle sweeps in once, then stays still); no top / bottom edge fades
 *  · calm type, content spans the heading's column (x 96 → 1824), side colours editable in the editor (Colours)
 * Items: item 1 = the two side names (title = left, detail = right). Items 2+ = one row each (title = left point,
 * detail = right point, icon = the aspect, how = Flip Cards only: what to do to make it right).
 */
(function () {
  'use strict';
  const SM = window.StepsMotion, U = SM.U, K = window.StepsFX.kit;
  const { clamp, lerp, esc, el } = U;
  const { expoOut, inOut, backOut, win, words, wordsAt, activeAt, beat } = K;
  const FPS = 30;
  const split = (data) => { const [h, ...rows] = data.items; return { L: h ? h.title : 'Before', R: h ? h.detail || 'After' : 'After', rows: rows.slice(0, 5) }; };
  // Narration timing: each row is two beats (left point, then right point). focus = the point being spoken (one beat);
  // rest = how far a spoken point steps back afterwards; at END everything returns to full strength.
  const NARR = (n, P, T1) => {
    const B = 0.72 * beat(P), at = (i, j) => T1 + (2 * i + j) * B, END = at(n, 0);
    const focus = (s, t) => expoOut(win(t, s + 0.1, 0.4)) * (1 - expoOut(win(t, s + B, 0.4)));
    const rest = (t, s) => { const r = lerp(0.42, 1, expoOut(win(t, END + 0.1, 0.6))); return Math.max(r, 1 - win(t, s + B, 0.4) * (1 - r)); };
    return { B, at, END, focus, rest };
  };
  const ndur = (T1) => (n, P) => Math.round((T1 + 2 * n * 0.72 * beat(P) + 2.2) * FPS);
  // side label pill: outline at rest, fills with the side colour while that side is being spoken (.cs-fill opacity)
  const sideChip = (lbl, j) => el('div', `cs-chip ${j ? 'sb' : 'sa'}`, `<i class="cs-dot"></i><span>${esc(lbl)}</span><b class="cs-fill"><i class="cs-dot"></i><span>${esc(lbl)}</span></b>`);
  // editable side colours: "default" = the variant's own pair, a theme token, or a custom hex (text flips dark / light)
  const onColour = (hex) => { const h = hex.replace('#', ''), v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] > 0.45 ? '#0B1220' : '#FFFFFF'; };
  const paint = (stage, data, defA, defB) => [['colorA', 'sa', defA], ['colorB', 'sb', defB]].forEach(([k, v, def]) => {
    const c = data[k], hex = data[k + 'Hex'];
    const custom = c === 'custom' && /^#[0-9a-f]{6}$/i.test(hex || '');
    stage.style.setProperty('--' + v, custom ? hex : c && c !== 'default' && c !== 'custom' ? `var(--${c})` : def);
    if (custom) stage.style.setProperty('--on-' + v, onColour(hex)); else stage.style.removeProperty('--on-' + v);
  });
  const NEUTRAL = ['var(--tertiary)', 'var(--quaternary)'];
  const place = (e, x, y, w, h) => { Object.assign(e.style, { left: `${x}px`, top: `${y}px` }, w != null ? { width: `${w}px` } : {}, h != null ? { height: `${h}px` } : {}); return e; };
  const CROSS = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ARROW = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
  const V = {};

  // 1 · SPLIT WIPE — the slider handle sweeps in once and parts the frame into two equal panes, then stays still.
  //     Each row: the left pill wipes out of the handle and is focused, then the right pill wipes out the other way.
  //     The icon disc on the handle takes the colour of the side that is speaking.
  V.split = {
    min: 2, max: 6,
    name: 'Split Wipe',
    note: 'Split wipe (classic): a slider handle sweeps in once, parts the frame into two equal panes and then stays still. Each row is narrated in two beats: the left pill wipes out of the handle, then the right pill answers it. At the end all rows return together.',
    use: 'Two options explained side by side, point by point: the voice-over talks about one side, then the other.',
    example: 'Manual vs automated reports: "Manual takes 3 days to build..." then "...automated is ready in 5 minutes."',
    avoid: 'One side is simply wrong and you want to show the fix (use Flip Cards); more than 5 points.',
    narration: 'Row by row: "With manual reports, it takes 3 days..." (left pill lights up), then "...automated reports are ready in 5 minutes." (right pill lights up).',
    duration: ndur(1.6),
    build(stage, data, o) {
      const { L, R, rows } = split(data), n = rows.length, head = U.head(stage, data), N = NARR(n, o.P, 1.6);
      paint(stage, data, ...NEUTRAL);
      const RH = n > 4 ? 72 : 80, GAP = n > 4 ? 16 : 22, TOP = 116, BOT = 104;
      const PH = TOP + n * RH + (n - 1) * GAP + BOT, PT = 236 + Math.max(0, (800 - PH) / 2), y0 = PT + TOP;
      // both panes span the whole column; the right one sits on top and is revealed from the handle
      const panes = [0, 1].map((j) => { const p = place(el('div', `cl-pane ${j ? 'sb' : 'sa'}`, '<i class="cl-tint"></i>'), 96, PT, 1728, PH); stage.append(p); return p; });
      const handle = place(el('div', 'cl-handle', '<i></i><b></b>'), 0, PT, null, PH); handle.querySelector('b').style.top = `${PH - 78}px`; stage.append(handle);
      const chips = [L, R].map((lbl, j) => { const c = place(sideChip(lbl, j), j ? 1016 : 136, PT + 34); stage.append(c); return c; });
      const pills = [], discs = [];
      rows.forEach((r, i) => {
        const y = y0 + i * (RH + GAP);
        [r.title, r.detail].forEach((txt, j) => {
          const p = place(el('div', `cl-pill ${j ? 'cl-pr sb' : 'cl-pl sa'}`, '<i class="cl-ring"></i>'), j ? 1016 : 136, y, 768, RH);
          const w = words(txt, 'cl-txt', 'wipe'); w.el.style.lineHeight = `${RH}px`; p.append(w.el); stage.append(p);
          pills.push({ p, w, ring: p.firstChild, i, j, s: N.at(i, j) });
        });
        const d = place(el('span', 'cl-disc', `<b class="sa"></b><b class="sb"></b>${U.icon(r.icon || 'star', 26, 2.2)}`), 960, y + RH / 2);
        stage.append(d); discs.push({ d, fills: [...d.querySelectorAll('b')] });
      });
      return (f) => {
        const t = f / FPS;
        head(f);
        const sweep = win(t, 0.2, 1.0), x = lerp(1824, 960, backOut(sweep, 1.1));
        panes.forEach((p) => { p.style.opacity = expoOut(win(t, 0.05, 0.5)).toFixed(3); });
        panes[1].style.clipPath = `inset(-2px -2px -2px ${(x - 96).toFixed(1)}px)`;
        handle.style.opacity = sweep > 0 ? 1 : 0;
        handle.style.transform = `translateX(${x.toFixed(1)}px)`;     // still after 1.2 s: nothing nudges it again
        const sideF = [0, 0];
        pills.forEach((k) => {
          const shown = win(t, k.s, 0.55), rv = expoOut(shown), fo = N.focus(k.s, t);
          sideF[k.j] = Math.max(sideF[k.j], fo);
          k.p.style.visibility = shown > 0 ? 'visible' : 'hidden';
          const edge = ((1 - rv) * 100).toFixed(2);                    // out of the handle: left opens leftwards, right rightwards
          k.p.style.clipPath = rv >= 0.999 ? 'none' : (k.j ? `inset(-40px ${edge}% -40px -40px)` : `inset(-40px -40px -40px ${edge}%)`);
          k.p.style.opacity = (shown > 0 ? Math.max(fo, N.rest(t, k.s)) : 0).toFixed(3);
          k.ring.style.opacity = fo.toFixed(3);
          wordsAt(k.w, t, k.s + 0.12, 0, 0.05);
        });
        chips.forEach((c, j) => { c.style.opacity = expoOut(win(t, 0.9 + j * 0.15, 0.5)).toFixed(3); c.querySelector('.cs-fill').style.opacity = sideF[j].toFixed(3); });
        panes.forEach((p, j) => { p.firstChild.style.opacity = sideF[j].toFixed(3); });
        discs.forEach(({ d, fills }, i) => {
          const k = win(t, N.at(i, 0) - 0.15, 0.45), fo = [N.focus(N.at(i, 0), t), N.focus(N.at(i, 1), t)];
          fills.forEach((b, j) => { b.style.opacity = fo[j].toFixed(3); });
          d.style.opacity = (k > 0 ? clamp(k * 3) * Math.max(fo[0], fo[1], N.rest(t, N.at(i, 1))) : 0).toFixed(3);
          d.style.transform = `translate(-50%, -50%) scale(${(k >= 1 ? 1 : backOut(k, 1.8)).toFixed(4)})`;
          d.style.color = fo[0] > 0.5 ? 'var(--on-sa, var(--on-accent))' : fo[1] > 0.5 ? 'var(--on-sb, var(--on-accent))' : '';
        });
      };
    },
  };

  // 2 · COLUMNS — two glass cards side by side. A highlight band walks down to the row being explained (both cards,
  //     same row); the band in the card that is speaking lights up in its colour and the point's icon mark pops in
  //     with a ripple. Left point first, then the right point.
  V.columns = {
    min: 2, max: 6,
    name: 'Columns',
    note: 'Columns (classic): two equal cards side by side. A band walks down to the row being explained; the left cell lights up and its icon mark pops while that point is spoken, then the right cell answers. At the end the whole table is shown.',
    use: 'Feature-by-feature comparisons that should read like a spec sheet: plan A vs plan B, tool X vs tool Y.',
    example: 'Free vs Pro plan: storage, team seats, support, exports.',
    avoid: 'Emotional before / after stories (use Flip Cards); long sentences (keep points under 26 characters).',
    narration: 'Per row: say the left point while its cell is lit, then the right point as the light moves to the other card.',
    duration: ndur(1.3),
    build(stage, data, o) {
      const { L, R, rows } = split(data), n = rows.length, head = U.head(stage, data), N = NARR(n, o.P, 1.3);
      paint(stage, data, ...NEUTRAL);
      const RH = n > 4 ? 80 : 90, HH = 108, PAD = 28, CW = 852, XS = [96, 972];
      const CHt = HH + n * RH + PAD, TY = 236 + Math.max(0, (800 - CHt) / 2), rowY = (i) => TY + HH + i * RH;
      const cards = XS.map((x, j) => { const c = place(el('div', `cv-card ${j ? 'sb' : 'sa'}`), x, TY, CW, CHt); stage.append(c); return c; });
      const bands = XS.map((x, j) => { const b = place(el('div', `cv-band ${j ? 'sb' : 'sa'}`, '<i class="cv-bring"></i>'), x + 16, 0, CW - 32, RH - 12); stage.append(b); return b; });
      const chips = [L, R].map((lbl, j) => { const c = place(sideChip(lbl, j), XS[j] + 36, TY + 32); stage.append(c); return c; });
      const cells = [];
      rows.forEach((r, i) => {
        [r.title, r.detail].forEach((txt, j) => {
          const w = words(txt, 'cv-cell', 'mask'); place(w.el, XS[j] + 44, rowY(i), CW - 44 - 104); w.el.style.lineHeight = `${RH}px`;
          const m = place(el('span', `cv-mark ${j ? 'sb' : 'sa'}`, `${U.icon(r.icon || 'star', 22, 2.2)}<i class="cv-rip"></i>`), XS[j] + CW - 52, rowY(i) + RH / 2);
          stage.append(w.el, m); cells.push({ w, m, rip: m.querySelector('.cv-rip'), i, j, s: N.at(i, j) });
        });
      });
      return (f) => {
        const t = f / FPS;
        head(f);
        cards.forEach((c, j) => { const k = expoOut(win(t, 0.1 + j * 0.12, 0.7)); c.style.opacity = k.toFixed(3); c.style.transform = `translateY(${((1 - k) * 40).toFixed(1)}px)`; });
        const sideF = [0, 0];
        cells.forEach((c) => {
          const fo = N.focus(c.s, t), dim = t < c.s ? 1 : Math.max(fo, N.rest(t, c.s)); sideF[c.j] = Math.max(sideF[c.j], fo);
          c.w.el.style.opacity = dim.toFixed(3);
          wordsAt(c.w, t, c.s + 0.1, 0, 0.05);
          const k = win(t, c.s + 0.3, 0.45);
          c.m.style.opacity = (clamp(k * 3) * dim).toFixed(3);
          c.m.style.transform = `translate(-50%, -50%) scale(${backOut(k, 2.2).toFixed(3)})`;
          const q = win(t, c.s + 0.35, 0.6); c.rip.style.opacity = q > 0 && q < 1 ? (1 - q).toFixed(3) : 0; c.rip.style.transform = `scale(${(0.5 + 1.6 * expoOut(q)).toFixed(3)})`;
        });
        chips.forEach((c, j) => { c.style.opacity = expoOut(win(t, 0.45 + j * 0.12, 0.5)).toFixed(3); c.querySelector('.cs-fill').style.opacity = sideF[j].toFixed(3); });
        // the walking band: steps down a row at the start of each row (with a little overshoot), gone once all is said
        const k = activeAt(rows.map((_, i) => N.at(i, 0) - 0.25), t);
        const show = k >= 0 ? expoOut(win(t, N.at(0, 0) - 0.25, 0.4)) * (1 - expoOut(win(t, N.END, 0.5))) : 0;
        bands.forEach((b, j) => {
          b.style.opacity = show.toFixed(3);
          if (k < 0) return;
          const y = lerp(rowY(Math.max(0, k - 1)), rowY(k), backOut(win(t, N.at(k, 0) - 0.25, 0.5), 1.3));
          b.style.transform = `translateY(${(y + 6).toFixed(1)}px)`;
          b.firstChild.style.opacity = N.focus(N.at(k, j), t).toFixed(3);
        });
      };
    },
  };

  // 3 · BALANCE — the beam scale, now weighing two equal sides. Each point drops into its pan (the beam dips under
  //     it); when the other side answers, the beam swings back to level. Points stack up in each pan.
  V.balance = {
    min: 2, max: 6,
    name: 'Balance',
    note: 'Balance (classic): a beam scale weighs the two sides. Each point drops into its pan and the beam dips under it; when the other side answers, the beam swings back to level. Points stack up in each pan.',
    use: 'Weighing a trade-off where both sides have real value: pros vs cons, cost vs benefit, rent vs buy.',
    example: 'Rent vs buy: "Flexible to move" is weighed against "Builds equity".',
    avoid: 'When one side is clearly right: the level beam would undersell it (use Flip Cards).',
    narration: 'Per row: say the left point as it drops (beam dips left), then the right point as it lands (beam levels).',
    duration: ndur(1.3),
    build(stage, data, o) {
      const { L, R, rows } = split(data), n = rows.length, head = U.head(stage, data), N = NARR(n, o.P, 1.3);
      paint(stage, data, ...NEUTRAL);
      const CX = 960, CY = 410, ARM = 560, ROD = 340, CH = n > 4 ? 48 : 52, CG = 8;
      const stand = el('div', 'bl-stand'), beam = el('div', 'bl-beam'); stage.append(stand, beam);
      const pans = [L, R].map((lbl, j) => {
        const p = el('div', `bl-pan ${j ? 'sb' : 'sa'}`, `<i class="bl-str" style="height:${ROD}px"></i><div class="bl-dish" style="top:${ROD}px"></div>`);
        const c = sideChip(lbl, j); c.classList.add('bl-lbl'); c.style.top = `${ROD + 40}px`; p.append(c); stage.append(p); return { p, c };
      });
      const LAND = 0.42;
      const chips = rows.flatMap((r, i) => [0, 1].map((j) => {
        const e = el('div', `bl-chip ${j ? 'sb' : 'sa'}`, '<i class="bl-ring"></i>'); Object.assign(e.style, { height: `${CH}px`, borderRadius: `${CH / 2}px` });
        const w = words(j ? r.detail : r.title, 'bl-txt', 'drop'); w.el.style.lineHeight = `${CH}px`; e.append(w.el); stage.append(e);
        return { e, w, ring: e.firstChild, i, j, s: N.at(i, j) };
      }));
      // left lands → dip left (−); right lands → back to level (+). Damped swing, always ends level.
      const angle = (t) => { let a = 0; chips.forEach((c) => { const q = t - (c.s + LAND); if (q > 0) a += (c.j ? 5 : -5) * (1 - Math.exp(-4.2 * q) * Math.cos(q * 11)); }); return a * Math.PI / 180; };
      return (f) => {
        const t = f / FPS;
        head(f);
        const a = angle(t), intro = expoOut(win(t, 0.1, 0.8));
        stand.style.opacity = beam.style.opacity = intro.toFixed(3);
        beam.style.transform = `translate(${CX}px, ${CY}px) rotate(${a.toFixed(5)}rad) scaleX(${intro.toFixed(4)})`;
        const ends = [-1, 1].map((s) => ({ x: CX + s * ARM * Math.cos(a) * intro, y: CY + s * ARM * Math.sin(a) }));
        const sideF = [0, 0];
        pans.forEach(({ p }, j) => { p.style.transform = `translate(${ends[j].x.toFixed(1)}px, ${ends[j].y.toFixed(1)}px)`; p.style.opacity = expoOut(win(t, 0.3, 0.6)).toFixed(3); });
        chips.forEach((c) => {
          const e = ends[c.j], slot = e.y + ROD - 4 - (c.i + 1) * (CH + CG) + CG;
          const q = clamp((t - c.s) / LAND), fall = q * q;
          const bounce = q >= 1 ? Math.abs(Math.sin((t - c.s - LAND) * 16)) * 9 * Math.exp(-7 * (t - c.s - LAND)) : 0;
          const y = slot - (1 - fall) * 120 - bounce;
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

  // 4 · FLIP CARDS — the mistake → fix story. A split header (✕ wrong | → | ✓ right) spans the cards. Each card arrives
  //     showing the mistake (red ✕ disc); once said, it flips in 3D, lifting as it turns, to the right way on a filled
  //     back (green ✓ disc), and a "How" line then says what to do. Three beats per card: wrong → right → how.
  V.flip = {
    min: 2, max: 6,
    name: 'Flip Cards',
    note: 'Flip cards (classic): a mistake → fix story. Each card arrives showing what goes wrong, flips over in 3D to the right way, then a "How" line says what to do to make it right.',
    use: 'Correcting a common mistake or myth: show what people do wrong, flip to what is right, then say how to do it.',
    example: 'Wrong: "Emailing spreadsheets" → Right: "One live dashboard" · How: "Share → Copy link".',
    avoid: 'Neutral trade-offs where neither side is wrong (use Split Wipe, Columns or Balance).',
    narration: 'Per card: "Many teams still ..." (mistake) → card flips → "Instead, ..." (right way) → "To do it, ..." (how).',
    extra: { key: 'how', ph: 'How to make it right (shown on the back)', max: 34 },
    duration: (n, P) => { const B = 0.72 * beat(P); return Math.round((1.6 + n * 2.6 * B + 2.2) * FPS); },
    build(stage, data, o) {
      const { L, R, rows } = split(data), n = rows.length, head = U.head(stage, data);
      paint(stage, data, 'var(--negative)', 'var(--positive)');
      const B = 0.72 * beat(o.P), T1 = 1.6, s0 = (i) => T1 + i * 2.6 * B, s1 = (i) => s0(i) + B, END = s0(n);
      const ease = (a, d) => expoOut(win(a, 0, d));
      const focus = (s, len, t) => expoOut(win(t, s + 0.1, 0.4)) * (1 - expoOut(win(t, s + len, 0.4)));
      const rest = (t, done) => { const r = lerp(0.45, 1, expoOut(win(t, END + 0.1, 0.6))); return Math.max(r, 1 - win(t, done, 0.4) * (1 - r)); };
      const X0 = 96, W = 1728, G = 32, HH = 60, HG = 36;
      const cols = n > 3 ? Math.ceil(n / 2) : n, nr = Math.ceil(n / cols), CW = (W - (cols - 1) * G) / cols, CH = nr > 1 ? 280 : 330;
      const block = HH + HG + nr * CH + (nr - 1) * G, HY = 236 + Math.max(0, (790 - block) / 2), Y0 = HY + HH + HG;
      const X = (i) => X0 + (i % cols) * (CW + G) + (Math.floor(i / cols) === nr - 1 ? (cols * nr - n) * (CW + G) / 2 : 0);
      const CHECK = U.icon('check', 22, 3);
      const hd = place(el('div', 'fl-head', `<div class="fl-half h0"><b></b><i class="fl-mark">${CROSS}</i><span>${esc(L)}</span></div>
        <div class="fl-half h1"><b></b><i class="fl-mark">${CHECK}</i><span>${esc(R)}</span></div><div class="fl-arrow">${ARROW}</div>`), X0, HY, W, HH);
      stage.append(hd);
      const fills = [...hd.querySelectorAll('.fl-half b')];
      const cards = rows.map((r, i) => {
        const c = place(el('div', 'fl-card'), X(i), Y0 + Math.floor(i / cols) * (CH + G), CW, CH);
        const how = String(r.how || '').trim();
        const tail = how ? `<div class="fl-how"><i>HOW</i><em>${esc(how)}</em></div>` : `<div class="fl-was">Instead of: ${esc(r.title)}</div>`;
        c.innerHTML = `<div class="fl-face fl-front"><i class="fl-ring"></i><div class="fl-top"><span class="fl-ic">${CROSS}</span><span class="fl-tag">${esc(L)}</span><span class="fl-ico">${U.icon(r.icon || 'star', 24, 2.2)}</span></div><div class="fl-t"></div></div>`
          + `<div class="fl-face fl-back"><i class="fl-ring"></i><div class="fl-top"><span class="fl-ic">${CHECK}</span><span class="fl-tag">${esc(R)}</span><span class="fl-ico">${U.icon(r.icon || 'star', 24, 2.2)}</span></div><div class="fl-t"></div>${tail}</div>`;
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
          const dim = t < done ? 1 : rest(t, done);
          cd.faces.forEach((fc) => { fc.style.opacity = (enter * dim).toFixed(3); });   // opacity on faces keeps the 3D intact
          cd.rings.forEach((rg, j) => { rg.style.opacity = fo[j].toFixed(3); });
          cd.c.style.visibility = enter > 0 ? 'visible' : 'hidden';
          cd.c.style.transform = `perspective(1600px) translateY(${((1 - enter) * 36).toFixed(1)}px) rotateY(${(q * 180).toFixed(2)}deg) scale(${(1 + 0.05 * lift).toFixed(4)}) translateZ(${(lift * 40).toFixed(1)}px)`;
          wordsAt(cd.a, t, a, 0, 0.05); wordsAt(cd.b, t, b + 0.2, 0, 0.05);
          const hw = ease(t - (b + 0.75 * B), 0.5);
          cd.tail.style.opacity = hw.toFixed(3); cd.tail.style.transform = `translateY(${((1 - hw) * 12).toFixed(1)}px)`;
        });
        fills.forEach((fl, j) => { fl.style.opacity = sideF[j].toFixed(3); });
      };
    },
  };

  // 5 · VERSUS — the two tiles charge in from the edges and collide in the middle: flash, shockwave and a VS badge,
  //     then they spring back to their own halves. Each point is then called out under its own side, left then right.
  V.versus = {
    min: 2, max: 6,
    name: 'Versus',
    note: 'Versus (classic): two equal tiles charge in and collide in the middle (flash, shockwave, VS badge), then spring back to their halves. Each point is called out under its own side, left then right, one at a time.',
    use: 'An energetic head-to-head opener: two products, two teams, two strategies.',
    example: 'In-house team vs agency: cost, speed, control, scale.',
    avoid: 'Calm, careful explanations: the clash sets a competitive tone.',
    narration: 'Open on the two names ("Manual versus automated"), then per row: left point, then right point.',
    duration: ndur(1.7),
    build(stage, data, o) {
      const { L, R, rows } = split(data), n = rows.length, head = U.head(stage, data), N = NARR(n, o.P, 1.7);
      paint(stage, data, ...NEUTRAL);
      const RH = n > 4 ? 64 : 72, GAP = n > 4 ? 14 : 18, TY = 248, TH = 140, TW = 804, XS = [96, 1020];
      const tiles = [L, R].map((lbl, j) => {
        const e = place(el('div', `vs-tile ${j ? 'sb' : 'sa'}`, `<i class="vs-glow"></i><span>${esc(lbl)}</span>`), XS[j], TY, TW, TH);
        e.style.fontSize = `${lbl.length > 18 ? 32 : lbl.length > 13 ? 36 : 42}px`; stage.append(e); return e;
      });
      const flash = el('i', 'vs-flash'), ring = el('i', 'vs-ring'), badge = el('div', 'vs-badge', 'VS');
      flash.style.top = `${TY + TH / 2}px`; ring.style.top = badge.style.top = `${TY + TH / 2}px`;
      stage.prepend(flash); stage.append(ring, badge);
      const y0 = TY + TH + 60;
      const pills = rows.flatMap((r, i) => [0, 1].map((j) => {
        const e = place(el('div', `vs-pill ${j ? 'vs-pr sb' : 'vs-pl sa'}`, '<i class="vs-pring"></i>'), XS[j], y0 + i * (RH + GAP), TW, RH);
        e.style.borderRadius = `${RH / 2}px`;
        const w = words(j ? r.detail : r.title, 'vs-txt', 'scale'); w.el.style.lineHeight = `${RH}px`; e.append(w.el); stage.append(e);
        return { e, w, ring: e.firstChild, j, s: N.at(i, j) };
      }));
      const HIT = 0.75;
      return (f) => {
        const t = f / FPS;
        head(f);
        const run = win(t, 0.15, HIT - 0.15), charge = run * run, q = t - HIT;
        // into the middle (the inner edges meet), then a damped spring back to the resting halves
        const off = t < HIT ? lerp(-1100, 58, charge) : 58 * Math.exp(-4.5 * q) * Math.cos(q * 10);
        tiles.forEach((e, j) => { e.style.transform = `translateX(${((j ? -1 : 1) * off).toFixed(1)}px)`; });
        const h = win(t, HIT, 0.55);
        flash.style.opacity = h > 0 && h < 1 ? ((1 - h) * 0.7).toFixed(3) : 0;
        ring.style.opacity = h > 0 && h < 1 ? (1 - h).toFixed(3) : 0; ring.style.transform = `translate(-50%, -50%) scale(${(0.3 + 3.4 * expoOut(h)).toFixed(3)})`;
        const bk = win(t, HIT, 0.45); badge.style.opacity = clamp(bk * 3).toFixed(3); badge.style.transform = `translate(-50%, -50%) scale(${backOut(bk, 2.6).toFixed(3)})`;
        const sideF = [0, 0];
        pills.forEach((p) => {
          const k = win(t, p.s, 0.5), fo = N.focus(p.s, t); sideF[p.j] = Math.max(sideF[p.j], fo);
          p.e.style.visibility = k > 0 ? 'visible' : 'hidden';
          p.e.style.opacity = (clamp(k * 3) * Math.max(fo, N.rest(t, p.s))).toFixed(3);
          p.e.style.transform = `scale(${(k >= 1 ? 1 : 0.9 + 0.1 * backOut(k, 1.6)).toFixed(4)})`;
          p.ring.style.opacity = fo.toFixed(3);
          wordsAt(p.w, t, p.s + 0.08, 0, 0.05);
        });
        tiles.forEach((e, j) => { e.firstChild.style.opacity = sideF[j].toFixed(3); });
      };
    },
  };

  const SET = {
    title: 'Comparison · Classic', item: 'Row', newItem: { title: 'Old way', detail: 'New way', icon: 'star' }, ph: ['Left side (row 1: left name)', 'Right side (row 1: right name)'],
    storageKey: 'comparison-classic-data-v1',
    purpose: 'Helps the viewer understand a choice: each point of side A is shown and explained, then the matching point of side B, so they can follow the comparison one idea at a time. Pick the variant by the story: neutral options (Split Wipe, Columns), a trade-off (Balance), a mistake and its fix (Flip Cards), or a head-to-head (Versus).',
    narration: 'Name both sides first, then for each row: the left point, a short pause, then the right point.',
    limits: { title: 26, detail: 26, kicker: 24, heading: 48 },
    optionsTitle: 'Colours',
    options: [['colorA', 'Left side colour'], ['colorB', 'Right side colour']].map(([key, label]) => ({ key, label, custom: true, choices: [
      ['default', 'Default for this variant'], ['primary', 'Theme · primary'], ['secondary', 'Theme · secondary'], ['tertiary', 'Theme · tertiary'],
      ['quaternary', 'Theme · quaternary'], ['positive', 'Theme · green (positive)'], ['negative', 'Theme · red (negative)'], ['custom', 'Custom colour…']] })),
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
      { id: 'columns', file: 'v2-columns.html', name: 'Columns' },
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
  SET.tests.colors = Object.assign({}, SET.defaults, { colorA: 'custom', colorAHex: '#FACC15', colorB: 'secondary' });
  window.ComparisonClassic = { variants: V, set: SET, mount: (id) => SM.mount(Object.assign({ id, set: SET }, V[id])) };
})();
