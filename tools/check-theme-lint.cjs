// Fast source check (about a second, no browser): finds colour mistakes that break on some themes.
//
//   npm run theme:lint     → exits 1 if a FAIL rule matches; REVIEW items are listed but do not fail.
//
// FAIL   hard-coded colour   '#FFFFFF', 'white', 'black' in components: use theme.colors.* so every theme works.
//                            Intentional uses (invisible SVG masks, decorative marks): add `theme-lint-ok: reason` on the line or the line above,
//                            or `theme-lint-ignore-file hard-coded` in a comment at the top of the file.
// FAIL   muted as text       `color: ...muted`: `colors.muted` is for inactive marks, never text. Use textMuted / captionOn().
// FAIL   faint text          text colour with transparency below 0.55: unreadable on light themes. Use textMuted or captionOn().
// REVIEW onAccent near mixes `onAccent` text in a file that also builds computed fills (mix / ramps / gradients):
//                            for computed fills use theme.onFill(fill) instead.
const fs = require('fs');
const path = require('path');
const root = path.resolve(process.argv[2] || process.cwd(), 'src');
const skipDirs = new Set(['theme']);
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (!skipDirs.has(e.name)) walk(full); }
    else if (/\.(ts|tsx)$/.test(e.name)) files.push(full);
  }
})(root);

const fails = [];
const reviews = [];
for (const file of files) {
  const rel = path.relative(path.dirname(root), file).split(path.sep).join('/');
  const src = fs.readFileSync(file, 'utf8');
  const lines = src.split('\n');
  const computed = /interpolateColors|\bmix\(|linear-gradient|radial-gradient|conic-gradient/.test(src);
  let usesOnAccent = false;
  lines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, '');
    if (/^\s*(\*|\/\*)/.test(line)) return;
    if (line.includes('theme-lint-ok') || (lines[i - 1] || '').includes('theme-lint-ok')) return;
    const at = `${rel}:${i + 1}`;
    if (!src.includes('theme-lint-ignore-file hard-coded') && (/['"`]#[0-9a-fA-F]{3,8}['"`]/.test(code) || /(color|fill|stroke|background(Color)?)\s*[:=]\s*\{?\s*['"](white|black)['"]/.test(code)))
      fails.push(`${at}  hard-coded colour: ${code.trim().slice(0, 90)}`);
    if (/\bcolor:\s*[^,}]*\.muted\b/.test(code))
      fails.push(`${at}  muted used as text colour: ${code.trim().slice(0, 90)}`);
    const m = code.match(/\bcolor:\s*withAlpha\([^,]+,\s*(0?\.\d+)\)/);
    if (m && parseFloat(m[1]) < 0.55) fails.push(`${at}  faint text (alpha ${m[1]}): ${code.trim().slice(0, 90)}`);
    if (/\bcolor:[^,}]*onAccent/.test(code)) usesOnAccent = true;
  });
  if (usesOnAccent && computed) reviews.push(rel);
}

console.log(`checked ${files.length} files`);
if (reviews.length) console.log(`\nREVIEW (onAccent text in files that also compute fills; use theme.onFill for computed fills):\n  ${reviews.join('\n  ')}`);
if (fails.length) console.log(`\nFAIL\n  ${fails.join('\n  ')}\n\nFAILURES ${fails.length}`);
else console.log('\nNO FAILURES');
process.exit(fails.length ? 1 : 0);
