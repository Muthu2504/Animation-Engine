/** Exercise every chart variant at several seek positions without a browser. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.style = {}; this.attrs = {}; this.textContent = ''; }
  append(...nodes) { nodes.forEach((n) => { n.parentNode = this; this.children.push(n); }); }
  appendChild(node) { this.append(node); return node; }
  setAttribute(key, value) { this.attrs[key] = String(value); }
  getAttribute(key) { return this.attrs[key]; }
}
const element = (tag) => new Element(tag);
const clamp = (v) => Math.max(0, Math.min(1, v));
const win = (t, start, length) => clamp((t - start) / length);
const kit = {
  svgEl(tag, attrs = {}, parent) { const e = element(tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); parent?.append(e); return e; },
  svg(stage) { const e = element('svg'); stage.append(e); return e; },
  el(tag) { return element(tag); }, esc: (s) => String(s), clamp, win,
  inOut: (v) => v * v * (3 - 2 * v), expoOut: (v) => 1 - (1 - v) ** 3,
  backOut: (v) => v + Math.sin(Math.PI * v) * .1,
  lerp: (a, b, k) => a + (b - a) * k, secs: (s) => Math.round(s * 30),
  smooth: (points) => points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' '),
  parse(s) { const m = /(-?\d+(?:\.\d+)?)/.exec(String(s)); return { v: m ? Number(m[1]) : 0, pre: '', suf: '', dec: 0 }; },
  fmt(_p, v) { return String(Math.round(v)); },
  data(items) { const d = items.map((it, i) => ({ label: it.title, v: Number.parseFloat(it.detail) || 0, i })); const max = Math.max(1, ...d.map((x) => x.v)); return { d, max, hi: d.findIndex((x) => x.v === max) }; },
  grid() {}, U: { head() { return () => {}; } }, mount: (variants, set) => (id) => ({ variant: variants[id], set }),
};
const context = { window: { ChartKit: kit }, document: { createTextNode: (s) => ({ textContent: s }) }, Math, Object, String, Number, Array };
vm.createContext(context);
const root = path.resolve(__dirname, '../html-templates/variations/HTML FILES 1/charts');
vm.runInContext(fs.readFileSync(path.join(root, 'chart-additions.js'), 'utf8'), context);
let checked = 0;
for (const name of ['Area', 'Pie', 'Stacked', 'Grouped', 'Gauge']) {
  const { variants, set } = context.window[`${name}FX`];
  for (const v of set.variants) {
    const scene = variants[v.id], stage = element('stage');
    if (!(scene.min <= set.defaults.items.length && set.defaults.items.length <= scene.max)) throw Error(`${name}/${v.id}: defaults exceed limits`);
    const update = scene.build(stage, set.defaults, { P: { stagger: 1, hold: 1 } });
    for (const frame of [0, 15, 45, 90, 150]) update(frame);
    if (!stage.children.length) throw Error(`${name}/${v.id}: empty scene`);
    const html = fs.readFileSync(path.join(root, name.toLowerCase(), v.file), 'utf8');
    if (!html.includes(`FX.mount('${v.id}')`) || !html.includes('../chart-additions.js')) throw Error(`${name}/${v.id}: page wiring`);
    checked++;
  }
}
if (checked !== 30) throw Error(`Expected 30 variants, checked ${checked}`);
console.log(`Checked ${checked} chart variants at five frames each.`);
