// Generates the stats-explainer variant pages + gallery index from sx-fx.js.   usage: node make-pages.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = __dirname, ROOT = path.join(DIR, '..');
const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">';
const VER = Date.now().toString(36), esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const ctx = { window: { StepsMotion: { U: {}, mount() {} }, StepsFX: { kit: {} }, Explain: {} }, localStorage: { getItem() { return null; } } };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(DIR, 'sx-fx.js'), 'utf8'), ctx);
const FX = ctx.window.StatsExplainFX, vars = FX.set.variants, title = 'Stats explainer';
for (const v of vars) fs.writeFileSync(path.join(DIR, v.file), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · ${esc(v.name)}</title>
${FONTS}
<link rel="stylesheet" href="../process-steps-motion/themes.css?v=${VER}"><link rel="stylesheet" href="../process-steps-motion/steps-core.css?v=${VER}"><link rel="stylesheet" href="../27-11-2026/explain.css?v=${VER}"><link rel="stylesheet" href="sx-fx.css?v=${VER}"></head>
<body><script src="../process-steps-motion/themes.js?v=${VER}"></script><script src="../process-steps-motion/steps-core.js?v=${VER}"></script><script src="../process-steps-motion/steps-fx.js?v=${VER}"></script><script src="../27-11-2026/explain.js?v=${VER}"></script><script src="sx-fx.js?v=${VER}"></script>
<script>StatsExplainFX.mount('${v.id}');</script></body></html>
`);
const ROLE = { oneStat: 'Every use case in one', countLand: 'Hook · Proof', digitRoll: 'Totals · Counts', typeReveal: 'Hook · Question', maskWipe: 'Exact figure', scaleSettle: 'Dramatic hook', tickerPulse: 'Frequency', fromTo: 'Change over time', sequence: 'Recap', compare: 'Comparison', ratio: 'Part of a whole', target: 'Progress to a goal', range: 'Range · Estimate', threshold: 'Zones · Reading',
  support: 'Big number + supporting numbers', breakdown: 'Total + parts', trend: 'Latest value + trend', facts: 'Number + supporting points', sentence: 'Number inside a sentence',
  donut: 'Share of a whole', gauge: 'Score on a scale', ranking: 'Ranking', sizeCompare: 'Size in familiar terms', waterfall: 'How a total is built', rating: 'Rating', live: 'Live running count' };
const tpl = fs.readFileSync(path.join(ROOT, '27-11-2026/code-terminal-motion/index.html'), 'utf8').split('../../process-steps-motion/').join('../process-steps-motion/');
const cards = vars.map((v, i) => { const V = FX.variants[v.id], note = V.note.replace(/^[^:]+:\s*/, ''), tests = Object.keys(FX.tests[v.id] || {});
  return `<a class="card" href="${v.file}"><div class="frame"><iframe data-src="${v.file}" title="${esc(v.name)} preview" loading="lazy"></iframe></div><div class="meta"><span class="src new">${esc(ROLE[v.id] || '')}</span><h2>${v.file.slice(1, 3)} · ${esc(v.name)}</h2><p>${esc(note.charAt(0).toUpperCase() + note.slice(1))}</p><p><b>Use when:</b> ${esc(V.use)}</p><div class="tags">${tests.map((t) => `<span>${esc(t)}</span>`).join('')}</div></div></a>`; }).join('\n');
const html = tpl.replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
  .replace(/<div class="eyebrow">[\s\S]*?<\/div>/, `<div class="eyebrow">Template · ${title}</div>`)
  .replace(/<h1>[\s\S]*?<\/h1>/, `<h1>${title} · ${vars.length} variations, 4 themes</h1>`)
  .replace(/<p class="lead">[\s\S]*?<\/p>/, `<p class="lead">One number and what it means, timed to the narration: enter → build → land and hold → exit. <b>00 One Stat</b> covers every use case in one variant: the value’s shape and the slots you fill (goal, zones, ≈ size, trend, more numbers) decide what appears; its “Try a use case” list runs every role and domain. Variants 01–13 each play one role (hook, proof, change, share, target, range, reading); 14–18 add the supporting elements a narration needs around the big number (small numbers, parts, a trend, points, the sentence itself); 19–25 cover shares, scores, rankings, familiar sizes, waterfalls, ratings and live counts. Every big number takes an optional trend chart. Each ships with a real-world default; open one and use “Try a use case” for other domains and stress tests. Tone, number colour, “good when” and exit are in the editor. Brief: <a href="../stats-motion/STATS-USE-CASES.md">STATS-USE-CASES.md</a>.</p>`)
  .replace(/<div class="grid">[\s\S]*?\n    <\/div>/, `<div class="grid">${cards}\n    </div>`);
fs.writeFileSync(path.join(DIR, 'index.html'), html);
console.log('pages', vars.length);
