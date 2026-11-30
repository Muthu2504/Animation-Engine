/* Flowchart shape library — every node shape the flowchart can draw, general (ISO 5807 style) and technical.
 *
 * A shape is data, so the dev team can add their own without touching the engine:
 *
 *   FlowShapes.add('kafka', {
 *     label: 'Event stream', group: 'tech', tone: 'var(--secondary)', icon: 'activity',
 *     use: 'An ordered stream of events many services read from',
 *     d: (w, h) => FlowShapes.path.rect(w, h, 12),            // outline in the node's own box (0..w, 0..h)
 *     decor: (w, h) => `M ${w - 40} 14 V ${h - 14}`,           // optional inner lines (stroked, not filled)
 *     text: { l: 0.06, r: 0.18 },                              // optional: text box insets (fractions of the width)
 *   });
 *
 * Load your file after flow-shapes.js and before flow-fx.js; the editor's "Node type" list and the LLM catalog
 * (FlowShapes.catalog()) pick the new shape up automatically. An item uses it with  kind: 'kafka'.
 *
 * Shape fields
 *   label    tag shown above the node and the name in the editor
 *   group    'basic' (classic flowchart symbols), 'tech' (system parts) or anything else ('custom')
 *   tone     theme colour of the shape (CSS colour or theme variable)
 *   icon     optional icon name (FlowShapes.icons, or the shell's own: user, mail, clock, send, layers, shield, chart, search, check, flag, star, heart, bulb)
 *   use      one line: when to choose this shape (shown to the LLM and in the shapes page)
 *   d        (w, h) => SVG path of the outline, inside a w × h box
 *   decor    (w, h) => optional SVG path of inner detail lines
 *   dash     true = dashed outline (systems you do not own)
 *   text     { l, r, t, b, th } — text box insets: l / r as fractions of the width, t / b in px; th = share of the height
 *            text may use (shapes that narrow, like the diamond or triangles)
 *   pill     true = rounded ends (flatter base height)
 *   square   true = the node is as wide as it is tall (connectors)
 *   vertex   true = branches leave from the corners (decision-like shapes)
 *   noTag    true = no tag above the node
 */
(function () {
  'use strict';
  const I = 1.5;   // half the stroke: outlines sit inside the box
  const n = (v) => (+v).toFixed(1);
  const path = {
    poly: (pts) => 'M ' + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L ') + ' Z',
    rect(w, h, r = 16) {
      r = Math.min(r, h / 2 - I, w / 2 - I);
      const a = I, b = w - I, c = I, d = h - I;
      return `M ${n(a + r)} ${n(c)} H ${n(b - r)} A ${n(r)} ${n(r)} 0 0 1 ${n(b)} ${n(c + r)} V ${n(d - r)} A ${n(r)} ${n(r)} 0 0 1 ${n(b - r)} ${n(d)} H ${n(a + r)} A ${n(r)} ${n(r)} 0 0 1 ${n(a)} ${n(d - r)} V ${n(c + r)} A ${n(r)} ${n(r)} 0 0 1 ${n(a + r)} ${n(c)} Z`;
    },
    pill: (w, h) => path.rect(w, h, h / 2),
    diamond: (w, h) => path.poly([[w / 2, I], [w - I, h / 2], [w / 2, h - I], [I, h / 2]]),
    hexagon: (w, h, k = 0.1) => path.poly([[w * k, I], [w * (1 - k), I], [w - I, h / 2], [w * (1 - k), h - I], [w * k, h - I], [I, h / 2]]),
    ellipse: (w, h) => `M ${n(I)} ${n(h / 2)} A ${n(w / 2 - I)} ${n(h / 2 - I)} 0 1 1 ${n(w - I)} ${n(h / 2)} A ${n(w / 2 - I)} ${n(h / 2 - I)} 0 1 1 ${n(I)} ${n(h / 2)} Z`,
    doc: (w, h) => `M ${n(I)} ${n(I)} H ${n(w - I)} V ${n(h * 0.8)} C ${n(w * 0.78)} ${n(h * 0.66)} ${n(w * 0.62)} ${n(h * 1.0)} ${n(w * 0.42)} ${n(h * 0.86)} C ${n(w * 0.26)} ${n(h * 0.76)} ${n(w * 0.12)} ${n(h * 0.84)} ${n(I)} ${n(h * 0.92)} Z`,
  };

  const S = {};
  const add = (key, def) => {
    S[key] = Object.assign({ label: key, group: 'custom', tone: 'var(--quaternary)', use: '', text: {}, d: (w, h) => path.rect(w, h, 16) }, def, { key });
    return S[key];
  };

  // ── Basic flowchart symbols ───────────────────────────────
  add('start', { label: 'Start', group: 'basic', tone: 'var(--primary)', pill: true, d: path.pill, use: 'Where the flow begins (terminator)' });
  add('end', { label: 'End', group: 'basic', tone: 'var(--positive)', pill: true, d: path.pill, use: 'Where a route finishes (terminator)' });
  add('process', { label: '', group: 'basic', tone: 'var(--quaternary)', noTag: true, d: (w, h) => path.rect(w, h, 16), use: 'A step that does something' });
  add('decision', { label: '', group: 'basic', tone: 'var(--tertiary)', noTag: true, vertex: true, d: path.diamond, text: { l: 0.2, r: 0.2, th: 0.38 }, use: 'A yes / no question; each branch is a link' });
  add('io', { label: 'Input / output', group: 'basic', tone: 'var(--secondary)', icon: 'mail', d: (w, h) => path.poly([[w * 0.11, I], [w - I, I], [w * 0.89, h - I], [I, h - I]]), text: { l: 0.1, r: 0.1 }, use: 'Data going in or out: a form, a screen, a file' });
  add('sub', { label: 'Subprocess', group: 'basic', tone: 'var(--quaternary)', d: (w, h) => path.rect(w, h, 6), decor: (w, h) => `M 16 ${n(I)} V ${n(h - I)} M ${n(w - 16)} ${n(I)} V ${n(h - I)}`, text: { l: 0.09, r: 0.09 }, use: 'A step that is its own flowchart (predefined process)' });
  add('doc', { label: 'Document', group: 'basic', tone: 'var(--text-muted)', icon: 'file', d: path.doc, text: { b: 14 }, use: 'A report, letter, invoice or PDF' });
  add('docs', { label: 'Documents', group: 'basic', tone: 'var(--text-muted)', icon: 'file', d: (w, h) => `M ${n(I)} 12 H ${n(w - 12)} V ${n(h * 0.8)} C ${n(w * 0.74)} ${n(h * 0.68)} ${n(w * 0.58)} ${n(h * 1.0)} ${n(w * 0.4)} ${n(h * 0.86)} C ${n(w * 0.24)} ${n(h * 0.76)} ${n(w * 0.1)} ${n(h * 0.84)} ${n(I)} ${n(h * 0.92)} Z`, decor: (w, h) => `M 6 12 V 6 H ${n(w - 6)} V ${n(h * 0.74)} M 12 6 V ${n(I)} H ${n(w - I)} V ${n(h * 0.7)}`, text: { t: 12, b: 14, r: 0.05 }, use: 'Several documents (batch of reports, many files)' });
  add('manual-input', { label: 'Manual input', group: 'basic', tone: 'var(--secondary)', d: (w, h) => path.poly([[I, h * 0.3], [w - I, I], [w - I, h - I], [I, h - I]]), text: { t: 18 }, use: 'Someone types or enters data by hand' });
  add('manual-op', { label: 'Manual step', group: 'basic', tone: 'var(--secondary)', d: (w, h) => path.poly([[I, I], [w - I, I], [w * 0.88, h - I], [w * 0.12, h - I]]), text: { l: 0.12, r: 0.12 }, use: 'A step done by a person, not the system' });
  add('prep', { label: 'Preparation', group: 'basic', tone: 'var(--quaternary)', d: (w, h) => path.hexagon(w, h, 0.12), text: { l: 0.11, r: 0.11 }, use: 'Setting up before the main work (initialise, configure)' });
  add('wait', { label: 'Delay', group: 'basic', tone: 'var(--secondary)', icon: 'clock', d: (w, h) => `M ${n(I)} ${n(I)} H ${n(w - h / 2)} A ${n(h / 2 - I)} ${n(h / 2 - I)} 0 0 1 ${n(w - h / 2)} ${n(h - I)} H ${n(I)} Z`, text: { r: 0.12 }, use: 'Waiting: a timeout, a pause, a scheduled gap' });
  add('stored', { label: 'Stored data', group: 'basic', tone: 'color-mix(in srgb, var(--primary) 55%, var(--quaternary))', d: (w, h) => `M ${n(w * 0.12)} ${n(I)} H ${n(w - I)} A ${n(w * 0.1)} ${n(h / 2 - I)} 0 0 0 ${n(w - I)} ${n(h - I)} H ${n(w * 0.12)} A ${n(w * 0.1)} ${n(h / 2 - I)} 0 0 1 ${n(w * 0.12)} ${n(I)} Z`, text: { l: 0.08, r: 0.14 }, use: 'Data kept somewhere, the medium does not matter' });
  add('database', { label: 'Database', group: 'basic', tone: 'color-mix(in srgb, var(--primary) 55%, var(--quaternary))', icon: 'layers', d: (w, h) => { const ry = Math.min(h * 0.18, 16); return `M ${n(I)} ${n(ry)} A ${n(w / 2 - I)} ${n(ry - I)} 0 0 1 ${n(w - I)} ${n(ry)} V ${n(h - ry)} A ${n(w / 2 - I)} ${n(ry - I)} 0 0 1 ${n(I)} ${n(h - ry)} Z`; }, decor: (w, h) => { const ry = Math.min(h * 0.18, 16); return `M ${n(I)} ${n(ry)} A ${n(w / 2 - I)} ${n(ry - I)} 0 0 0 ${n(w - I)} ${n(ry)}`; }, text: { t: 22 }, use: 'Reads or writes to a database' });
  add('internal', { label: 'Internal storage', group: 'basic', tone: 'color-mix(in srgb, var(--primary) 55%, var(--quaternary))', d: (w, h) => path.rect(w, h, 6), decor: (w, h) => `M 20 ${n(I)} V ${n(h - I)} M ${n(I)} 20 H ${n(w - I)}`, text: { l: 0.09, t: 18 }, use: 'Data held in memory while the program runs' });
  add('display', { label: 'Display', group: 'basic', tone: 'var(--tertiary)', d: (w, h) => `M ${n(w * 0.14)} ${n(I)} H ${n(w * 0.84)} A ${n(w * 0.16)} ${n(h / 2 - I)} 0 0 1 ${n(w * 0.84)} ${n(h - I)} H ${n(w * 0.14)} L ${n(I)} ${n(h / 2)} Z`, text: { l: 0.13, r: 0.1 }, use: 'Information shown to the user on a screen' });
  add('merge', { label: 'Merge', group: 'basic', tone: 'var(--tertiary)', d: (w, h) => path.poly([[I, I], [w - I, I], [w / 2, h - I]]), text: { l: 0.22, r: 0.22, b: 0, th: 0.42 }, textAt: 'top', use: 'Several routes join into one' });
  add('extract', { label: 'Extract', group: 'basic', tone: 'var(--tertiary)', d: (w, h) => path.poly([[w / 2, I], [w - I, h - I], [I, h - I]]), text: { l: 0.22, r: 0.22, th: 0.42 }, textAt: 'bottom', use: 'Split one thing into parts' });
  add('loop', { label: 'Loop limit', group: 'basic', tone: 'var(--secondary)', d: (w, h) => path.poly([[w * 0.07, I], [w * 0.93, I], [w - I, h * 0.32], [w - I, h - I], [I, h - I], [I, h * 0.32]]), use: 'Start or end of a repeated block (for each…)' });
  add('card', { label: 'Card', group: 'basic', tone: 'var(--text-muted)', d: (w, h) => path.poly([[w * 0.12, I], [w - I, I], [w - I, h - I], [I, h - I], [I, h * 0.34]]), use: 'A record or a card (ticket, form entry)' });
  add('connector', { label: 'Connector', group: 'basic', tone: 'var(--muted)', square: true, noTag: true, d: path.ellipse, text: { l: 0.14, r: 0.14 }, use: 'Joins lines on the same page; label it A, B…' });
  add('offpage', { label: 'Off-page', group: 'basic', tone: 'var(--muted)', d: (w, h) => path.poly([[I, I], [w - I, I], [w - I, h * 0.62], [w / 2, h - I], [I, h * 0.62]]), text: { b: 22 }, use: 'Continues in another chart or scene' });
  add('note', { label: 'Note', group: 'basic', tone: 'var(--text-muted)', noTag: true, d: (w, h) => path.rect(w, h, 4), open: true, decor: (w, h) => `M 18 ${n(I)} H ${n(I)} V ${n(h - I)} H 18`, text: { l: 0.06 }, align: 'left', use: 'A comment beside the flow; link it with a dashed line' });

  // ── Technical parts ───────────────────────────────────────
  add('user', { label: 'User', group: 'tech', tone: 'var(--primary)', icon: 'user', pill: true, d: path.pill, use: 'A person or role who acts (customer, admin)' });
  add('client', { label: 'Web app', group: 'tech', tone: 'var(--primary)', icon: 'browser', d: (w, h) => path.rect(w, h, 10), decor: (w) => `M ${n(I)} 20 H ${n(w - I)} M 14 11 h 0.1 M 24 11 h 0.1 M 34 11 h 0.1`, text: { t: 20 }, use: 'A website or web client in the browser' });
  add('mobile', { label: 'Mobile app', group: 'tech', tone: 'var(--primary)', icon: 'phone', d: (w, h) => path.rect(w, h, 20), decor: (w) => `M ${n(w / 2 - 16)} 9 H ${n(w / 2 + 16)}`, use: 'An iOS / Android app' });
  add('api', { label: 'Service / API', group: 'tech', tone: 'color-mix(in srgb, var(--tertiary) 60%, var(--primary))', icon: 'send', d: (w, h) => path.hexagon(w, h, 0.09), text: { l: 0.09, r: 0.09 }, use: 'A backend service or an API endpoint' });
  add('server', { label: 'Server', group: 'tech', tone: 'color-mix(in srgb, var(--tertiary) 50%, var(--quaternary))', icon: 'server', d: (w, h) => path.rect(w, h, 8), decor: (w, h) => `M 12 ${n(h * 0.3)} H 26 M 12 ${n(h * 0.5)} H 26 M 12 ${n(h * 0.7)} H 26`, text: { l: 0.1 }, use: 'A machine or host that runs code' });
  add('function', { label: 'Function', group: 'tech', tone: 'var(--secondary)', icon: 'lambda', d: (w, h) => path.rect(w, h, 26), use: 'A serverless function or a job that runs on demand' });
  add('queue', { label: 'Queue', group: 'tech', tone: 'color-mix(in srgb, var(--secondary) 55%, var(--tertiary))', d: (w, h) => path.rect(w, h, 14), decor: (w, h) => `M ${n(w - 40)} ${n(h * 0.24)} V ${n(h * 0.76)} M ${n(w - 30)} ${n(h * 0.24)} V ${n(h * 0.76)} M ${n(w - 20)} ${n(h * 0.24)} V ${n(h * 0.76)}`, text: { l: 0.05, r: 0.22 }, use: 'Messages or jobs waiting to be handled' });
  add('event', { label: 'Event', group: 'tech', tone: 'var(--secondary)', icon: 'bolt', d: (w, h) => path.poly([[I, I], [w * 0.86, I], [w - I, h / 2], [w * 0.86, h - I], [I, h - I]]), text: { r: 0.14 }, use: 'Something happened: a webhook, a trigger, an alert' });
  add('cache', { label: 'Cache', group: 'tech', tone: 'color-mix(in srgb, var(--secondary) 60%, var(--positive))', icon: 'bolt', d: (w, h) => path.rect(w, h, 14), decor: (w, h) => `M 8 ${n(h - 8)} H ${n(w - 8)}`, use: 'Fast copy of data kept close (Redis, memory)' });
  add('balancer', { label: 'Load balancer', group: 'tech', tone: 'color-mix(in srgb, var(--tertiary) 50%, var(--quaternary))', icon: 'split', d: (w, h) => { const c = Math.min(h * 0.3, w * 0.12); return path.poly([[c, I], [w - c, I], [w - I, c], [w - I, h - c], [w - c, h - I], [c, h - I], [I, h - c], [I, c]]); }, use: 'Spreads traffic across servers' });
  add('container', { label: 'Container', group: 'tech', tone: 'var(--quaternary)', icon: 'box', d: (w, h) => `M ${n(I)} 10 H ${n(w - 10)} V ${n(h - I)} H ${n(I)} Z`, decor: (w, h) => `M ${n(I)} 10 L 10 ${n(I)} H ${n(w - I)} V ${n(h - 10)} L ${n(w - 10)} ${n(h - I)} M ${n(w - 10)} 10 L ${n(w - I)} ${n(I)}`, text: { t: 10, r: 0.05 }, use: 'A containerised service (Docker, a pod)' });
  add('external', { label: 'External system', group: 'tech', tone: 'var(--text-muted)', icon: 'globe', dash: true, d: (w, h) => path.rect(w, h, 14), use: 'A system you do not own (payment provider, maps)' });
  add('cloud', { label: 'Cloud', group: 'tech', tone: 'var(--primary)', d: (w, h) => `M ${n(w * 0.2)} ${n(h - I)} C ${n(w * 0.06)} ${n(h - I)} ${n(I)} ${n(h * 0.6)} ${n(w * 0.12)} ${n(h * 0.42)} C ${n(w * 0.12)} ${n(h * 0.14)} ${n(w * 0.34)} ${n(I)} ${n(w * 0.48)} ${n(h * 0.14)} C ${n(w * 0.6)} ${n(I)} ${n(w * 0.84)} ${n(h * 0.06)} ${n(w * 0.86)} ${n(h * 0.36)} C ${n(w - I)} ${n(h * 0.4)} ${n(w - I)} ${n(h - I)} ${n(w * 0.82)} ${n(h - I)} Z`, text: { l: 0.12, r: 0.1, t: 14 }, use: 'A cloud platform or region (AWS, GCP, Azure)' });
  add('storage', { label: 'File storage', group: 'tech', tone: 'color-mix(in srgb, var(--primary) 55%, var(--quaternary))', icon: 'bucket', d: (w, h) => path.poly([[I, h * 0.16], [w - I, h * 0.16], [w * 0.92, h - I], [w * 0.08, h - I]]), decor: (w, h) => `M ${n(I)} ${n(h * 0.16)} A ${n(w / 2)} ${n(h * 0.14)} 0 0 1 ${n(w - I)} ${n(h * 0.16)}`, text: { l: 0.08, r: 0.08, t: 16 }, use: 'Files and blobs (S3 bucket, uploads)' });
  add('auth', { label: 'Auth', group: 'tech', tone: 'var(--positive)', icon: 'lock', d: (w, h) => `M ${n(w / 2)} ${n(I)} L ${n(w - I)} ${n(h * 0.16)} V ${n(h * 0.5)} C ${n(w - I)} ${n(h * 0.78)} ${n(w * 0.74)} ${n(h * 0.92)} ${n(w / 2)} ${n(h - I)} C ${n(w * 0.26)} ${n(h * 0.92)} ${n(I)} ${n(h * 0.78)} ${n(I)} ${n(h * 0.5)} V ${n(h * 0.16)} Z`, text: { l: 0.08, r: 0.08, b: 10 }, use: 'Login, permissions, tokens, security checks' });
  add('firewall', { label: 'Firewall', group: 'tech', tone: 'var(--negative)', icon: 'shield', d: (w, h) => path.rect(w, h, 6), decor: (w, h) => `M ${n(I)} ${n(h / 2)} H 12 M ${n(w - 12)} ${n(h / 2)} H ${n(w - I)}`, use: 'Blocks or filters traffic' });
  add('cdn', { label: 'CDN', group: 'tech', tone: 'var(--primary)', icon: 'globe', d: (w, h) => path.rect(w, h, 14), use: 'Serves content from close to the user' });
  add('notify', { label: 'Notification', group: 'tech', tone: 'var(--secondary)', icon: 'bell', d: (w, h) => path.rect(w, h, 14), use: 'Email, SMS or push sent to someone' });
  add('scheduler', { label: 'Scheduler', group: 'tech', tone: 'var(--secondary)', icon: 'calendar', d: (w, h) => path.rect(w, h, 14), use: 'Runs on a schedule (cron, nightly job)' });
  add('ai', { label: 'AI model', group: 'tech', tone: 'var(--tertiary)', icon: 'sparkle', d: (w, h) => path.rect(w, h, 24), use: 'An AI / ML model that predicts or generates' });
  add('monitor', { label: 'Monitoring', group: 'tech', tone: 'var(--text-muted)', icon: 'activity', d: (w, h) => path.rect(w, h, 10), use: 'Logs, metrics, alerts, dashboards' });
  add('code', { label: 'Code', group: 'tech', tone: 'var(--quaternary)', icon: 'code', d: (w, h) => path.rect(w, h, 10), use: 'A script, a module or a commit' });

  // ── Icons the shapes use (24 × 24 strokes), on top of the shell's own set ──
  const ICONS = {
    file: 'M6 3h9l4 4v14H6z M14 3v5h5', browser: 'M3 5h18v14H3z M3 9h18', phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M11 18h2',
    server: 'M4 4h16v6H4z M4 14h16v6H4z M8 7h.01 M8 17h.01', lambda: 'M5 20L11 9 M7 4h3l9 16', bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
    split: 'M12 3v6 M12 9l-6 6v6 M12 9l6 6v6', box: 'M21 8l-9-5-9 5 9 5 9-5z M3 8v8l9 5 9-5V8 M12 13v8', bucket: 'M4 7h16l-2 13H6z M4 7a8 3 0 0 1 16 0',
    globe: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18', lock: 'M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4',
    bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4z M10 21h4', calendar: 'M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5', sparkle: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z M19 3v4 M17 5h4',
    activity: 'M3 12h4l3-8 4 16 3-8h4', cloud: 'M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z', code: 'M8 8l-5 4 5 4 M16 8l5 4-5 4',
  };
  const icon = (name, size = 22, sw = 2.2) => {
    if (ICONS[name]) return `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[name]}"/></svg>`;
    const U = window.StepsMotion && window.StepsMotion.U;
    return U ? U.icon(name, size, sw) : '';
  };

  /** What the LLM (or the dev team) can choose from: one entry per shape. */
  const catalog = () => Object.values(S).map((s) => ({ kind: s.key, label: s.label || s.key, group: s.group, use: s.use }));
  window.FlowShapes = { shapes: S, add, path, icons: ICONS, icon, catalog };
})();
