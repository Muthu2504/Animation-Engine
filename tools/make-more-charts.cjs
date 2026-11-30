/** Generate the static gallery pages for the five additional chart templates. */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../html-templates/variations/HTML FILES 1/charts');
const charts = [
  { dir: 'area', title: 'Area chart', desc: 'A filled trend over time. Each item is a time label and one value.', variants: [
    ['draw', 'Draw Sweep', 'v1-draw-sweep.html', 'The filled trend draws from left to right.'],
    ['wave', 'Point Wave', 'v2-point-wave.html', 'Each point springs up, pulling the area behind it.'],
    ['spotlight', 'Trend Spotlight', 'v3-trend-spotlight.html', 'The area settles, then a light band scans the timeline.'],
  ] },
  { dir: 'pie', title: 'Pie chart', desc: 'Shares of one whole. Each item is a slice label and one value.', variants: [
    ['sweep', 'Slice Sweep', 'v1-slice-sweep.html', 'Slices sweep into a full circle.'],
    ['petals', 'Petal Pop', 'v2-petal-pop.html', 'Slices pop outward as they appear.'],
    ['spotlight', 'Slice Spotlight', 'v3-slice-spotlight.html', 'Each slice takes a turn in focus.'],
  ] },
  { dir: 'stacked', title: 'Stacked bar', desc: 'Parts of a total across categories. Each item is a category and 2–3 named values separated with |, such as Solar: 22 | Wind: 18.', variants: [
    ['build', 'Segment Build', 'v1-segment-build.html', 'Each stack grows segment by segment.'],
    ['waterfall', 'Stack Cascade', 'v2-stack-cascade.html', 'Completed stacks rise across the categories.'],
    ['scan', 'Stack Scan', 'v3-stack-scan.html', 'A scan line releases each stack.'],
  ] },
  { dir: 'grouped', title: 'Grouped bar', desc: 'Side by side series across categories. Each item is a category and 2–3 named values separated with |, such as 2023: 35 | 2024: 26.', variants: [
    ['pair', 'Pair Rise', 'v1-pair-rise.html', 'Side by side bars rise together.'],
    ['relay', 'Series Relay', 'v2-series-relay.html', 'Each series arrives in sequence across the groups.'],
    ['focus', 'Series Focus', 'v3-series-focus.html', 'Series take turns in focus for comparison.'],
  ] },
  { dir: 'gauge', title: 'Gauge', desc: 'One score in a semicircle meter. The single item has a label and value, optionally followed by | target.', variants: [
    ['sweep', 'Arc Sweep', 'v1-arc-sweep.html', 'The arc fills to the score while the number counts.'],
    ['needle', 'Needle Spring', 'v2-needle-spring.html', 'A springing needle lands on the value.'],
    ['target', 'Target Pulse', 'v3-target-pulse.html', 'The meter fills, then its target marker pulses.'],
  ] },
];
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const themeBar = `<script src="../../process-steps-motion/themes.js"></script>
<script>(function(){
  var themes=window.TIMELINE_THEMES||[], key='timeline-motion-theme-v1';
  var q=new URLSearchParams(location.search).get('theme'),saved=null;
  try{saved=localStorage.getItem(key)}catch(e){}
  var cur=themes.find(function(t){return t.id===(q||saved||window.TIMELINE_DEFAULT_THEME)})||themes[0];
  var bar=document.getElementById('themes'),frames=[].slice.call(document.querySelectorAll('.frame iframe'));
  bar.innerHTML=themes.map(function(t){return '<button data-id="'+t.id+'"><i style="background:linear-gradient(135deg,'+t.swatch[1]+' 50%,'+t.swatch[0]+' 50%)"></i>'+t.label+'</button>'}).join('');
  function apply(){document.documentElement.dataset.theme=cur.id;frames.forEach(function(f){f.src=f.dataset.src+'?embed&theme='+cur.id});
    [].forEach.call(bar.querySelectorAll('button'),function(b){b.classList.toggle('on',b.dataset.id===cur.id)});
    try{localStorage.setItem(key,cur.id)}catch(e){}
  }
  bar.onclick=function(e){var b=e.target.closest('button');if(!b)return;cur=themes.find(function(t){return t.id===b.dataset.id})||cur;apply()};apply();
})();</script>`;
const style = `<style>
body{overflow:auto}.wrap{max-width:1280px;margin:0 auto;padding:48px 24px 64px}.eyebrow{font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--secondary)}
h1{margin:8px 0;font-size:40px;letter-spacing:-.02em}.lead{margin:0 0 24px;color:var(--text-muted);max-width:760px;line-height:1.6}
.themes-bar{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 28px}.themes-bar button{display:inline-flex;align-items:center;gap:9px;padding:7px 16px 7px 8px;border-radius:999px;font-size:14px;cursor:pointer;color:var(--text-muted);background:var(--surface);border:1px solid var(--border)}
.themes-bar button i{width:22px;height:22px;border-radius:50%;border:1px solid var(--border);display:inline-block}.themes-bar button.on{color:var(--text);border-color:var(--primary);box-shadow:0 0 0 1px var(--primary)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:24px}.card{background:var(--surface);border:1px solid var(--border);border-radius:16px;overflow:hidden;text-decoration:none;color:inherit;display:flex;flex-direction:column;transition:border-color .2s,transform .2s}.card:hover{border-color:var(--primary);transform:translateY(-2px)}
.frame{position:relative;aspect-ratio:16/9;background:var(--bg)}.frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none}.meta{padding:18px 20px 22px;display:grid;gap:8px}.meta h2{margin:0;font-size:20px}.meta p{margin:0;font-size:14px;line-height:1.55;color:var(--text-muted)}
</style>`;
for (const chart of charts) {
  const signature = { area: ['ripple', 'Peak Ripple', 'A wave spreads from the highest point and resolves into the trend.'], pie: ['orbit', 'Slice Assembly', 'Slices travel inward and assemble into one whole.'], stacked: ['converge', 'Layer Convergence', 'Layered columns converge towards their final positions.'], grouped: ['converge', 'Comparison Convergence', 'Groups move in from the sides and settle into comparison.'], gauge: ['calibrate', 'Precision Calibration', 'The meter tests the scale before settling on the reading.'] }[chart.dir];
  chart.variants.push(
    ['dolly', 'Cinematic Arrival', 'v4-cinematic-arrival.html', 'A controlled camera move reveals the chart with a soft light sweep.'],
    ['inspect', 'Detail Journey', 'v5-detail-journey.html', 'A measured push into the data settles back to the full chart.'],
    [signature[0], signature[1], 'v6-signature.html', signature[2]],
  );
  const folder = path.join(root, chart.dir);
  fs.mkdirSync(folder, { recursive: true });
  for (const [id, name, file] of chart.variants) {
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Charts · ${esc(chart.title)} · ${esc(name)}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../process-steps-motion/themes.css"><link rel="stylesheet" href="../../process-steps-motion/steps-core.css"><link rel="stylesheet" href="../charts.css"></head>
<body><script src="../../process-steps-motion/themes.js"></script><script src="../../process-steps-motion/steps-core.js"></script><script src="../../process-steps-motion/steps-fx.js"></script><script src="../chart-kit.js"></script><script src="../chart-additions.js"></script><script>${chart.dir[0].toUpperCase()+chart.dir.slice(1)}FX.mount('${id}');</script></body></html>`;
    fs.writeFileSync(path.join(folder, file), html);
  }
  const cards = chart.variants.map(([, name, file, desc], i) => `<a class="card" href="${file}"><div class="frame"><iframe data-src="${file}" title="${esc(name)} preview" loading="lazy"></iframe></div><div class="meta"><h2>${String(i+1).padStart(2,'0')} · ${esc(name)}</h2><p>${esc(desc)}</p></div></a>`).join('\n');
  const index = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(chart.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="../../process-steps-motion/themes.css"><link rel="stylesheet" href="../../process-steps-motion/steps-core.css">${style}</head>
<body><div class="wrap"><div class="eyebrow">Template · ${esc(chart.title)}</div><h1>${esc(chart.title)}: ${chart.variants.length} motions, 4 themes</h1><p class="lead">${esc(chart.desc)} Pick a theme below to restyle every preview.</p><nav class="themes-bar" id="themes" aria-label="Theme"></nav><div class="grid">${cards}</div></div>${themeBar}</body></html>`;
  fs.writeFileSync(path.join(folder, 'index.html'), index);
}
