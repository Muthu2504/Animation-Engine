/* Rule check — loads every variation with stress data and measures the frame at its hold moments.
 * Checks per frame: text boxes overlapping each other, text leaving the 1920×1080 frame, text clipped by its box.
 * Sweeps text length / number size at the variant's max item count; the longest passing step is the variation's max.
 * Run: serve "HTML FILES" over http (python -m http.server) and open /rule-check/rule-check.html
 *      (?only=stats-motion to filter, ?quick for one test per page). Results land in #out as JSON and a table.
 */
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const WORDS = 'Customer growth reached new heights across every region while support costs fell steadily through the year as teams shipped faster'.split(' ');
  const text = (n) => { let s = ''; for (let i = 0; s.length < n; i++) s += (s ? ' ' : '') + WORDS[i % WORDS.length]; return s.slice(0, n).trim(); };
  const many = (n, f) => [...Array(n).keys()].map(f);
  const ICONS = ['chart', 'user', 'search', 'send', 'star', 'heart', 'clock', 'bulb', 'shield', 'flag'];

  // number strings by digit count, grouped: 2 → "48", 4 → "4,821", 7 → "4,821,307" …
  const num = (digits, i = 0) => { const n = Math.round((0.35 + 0.65 * ((i % 4) + 1) / 4) * Math.pow(10, digits) * 0.999); return Math.max(1, n).toLocaleString('en-US'); };

  /** Test cases per family. Each: {name, axis, step, data}. axis/step feed the "max that passes" table. */
  const CASES = {
    steps: () => [
      ...[12, 20, 28, 36, 48].map((L) => ({ axis: 'title', step: L, data: { kicker: text(18), heading: text(40), items: many(10, (i) => ({ title: text(L), detail: text(40), icon: ICONS[i] })) } })),
      ...[30, 60, 90, 120, 160].map((L) => ({ axis: 'detail', step: L, data: { kicker: text(18), heading: text(40), items: many(10, (i) => ({ title: text(16), detail: text(L), icon: ICONS[i] })) } })),
      ...[32, 48, 64].map((L) => ({ axis: 'heading', step: L, data: { kicker: text(24), heading: text(L), items: many(10, (i) => ({ title: text(14), detail: text(40), icon: ICONS[i] })) } })),
    ],
    stats: () => {
      const base = (o) => Object.assign({ pace: 'normal', motion: 'rise', order: 'forward', kicker: text(18), heading: text(40), metric: text(40), xAxis: 'Quarter', yAxis: text(24) }, o);
      const item = (i, label, value) => ({ label, value, prefix: '$', suffix: 'k', delta: String(12 + i * 7), deltaLabel: 'vs last year', icon: ICONS[i], highlight: i === 3 });
      return [
        ...[8, 14, 20, 28, 36].map((L) => ({ axis: 'label', step: L, data: base({ items: many(10, (i) => item(i, text(L), num(3, i))) }) })),
        ...[2, 4, 6, 8, 10].map((D) => ({ axis: 'digits', step: D, data: base({ items: many(10, (i) => item(i, text(10), num(D, i))) }) })),
        ...[32, 48, 64].map((L) => ({ axis: 'heading', step: L, data: base({ heading: text(L), items: many(10, (i) => item(i, text(10), num(3, i))) }) })),
        { axis: 'explain', step: 1, data: base({ heading: 'Support tickets fell after the new help centre', items: ['Q1', 'Q2', 'Q3', 'Q4'].map((q, i) => Object.assign(item(i, q, String([420, 380, 260, 190][i])), { prefix: '', suffix: '', delta: String([0, -10, -32, -27][i]), deltaLabel: 'vs last quarter', highlight: i === 2, note: i === 2 ? 'The help centre launched in July, so tickets dropped a third in one quarter.' : '' })) }) },
        { axis: 'zones', step: 1, data: base({ heading: 'Weekly sales against the 300 target', target: '300', xAxis: 'Week', items: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'].map((q, i) => Object.assign(item(i, q, String([320, 340, 280, 250, 330, 360, 410, 390][i])), { prefix: '', suffix: '', delta: '', highlight: i === 6, note: i === 6 ? 'Launch week: the new bundle lifted sales 14%.' : i === 2 ? 'Supplier delay cut stock for two weeks.' : '' })) }) },
        { axis: 'share', step: 1, data: base({ heading: 'Where our revenue comes from', items: ['Hardware', 'Software', 'Services', 'Training'].map((q, i) => Object.assign(item(i, q, String([42, 28, 18, 12][i])), { prefix: '', suffix: '%', delta: '', highlight: i === 1, note: i === 1 ? 'Software grew fastest and is now over a quarter of revenue.' : '' })) }) },
      ];
    },
    single: () => {
      const d = (label, val) => ({ kicker: text(18), heading: text(40), items: many(10, (i) => ({ title: label, detail: val(i), icon: 'chart' })) });
      return [
        ...[3, 6, 10, 14, 20].map((L) => ({ axis: 'label', step: L, data: d(text(L), (i) => num(2, i)) })),
        ...[2, 4, 6, 8, 10].map((D) => ({ axis: 'digits', step: D, data: d(text(5), (i) => '$' + num(D, i)) })),
        ...[32, 48, 64].map((L) => ({ axis: 'heading', step: L, data: Object.assign(d(text(5), (i) => num(2, i)), { heading: text(L) }) })),
      ];
    },
    gauge: () => [2, 4, 6, 8].map((D) => ({ axis: 'digits', step: D, data: { kicker: text(18), heading: text(40), items: [{ title: text(14), detail: num(D, 2), icon: 'chart' }, { title: 'Target', detail: num(D, 3), icon: 'flag' }] } }))
      .concat([6, 14, 24].map((L) => ({ axis: 'label', step: L, data: { kicker: text(18), heading: text(40), items: [{ title: text(L), detail: '72%', icon: 'chart' }, { title: text(L), detail: '85%', icon: 'flag' }] } }))),
    multi: () => {
      const d = (label, D, names) => ({ kicker: text(18), heading: text(40), items: [{ title: 'Series', detail: names, icon: 'chart' }, ...many(9, (i) => ({ title: label, detail: [0, 1, 2].map((s) => num(D, i + s)).join(', '), icon: 'chart' }))] });
      return [
        ...[3, 6, 10, 14, 20].map((L) => ({ axis: 'label', step: L, data: d(text(L), 2, 'North, South, West') })),
        ...[2, 4, 6, 8].map((D) => ({ axis: 'digits', step: D, data: d('Jan', D, 'North, South, West') })),
        ...[6, 12, 20, 30].map((L) => ({ axis: 'series', step: L, data: d('Jan', 2, [0, 1, 2].map((s) => text(L + s).split(' ').reverse().join(' ').slice(0, L)).join(', ')) })),
      ];
    },
  };

  const SEEK = [0.45, 0.62, 0.78];
  const frame = document.getElementById('frame');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const load = (src) => new Promise((r) => { frame.onload = () => r(); frame.src = src; });

  /** Visible text boxes in stage px. */
  function boxes(doc, stage) {
    const sr = stage.getBoundingClientRect(), s = sr.width / 1920, out = [];
    const win = doc.defaultView;
    const vis = (e) => { let o = 1; for (let n = e; n && n !== stage.parentNode; n = n.parentElement) { const cs = win.getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= parseFloat(cs.opacity); } return o; };
    stage.querySelectorAll('*').forEach((e) => {
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own) return;
      if (e.closest('[data-deco]')) return;            // decorative text (giant ghost numerals, ruler ticks) opts out
      // measure the text itself, not its box (a full-width kicker box is not text)
      let r = e.getBoundingClientRect();
      if (!(e instanceof doc.defaultView.SVGElement)) {
        const R0 = doc.createRange(); let L0 = 1e9, T0 = 1e9, R1 = -1e9, B1 = -1e9;
        [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).forEach((n) => { R0.selectNodeContents(n); const q = R0.getBoundingClientRect(); L0 = Math.min(L0, q.left); T0 = Math.min(T0, q.top); R1 = Math.max(R1, q.right); B1 = Math.max(B1, q.bottom); });
        if (R1 > L0) r = { left: L0, top: T0, right: R1, bottom: B1, width: R1 - L0, height: B1 - T0 };
      }
      if (r.width < 2 || r.height < 2) return;
      // text inside a masking box (reel window, tube, card) is clipped on purpose: measure only its visible part
      let L = r.left, T = r.top, R = r.right, Bt = r.bottom;
      for (let n = e.parentElement; n && n !== stage; n = n.parentElement) {
        const c = win.getComputedStyle(n); if (c.overflow === 'visible' && c.clipPath === 'none') continue;
        const q = n.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); Bt = Math.min(Bt, q.bottom);
      }
      if (R - L < 2 || Bt - T < 2 || ((R - L) * (Bt - T)) / (r.width * r.height) < 0.3) return;
      r = { left: L, top: T, width: R - L, height: Bt - T };
      const o = vis(e); if (o < 0.6) return;
      const cs = win.getComputedStyle(e);
      const clip = (cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis') && e.scrollWidth > e.clientWidth + 2 && !e.closest('svg');
      out.push({ e, t: e.textContent.trim().slice(0, 28), x: (r.left - sr.left) / s, y: (r.top - sr.top) / s, w: r.width / s, h: r.height / s, clip });
    });
    return out;
  }
  function issues(B) {
    const list = [];
    B.forEach((b) => {
      const out = b.x + b.w < 0 || b.y + b.h < 0 || b.x > 1920 || b.y > 1080;   // wholly outside = parked off screen on purpose
      if (!out && (b.x < -6 || b.y < -6 || b.x + b.w > 1926 || b.y + b.h > 1086)) list.push(`cut by frame edge "${b.t}"`);
      if (b.clip) list.push(`clipped "${b.t}"`);
    });
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j];
      if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
      if (a.t === b.t && Math.abs(a.x - b.x) < 8 && Math.abs(a.y - b.y) < 8) continue;   // glow / shadow copy of the same text
      const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ix <= 2 || iy <= 2) continue;
      const small = Math.min(a.w * a.h, b.w * b.h);
      if ((ix * iy) / small > 0.18) list.push(`overlap "${a.t}" × "${b.t}"`);
    }
    return [...new Set(list)];
  }

  async function runCase(pg, c) {
    localStorage.setItem(pg.key, JSON.stringify(Object.assign({ pace: 'normal', motion: 'rise', order: 'forward' }, c.data)));
    await load(`${pg.path}?embed&paused`);
    const doc = frame.contentDocument; await doc.fonts.ready; await wait(120);
    const stage = doc.querySelector('.stage'), scrub = doc.querySelector('.scrub');
    if (!stage || !scrub) return ['no stage'];
    const found = [];
    for (const k of SEEK) {
      scrub.value = String(Math.round(k * 1000)); scrub.dispatchEvent(new Event('input'));
      await wait(40);
      issues(boxes(doc, stage)).forEach((m) => found.push(`${Math.round(k * 100)}%: ${m}`));
    }
    return [...new Set(found.map((m) => m.replace(/^\d+%: /, '')))].slice(0, 6);
  }

  async function main() {
    const only = Q.get('only'), out = [], log = document.getElementById('log');
    const pages = window.RC_PAGES.filter((p) => !only || p.path.includes(only));
    for (const pg of pages) {
      const cases = CASES[pg.fam]();
      const res = { page: pg.path.replace('../', ''), fam: pg.fam, axes: {} };
      for (const c of (Q.has('quick') ? cases.slice(0, 1) : cases)) {
        let got; try { got = await runCase(pg, c); } catch (e) { got = ['error ' + e.message]; }
        const A = res.axes[c.axis] || (res.axes[c.axis] = { pass: null, fails: {} });
        if (!got.length) { if (A.firstFail === undefined) A.pass = c.step; }
        else { if (A.firstFail === undefined) A.firstFail = c.step; A.fails[c.step] = got; }
        log.textContent = `${res.page} · ${c.axis} ${c.step} · ${got.length ? got[0] : 'ok'}`;
      }
      out.push(res);
    }
    localStorage.clear();
    document.getElementById('out').textContent = JSON.stringify(out);
    document.title = 'done';
  }
  async function view() {
    const pg = window.RC_PAGES.find((p) => p.path.includes(Q.get('view')));
    if (Q.get('axis') === 'default') localStorage.removeItem(pg.key);
    const c = CASES[pg.fam]().find((x) => x.axis === Q.get('axis') && String(x.step) === Q.get('step')) || CASES[pg.fam]()[0];
    frame.style.cssText = 'position:fixed;left:0;top:0;width:1920px;height:1080px;border:0;z-index:9';
    if (Q.get('axis') !== 'default') localStorage.setItem(pg.key, JSON.stringify(Object.assign({ pace: 'normal', motion: 'rise', order: 'forward' }, c.data)));
    await load(`${pg.path}?embed&paused`); const doc = frame.contentDocument; await doc.fonts.ready; await wait(150);
    const scrub = doc.querySelector('.scrub'); scrub.value = String(Math.round(Number(Q.get('at') || 0.7) * 1000)); scrub.dispatchEvent(new Event('input'));
  }
  if (Q.has('view')) view(); else main();
})();
