// Checks every ACTIVE theme's palette against the contrast rules in src/theme/contrast.ts.
//
//   npm run theme:contrast        → prints a pass/fail table per theme; exits 1 if any rule fails.
const path = require('path');
const vm = require('vm');
const project = path.resolve(process.argv[2] || process.cwd());
const esbuild = require(path.join(project, 'node_modules', 'esbuild'));

const entry = `
  import { themes, themeNames } from './src/theme/themes';
  import { auditColors } from './src/theme/contrast';
  export const run = () => themeNames.map((name) => ({ name, mode: themes[name].mode, results: auditColors(themes[name].colors) }));
`;

esbuild
  .build({ stdin: { contents: entry, resolveDir: project, loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'error' })
  .then((out) => {
    const mod = { exports: {} };
    vm.runInNewContext(out.outputFiles[0].text, { module: mod, exports: mod.exports, require, console, Math, Number, parseInt });
    let failed = 0;
    for (const t of mod.exports.run()) {
      const bad = t.results.filter((r) => !r.ok);
      failed += bad.length;
      console.log(`\n${t.name} (${t.mode}): ${t.results.length - bad.length}/${t.results.length} rules pass`);
      for (const r of bad) console.log(`  FAIL ${[].concat(r.fg).join('/')} on ${r.bg}: ${r.ratio.toFixed(2)} (needs ${r.min}) - ${r.why}`);
    }
    console.log(failed ? `\nFAILURES ${failed}` : '\nALL PASS');
    process.exit(failed ? 1 : 0);
  })
  .catch((e) => { console.error(e); process.exit(2); });
