/* Lower thirds & captions — our real components, staged differently.
 * Look and motion follow src/components exactly: LowerThird (bar · boxed · minimal · tag), CaptionBar (pill · karaoke)
 * and Callout. Sizes, colours, springs and frame beats are the components' own; each variant adds only a staging /
 * camera idea (anchored, zoom-into, hero-fullbleed, slow truck, dolly) so the same component reads differently.
 * Item = one overlay: title = name / label, detail = role / spoken line / sentence, icon = callout icon.
 */
(function () {
  'use strict';
  const SM = window.StepsMotion, U = SM.U, K = window.StepsFX.kit;
  const { clamp, lerp, esc, el } = U;
  const { beat, starts, durOf } = K;
  const FPS = 30;

  // ── Remotion springs (src/motion/motion.ts presets), integrated once into lookup tables ──
  // Remotion spring() curves for the src/motion/motion.ts presets, pre-computed in ../springs.js (frames 0–60 at 30 fps).
  const TABLE = window.REMOTION_SPRINGS;
  const spring = (f, at, name = 'smooth') => { const d = f - at, T = TABLE[name]; if (d <= 0) return 0; if (d >= T.length - 1) return 1; const i = Math.floor(d); return lerp(T[i], T[i + 1], d - i); };
  const inOutC = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const easeAt = (f, at, dur) => inOutC(clamp((f - at) / Math.max(1, dur)));
  const linAt = (f, at, dur) => clamp((f - at) / Math.max(1, dur));
  const TONES = ['primary', 'secondary', 'positive', 'tertiary'];
  const tone = (i) => `var(--${TONES[i % TONES.length]})`;

  /** Frame window of item i: enters at its beat, exits 12 frames (durations.exit) before the next one (last stays). */
  const windows = (n, S, B) => S.map((s, i) => ({ start: Math.round(s * FPS), exit: i === n - 1 ? undefined : Math.round((s + B) * FPS) - 12 }));
  const showing = (w, f) => f >= w.start - 1 && (w.exit === undefined || f < w.exit + 24);

  // ── LowerThird (src/components/layout/LowerThird.tsx) ── bar 8f, title +6 (smooth), subtitle +10, exit text 8f, bar +4
  function lowerThird(it, i, variant) {
    const root = el('div', `lt3 lt3-${variant}`); root.style.setProperty('--ac', tone(i));
    const t = esc(it.title), s = esc(String(it.detail || '').replace(/\*/g, ''));
    if (variant === 'minimal') root.innerHTML = `<div class="so"><div class="so-in lt3-t">${t}</div></div><i class="lt3-line"></i>${s ? `<div class="so"><div class="so-in lt3-s">${s}</div></div>` : ''}`;
    else if (variant === 'tag') root.innerHTML = `<div class="lt3-pill"><div class="lt3-t">${t}</div></div>${s ? `<div class="so lt3-tab-w"><div class="so-in lt3-tab">${s}</div></div>` : ''}`;
    else if (variant === 'boxed') root.innerHTML = `<i class="lt3-bar"></i><div class="so"><div class="so-in lt3-box"><div class="lt3-t">${t}</div>${s ? `<div class="lt3-s">${s}</div>` : ''}</div></div>`;
    else root.innerHTML = `<i class="lt3-bar"></i><div class="lt3-txt"><div class="so"><div class="so-in lt3-t">${t}</div></div>${s ? `<div class="so"><div class="so-in lt3-s">${s}</div></div>` : ''}</div>`;
    const q = (c) => root.querySelector(c), so = [...root.querySelectorAll('.so-in')];
    const slide = (e, p, from) => { if (!e) return; const r = (1 - p) * 100; e.style.transform = from === 'left' ? `translateX(${-r}%)` : from === 'top' ? `translateY(${-r}%)` : `translateY(${r}%)`; e.style.opacity = p <= 0.001 ? 0 : 1; };
    return {
      root,
      update(f, w) {
        const textOut = w.exit === undefined ? 0 : easeAt(f, w.exit, 8), barOut = w.exit === undefined ? 0 : easeAt(f, w.exit + 4, 8);
        const bar = easeAt(f, w.start, 8) * (1 - barOut), tp = spring(f, w.start + 6) * (1 - textOut), sp = spring(f, w.start + 10) * (1 - textOut);
        if (variant === 'minimal') { slide(so[0], tp, 'bottom'); slide(so[1], sp, 'top'); q('.lt3-line').style.transform = `scaleX(${bar.toFixed(4)})`; }
        else if (variant === 'tag') { q('.lt3-pill').style.transform = `scaleX(${bar.toFixed(4)})`; q('.lt3-pill .lt3-t').style.opacity = tp.toFixed(3); slide(so[0], sp, 'left'); }
        else if (variant === 'boxed') { q('.lt3-bar').style.transform = `scaleY(${bar.toFixed(4)})`; slide(so[0], tp, 'left'); q('.lt3-box .lt3-t').style.opacity = tp.toFixed(3); const sub = q('.lt3-box .lt3-s'); if (sub) sub.style.opacity = sp.toFixed(3); }
        else { q('.lt3-bar').style.transform = `scaleY(${bar.toFixed(4)})`; slide(so[0], tp, 'left'); slide(so[1], sp, 'left'); }
        return Math.max(bar, tp);
      },
    };
  }

  /** Builds a lower-third variant with a staging. stage(f, w, k) returns the camera transform for the active item. */
  const ltVariant = (name, variant, note, staging) => ({
    name, note, min: 1, max: 6,
    duration: (n, P) => durOf(n, P, 1.2),
    build(stage, data, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P), head = U.head(stage, data), W = windows(n, S, B);
      const cam = el('div', `lt3-cam st-${staging.cls}`); stage.append(cam);
      const L = items.map((it, i) => { const c = lowerThird(it, i, variant); cam.append(c.root); return c; });
      return (f) => {
        head(f);
        let k = 0; W.forEach((w, i) => { if (f >= w.start - 1) k = i; });
        L.forEach((c, i) => { const on = showing(W[i], f); c.root.style.visibility = on ? 'visible' : 'hidden'; if (on) c.update(f, W[i]); });
        let tf = staging.at(f, W[k], B);
        // hero: shrink to fit long names/roles (measured each frame, so it is right once web fonts load)
        if (staging.cls === 'hero') { const w = L[k].root.offsetWidth || 1; tf = tf.replace('scale(1.9)', `scale(${Math.min(1.9, 1700 / w).toFixed(4)})`); }
        cam.style.transform = tf;
      };
    },
  });

  const V = {};
  // 1 · Bar, anchored bottom-left (all-at-once staging): the component exactly as it ships.
  V.bar = ltVariant('Bar', 'bar', 'Bar: the LowerThird as it ships — the accent bar grows, the name slides out from behind it, the role follows; anchored bottom-left.',
    { cls: 'anchor', at: () => 'none' });
  // 2 · Boxed with zoom-into: the camera eases in toward the card while it holds, then settles back for the next one.
  V.boxed = ltVariant('Boxed · Zoom-in', 'boxed', 'Boxed · zoom-in: the boxed LowerThird; once it lands, the camera eases slowly in toward it, and resets for the next name.',
    { cls: 'anchor', at: (f, w, B) => `scale(${(1 + 0.08 * easeAt(f, w.start + 14, B * FPS - 10)).toFixed(4)})` });
  // 3 · Minimal as a hero (hero-fullbleed staging): the same component, large and centred, with a slow upward drift.
  V.minimal = ltVariant('Minimal · Hero', 'minimal', 'Minimal · hero: the minimal LowerThird set large in the middle of the frame, drifting gently upward while it holds.',
    { cls: 'hero', at: (f, w) => `translate(-50%, calc(-50% - ${(easeAt(f, w.start, 90) * 10).toFixed(1)}px)) scale(1.9)` });
  // 4 · Tag with a slow lateral truck: the camera glides sideways a little while the tag holds.
  V.tag = ltVariant('Tag · Truck', 'tag', 'Tag · truck: the tag LowerThird; while it holds, the camera trucks slowly sideways for a live, filmed feel.',
    { cls: 'anchor', at: (f, w, B) => `translateX(${(-24 * easeAt(f, w.start, B * FPS)).toFixed(1)}px)` });

  // ── CaptionBar (src/components/layout/CaptionBar.tsx): pill and karaoke, 7 words a page, page fade 4f ──
  const captionVariant = (name, variant, note) => ({
    name, note, min: 1, max: 6,
    duration: (n, P) => durOf(n, P, 1.2),
    build(stage, data, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P), head = U.head(stage, data), W = windows(n, S, B);
      const row = el('div', 'cb-root'); stage.append(row);
      const C = items.map((it, i) => {
        const words = String(it.detail || it.title).replace(/\*/g, '').split(/\s+/).filter(Boolean), fpw = Math.max(5, Math.floor((B * FPS * 0.8) / Math.max(1, words.length)));
        const box = el('div', `cb cb-${variant}`); box.style.setProperty('--ac', tone(i)); row.append(box);
        const pages = [], chunks = [];
        words.forEach((w) => { const c = chunks[chunks.length - 1]; if (c && c.length < 7 && (c.join(' ') + ' ' + w).length <= 42) c.push(w); else chunks.push([w]); });
        const first = []; let acc = 0; chunks.forEach((c) => { first.push(acc); acc += c.length; });
        for (const chunk of chunks) {
          const pg = el('div', 'cb-page');
          pg.innerHTML = chunk.map((w) => (variant === 'pill' ? `<span class="cb-w"><i></i><b>${esc(w)}</b></span>` : `<span class="cb-w">${esc(w)}<b>${esc(w)}</b></span>`)).join('');
          box.append(pg); pages.push(pg);
        }
        return { box, pages, words, fpw, first, spans: pages.flatMap((p) => [...p.children]) };
      });
      return (f) => {
        head(f);
        C.forEach((c, i) => {
          const w = W[i], on = showing(w, f); c.box.style.display = on ? 'inline-flex' : 'none'; if (!on) return;
          const rel = f - w.start, enter = spring(f, w.start), x = w.exit === undefined ? 0 : easeAt(f, w.exit, 12);
          c.box.style.opacity = (enter * (1 - x)).toFixed(3); c.box.style.transform = `translateY(${((1 - enter) * 32 + x * 12).toFixed(1)}px)`;
          const cur = clamp(Math.floor(rel / c.fpw), -1, c.words.length - 1);
          let page = 0; c.first.forEach((f0, j) => { if (Math.max(0, cur) >= f0) page = j; });
          c.pages.forEach((p, j) => { p.style.display = j === page ? 'flex' : 'none'; });
          c.pages[page].style.opacity = page === 0 ? 1 : linAt(rel, c.first[page] * c.fpw, 4).toFixed(3);
          c.spans.forEach((s, j) => {
            const t = j * c.fpw, spoken = j <= cur;
            if (variant === 'pill') {
              const chip = spoken ? (j === cur ? linAt(rel, t, 3) : 1 - linAt(rel, t + c.fpw, 3)) : 0;
              s.firstChild.style.opacity = chip.toFixed(3); s.classList.toggle('sp', spoken); s.classList.toggle('lit', chip > 0.5);
            } else s.lastChild.style.clipPath = `inset(-10% ${((1 - clamp((rel - t) / c.fpw)) * 100).toFixed(1)}% -10% 0)`;
          });
        });
      };
    },
  });
  // 5 · Caption pill: the spoken word sits on an accent chip.
  V.pill = captionVariant('Caption · Pill', 'pill', 'Caption · pill: the CaptionBar pill — the word being spoken sits on an accent chip, spoken words stay dark, and it pages every seven words.');
  // 6 · Caption karaoke: the accent sweeps through each word as it is sung.
  V.karaoke = captionVariant('Caption · Karaoke', 'karaoke', 'Caption · karaoke: the CaptionBar karaoke style — the accent colour sweeps through each word as it is spoken.');

  // ── Callout (src/components/gallery-additions/Callout.tsx): tinted tile, accent bar, glow, icon disc, word reveal ──
  V.callout = {
    name: 'Callout · Dolly', min: 1, max: 6,
    note: 'Callout · dolly: the Callout card pops in, its sentence builds word by word with the key phrase in the accent, and the camera dollies in slightly while it holds.',
    duration: (n, P) => durOf(n, P, 1.2),
    build(stage, data, o) {
      const items = data.items, n = items.length, B = beat(o.P), S = starts(n, o.P), head = U.head(stage, data), W = windows(n, S, B);
      const C = items.map((it, i) => {
        // *stars* mark the key phrase (Callout keyPhrase); without stars nothing is highlighted
        let inKey = false;
        const ws = String(it.detail || it.title).split(/\s+/).filter(Boolean).map((w) => { const open = w.startsWith('*'), close = w.endsWith('*') && (w.length > 1 || !open); const k = inKey || open; if (open) inKey = true; if (close) inKey = false; return { w: w.replace(/\*/g, ''), k }; }).filter((x) => x.w);
        const c = el('div', 'co'); c.style.setProperty('--ac', `var(--${['primary', 'secondary', 'positive', 'negative'][i % 4]})`);
        c.innerHTML = `<i class="co-bar"></i><i class="co-glow"></i><span class="co-disc">${U.icon(it.icon || 'bulb', 40, 2.2)}</span><div class="co-body"><div class="co-k">${esc(it.title)}</div><div class="co-t">${ws.map((x) => `<span class="${x.k ? 'key' : ''}">${esc(x.w)}</span>`).join(' ')}</div></div>`;
        stage.append(c);
        return { c, ws: [...c.querySelectorAll('.co-t span')] };
      });
      return (f) => {
        head(f);
        C.forEach((e, i) => {
          const w = W[i], on = showing(w, f); e.c.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
          const pop = spring(f, w.start, 'bouncy'), op = linAt(f, w.start, 6), x = w.exit === undefined ? 0 : easeAt(f, w.exit, 12);
          const dolly = 1 + 0.035 * easeAt(f, w.start + 10, B * FPS);
          e.c.style.opacity = (op * (1 - x)).toFixed(3);
          e.c.style.transform = `translate(-50%, calc(-50% + ${(x * 12).toFixed(1)}px)) scale(${((0.97 + 0.03 * pop) * dolly).toFixed(4)})`;
          e.ws.forEach((s, j) => { const p = spring(f, w.start + 8 + j * 3); s.style.opacity = p.toFixed(3); s.style.transform = `translateY(${((1 - p) * 16).toFixed(1)}px)`; });
        });
      };
    },
  };

  const META = {
    bar: ['Naming who is speaking or what is on screen, the first time they appear.', 'Interview: "Mira Shah · Sound designer" when she first speaks.', 'Narration subtitles (use a caption) or a scene headline.', 'Show it as the person starts talking; hold 3–5 s. Name ≤ 32 chars, role ≤ 48 chars on one line.'],
    boxed: ['A name or source that must stay readable over busy footage; the box gives it a solid backing.', 'Expert interview over B-roll: "Dr. Lena Ortiz · Climate scientist, ETH Zürich".', 'Clean, empty backgrounds, where the plain bar reads lighter.', 'The slow zoom adds weight: use it for the most important speaker.'],
    minimal: ['Introducing a chapter, place or topic as a quiet hero title.', 'Chapter card: "Part 2 · HOW THE SIGNAL TRAVELS".', 'Long roles; the mono line is uppercase and grows wide fast.', 'Use between sections of an explainer; say the chapter name as it appears.'],
    tag: ['A short category or status label with a detail beside it.', 'Topic tag: "Step 3 · Mixing the master".', 'Full sentences; the tag is one short phrase.', 'Keep the tag to 1–3 words so it reads in one glance.'],
    pill: ['Narration subtitles: the spoken words, with the current word highlighted.', 'Accessibility captions for an explainer voice-over.', 'Naming people (use a lower third).', 'Paste the exact narration line; it pages by length (≤ 42 chars a page) and the chip follows the words.'],
    karaoke: ['Narration subtitles that should feel energetic: the accent sweeps through each word as it is said.', 'Social explainer clip with on-screen speech.', 'Long, technical sentences; the sweep pulls the eye word by word.', 'Same text as the narration; one sentence per item.'],
    callout: ['The one sentence the viewer must remember, set apart from the scene.', 'Key takeaway: "Quiet layers give a room its *depth*." with the key phrase in stars.', 'Several points at once (use a list); more than ~16 words.', 'Wrap the key phrase in *stars* to highlight it; say the sentence slowly — it builds word by word.'],
  };
  Object.entries(META).forEach(([id, [use, example, avoid, narration]]) => Object.assign(V[id], { use, example, avoid, narration }));
  const long = (n) => 'Wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww'.slice(0, n);
  const TESTS = {
    max: { kicker: 'K'.repeat(24), heading: 'Heading at its forty-eight character limit ok ok', items: [...Array(6)].map((_, i) => ({ title: `Dr. Alexandra Montgomery-Ruiz ${i + 1}`.slice(0, 32), detail: 'Chief acoustics engineer and *head of research* at the Northlight Studio, Zurich labs'.slice(0, 90), icon: 'user' })) },
    wide: { kicker: 'Interview', heading: 'Widest letters at every limit', items: [{ title: long(32), detail: long(90), icon: 'user' }, { title: 'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', detail: 'Internationalisation responsibilities notwithstanding, characteristically overwhelming', icon: 'bulb' }] },
    min: { kicker: '', heading: '', items: [{ title: 'Al', detail: '', icon: 'user' }] },
  };

  const SET = {
    title: 'Lower Thirds & Captions', item: 'Overlay', newItem: { title: 'New name', detail: 'Role or spoken line', icon: 'user' }, ph: ['Name / label', 'Role / spoken line / sentence'],
    storageKey: 'lower-thirds-motion-data-v2',
    purpose: 'Name people, places and topics, and show the narration as subtitles, without covering the scene.',
    narration: 'One overlay per item, in narration order. Show names as the person first speaks; captions carry the exact spoken line.',
    limits: { title: 32, detail: 90, kicker: 24, heading: 48 },
    tests: TESTS,
    variants: [
      { id: 'bar', file: 'v1-bar.html', name: 'Bar' },
      { id: 'boxed', file: 'v2-boxed-zoom.html', name: 'Boxed · Zoom-in' },
      { id: 'minimal', file: 'v3-minimal-hero.html', name: 'Minimal · Hero' },
      { id: 'tag', file: 'v4-tag-truck.html', name: 'Tag · Truck' },
      { id: 'pill', file: 'v5-caption-pill.html', name: 'Caption · Pill' },
      { id: 'karaoke', file: 'v6-caption-karaoke.html', name: 'Caption · Karaoke' },
      { id: 'callout', file: 'v7-callout-dolly.html', name: 'Callout · Dolly' },
    ],
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward',
      kicker: 'Interview', heading: 'Inside the sound room',
      items: [
        { title: 'Mira Shah', detail: 'Sound designer', icon: 'user' },
        { title: 'Jon Bell', detail: 'Field recording', icon: 'heart' },
        { title: 'Listening notes', detail: 'The quietest layer gives the room its depth', icon: 'bulb' },
      ],
    },
  };
  window.LowerThirdsFX = { variants: V, set: SET, mount: (id) => SM.mount(Object.assign({ id, set: SET }, V[id])) };
})();
