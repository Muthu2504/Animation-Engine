/* Code & terminal — source and command-line scenes.
 * Reuses the process-steps shell (player, editor, themes) and its motion kit; only the scenes are new.
 * Item = one line: title = the code line / command, detail = its result (output, value, or a short note).
 * Signature motions (see ../MOTION-LEDGER.md): camera follows the caret over a tilted editor · a magnifier lens
 * glides line to line · command → keypress → spinner → output · log stream receding into depth ·
 * a run marker fires a packet from each line to the output panel.
 */
(function () {
  'use strict';
  const SM = window.StepsMotion, U = SM.U, K = window.StepsFX.kit;
  const { clamp, lerp, esc, el } = U;
  const { expoOut, quartOut, inOut, backOut, win, accent, words, wordsAt, durOf, starts, activeAt, beat } = K;
  const FPS = 30, CH = 0.6;                                   // monospace advance in em

  // tiny JS-ish highlighter: comments, strings, keywords, numbers, calls
  const TOK = /(\/\/.*$|#.*$)|('(?:[^'\\]|\\.)*'?|"(?:[^"\\]|\\.)*"?|`[^`]*`?)|\b(const|let|var|if|else|return|await|async|function|export|default|import|from|new|for|of|while|true|false|null)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\s*\()/g;
  const hl = (src) => { let out = '', i = 0; String(src).replace(TOK, (m, c, s, k, n, f, at) => { out += esc(src.slice(i, at)); out += `<span class="${c ? 'c-com' : s ? 'c-str' : k ? 'c-kw' : n ? 'c-num' : 'c-fn'}">${esc(m)}</span>`; i = at + m.length; return m; }); return out + esc(String(src).slice(i)); };
  const typed = (src, k) => String(src).slice(0, Math.round(String(src).length * clamp(k)));
  const chrome = (title, kind = 'ed') => `<div class="ct-bar"><i></i><i></i><i></i><span>${esc(title)}</span></div><div class="ct-body ${kind}"></div>`;

  const V = {};

  // 1 · CARET CAMERA — the editor floats tilted in 3D; the camera pushes in and follows the caret as each line types
  //     and picks up its syntax colours, a result note fades in at the line end; at the end the camera pulls back.
  V.caret = {
    name: 'Caret Camera', min: 1, max: 8,
    note: 'Caret camera: the editor floats in 3D and the camera follows the caret as each line types in with its colours, then pulls back to show the whole file.',
    duration: (n, P) => durOf(n, P, 2.2),
    build(stage, data, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P), LH = 66, FS = 34;
      const cam = el('div', 'cc-cam'), win_ = el('div', 'ct-win cc', chrome('mix.js')); cam.append(win_); stage.append(cam);
      const body = win_.querySelector('.ct-body'), caret = el('i', 'ct-caret');
      const L = items.map((it, i) => {
        const r = el('div', 'ct-ln', `<b>${i + 1}</b><code></code><em>${it.detail ? `// ${esc(it.detail)}` : ''}</em>`); body.append(r);
        return { r, code: r.querySelector('code'), note: r.querySelector('em'), src: it.title, last: -1 };
      });
      const H = 120 + n * LH;
      win_.style.height = `${H}px`; win_.style.top = `${540 - H / 2}px`;
      return (f) => {
        const t = f / FPS, k = activeAt(S, t), end = inOut(win(t, S[n - 1] + B, 1.1));
        let cx = 0, cy = 0;
        L.forEach((e, i) => {
          const s = S[i], ty = win(t, s + 0.1, B * 0.62), txt = typed(e.src, ty);
          if (txt.length !== e.last) { e.code.innerHTML = hl(txt); e.last = txt.length; }
          e.r.style.opacity = t >= s - 0.05 ? 1 : 0;
          e.note.style.opacity = expoOut(win(t, s + 0.15 + B * 0.62, 0.5)).toFixed(3);
          e.r.classList.toggle('on', i === k && end < 0.5);
          if (i === k) { e.code.append(caret); cx = 96 + txt.length * FS * CH; cy = 92 + i * LH; }
        });
        caret.style.opacity = (Math.floor(t * 2.2) % 2 || (k >= 0 && win(t, S[k] + 0.1, B * 0.62) < 1)) && end < 0.8 ? 1 : 0;
        // camera: push in, follow caret (smoothed by easing the target), pull back to the whole file at the end
        const intro = inOut(win(t, 0, 1.2)), zoom = lerp(lerp(0.86, 1.32, intro), 1, end);
        const ox = -640 + Math.min(cx, 1100), oy = -H / 2 + cy, fx = ox * (1 - end) * intro, fy = oy * (1 - end) * intro;
        cam.style.transform = `perspective(2200px) rotateX(${lerp(lerp(16, 6, intro), 0, end).toFixed(2)}deg) rotateY(${lerp(lerp(-22, -8, intro), 0, end).toFixed(2)}deg) scale(${zoom.toFixed(4)}) translate(${(-fx * 0.85).toFixed(1)}px, ${(-fy * 0.85).toFixed(1)}px)`;
        cam.style.opacity = expoOut(win(t, 0, 0.6)).toFixed(3);
      };
    },
  };

  // 2 · LENS FOCUS — the whole listing is on screen; a magnifier glides from line to line (eased arc, slight lag),
  //     enlarging the line under it while the rest blurs back; the note pops out on a tag beside the lens.
  V.lens = {
    name: 'Lens Focus', min: 1, max: 8,
    note: 'Lens focus: a magnifier glides from line to line, enlarging the line under it while the rest blurs back; each line’s note pops out on a tag beside the lens.',
    duration: (n, P) => durOf(n, P),
    build(stage, data, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P), head = U.head(stage, data), LH = 62;
      const H = 110 + n * LH, top = 620 - H / 2 + 20;
      const w = el('div', 'ct-win ln', chrome('analysis.js')); w.style.cssText = `top:${top}px;height:${H}px`; stage.append(w);
      const body = w.querySelector('.ct-body');
      const rows = items.map((it, i) => { const r = el('div', 'ct-ln', `<b>${i + 1}</b><code>${hl(it.title)}</code>`); body.append(r); return r; });
      const lens = el('div', 'lz'), inner = el('div', 'lz-in'); lens.append(inner); stage.append(lens);
      inner.append(body.cloneNode(true));
      const tags = items.map((it, i) => { const g = el('div', 'lz-tag'); g.style.setProperty('--ac', accent(i)); const ww = words(it.detail, 'lz-tx', 'shear'); g.append(ww.el); stage.append(g); return { g, ww }; });
      const yOf = (i) => top + 72 + i * LH + LH / 2, X0 = 300, ZOOM = 1.6, R = 120;
      return (f) => {
        const t = f / FPS, k = activeAt(S, t); head(f);
        const ent = expoOut(win(t, 0.2, 0.7)); w.style.opacity = ent.toFixed(3); w.style.transform = `translateY(${((1 - ent) * 40).toFixed(1)}px)`;
        if (k < 0) { lens.style.opacity = 0; tags.forEach((g) => { g.g.style.visibility = 'hidden'; }); rows.forEach((r) => { r.style.opacity = 1; r.style.filter = ''; }); return; }
        const mv = inOut(win(t, S[k], 0.55)), y = lerp(yOf(Math.max(0, k - 1)), yOf(k), k ? mv : 1);
        const x = X0 + 260 + Math.sin(t * 0.9) * 40 + (k ? Math.sin(Math.PI * mv) * 60 : 0);
        lens.style.opacity = expoOut(win(t, S[0], 0.4)).toFixed(3);
        lens.style.transform = `translate(${(x - R).toFixed(1)}px, ${(y - R).toFixed(1)}px) scale(${backOut(win(t, S[0], 0.5), 1.6).toFixed(3)})`;
        // inner copy: place the same point of the listing under the lens centre, magnified
        inner.style.transform = `translate(${(R - (x - 120) * ZOOM).toFixed(1)}px, ${(R - (y - top - 56) * ZOOM).toFixed(1)}px) scale(${ZOOM})`;
        rows.forEach((r, i) => { const d = Math.abs(i - (k - 1 + (k ? mv : 1))); const o_ = clamp(1 - d * 0.55, 0.35, 1); r.style.opacity = o_.toFixed(3); r.style.filter = o_ < 0.95 ? `blur(${((1 - o_) * 3).toFixed(1)}px)` : ''; });
        tags.forEach((g, i) => {
          const on = i === k; g.g.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
          const p = backOut(win(t, S[i] + 0.45, 0.45), 1.8);
          g.g.style.transform = `translate(${(x + R + 30).toFixed(1)}px, ${(y - 40).toFixed(1)}px) scale(${p.toFixed(3)})`;
          wordsAt(g.ww, t, S[i] + 0.55, 0, 0.05);
        });
      };
    },
  };

  // 3 · RUN & RETURN — a terminal rises in; each command types at the prompt, the Return key presses, a braille
  //     spinner works for a beat, then the output prints with a success mark. Older entries scroll up.
  V.run = {
    name: 'Run & Return', min: 1, max: 6,
    note: 'Run & return: each command types at the prompt, the Return key presses, a spinner works for a beat, then the output prints with a success mark.',
    duration: (n, P) => durOf(n, P),
    build(stage, data, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P), head = U.head(stage, data), LH = 60;
      const w = el('div', 'ct-win rr', chrome('zsh — studio', 'term')); stage.append(w);
      const body = w.querySelector('.ct-body'), scroll = el('div', 'rr-sc'); body.append(scroll);
      const key = el('div', 'rr-key', 'return <span>⏎</span>'); stage.append(key);
      const SP = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';
      const E = items.map((it) => {
        const c = el('div', 'rr-cmd', '<span class="rr-p">❯</span> <code></code><i class="ct-caret"></i>'), out = el('div', 'rr-out', `<span class="rr-sp"></span><span class="rr-tx">${esc(it.detail || 'done')}</span>`);
        scroll.append(c, out);
        return { c, out, code: c.querySelector('code'), car: c.querySelector('.ct-caret'), sp: out.querySelector('.rr-sp'), tx: out.querySelector('.rr-tx'), src: it.title, last: -1 };
      });
      const VIS = 5;
      return (f) => {
        const t = f / FPS, k = activeAt(S, t); head(f);
        const ent = expoOut(win(t, 0.1, 0.8)); w.style.opacity = ent.toFixed(3); w.style.transform = `translate(-50%, ${((1 - ent) * 90).toFixed(1)}px) rotateX(${((1 - ent) * 14).toFixed(2)}deg)`;
        let press = 0;
        E.forEach((e, i) => {
          const s = S[i], ty = win(t, s, B * 0.4), ret = s + B * 0.4 + 0.12, spin = ret + 0.08, done = spin + B * 0.25;
          const txt = typed(e.src, ty); if (txt.length !== e.last) { e.code.innerHTML = hl(txt); e.last = txt.length; }
          e.c.style.display = t >= s ? 'block' : 'none'; e.out.style.display = t >= spin ? 'flex' : 'none';
          e.car.style.opacity = i === k && t < ret && (Math.floor(t * 2.4) % 2 || ty < 1) ? 1 : 0;
          e.sp.textContent = t < done ? SP[Math.floor(t * 14) % SP.length] : '✔'; e.out.classList.toggle('ok', t >= done);
          e.tx.style.opacity = t >= done ? expoOut(win(t, done, 0.3)).toFixed(3) : 0.45;
          if (t < done && t >= spin) e.tx.textContent = 'working…'; else if (t >= done) e.tx.textContent = items[i].detail || 'done';
          press = Math.max(press, Math.sin(Math.PI * win(t, ret - 0.1, 0.25)));
        });
        // scroll: keep the newest entry inside a five-entry window
        const rows = E.reduce((a, e, i) => a + (t >= S[i] ? 1 : 0) + (t >= S[i] + B * 0.4 + 0.2 ? 1 : 0), 0);
        scroll.style.transform = `translateY(${(-Math.max(0, rows - VIS * 2) * LH * 0.5).toFixed(1)}px)`;
        key.style.transform = `translate(-50%, ${(press * 10).toFixed(1)}px)`; key.style.boxShadow = `0 ${(14 - press * 10).toFixed(1)}px 0 color-mix(in srgb, var(--primary) 60%, var(--ink)), 0 24px 40px rgba(0,0,0,.25)`;
        key.style.opacity = (k >= 0 ? 1 : 0) * ent;
        key.classList.toggle('down', press > 0.3);
      };
    },
  };

  // 4 · DEPTH LOG — log lines stream up a plane laid back in perspective; each new line lands bright at the front,
  //     older ones recede into the distance and fog out; the camera slowly dollies forward along the stream.
  V.depth = {
    name: 'Depth Log', min: 1, max: 10,
    note: 'Depth log: lines stream up a plane laid back in perspective; each new line lands bright at the front while older ones recede into the distance and fog out.',
    duration: (n, P) => durOf(n, P),
    build(stage, data, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P), head = U.head(stage, data), STEP = 128;
      const plane = el('div', 'dl'); stage.append(plane);
      const L = items.map((it, i) => {
        const r = el('div', 'dl-ln'); r.style.setProperty('--ac', accent(i));
        r.innerHTML = `<span class="dl-ts">${String(Math.floor(i * 1.7)).padStart(2, '0')}:${String(12 + i * 7).padStart(2, '0')}</span><code>${hl(it.title)}</code><span class="dl-out">${esc(it.detail)}</span>`;
        plane.append(r); return r;
      });
      return (f) => {
        const t = f / FPS; head(f);
        let pos = 0; S.forEach((s) => { pos += expoOut(win(t, s, 0.6)); });        // lines landed (fractional)
        plane.style.transform = `translate(-50%, 0) perspective(1400px) rotateX(${lerp(30, 22, clamp(t / 12)).toFixed(2)}deg)`;
        L.forEach((r, i) => {
          const age = pos - 1 - i, inn = expoOut(win(t, S[i], 0.6));
          r.style.transform = `translateY(${(-age * STEP).toFixed(1)}px) translateZ(${(age > 0 ? -age * 50 : (1 - inn) * 260).toFixed(1)}px)`;
          const fog = clamp(1 - Math.max(0, age) * 0.2);
          r.style.opacity = (inn * fog).toFixed(3); r.style.filter = age > 0.3 ? `blur(${Math.min(6, age * 1.1).toFixed(1)}px)` : (1 - inn) > 0.05 ? `blur(${((1 - inn) * 8).toFixed(1)}px)` : '';
          r.classList.toggle('on', age < 0.5 && inn > 0.2);
        });
      };
    },
  };

  // 5 · RUN PACKETS — editor on the left, output panel on the right; a run marker steps down the gutter, each line
  //     fires a glowing packet along a curved wire into the output panel, which prints that line's result on impact.
  V.packets = {
    name: 'Run Packets', min: 1, max: 7,
    note: 'Run packets: a run marker steps down the gutter and each line fires a glowing packet along a curved wire into the output panel, which prints the result on impact.',
    duration: (n, P) => durOf(n, P),
    build(stage, data, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P), head = U.head(stage, data), LH = 64;
      const H = 110 + n * LH, top = 640 - H / 2;
      const ed = el('div', 'ct-win pk-ed', chrome('pipeline.js')); ed.style.cssText = `top:${top}px;height:${H}px`; stage.append(ed);
      const out = el('div', 'ct-win pk-out', chrome('Output', 'term')); out.style.cssText = `top:${top}px;height:${H}px`; stage.append(out);
      const eb = ed.querySelector('.ct-body'), ob = out.querySelector('.ct-body');
      const mark = el('i', 'pk-mark'); eb.append(mark);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'pk-svg'); svg.setAttribute('viewBox', '0 0 1920 1080'); stage.append(svg);
      const R = items.map((it, i) => {
        const r = el('div', 'ct-ln', `<b>${i + 1}</b><code>${hl(it.title)}</code>`); eb.append(r);
        const o_ = el('div', 'pk-res', `<i style="background:${accent(i)}"></i>`), ww = words(it.detail, 'pk-tx', 'slide'); o_.append(ww.el); ob.append(o_);
        const y1 = top + 78 + i * LH + LH / 2, y2 = top + 78 + i * 62 + 31, x1 = 1060, x2 = 1240;
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${x1} ${y1} C${x1 + 110} ${y1}, ${x2 - 110} ${y2}, ${x2} ${y2}`); p.setAttribute('class', 'pk-wire'); p.style.stroke = accent(i); svg.append(p);
        const dot = el('div', 'pk-dot'); dot.style.background = accent(i); dot.style.color = accent(i); stage.append(dot);
        return { r, o: o_, ww, p, dot, len: 0 };
      });
      return (f) => {
        const t = f / FPS, k = activeAt(S, t); head(f);
        const ent = expoOut(win(t, 0.2, 0.7));
        ed.style.opacity = out.style.opacity = ent.toFixed(3); ed.style.transform = `translateX(${((1 - ent) * -50).toFixed(1)}px)`; out.style.transform = `translateX(${((1 - ent) * 50).toFixed(1)}px)`;
        mark.style.opacity = k >= 0 ? 1 : 0; mark.style.transform = `translateY(${(k >= 0 ? lerp(Math.max(0, k - 1), k, k ? inOut(win(t, S[k], 0.3)) : 1) * LH : 0).toFixed(1)}px)`;
        R.forEach((e, i) => {
          if (!e.len) e.len = e.p.getTotalLength();
          const s = S[i], fly = inOut(win(t, s + 0.3, 0.55)), hit = s + 0.85;
          e.r.classList.toggle('on', i === k);
          e.r.style.opacity = k < 0 || i <= k ? 1 : 0.45;
          e.p.style.strokeDasharray = `${e.len}`; e.p.style.strokeDashoffset = `${(e.len * (1 - fly)).toFixed(1)}`; e.p.style.opacity = i === k ? 0.9 : t > hit ? 0.2 : 0.9;
          const pt = e.p.getPointAtLength(e.len * fly);
          e.dot.style.transform = `translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`; e.dot.style.opacity = fly > 0 && t < hit + 0.05 ? 1 : 0;
          const imp = expoOut(win(t, hit, 0.5)); e.o.style.opacity = t >= hit ? 1 : 0;
          e.o.style.background = `color-mix(in srgb, ${accent(i)} ${(Math.exp(-(t - hit) * 3) * 22 * (t >= hit)).toFixed(1)}%, transparent)`;
          e.o.firstChild.style.transform = `scale(${backOut(imp, 3).toFixed(3)})`;
          wordsAt(e.ww, t, hit, 0, 0.04);
        });
      };
    },
  };

  /** Human typing clock for one line: per-character delays with jitter, pauses after punctuation/spaces. Returns chars typed at time t. */
  const typer = (src, start, span, seed) => {
    const s = String(src), T = [0];
    for (let i = 0; i < s.length; i++) T.push(T[i] + 1 + K.rnd(seed * 97 + i) * 0.9 + (/[;,)(=]/.test(s[i]) ? 1.6 : s[i] === ' ' ? 0.5 : 0));
    const sc = span / Math.max(1, T[T.length - 1]);
    return (t) => { let k = 0; while (k < s.length && start + T[k + 1] * sc <= t) k++; return k; };
  };

  // 6 · TYPING — the standard editor: a flat window, each line types with a human rhythm (uneven keystrokes, small
  //     pauses after punctuation), syntax colours appear as it goes, the current line carries the highlight and the
  //     caret; a result comment fades in at the end of each line.
  V.typing = {
    name: 'Typing', min: 1, max: 9,
    note: 'Typing: the standard editor — each line types with a natural keystroke rhythm and picks up its syntax colours; the current line is highlighted and its result appears as a comment.',
    duration: (n, P) => durOf(n, P),
    build(stage, data, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P), head = U.head(stage, data), LH = 66;
      const H = 120 + n * LH, top = 630 - H / 2;
      const w = el('div', 'ct-win ty', chrome('mix.js')); w.style.cssText = `top:${top}px;height:${H}px`; stage.append(w);
      const body = w.querySelector('.ct-body'), caret = el('i', 'ct-caret');
      const L = items.map((it, i) => {
        const r = el('div', 'ct-ln', `<b>${i + 1}</b><code></code><em>${it.detail ? `// ${esc(it.detail)}` : ''}</em>`); body.append(r);
        return { r, code: r.querySelector('code'), note: r.querySelector('em'), src: it.title, at: typer(it.title, S[i] + 0.1, B * 0.6, i + 1), last: -1 };
      });
      return (f) => {
        const t = f / FPS, k = activeAt(S, t); head(f);
        const ent = expoOut(win(t, 0.1, 0.7)); w.style.opacity = ent.toFixed(3); w.style.transform = `translate(-50%, ${((1 - ent) * 40).toFixed(1)}px)`;
        let busy = false;
        L.forEach((e, i) => {
          const c = e.at(t); if (c !== e.last) { e.code.innerHTML = hl(e.src.slice(0, c)); e.last = c; }
          e.r.classList.toggle('on', i === k);
          e.note.style.opacity = expoOut(win(t, S[i] + 0.25 + B * 0.6, 0.5)).toFixed(3);
          if (i === k) { e.code.append(caret); busy = c < e.src.length && t >= S[i] + 0.1; }
        });
        caret.style.opacity = busy || Math.floor(t * 2.2) % 2 ? 1 : 0;
      };
    },
  };

  // 7 · LINE HIGHLIGHT — the full listing is on screen; a highlight bar slides from row to row (eased, with a soft
  //     settle), the focused row stays bright while the others dim, and its explanation appears in a numbered panel
  //     beside the editor, joined to the row by a short connector.
  V.highlight = {
    name: 'Line Highlight', min: 1, max: 9,
    note: 'Line highlight: the full code is on screen; a highlight bar moves row by row, the focused row stays bright while the rest dim, and its explanation appears in the panel beside it.',
    duration: (n, P) => durOf(n, P),
    build(stage, data, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P), head = U.head(stage, data), LH = 66;
      const H = 120 + n * LH, top = 630 - H / 2;
      const w = el('div', 'ct-win hg', chrome('mix.js')); w.style.cssText = `top:${top}px;height:${H}px`; stage.append(w);
      const body = w.querySelector('.ct-body'), bar = el('i', 'hg-bar'); body.append(bar);
      const rows = items.map((it, i) => { const r = el('div', 'ct-ln', `<b>${i + 1}</b><code>${hl(it.title)}</code>`); body.append(r); return r; });
      const link = el('i', 'hg-link'); stage.append(link);
      const P = items.map((it, i) => {
        const p = el('div', 'hg-panel'); p.style.setProperty('--ac', accent(i));
        p.innerHTML = `<div class="hg-k"><b>${String(i + 1).padStart(2, '0')}</b>Line ${i + 1}</div>`;
        const ww = words(it.detail, 'hg-tx', 'blur'); p.append(ww.el); stage.append(p); return { p, ww };
      });
      const rowY = (i) => top + 56 + 16 + i * LH;
      return (f) => {
        const t = f / FPS, k = activeAt(S, t); head(f);
        const ent = expoOut(win(t, 0.1, 0.7)); w.style.opacity = ent.toFixed(3); w.style.transform = `translateY(${((1 - ent) * 40).toFixed(1)}px)`;
        const mv = k > 0 ? backOut(win(t, S[k], 0.45), 1.1) : 1, pos = k < 0 ? 0 : lerp(Math.max(0, k - 1), k, mv);
        bar.style.opacity = k < 0 ? 0 : expoOut(win(t, S[0], 0.35)).toFixed(3); bar.style.transform = `translateY(${(pos * LH).toFixed(1)}px)`;
        if (k >= 0) bar.style.setProperty('--ac', accent(k));
        rows.forEach((r, i) => { const d = k < 0 ? 1 : clamp(1 - Math.abs(i - pos) * 0.7, 0.3, 1); r.style.opacity = d.toFixed(3); r.classList.toggle('on', i === k); });
        link.style.opacity = k < 0 ? 0 : 1; link.style.top = `${(rowY(0) + pos * LH + LH / 2).toFixed(1)}px`;
        if (k >= 0) link.style.background = accent(k);
        P.forEach((e, i) => {
          const on = i === k, last = i === n - 1, x = last || !on ? 0 : expoOut(win(t, S[i] + B - 0.05, 0.3));
          e.p.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
          const pin = expoOut(win(t, S[i] + 0.1, 0.5));
          e.p.style.opacity = (pin * (1 - x)).toFixed(3);
          e.p.style.top = `${(rowY(0) + pos * LH + LH / 2).toFixed(1)}px`;
          e.p.style.transform = `translate(${((1 - pin) * 30).toFixed(1)}px, -50%)`;
          wordsAt(e.ww, t, S[i] + 0.25, 0, 0.045);
        });
      };
    },
  };

  const META = {
    typing: ['Showing code being written, line by line, as the narration explains what it does.', 'Build a function live: load the data, find the peak, return it.', 'Long files (over 9 lines); minified or very long lines.', 'Explain each line as it types; its result appears as a comment at the end.'],
    highlight: ['Explaining existing code one line at a time, with an annotation for each line.', 'Code walkthrough: line 2 finds the peak, line 3 normalises when it is too loud.', 'Writing new code (use Typing); more than 9 lines.', 'One sentence per line; the panel shows that sentence, so keep it short.'],
    caret: ['A dramatic, cinematic take on writing code for intros and hero moments.', 'Opening shot of a coding tutorial.', 'Precise reading of long code; the camera moves while it types.', 'Keep it to a few short lines; let the camera move carry the energy.'],
    lens: ['Zooming into one line at a time inside a complete listing.', 'Code review: inspect each line of a short function.', 'Very long lines; the lens shows a small window of the line.', 'Name each line as the lens lands on it; its note appears beside the lens.'],
    run: ['Running commands in a terminal and showing what they return.', 'Install, build and test: npm install, npm run build, npm test.', 'Source code (use the editor variants).', 'Say the command, pause on the spinner, then read the result.'],
    depth: ['A stream of log or activity lines, where the flow matters more than any single line.', 'Server log during a deploy; events arriving in a pipeline.', 'Code that must be read carefully.', 'Describe the overall flow; individual lines pass by quickly.'],
    packets: ['Cause and effect: each line of code produces a result in the output panel.', 'Each pipeline step and what it outputs.', 'Code with no visible output.', 'Say what a line does, then its result as the packet lands.'],
  };
  Object.entries(META).forEach(([id, [use, example, avoid, narration]]) => Object.assign(V[id], { use, example, avoid, narration }));
  const TESTS = {
    max: { kicker: 'K'.repeat(24), heading: 'Heading at its forty-eight character limit ok ok', items: [...Array(10)].map((_, i) => ({ title: `const result${i} = await pipeline.process(data, opts);`.slice(0, 48), detail: `processed ${i * 1234} records in 2.4s`.slice(0, 28) })) },
    wide: { kicker: 'Test', heading: 'Long tokens and markup', items: [
      { title: 'const x = "<div class=\'card\'>&nbsp;</div>"; // ok', detail: 'renders <div> & "quotes"' },
      { title: 'superLongFunctionNameThatNeverEndsAtAll_1234567', detail: 'WWWWWWWWWWWWWWWWWWWWWWWWWWWW' },
      { title: '$ npm run build -- --mode=production --verbose', detail: 'Build finished in 12.4s' },
    ] },
    min: { kicker: '', heading: '', items: [{ title: 'x', detail: '' }] },
  };

  const SET = {
    title: 'Code & Terminal', item: 'Line', newItem: { title: 'const next = step(prev);', detail: 'next = 3', icon: 'layers' }, ph: ['Code line / command', 'Result / output / note'],
    storageKey: 'code-terminal-motion-data-v1',
    purpose: 'Show code or terminal commands on screen so an explainer can walk through what they do and what they return.',
    narration: 'One item per line or command: the code goes in the first field; its result, output or a one-line explanation in the second.',
    limits: { title: 48, detail: 28, kicker: 24, heading: 48 },
    tests: TESTS,
    variants: [
      { id: 'typing', file: 'v0-typing.html', name: 'Typing' },
      { id: 'highlight', file: 'v0-line-highlight.html', name: 'Line Highlight' },
      { id: 'caret', file: 'v1-caret-camera.html', name: 'Caret Camera' },
      { id: 'lens', file: 'v2-lens-focus.html', name: 'Lens Focus' },
      { id: 'run', file: 'v3-run-return.html', name: 'Run & Return' },
      { id: 'depth', file: 'v4-depth-log.html', name: 'Depth Log' },
      { id: 'packets', file: 'v5-run-packets.html', name: 'Run Packets' },
    ],
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward',
      kicker: 'Under the hood', heading: 'From raw stems to a master',
      items: [
        { title: "const stems = await load('session');", detail: '12 stems loaded' },
        { title: 'const peak = Math.max(...levels);', detail: 'peak = 0.92' },
        { title: 'if (peak > 0.9) normalize(stems);', detail: 'normalized to -1 dB' },
        { title: 'export default render(stems);', detail: 'master ready' },
      ],
    },
  };
  window.CodeTerminalFX = { variants: V, set: SET, mount: (id) => SM.mount(Object.assign({ id, set: SET }, V[id])) };
})();
