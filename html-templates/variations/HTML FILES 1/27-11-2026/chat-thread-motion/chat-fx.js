/* Chat thread — our real ChatThread component (src/components/ui/ChatThread.tsx), staged six ways.
 * Look and motion are the component's own: right bubbles in primary with on-accent ink, left bubbles on surface,
 * a tight corner on the speaker's side, typing dots that hop in turn on a 24-frame loop, the bubble pops in on the
 * 'snappy' spring, the avatar on 'bouncy'. Each variant adds one staging / camera idea.
 * Item = one message: title = sender name (the first name in the list speaks on the left, anyone else on the right),
 * detail = message text, icon = avatar icon (empty = initials).
 */
(function () {
  'use strict';
  const SM = window.StepsMotion, U = SM.U;
  const { clamp, lerp, esc, el } = U;
  const FPS = 30;
  const TABLE = window.REMOTION_SPRINGS;
  const spring = (f, at, name = 'smooth') => { const d = f - at, T = TABLE[name]; if (d <= 0) return 0; if (d >= T.length - 1) return T[T.length - 1]; const i = Math.floor(d); return lerp(T[i], T[i + 1], d - i); };
  const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const ease = (f, at, dur) => inOut(clamp((f - at) / Math.max(1, dur)));

  // ── Timing: adapts to each message. Typing runs longer for longer messages, and each message stays up long
  // enough to read (~3.6 words/s at normal pace) before the next one types. An item's `secs` (editor field)
  // overrides its whole slot (typing + read) so a voiceover line can drive the timing exactly.
  const T0 = 14, WPS = 3.6;
  const words = (s) => (String(s || '').trim().match(/\S+/g) || []).length;
  const timing = (items, P) => {
    const n = items.length, typs = [], reads = [], lands = [];
    items.forEach((it, i) => {
      const w = words(it.detail), secs = parseFloat(it.secs);
      let typ = Math.round((14 + Math.min(w, 30) * 0.6) * (0.6 + 0.4 * P.hold));
      let read = Math.round(Math.max(0.7, w / WPS) * FPS * (0.7 + 0.3 * P.hold));
      if (secs > 0) { const slot = Math.round(secs * FPS); typ = Math.min(typ, Math.round(slot * 0.35)); read = slot - typ; }
      typs.push(typ); reads.push({ read, fixed: secs > 0 });
    });
    const gapBase = Math.round(16 * (0.5 + 0.5 * P.stagger)) + 10;
    let cur = T0;
    for (let i = 0; i < n; i++) {
      lands[i] = cur + typs[i];
      const next = i + 1 < n ? typs[i + 1] : 0, r = reads[i];
      cur = lands[i] + (r.fixed ? Math.max(0, r.read - next) : Math.max(gapBase, r.read - next));
    }
    const lastRead = n ? reads[n - 1].read : 0;
    return { typs, lands, typingAt: (i) => lands[i] - typs[i], end: lands[n - 1], lastRead };
  };
  // Tail never cuts the last message short of its read time.
  const durFrames = (items, P, tail) => { const tm = timing(items, P); return tm.end + Math.max(Math.round(tail * FPS), tm.lastRead); };

  const sideOf = (items) => { const first = items[0] ? items[0].title : ''; return items.map((it) => (it.title === first ? 'left' : 'right')); };
  const initials = (s) => String(s || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase() || '?';

  /** One message row, built like the component. update(f) returns nothing; .row is placed by the variant. */
  function message(it, side, i, tm, o = {}) {
    const row = el('div', `ct-row ct-${side}`);
    const ac = side === 'right' ? 'var(--primary)' : 'var(--secondary)';
    const av = el('div', 'ct-av', it.icon ? U.icon(it.icon, 26, 2.2) : esc(initials(it.title)));
    av.style.setProperty('--ac', ac);
    const bub = el('div', 'ct-bub', `<i class="ct-bg"></i><div class="ct-dots"><i></i><i></i><i></i></div><div class="ct-txt">${esc(it.detail || '')}</div>`);
    if (o.avatars !== false) row.append(av);
    row.append(bub);
    const dots = [...bub.querySelectorAll('.ct-dots i')], txt = bub.querySelector('.ct-txt'), dotsBox = bub.querySelector('.ct-dots'), bg = bub.querySelector('.ct-bg');
    const measure = () => {};   // layout is pure CSS: the text keeps its natural size, only the background grows
    const land = tm.lands[i], typing = tm.typingAt(i);
    return {
      row, bub, measure,
      shown: (f) => f >= typing,
      update(f) {
        const on = f >= typing;
        row.style.visibility = on ? 'visible' : 'hidden';
        if (!on) return;
        const pAv = spring(f, typing, 'bouncy');
        av.style.transform = `scale(${pAv.toFixed(4)})`;
        const pop = spring(f, typing, 'snappy');
        const landP = spring(f, land, 'snappy');
        // Bubble pops in as dots, then grows from the dots' size to the message (text fades in as it grows).
        bub.style.opacity = clamp(pop * 1.6).toFixed(3);
        bub.style.transform = `scale(${(0.6 + 0.4 * pop).toFixed(4)})`;
        const k = clamp(landP, 0, 1.08).toFixed(4);
        bg.style.width = `calc(var(--dw) + (100% - var(--dw)) * ${k})`;
        bg.style.height = `calc(var(--dh) + (100% - var(--dh)) * ${k})`;
        txt.style.opacity = clamp((landP - 0.35) / 0.65).toFixed(3);
        dotsBox.style.opacity = (1 - clamp(landP * 3)).toFixed(3);
        dots.forEach((d, j) => {
          const ph = ((((f - typing) - j * 4) % 24) + 24) % 24, hop = ph < 12 ? Math.sin((ph / 12) * Math.PI) : 0;
          d.style.opacity = (0.5 + hop * 0.5).toFixed(3);
          d.style.transform = `translateY(${(-hop * 9).toFixed(2)}px)`;
        });
      },
    };
  }

  /** A column of messages that scrolls up (smoothly) once it is taller than its window. */
  function thread(parent, items, tm, o = {}) {
    const sides = sideOf(items);
    const col = el('div', 'ct-col'); parent.append(col);
    const M = items.map((it, i) => { const m = message(it, sides[i], i, tm, o); col.append(m.row); return m; });
    let bottoms = [];
    let fontsIn = false;
    const measure = () => { M.forEach((m) => m.measure()); bottoms = M.map((m) => m.row.offsetTop + m.row.offsetHeight); };
    /** Widths are measured again once the web font is in, so bubbles fit the real text. Returns true on that frame. */
    const settle = () => { if (fontsIn || document.fonts.status !== 'loaded') return false; fontsIn = true; measure(); return true; };
    const scrollAt = (f, viewH) => {
      let y = 0;
      M.forEach((m, i) => { const need = Math.max(0, bottoms[i] - viewH); if (need > 0) y = lerp(y, need, spring(f, tm.typingAt(i), 'smooth')); });
      return y;
    };
    return { col, M, sides, measure, scrollAt, settle, update: (f) => { settle(); M.forEach((m) => m.update(f)); } };
  }

  // ── Variants ──────────────────────────────────────────────
  const V = {};
  const base = (name, note, tail, max = 6) => ({ name, note, min: 2, max, duration: (n, P, items) => durFrames(items, P, tail) });

  // 1 · Thread: the component as it ships, a centred column that scrolls when it fills.
  V.thread = Object.assign(base('Thread', 'Thread: the ChatThread as it ships. Typing dots hop, the bubble grows from the dots into the message, and the column scrolls up smoothly once it fills.', 2.2), {
    build(stage, data, o) {
      const head = U.head(stage, data), tm = timing(data.items, o.P);
      const win = el('div', 'ct-win ct-centre'); stage.append(win);
      const T = thread(win, data.items, tm); T.measure();
      return (f) => { head(f); T.update(f); T.col.style.transform = `translateY(${(-T.scrollAt(f, win.offsetHeight)).toFixed(1)}px)`; };
    },
  });

  // 2 · Split reveal: each speaker owns one half of the frame; the speaker who is talking lights up, the other dims.
  V.split = Object.assign(base('Split Reveal', 'Split reveal: each person owns a half of the frame, with a large avatar and name. Their messages stack under them; whoever is speaking lights up while the other half dims back.', 2.0), {
    build(stage, data, o) {
      const items = data.items, tm = timing(data.items, o.P), sides = sideOf(items);
      const names = { left: items[0].title, right: (items.find((it, i) => sides[i] === 'right') || {}).title || 'You' };
      const icons = { left: items[0].icon, right: (items.find((it, i) => sides[i] === 'right') || {}).icon };
      const halves = {};
      ['left', 'right'].forEach((s) => {
        const h = el('div', `ct-half ct-h-${s}`);
        const ac = s === 'right' ? 'var(--primary)' : 'var(--secondary)';
        h.innerHTML = `<div class="ct-who"><div class="ct-av ct-av-lg" style="--ac:${ac}">${icons[s] ? U.icon(icons[s], 44, 2.2) : esc(initials(names[s]))}</div><div class="ct-name">${esc(names[s])}</div></div><div class="ct-win ct-hwin"></div>`;
        stage.append(h);
        halves[s] = { h, win: h.querySelector('.ct-hwin'), who: h.querySelector('.ct-who') };
      });
      const M = items.map((it, i) => { const m = message(it, sides[i], i, tm, { avatars: false }); halves[sides[i]].win.append(m.row); return m; });
      M.forEach((m) => m.measure());
      const div = el('div', 'ct-divider'); stage.append(div);
      let fontsIn = false;
      return (f) => {
        if (!fontsIn && document.fonts.status === 'loaded') { fontsIn = true; M.forEach((m) => m.measure()); }
        M.forEach((m) => m.update(f));
        let speaker = sides[0];
        M.forEach((m, i) => { if (f >= tm.typingAt(i)) speaker = sides[i]; });
        ['left', 'right'].forEach((s, k) => {
          const H = halves[s], inP = spring(f, 4 + k * 6, 'smooth');
          const act = spring(f, 0, 'smooth') * (s === speaker ? 1 : 0);
          H.h.style.opacity = (inP * (s === speaker ? 1 : 0.42)).toFixed(3);
          H.h.style.filter = s === speaker ? 'none' : 'blur(1.5px)';
          H.h.style.transform = `translateX(${((1 - inP) * (s === 'left' ? -60 : 60)).toFixed(1)}px)`;
          H.who.style.transform = `scale(${(1 + 0.04 * act).toFixed(4)})`;
          const rowsH = [...H.win.children].filter((r) => r.style.visibility === 'visible').reduce((a, r) => a + r.offsetHeight + 22, 0);
          H.win.firstElementChild && (H.win.style.transform = `translateY(${(-Math.max(0, rowsH - H.win.offsetHeight)).toFixed(1)}px)`);
        });
        div.style.transform = `scaleY(${spring(f, 2, 'smooth').toFixed(4)})`;
      };
    },
  });

  // 3 · Phone: the thread inside a phone that turns gently toward the viewer while the chat scrolls.
  V.phone = Object.assign(base('Phone · Turn', 'Phone · turn: the thread runs inside a phone screen with a contact bar. The phone rises in turned away and slowly swings to face the viewer while messages arrive.', 2.2), {
    build(stage, data, o) {
      const items = data.items, tm = timing(data.items, o.P), sides = sideOf(items);
      const other = (items.find((it, i) => sides[i] === 'left') || items[0]);
      const ph = el('div', 'ct-phone');
      ph.innerHTML = `<div class="ct-screen"><div class="ct-bar"><div class="ct-av ct-av-sm" style="--ac:var(--secondary)">${other.icon ? U.icon(other.icon, 18, 2.2) : esc(initials(other.title))}</div><div><b>${esc(other.title)}</b><span>online</span></div></div><div class="ct-win ct-pwin"></div></div><i class="ct-notch"></i>`;
      const persp = el('div', 'ct-persp'); persp.append(ph); stage.append(persp);
      const win = ph.querySelector('.ct-pwin');
      const T = thread(win, items, tm); T.measure();
      const D = durFrames(items, o.P, 2.2);
      return (f) => {
        T.update(f);
        T.col.style.transform = `translateY(${(-T.scrollAt(f, win.offsetHeight)).toFixed(1)}px)`;
        const inP = spring(f, 0, 'smooth'), turn = ease(f, 0, D - 20);
        ph.style.opacity = clamp(inP * 1.5).toFixed(3);
        ph.style.transform = `translateY(${((1 - inP) * 120).toFixed(1)}px) rotateY(${lerp(-24, -4, turn).toFixed(2)}deg) rotateX(${lerp(8, 2, turn).toFixed(2)}deg)`;
      };
    },
  });

  // 4 · Follow camera: a close-up that tracks the newest bubble, then pulls back to show the whole conversation.
  V.follow = Object.assign(base('Follow Cam', 'Follow cam: the camera stays close on the newest bubble and glides to each new one as it arrives; at the end it pulls back to show the whole conversation.', 2.6, 5), {
    build(stage, data, o) {
      const items = data.items, n = items.length, tm = timing(data.items, o.P);
      const world = el('div', 'ct-world'); stage.append(world);
      const win = el('div', 'ct-win ct-full'); world.append(win);
      win.style.overflow = 'visible'; win.style.maskImage = win.style.webkitMaskImage = 'none';   // the final pull-back fits the whole thread
      const T = thread(win, items, tm); T.measure();
      const centresOf = () => T.M.map((m) => ({ x: win.offsetLeft + m.bub.offsetLeft + m.bub.offsetWidth / 2, y: win.offsetTop + m.row.offsetTop + m.row.offsetHeight / 2 }));
      let centres = centresOf();
      const ZOOM = 1.75, pull = tm.end + 26;
      return (f) => {
        if (T.settle()) centres = centresOf();
        T.update(f);
        let cx = centres[0].x, cy = centres[0].y;
        T.M.forEach((m, i) => { const k = spring(f, tm.typingAt(i) - 4, 'smooth'); cx = lerp(cx, centres[i].x, k); cy = lerp(cy, centres[i].y, k); });
        const back = ease(f, pull, 40);
        // the final pull-back fits the whole conversation, shrinking only when it is taller than the frame
        const y0 = win.offsetTop, y1 = win.offsetTop + T.col.offsetHeight, sEnd = Math.min(1, 1000 / Math.max(1, y1 - y0 + 80));
        const txEnd = sEnd < 1 ? 960 - 960 * sEnd : 0, tyEnd = sEnd < 1 ? 540 - ((y0 + y1) / 2) * sEnd : 0;
        const s = lerp(ZOOM, sEnd, back);
        const tx = lerp(960 - cx * s, txEnd, back), ty = lerp(540 - cy * s, tyEnd, back);
        world.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
      };
    },
  });

  // 5 · Volley: the camera pans toward whoever is speaking, like watching a rally.
  V.volley = Object.assign(base('Volley Pan', 'Volley pan: the camera swings gently toward whoever is talking, left then right, with a little turn and parallax, like watching a rally.', 2.0), {
    build(stage, data, o) {
      const head = U.head(stage, data), items = data.items, tm = timing(data.items, o.P);
      const persp = el('div', 'ct-persp'); stage.append(persp);
      const world = el('div', 'ct-vworld'); persp.append(world);
      const win = el('div', 'ct-win ct-wide'); world.append(win);
      const T = thread(win, items, tm); T.measure();
      return (f) => {
        head(f); T.update(f);
        T.col.style.transform = `translateY(${(-T.scrollAt(f, win.offsetHeight)).toFixed(1)}px)`;
        let x = 0;
        T.M.forEach((m, i) => { const k = spring(f, tm.typingAt(i), 'smooth'); x = lerp(x, T.sides[i] === 'right' ? -1 : 1, k); });
        const settle = ease(f, tm.end + 20, 30);
        x *= 1 - settle;
        world.style.transform = `translateX(${(x * 150).toFixed(1)}px) rotateY(${(x * 5).toFixed(2)}deg)`;
      };
    },
  });

  // 6 · Spotlight answer: the conversation builds, then the last message lifts out as the takeaway; the rest falls back.
  V.spotlight = Object.assign(base('Spotlight Answer', 'Spotlight answer: the conversation builds as normal, then the last message lifts out of the thread, enlarges in the centre and holds as the takeaway while the rest falls back into soft focus.', 3.2, 5), {
    build(stage, data, o) {
      const head = U.head(stage, data), items = data.items, n = items.length, tm = timing(data.items, o.P);
      const win = el('div', 'ct-win ct-centre'); stage.append(win);
      win.style.overflow = 'visible';
      win.style.clipPath = 'inset(0 -2000px -2000px -2000px)'; win.style.maskImage = win.style.webkitMaskImage = 'none';   // clip only the top edge: scrolled messages never ride under the heading
      const T = thread(win, items, tm); T.measure();
      const last = T.M[n - 1], at = tm.end + 22;
      return (f) => {
        head(f); T.update(f);
        T.col.style.transform = `translateY(${(-T.scrollAt(f, win.offsetHeight)).toFixed(1)}px)`;
        const k = spring(f, at, 'smooth');
        T.M.forEach((m, i) => { if (i === n - 1) return; m.row.style.opacity = (1 - 0.65 * k).toFixed(3); m.row.style.filter = k > 0.01 ? `blur(${(4 * k).toFixed(2)}px)` : 'none'; });
        const r = last.row;
        const cy = win.offsetTop + r.offsetTop + r.offsetHeight / 2 - T.scrollAt(f, win.offsetHeight);
        const cx = win.offsetLeft + r.offsetLeft + r.offsetWidth / 2;
        r.style.transform = `translate(${((960 - cx) * k).toFixed(1)}px,${((560 - cy) * k).toFixed(1)}px) scale(${(1 + 0.45 * k).toFixed(4)})`;
        last.bub.querySelector('.ct-bg').style.boxShadow = `0 ${(10 + 30 * k).toFixed(0)}px ${(30 + 50 * k).toFixed(0)}px color-mix(in srgb, var(--primary) ${(10 + 25 * k).toFixed(0)}%, transparent)`;
      };
    },
  });

  const META = {
    thread: ['A conversation between two people or a person and an assistant, shown as it ships.', 'Customer support: the problem, the agent checks, the fix.', 'More than 6 messages, or long paragraphs (keep each to 1 to 3 lines).', 'Read each message as it appears; the typing dots give you a beat between them.'],
    split: ['Two sides of a conversation where each side matters equally.', 'Interview, negotiation, or before/after: question on the left, answer on the right.', 'Group chats with more than two people.', 'Alternate the voices; each side builds in its own column.'],
    phone: ['A chat that should feel like it is happening on a real phone.', 'A user messaging an app or a friend on mobile.', 'Long messages (the phone screen is narrow: keep messages short).', 'Introduce the phone, then read the messages.'],
    follow: ['A short exchange where the camera follows each new message closely, then shows the whole chat.', 'A three-step support fix told up close.', 'More than 5 messages, or long ones: the final pull-back must fit all of them without scrolling.', 'One message per sentence; the pull-back at the end is the recap.'],
    volley: ['A quick back-and-forth, with the camera panning between the two speakers.', 'Debate or banter: short lines bouncing between two people.', 'Long messages; the pan needs short, punchy lines.', 'Keep a brisk rhythm; each line answers the last.'],
    spotlight: ['A conversation that builds to one key answer, which is lifted forward at the end.', 'The question, the context, then the answer the viewer must remember.', 'Chats where every message is equally important; more than 5 messages.', 'Put the key answer last; pause on it when it is spotlighted.'],
  };
  Object.entries(META).forEach(([id, [use, example, avoid, narration]]) => Object.assign(V[id], { use, example, avoid, narration }));
  const msg = 'This is a deliberately long message that tests how the bubble wraps at the limit of one hundred and twenty chars.';
  const TESTS = {
    max: { kicker: 'K'.repeat(24), heading: 'Heading at its forty-eight character limit ok ok', items: [...Array(6)].map((_, i) => ({ title: i % 2 ? 'Alexandra-Monty' : 'Christopher Lee', detail: msg.slice(0, 120), icon: i % 2 ? 'bulb' : '' })) },
    wide: { kicker: 'Test', heading: 'Unbroken words and markup', items: [
      { title: 'WWWWWWWWWWWWWWWW', detail: 'https://example.com/a/very/long/link/without/any/spaces/at/all/that/keeps/going/and/going/and/going/forever/ok' },
      { title: 'Helper', detail: 'Use <b>bold</b> & "quotes" — they must show as text.', icon: 'bulb' },
    ] },
    min: { kicker: '', heading: '', items: [{ title: 'A', detail: 'Hi', icon: '' }, { title: 'B', detail: 'Yo', icon: 'bulb' }] },
  };

  const SET = {
    title: 'Chat Thread', item: 'Message', newItem: { title: 'You', detail: 'A new message', icon: '' }, ph: ['Sender name (first name = left side)', 'Message text'],
    storageKey: 'chat-thread-motion-data-v1',
    timed: true,
    purpose: 'Show a conversation (people, support, an AI assistant) so the explainer can walk through what was asked and answered.',
    narration: 'One item per message, in order. The first sender name sits on the left, every other name on the right. Keep each message to 1 to 3 lines. Timing adapts: longer messages type longer and stay up long enough to read; set the secs field on a message to match a voiceover line.',
    limits: { title: 16, detail: 120, kicker: 24, heading: 48 },
    tests: TESTS,
    variants: [
      { id: 'thread', file: 'v1-thread.html', name: 'Thread' },
      { id: 'split', file: 'v2-split-reveal.html', name: 'Split Reveal' },
      { id: 'phone', file: 'v3-phone-turn.html', name: 'Phone · Turn' },
      { id: 'follow', file: 'v4-follow-cam.html', name: 'Follow Cam' },
      { id: 'volley', file: 'v5-volley-pan.html', name: 'Volley Pan' },
      { id: 'spotlight', file: 'v6-spotlight-answer.html', name: 'Spotlight Answer' },
    ],
    defaults: {
      pace: 'normal', motion: 'default', order: 'forward',
      kicker: 'Support chat', heading: 'Sorted in under a minute',
      items: [
        { title: 'Ava', detail: 'Hi! My order says delivered, but nothing arrived.', icon: '' },
        { title: 'Helper', detail: 'Sorry about that. Let me check the tracking for you.', icon: 'bulb' },
        { title: 'Ava', detail: 'Thanks, it was order #4821.', icon: '' },
        { title: 'Helper', detail: 'Found it: a new parcel ships today, free of charge.', icon: 'bulb' },
      ],
    },
  };
  window.ChatThreadFX = { variants: V, set: SET, mount: (id) => SM.mount(Object.assign({ id, set: SET }, V[id])) };
})();
