/* Builds Story Studio (src/platform) into html-templates/story-studio: one app.js + index.html.
 * Usage: npm run platform:build   (then open html-templates/story-studio/index.html) */
const path = require('path');
const fs = require('fs');
const esbuild = require('esbuild');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'html-templates', 'story-studio');
fs.mkdirSync(out, { recursive: true });

esbuild
  .build({
    entryPoints: [path.join(root, 'src/platform/main.tsx')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    jsx: 'automatic',
    minify: true,
    keepNames: true, // the scene holds are looked up by each demo's function name
    sourcemap: false,
    outfile: path.join(out, 'app.js'),
    define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.json': 'json', '.css': 'empty' },
    logLevel: 'warning',
  })
  .then(() => {
    const css = fs.readFileSync(path.join(root, 'src/platform/platform.css'), 'utf8');
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Story Studio</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
${css}
</style>
</head>
<body>
<div id="root"></div>
<script src="app.js"></script>
</body>
</html>
`;
    fs.writeFileSync(path.join(out, 'index.html'), html);
    const kb = Math.round(fs.statSync(path.join(out, 'app.js')).size / 1024);
    console.log(`built html-templates/story-studio (app.js ${kb} KB)`);
  })
  .catch((e) => {
    console.error(e.message || e);
    process.exit(1);
  });
