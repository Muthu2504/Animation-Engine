/* Timeline Pacing — shared runtime (a copy of Timeline Motion, extended with pacing controls: framing, density, entrance).
 *
 * Each variant registers   TimelineMotion.mount({ id, name, duration(n), build(stage, data, U) })
 * where build() creates the DOM once and returns update(t): a pure function of time in seconds.
 * Nothing animates on its own, so the playhead can be scrubbed, looped or rendered frame-by-frame
 * (same contract as the Remotion components in src/).
 *
 * Content (heading + events with image/date/title/text) is edited in the side panel and shared
 * by all variants through localStorage, so you can flip between variants with the same content.
 */
(function () {
  'use strict';

  const VARIANTS = [
    { id: 'pacing', file: 'pacing.html', name: 'Pacing' },
  ];
  const STORAGE_KEY = 'timeline-pacing-data-v1';

  // ── Themes (generated into themes.js / themes.css from src/theme/themes.ts) ──
  const THEMES = window.TIMELINE_THEMES || [];
  const THEME_KEY = 'timeline-motion-theme-v1';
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
    /** Wraps each character in a span so it can be staggered; words stay unbroken but lines can still wrap. */
    splitChars(text) {
      return String(text ?? '').split(/\s+/).filter(Boolean)
        .map((word) => `<span style="white-space:nowrap;display:inline-block">${[...word].map((ch) => `<span class="ch">${U.esc(ch)}</span>`).join('')}</span>`)
        .join(' ');
    },
    image: (item, i) => (item.image && item.image.trim()) || placeholder(i),
  };

  // Abstract gradient artwork used when an event has no image yet.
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
    kicker: 'Our journey',
    heading: 'From a sketch to a platform',
    pacing: { framing: 'auto', density: 'auto', entrance: 'auto' },
    items: [
      { date: '2019', title: 'It started with a sketch', text: '', image: '' },
      { date: '2020', title: 'First prototype', text: 'A rough build shipped to twelve friendly testers who broke everything.', image: '' },
      { date: '2022', title: 'Public launch', text: 'We opened the doors. Ten thousand teams joined in the first month. Support tickets doubled overnight, and we answered every one. The launch taught us more than the year before it.', image: '' },
      { date: '2023', title: 'Ten thousand teams', text: '', image: '' },
      { date: '2024', title: 'Going global', text: 'New offices in three regions and support for twenty languages.', image: '' },
      { date: '2026', title: 'What comes next', text: 'Motion-first storytelling for every classroom and team. Faster tools. Better defaults. Fewer clicks between an idea and a finished video.', image: '' },
    ],
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) { const d = JSON.parse(raw); if (d && Array.isArray(d.items)) { d.pacing = Object.assign({}, DEFAULT_DATA.pacing, d.pacing); return d; } }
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
          const max = 1600, k = Math.min(1, max / Math.max(img.width, img.height));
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
    ['framing', 'density', 'entrance'].forEach((k) => { if (params.get(k)) data.pacing[k] = params.get(k); });
    let t = Number(params.get('t')) || 0;
    let playing = !params.has('paused');
    let duration = 1;
    let update = () => {};

    const icons = {
      play: '<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z"/></svg>',
      pause: '<svg viewBox="0 0 16 16"><path d="M3.5 2h3v12h-3zM9.5 2h3v12h-3z"/></svg>',
      replay: '<svg viewBox="0 0 16 16"><path d="M8 3V0L4 4l4 4V5a4 4 0 1 1-4 4H2a6 6 0 1 0 6-6z"/></svg>',
    };

    const pacingControls = () => !variant.axes ? '' : `
          <h2>Pacing</h2>
          <p class="hint2">Auto = the director picks for each event from its text length, and never repeats the previous shot. A choice made on an event beats the global one.</p>
          ${['framing', 'density', 'entrance'].map((k) => `<div class="field"><label>${k[0].toUpperCase() + k.slice(1)}</label><select data-p="${k}">${variant.axes[k].map(([v, l]) => `<option value="${v}">${U.esc(l)}</option>`).join('')}</select></div>`).join('')}`;

    document.body.insertAdjacentHTML('afterbegin', `
      <header class="app-bar">
        <a class="back" href="index.html">← All variants</a>
        <h1>Timeline · ${U.esc(variant.name)}</h1>
        <nav class="variants">${VARIANTS.map((v) => `<a href="${v.file}" class="${v.id === variant.id ? 'on' : ''}">${v.name}</a>`).join('')}</nav>
        <nav class="themes" aria-label="Theme">${THEMES.map((th) => `<button data-theme-id="${th.id}" class="${th.id === theme.id ? 'on' : ''}" title="${U.esc(th.label)}"><i style="background:linear-gradient(135deg, ${th.swatch[1]} 50%, ${th.swatch[0]} 50%)"></i>${U.esc(th.label)}</button>`).join('')}</nav>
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
          <p class="hint">Space = play/pause · ←/→ = step 0.1s · Edit events on the right; pick framing, density and entrance per event, or leave them on Auto.</p>
        </section>
        <aside class="editor">
          <h2>Timeline</h2>
          <div class="field"><label>Kicker</label><input data-k="kicker"></div>
          <div class="field"><label>Heading</label><input data-k="heading"></div>
          ${pacingControls()}
          <h2>Events</h2>
          <div class="items"></div>
          <div class="row">
            <button class="btn primary add">+ Add event</button>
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
      duration = variant.duration(Math.max(1, data.items.length), data);
      if (data.items.length) update = variant.build(stage, data, U);
      else { stage.innerHTML = '<div style="position:absolute;inset:0;display:grid;place-items:center;color:var(--text-muted);font-size:40px">Add an event to start</div>'; update = () => {}; }
      t = Math.min(t, duration);
      render();
    }
    function render() {
      // Slow drift for the backdrop's soft shapes (a pure function of time, so scrubbing stays exact).
      const d = (k, ph, amp) => viewport.style.setProperty(k, (Math.sin(t * 0.35 + ph) * amp).toFixed(1));
      d('--d1x', 0, 26); d('--d1y', 1.2, 20); d('--d2x', 1.7, 26); d('--d2y', 2.9, 20); d('--d3x', 3.4, 26); d('--d3y', 4.6, 20);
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
    const updateResolved = () => {
      if (!variant.resolve) return;
      const r = variant.resolve(data);
      document.querySelectorAll('.item .resolved').forEach((el, i) => { const x = r[i]; if (x) el.textContent = `director: ${x.framing} · ${x.density} · ${x.entrance}`; });
    };
    const changed = (structural) => {
      save(data);
      updateResolved();
      if (structural) renderEditor();
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(rebuild);
    };

    document.querySelectorAll('.editor .field input[data-k]').forEach((inp) => {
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
            <span class="num">Event ${String(i + 1).padStart(2, '0')}</span>
            <span class="tools">
              <button data-a="up" title="Move up" ${i === 0 ? 'disabled' : ''}>↑</button>
              <button data-a="down" title="Move down" ${i === data.items.length - 1 ? 'disabled' : ''}>↓</button>
              <button data-a="del" title="Remove">✕</button>
            </span>
          </div>
          <div class="thumb" style="background-image:url('${U.image(it, i).replace(/'/g, '%27')}')">
            <label class="upload">Upload image<input type="file" accept="image/*"></label>
          </div>
          <input data-f="image" placeholder="…or paste an image URL" value="${it.image && !it.image.startsWith('data:') ? U.esc(it.image) : ''}">
          <input data-f="date" placeholder="Date / label" value="${U.esc(it.date)}">
          <input data-f="title" placeholder="Title" value="${U.esc(it.title)}">
          <textarea data-f="text" rows="2" placeholder="Short description">${U.esc(it.text)}</textarea>
          ${variant.axes ? `<div class="trio">${['framing', 'density', 'entrance'].map((k) => `<select data-f="${k}" title="${k}">${variant.axes[k].map(([v]) => `<option value="${v}" ${(it[k] || 'auto') === v ? 'selected' : ''}>${v}</option>`).join('')}</select>`).join('')}</div><div class="resolved"></div>` : ''}`;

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
      $('.add').disabled = data.items.length >= 8;
    }

    $('.add').onclick = () => {
      if (data.items.length >= 8) return;
      data.items.push({ date: String(new Date().getFullYear()), title: 'New milestone', text: 'Describe what happened here.', image: '' });
      changed(true);
    };
    $('.reset').onclick = () => {
      data = structuredClone(DEFAULT_DATA);
      document.querySelectorAll('.editor .field input[data-k]').forEach((inp) => (inp.value = data[inp.dataset.k]));
      changed(true);
    };
    $('.export').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = 'timeline.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $('.import').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const d = JSON.parse(await file.text());
        if (!Array.isArray(d.items)) throw new Error('missing items');
        data = d;
        document.querySelectorAll('.editor .field input[data-k]').forEach((inp) => (inp.value = data[inp.dataset.k] ?? ''));
        changed(true);
      } catch (err) { alert('Could not read that JSON: ' + err.message); }
    };

    // Pacing selects (global)
    document.querySelectorAll('.editor select[data-p]').forEach((sel) => {
      sel.value = data.pacing[sel.dataset.p] || 'auto';
      sel.onchange = () => { data.pacing[sel.dataset.p] = sel.value; changed(false); };
    });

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
    updateResolved();
    fit();
    rebuild();
    requestAnimationFrame(tick);
  }

  window.TimelineMotion = { mount, U, VARIANTS, DEFAULT_DATA };
})();
