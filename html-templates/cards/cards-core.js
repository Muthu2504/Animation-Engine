/* Cards Motion — shared runtime for every header + card-layout variant.
 *
 * Each variant registers   CardsMotion.mount({ id, name, duration(n), build(stage, data, U) })
 * where build() creates the DOM once and returns update(t): a pure function of time in seconds.
 * Nothing animates on its own, so the playhead can be scrubbed, looped or rendered frame-by-frame
 * (same contract as the timeline templates and the Remotion components in src/).
 *
 * Content (kicker + heading + body text, and 2–6 cards with image/tag/title/text) is edited in the
 * side panel and shared by all variants through localStorage.
 */
(function () {
  'use strict';

  const VARIANTS = [
    { id: 'row', file: 'v1-row-rise.html', name: 'Row · Rise' },
    { id: 'list', file: 'v2-split-slide.html', name: 'Split · Slide' },
    { id: 'cover', file: 'v3-cover-fade.html', name: 'Cover · Fade' },
  ];
  const STORAGE_KEY = 'cards-motion-data-v1';
  // ── Themes (generated into themes.js / themes.css from src/theme/themes.ts) ──
  const THEMES = window.TIMELINE_THEMES || [];
  const THEME_KEY = 'cards-motion-theme-v1';
  const pickTheme = (params) => {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (_) { /* storage unavailable */ }
    const want = params.get('theme') || saved || window.TIMELINE_DEFAULT_THEME;
    return THEMES.find((t) => t.id === want) || THEMES[0] || { id: '', label: '', backdrop: 'none', mode: 'light', swatch: [] };
  };
  const applyTheme = (th) => {
    const root = document.documentElement;
    if (th.id) root.dataset.theme = th.id;
    root.dataset.backdrop = th.backdrop;
  };
  /** The theme's backdrop, drawn first inside the stage. Colours come from CSS variables, so it follows the theme. */
  const backdropHTML = (kind) =>
    kind === 'daylight' ? '<div class="bd"><div class="bd-grid"></div><div class="bd-tint t1"></div><div class="bd-tint t2"></div></div>'
    : kind === 'aurora' ? '<div class="bd"><div class="bd-glow g1"></div><div class="bd-glow g2"></div><div class="bd-glow g3"></div><div class="bd-dots"></div></div>'
    : '';
  const W = 1920, H = 1080;
  const MIN_ITEMS = 1, MAX_ITEMS = 6;

  // ── Motion utilities (handed to every variant) ───────────────────────────
  const U = {
    W, H,
    clamp: (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    /** 0→1 progress of t through [start, start + dur]. */
    p: (t, start, dur) => U.clamp((t - start) / dur),
    lerp: (a, b, k) => a + (b - a) * k,
    outCubic: (k) => 1 - Math.pow(1 - k, 3),
    inOutCubic: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    outExpo: (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k)),
    outBack: (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
    /** Rises over `ramp` at `start`, falls over `ramp` ending at `end`. */
    window: (t, start, end, ramp = 0.35) =>
      U.inOutCubic(U.p(t, start, ramp)) * (1 - U.inOutCubic(U.p(t, end - ramp, ramp))),
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; },
    /** Wraps each word in a mask so it can rise into view; returns the inner spans to animate. */
    words(node, text) {
      node.classList.add('cm-words');
      node.innerHTML = String(text ?? '').split(/\s+/).filter(Boolean)
        .map((w) => `<span class="w"><span>${U.esc(w)}</span></span>`).join(' ');
      return [...node.querySelectorAll('.w > span')];
    },
    /** Splits text into per-character spans (words stay unbroken); returns the character spans. */
    chars(node, text) {
      node.innerHTML = String(text ?? '').split(/\s+/).filter(Boolean)
        .map((w) => `<span style="display:inline-block;white-space:nowrap">${[...w].map((c) => `<span class="ch" style="display:inline-block">${U.esc(c)}</span>`).join('')}</span>`)
        .join(' ');
      return [...node.querySelectorAll('.ch')];
    },
    /** Staggered masked rise for spans made by U.words(). */
    riseWords(spans, t, start, stagger = 0.045, dur = 0.55) {
      spans.forEach((s, k) => {
        const e = U.outCubic(U.p(t, start + k * stagger, dur));
        s.style.transform = `translateY(${(1 - e) * 110}%)`;
      });
    },
    image: (item, i) => (item.image && item.image.trim()) || placeholder(i),
  };

  // Abstract gradient artwork used when a card has no image yet.
  function placeholder(i) {
    // Artwork colours come from the active theme, so placeholders match whichever theme is chosen.
    const css = getComputedStyle(document.documentElement);
    const v = (n) => css.getPropertyValue(n).trim() || '#888888';
    const ink = v('--ink');
    const pals = [[v('--primary'), v('--tertiary')], [v('--secondary'), v('--quaternary')], [v('--quaternary'), v('--primary')], [v('--tertiary'), v('--secondary')], [v('--positive'), v('--primary')], [v('--secondary'), v('--tertiary')]];
    const [a, b] = pals[i % pals.length];
    const r = (n) => ((Math.sin((i + 1) * 9301 + n * 49297) + 1) / 2);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
      <radialGradient id="s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
      <rect width="1600" height="1000" fill="url(#g)"/>
      <circle cx="${300 + r(1) * 1000}" cy="${180 + r(2) * 260}" r="${140 + r(3) * 120}" fill="url(#s)"/>
      <path d="M0 760 L${260 + r(4) * 200} ${430 + r(5) * 120} L${700 + r(6) * 160} 720 L${1000 + r(7) * 160} ${380 + r(8) * 140} L1600 700 L1600 1000 L0 1000Z" fill="${ink}" opacity=".35"/>
      <path d="M0 860 L${420 + r(9) * 200} 620 L${900 + r(10) * 200} 840 L1600 600 L1600 1000 L0 1000Z" fill="${ink}" opacity=".5"/>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  const DEFAULT_DATA = {
    kicker: 'Why it works',
    heading: 'Four ideas that make lessons stick',
    body: 'Short, visual and paced. Every card carries one idea, so viewers never lose the thread.',
    items: [
      { tag: 'Focus', title: 'One idea per card', text: 'Each card holds a single point, so attention never splits.', image: '' },
      { tag: 'Motion', title: 'Movement guides the eye', text: 'Cards arrive in reading order and lead viewers through the story.', image: '' },
      { tag: 'Pace', title: 'Timed to the voice', text: 'Every reveal lands on the beat of the narration.', image: '' },
      { tag: 'Recall', title: 'Built to be remembered', text: 'A closing overview brings every card back for a quick review.', image: '' },
    ],
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) { const d = JSON.parse(raw); if (d && Array.isArray(d.items)) return d; }
    } catch (_) { /* storage unavailable — fall back to defaults */ }
    return structuredClone(DEFAULT_DATA);
  }
  function save(data) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (_) { /* quota / private mode */ }
  }

  // Downscale uploads so they stay light enough for localStorage.
  function readImage(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = reject;
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(fr.result);
        img.onload = () => {
          const max = 1400, k = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.85));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  // ── Mount ────────────────────────────────────────────────────────────────
  function mount(variant) {
    const params = new URLSearchParams(location.search);
    const embed = params.has('embed');
    if (embed) document.body.classList.add('embed');

    let theme = pickTheme(params);
    applyTheme(theme);
    let data = load();
    let t = Number(params.get('t')) || 0;
    let playing = !params.has('paused');
    let duration = 1;
    let update = () => {};

    const icons = {
      play: '<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z"/></svg>',
      pause: '<svg viewBox="0 0 16 16"><path d="M3.5 2h3v12h-3zM9.5 2h3v12h-3z"/></svg>',
      replay: '<svg viewBox="0 0 16 16"><path d="M8 3V0L4 4l4 4V5a4 4 0 1 1-4 4H2a6 6 0 1 0 6-6z"/></svg>',
    };

    document.body.insertAdjacentHTML('afterbegin', `
      <header class="app-bar">
        <a class="back" href="index.html">← All variants</a>
        <h1>Cards · ${U.esc(variant.name)}</h1>
        <nav class="themes" aria-label="Theme">${THEMES.map((th) => `<button data-theme-id="${th.id}" class="${th.id === theme.id ? 'on' : ''}" title="${U.esc(th.label)}"><i style="background:linear-gradient(135deg, ${th.swatch[1]} 50%, ${th.swatch[0]} 50%)"></i>${U.esc(th.label)}</button>`).join('')}</nav>
        <nav class="variants">${VARIANTS.map((v) => `<a href="${v.file}" class="${v.id === variant.id ? 'on' : ''}">${v.name}</a>`).join('')}</nav>
      </header>
      <main class="app">
        <section class="preview">
          <div class="viewport"><div class="bd-host"></div><div class="stage"></div></div>
          <div class="controls">
            <button class="play" aria-label="Play or pause">${icons.pause}</button>
            <button class="replay" aria-label="Replay from start">${icons.replay}</button>
            <input class="scrub" type="range" min="0" max="1000" value="0" aria-label="Playhead">
            <span class="time">0.0s / 0.0s</span>
          </div>
          <p class="hint">Space = play/pause · ←/→ = step 0.1s · Edit the text and cards on the right; changes are shared by all three variants.</p>
        </section>
        <aside class="editor">
          <h2>Header</h2>
          <div class="field"><label>Kicker</label><input data-k="kicker"></div>
          <div class="field"><label>Heading</label><input data-k="heading"></div>
          <div class="field"><label>Subheading</label><textarea data-k="body" rows="3"></textarea></div>
          <h2>Cards</h2>
          <div class="items"></div>
          <div class="row">
            <button class="btn primary add">+ Add card</button>
            <button class="btn export">Export JSON</button>
            <label class="btn">Import<input class="import" type="file" accept="application/json" hidden></label>
            <button class="btn reset">Reset</button>
          </div>
        </aside>
      </main>`);

    const $ = (s) => document.querySelector(s);
    const viewport = $('.viewport'), bdHost = $('.bd-host'), stage = $('.stage'), scrub = $('.scrub'), timeEl = $('.time'), playBtn = $('.play');

    // Scale the fixed 1920×1080 stage to whatever space the viewport has.
    const fit = () => {
      const r = viewport.getBoundingClientRect();
      const s = Math.min(r.width / W, r.height / H);
      stage.style.transform = `translate(${(r.width - W * s) / 2}px, ${(r.height - H * s) / 2}px) scale(${s})`;
      viewport.style.setProperty('--s', s.toFixed(4));
    };
    new ResizeObserver(fit).observe(viewport);

    function rebuild() {
      bdHost.innerHTML = backdropHTML(theme.backdrop);
      stage.innerHTML = '';
      duration = variant.duration(Math.max(1, data.items.length));
      if (data.items.length) update = variant.build(stage, data, U);
      else { stage.innerHTML = '<div style="position:absolute;inset:0;display:grid;place-items:center;color:var(--text-muted);font-size:40px">Add a card to start</div>'; update = () => {}; }
      t = Math.min(t, duration);
      render();
    }
    function render() {
      // Slow drift for the backdrop's soft shapes (a pure function of time, so scrubbing stays exact).
      const dr = (k, ph, amp) => viewport.style.setProperty(k, (Math.sin(t * 0.35 + ph) * amp).toFixed(1));
      dr('--d1x', 0, 26); dr('--d1y', 1.2, 20); dr('--d2x', 1.7, 26); dr('--d2y', 2.9, 20); dr('--d3x', 3.4, 26); dr('--d3y', 4.6, 20);
      update(t);
      scrub.value = String(Math.round((t / duration) * 1000));
      timeEl.textContent = `${t.toFixed(1)}s / ${duration.toFixed(1)}s`;
      playBtn.innerHTML = playing ? icons.pause : icons.play;
    }

    let last = performance.now();
    function tick(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (playing) {
        t += dt;
        if (t >= duration) { if (embed) t = 0; else { t = duration; playing = false; } }
        render();
      }
      requestAnimationFrame(tick);
    }

    const togglePlay = () => { if (!playing && t >= duration) t = 0; playing = !playing; render(); };
    playBtn.onclick = togglePlay;
    $('.replay').onclick = () => { t = 0; playing = true; render(); };
    scrub.oninput = () => { t = (Number(scrub.value) / 1000) * duration; playing = false; render(); };
    document.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea')) return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      if (e.code === 'ArrowRight') { t = Math.min(duration, t + 0.1); playing = false; render(); }
      if (e.code === 'ArrowLeft') { t = Math.max(0, t - 0.1); playing = false; render(); }
    });

    // ── Editor ────────────────────────────────────────────────────────────
    let pending = 0;
    const changed = (structural) => {
      save(data);
      if (structural) renderEditor();
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(rebuild);
    };

    const topFields = () => document.querySelectorAll('.editor .field [data-k]');
    topFields().forEach((inp) => {
      inp.value = data[inp.dataset.k] ?? '';
      inp.oninput = () => { data[inp.dataset.k] = inp.value; changed(false); };
    });

    function renderEditor() {
      const list = $('.items');
      list.innerHTML = '';
      data.items.forEach((it, i) => {
        const card = U.el('div', 'item');
        card.innerHTML = `
          <div class="item-head">
            <span class="num">Card ${String(i + 1).padStart(2, '0')}</span>
            <span class="tools">
              <button data-a="up" title="Move up" ${i === 0 ? 'disabled' : ''}>↑</button>
              <button data-a="down" title="Move down" ${i === data.items.length - 1 ? 'disabled' : ''}>↓</button>
              <button data-a="del" title="Remove" ${data.items.length <= MIN_ITEMS ? 'disabled' : ''}>✕</button>
            </span>
          </div>
          <div class="thumb" style="background-image:url('${U.image(it, i).replace(/'/g, '%27')}')">
            <label class="upload">Upload image<input type="file" accept="image/*"></label>
          </div>
          <input data-f="image" placeholder="…or paste an image URL" value="${it.image && !it.image.startsWith('data:') ? U.esc(it.image) : ''}">
          <input data-f="tag" placeholder="Tag / label" value="${U.esc(it.tag)}">
          <input data-f="title" placeholder="Title" value="${U.esc(it.title)}">
          <textarea data-f="text" rows="2" placeholder="Short description">${U.esc(it.text)}</textarea>`;

        const thumb = card.querySelector('.thumb');
        const setImage = (src) => { it.image = src; thumb.style.backgroundImage = `url('${U.image(it, i).replace(/'/g, '%27')}')`; changed(false); };
        card.querySelectorAll('[data-f]').forEach((f) => {
          f.oninput = () => { if (f.dataset.f === 'image') setImage(f.value.trim()); else { it[f.dataset.f] = f.value; changed(false); } };
        });
        card.querySelector('.upload input').onchange = async (e) => { const file = e.target.files[0]; if (file) setImage(await readImage(file)); };
        thumb.ondragover = (e) => { e.preventDefault(); thumb.classList.add('drag'); };
        thumb.ondragleave = () => thumb.classList.remove('drag');
        thumb.ondrop = async (e) => {
          e.preventDefault(); thumb.classList.remove('drag');
          const file = [...e.dataTransfer.files].find((f) => f.type.startsWith('image/'));
          if (file) setImage(await readImage(file));
        };
        card.querySelectorAll('[data-a]').forEach((b) => {
          b.onclick = () => {
            const a = b.dataset.a;
            if (a === 'del') data.items.splice(i, 1);
            if (a === 'up') [data.items[i - 1], data.items[i]] = [data.items[i], data.items[i - 1]];
            if (a === 'down') [data.items[i + 1], data.items[i]] = [data.items[i], data.items[i + 1]];
            changed(true);
          };
        });
        list.appendChild(card);
      });
      $('.add').disabled = data.items.length >= MAX_ITEMS;
    }

    $('.add').onclick = () => {
      if (data.items.length >= MAX_ITEMS) return;
      data.items.push({ tag: 'New', title: 'New card', text: 'Describe the idea on this card.', image: '' });
      changed(true);
    };
    $('.reset').onclick = () => {
      data = structuredClone(DEFAULT_DATA);
      topFields().forEach((inp) => (inp.value = data[inp.dataset.k] ?? ''));
      changed(true);
    };
    $('.export').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = 'cards.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $('.import').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const d = JSON.parse(await file.text());
        if (!Array.isArray(d.items)) throw new Error('missing items');
        d.items = d.items.slice(0, MAX_ITEMS);
        data = d;
        topFields().forEach((inp) => (inp.value = data[inp.dataset.k] ?? ''));
        changed(true);
      } catch (err) { alert('Could not read that JSON: ' + err.message); }
    };

    // Theme picker
    document.querySelectorAll('.themes button').forEach((b) => {
      b.onclick = () => {
        const th = THEMES.find((x) => x.id === b.dataset.themeId);
        if (!th) return;
        theme = th;
        applyTheme(th);
        try { localStorage.setItem(THEME_KEY, th.id); } catch (_) { /* storage unavailable */ }
        document.querySelectorAll('.themes button').forEach((x) => x.classList.toggle('on', x === b));
        renderEditor();   // placeholder thumbnails take the new theme's colours
        rebuild();
      };
    });

    renderEditor();
    fit();
    rebuild();
    requestAnimationFrame(tick);
  }

  window.CardsMotion = { mount, U, VARIANTS, DEFAULT_DATA };
})();
