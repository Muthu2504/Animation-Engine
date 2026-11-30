const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'../html-templates/variations/HTML FILES');
const shared = path.join(root,'component-player');
const sets = require(path.join(shared,'sets.cjs'));
require('webpack')({
  mode:'production', entry:path.join(shared,'player.jsx'),devtool:false,
  output:{path:shared,filename:'player.js'},
  resolve:{extensions:['.tsx','.ts','.jsx','.js','.cjs','.json']},
  module:{rules:[{test:/\.(tsx?|jsx)$/,exclude:/node_modules/,use:path.join(__dirname,'component-jsx-loader.cjs')}]},
  performance:{hints:false}
},(error,stats)=>{if(error||stats.hasErrors()){console.error(error||stats.toString({all:false,errors:true}));process.exitCode=1;}});
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const motions=require(path.join(shared,'motions.cjs'));
const reference=fs.readFileSync(path.join(root,'process-steps-motion/index.html'),'utf8');
const lead={
 'explainer-journey':'Explain a process as a sequence of ideas. Choose a guided row, an ascending path, or a focused list.',
 'lower-thirds-captions':'Introduce a speaker, follow a spoken phrase, or bring a takeaway into focus.',
 'progress-loaders':'Compare measured progress, waiting states, and countdowns.',
 'code-terminal':'Walk through source code, type a command, or follow its output.'
};
for(const [folder,[title,variants]] of Object.entries(sets)){
 const dir=path.join(root,folder);
 fs.mkdirSync(dir,{recursive:true});
 const cards=variants.map(([id,name,component],index)=>{
   const [description,...tags]=motions[id];
   fs.writeFileSync(path.join(dir,id+'.html'),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(name)}</title><link rel="stylesheet" href="../process-steps-motion/themes.css"><link rel="stylesheet" href="../process-steps-motion/steps-core.css"><link rel="stylesheet" href="../component-player/style.css"></head><body><div id="root"></div><script src="../process-steps-motion/themes.js"></script><script src="../component-player/player.js"></script></body></html>`);
   return `<a class="card" href="${id}.html"><div class="frame"><iframe data-src="${id}.html" title="${name} preview" loading="lazy"></iframe></div><div class="meta"><h2>${String(index+1).padStart(2,'0')} · ${name}</h2><div class="src">${component}</div><p>${escape(description)}</p><div class="tags">${tags.map(t=>'<span>'+escape(t)+'</span>').join('')}</div></div></a>`;
 }).join('\n');
 const html=reference.replace(/Process Steps · Motion set/g,escape(title)).replace('Template · process steps','Template · '+escape(title)).replace(/<h1>.*?<\/h1>/,'<h1>'+escape(title)+' · '+variants.length+' motion ideas, 4 themes</h1>').replace(/<p class="lead">.*?<\/p>/,'<p class="lead">'+lead[folder]+' Pick a theme to restyle every preview.</p>').replace(/<div class="grid">[\s\S]*?(?=\s*<\/div>\s*<\/div>\s*<script)/,'<div class="grid">'+cards).replaceAll('"themes.css"','"../process-steps-motion/themes.css"').replaceAll('"steps-core.css"','"../process-steps-motion/steps-core.css"').replaceAll('"themes.js"','"../process-steps-motion/themes.js"');
 fs.writeFileSync(path.join(dir,'index.html'),html);
}
