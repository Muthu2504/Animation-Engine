module.exports = function(source) {
  return require('esbuild').transformSync(source,{loader:this.resourcePath.endsWith('.ts')?'ts':'tsx',jsx:'automatic',tsconfigRaw:{}}).code;
};
