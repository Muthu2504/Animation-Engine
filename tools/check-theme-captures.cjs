// Finds every source file that READS a colour/shadow token while it is being imported
// (i.e. module-level captures that would stay frozen on the first theme).
// Works on a scratch copy of src/ in the OS temp folder — the project is not modified.
//
//   npm run theme:check        → must print "CAPTURES 0"
//
// Optional: node tools/check-theme-captures.cjs [projectRoot] [workDir]
const fs = require('fs');
const os = require('os');
const path = require('path');

const project = path.resolve(process.argv[2] || process.cwd());
const work = path.resolve(process.argv[3] || path.join(os.tmpdir(), 'theme-capture-check'));
const esbuild = require(path.join(project, 'node_modules', 'esbuild'));

fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true });
fs.cpSync(path.join(project, 'src'), path.join(work, 'src'), { recursive: true });

// 1. Wrap the live theme objects in tracing proxies (scratch copy only).
const themeFile = path.join(work, 'src', 'theme', 'theme.ts');
let t = fs.readFileSync(themeFile, 'utf8');
t = t.replace(
  'export const colors: ColorTokens = { ...themes[DEFAULT_THEME].colors };',
  "const __colors: ColorTokens = { ...themes[DEFAULT_THEME].colors };\nexport const colors: ColorTokens = new Proxy(__colors, { get(o, k, r) { (globalThis as any).__trace?.('colors.' + String(k)); return Reflect.get(o, k, r); } });",
);
t = t.replace(
  'export const shadows: ShadowTokens = { ...themes[DEFAULT_THEME].shadows };',
  "const __shadows: ShadowTokens = { ...themes[DEFAULT_THEME].shadows };\nexport const shadows: ShadowTokens = new Proxy(__shadows, { get(o, k, r) { (globalThis as any).__trace?.('shadows.' + String(k)); return Reflect.get(o, k, r); } });",
);
t = t.replace(
  'export const style: LiveStyle = liveStyleOf(themes[DEFAULT_THEME].style);',
  "const __style: LiveStyle = liveStyleOf(themes[DEFAULT_THEME].style);\nexport const style: LiveStyle = new Proxy(__style, { get(o, k, r) { (globalThis as any).__trace?.('style.' + String(k)); return Reflect.get(o, k, r); } });",
);
t = t.replace(
  'export const fonts: ThemeStyle[\'fonts\'] = { ...themes[DEFAULT_THEME].style.fonts };',
  "const __fonts: ThemeStyle['fonts'] = { ...themes[DEFAULT_THEME].style.fonts };\nexport const fonts: ThemeStyle['fonts'] = new Proxy(__fonts, { get(o, k, r) { (globalThis as any).__trace?.('fonts.' + String(k)); return Reflect.get(o, k, r); } });",
);
t = t.replace('Object.assign(style, liveStyleOf(themes[next].style));', 'Object.assign(__style, liveStyleOf(themes[next].style));');
t = t.replace('Object.assign(fonts, themes[next].style.fonts);', 'Object.assign(__fonts, themes[next].style.fonts);');
t = t.replace('Object.assign(colors, themes[next].colors);', 'Object.assign(__colors, themes[next].colors);');
t = t.replace('Object.assign(shadows, themes[next].shadows);', 'Object.assign(__shadows, themes[next].shadows);');
fs.writeFileSync(themeFile, t);

// 2. An entry that imports every module while tracing is on.
const files = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name);
    if (f.isDirectory()) walk(full);
    else if (/\.tsx?$/.test(f.name) && !f.name.endsWith('.d.ts')) {
      const rel = path.relative(path.join(work, 'src'), full).replace(/\\/g, '/');
      if (rel === 'index.ts' || rel === 'Root.tsx') continue;
      files.push(full.replace(/\\/g, '/'));
    }
  }
})(path.join(work, 'src'));

const pre = String.raw`(globalThis as any).__TRACING__ = true;
(globalThis as any).__hits = {} as Record<string, number>;
(globalThis as any).__trace = (what: string) => {
  if (!(globalThis as any).__TRACING__) return;
  const line = (new Error().stack || '').split('\n').slice(2).find((l) => !l.replace(/\\/g, '/').includes('theme/theme.ts') && !l.includes('node:internal')) || '?';
  const m = line.match(/src[\\/]([^)\s]+:\d+)/);
  const key = (m ? m[1].replace(/\\/g, '/') : line.trim()) + '   <-   ' + what;
  (globalThis as any).__hits[key] = ((globalThis as any).__hits[key] || 0) + 1;
};
export {};
`;
const post = String.raw`(globalThis as any).__TRACING__ = false;
const hits = (globalThis as any).__hits as Record<string, number>;
console.log(Object.keys(hits).sort().join('\n'));
console.log('CAPTURES ' + Object.keys(hits).length);
export {};
`;
fs.writeFileSync(path.join(work, 'pre.ts'), pre);
fs.writeFileSync(path.join(work, 'post.ts'), post);
fs.writeFileSync(
  path.join(work, 'entry.ts'),
  `import './pre';\n` + files.map((f) => `import '${f}';`).join('\n') + `\nimport './post';\n`,
);

esbuild
  .build({
    entryPoints: [path.join(work, 'entry.ts')],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: path.join(work, 'out.cjs'),
    sourcemap: true,
    nodePaths: [path.join(project, 'node_modules')],
    jsx: 'automatic',
    logLevel: 'error',
  })
  .then(() => {
    console.log('checked', files.length, 'modules for load-time colour reads…');
    process.setSourceMapsEnabled(true); // so stack traces show the original file:line
    require(path.join(work, 'out.cjs'));
    fs.rmSync(work, { recursive: true, force: true }); // leave nothing behind
  });
