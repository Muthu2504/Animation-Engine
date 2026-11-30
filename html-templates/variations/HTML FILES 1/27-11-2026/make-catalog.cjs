// Builds TEMPLATES.json: one machine-readable entry per template set, for an LLM choosing and filling templates.
// Run: node make-catalog.cjs   (re-run whenever a set's limits, variants or guidance change)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = __dirname;
const stubWin = () => ({ REMOTION_SPRINGS: {}, StepsMotion: { U: {}, mount() {} }, StepsFX: { kit: { beat: () => 1 } }, Explain: { sequential() {}, afterFill() {}, attach() {} } });
const load = (file, globals) => { const ctx = { window: stubWin(), localStorage: { getItem: () => null }, location: { search: '' } }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx); return globals.map((g) => ctx.window[g]); };

const CONTROLS = {
  explain: 'The narration for this item (≤ 140 chars). Shown in an explanation panel while the item is explained: number + label, the text building word by word, and a timer line.',
  focus: 'true → highlight this item while it is explained; the other items dim and blur.',
  defaults: 'The default data already uses these controls (an explanation on every item; focus, notes, zoom and holds where a narrator would dwell). Replace or remove them freely.',
  note: 'Annotation (≤ 60 chars) drawn with an arrow to the item. Text ("Biggest drop here"), a number ("+24%", "$1.4M", "x3" → shown big) or an image ("img:<url>", shown 300×170).',
  zoom: 'true → the camera moves in on this item while it is explained, then back out.',
  hold: 'Seconds (0–15) of extra time on this item while the narrator explains it.',
  cue: 'Seconds from the start of the scene when this item\'s explanation begins (sync to the voice-over). Overrides the pace rhythm.',
};
const entry = (FX, extra) => {
  const S = FX.set;
  return Object.assign({
    title: S.title, purpose: S.purpose, narration: S.narration,
    fields: { title: { meaning: S.ph[0], maxChars: S.limits.title }, detail: { meaning: S.ph[1], maxChars: S.limits.detail ?? null }, kicker: { maxChars: S.limits.kicker }, heading: { maxChars: S.limits.heading } },
    explainControls: S.explain ? CONTROLS : null,
    tests: Object.keys(S.tests || {}).map((t) => `?test=${t}`),
    variants: S.variants.map((v) => { const d = FX.variants[v.id]; return { id: v.id, file: v.file, name: v.name, items: { min: d.min, max: d.max }, use: d.use, example: d.example, avoid: d.avoid, narration: d.narration }; }),
  }, extra);
};
const [PB] = load('progress-kit/pg-fx.js', ['ProgressBarFX']);
const SEQ = { barFocus: 1, segTrack: 1, circPan: 1, steps: 1, stepsTrack: 1 };
const pb = entry(PB, { id: 'progress-bar', folder: '27-11-2026/progress-bar-motion', component: 'src/components/ui/ProgressBar.tsx' });
pb.variants.forEach((v) => { v.timing = SEQ[v.id] ? 'sequential: items enter one per beat; hold/cue shape each beat' : 'after-fill: everything fills together, then items with focus/note/zoom are explained in turn'; });

const catalog = {
  about: 'Explainer-video template catalog. Pick a set by purpose, a variant by "use"/"avoid", fill items within the limits, and add explain controls to items the narration dwells on. Every variant renders at 1920×1080, 30 fps.',
  generated: new Date().toISOString().slice(0, 10),
  sets: [pb],
};
fs.writeFileSync(path.join(ROOT, 'TEMPLATES.json'), JSON.stringify(catalog, null, 2) + '\n');
console.log('TEMPLATES.json:', catalog.sets.map((s) => `${s.id} (${s.variants.length} variants)`).join(', '));
