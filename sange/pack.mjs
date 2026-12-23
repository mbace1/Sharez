// Bundle a portable preview with the installed esbuild executable, retaining
// the game's vendored three.js and CSS. No network is used by the output.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const base=fileURLToPath(new URL('.',import.meta.url));
const dest=resolve(process.argv[2]||'Sange-preview.html');
const temp=mkdtempSync(join(tmpdir(),'sange-pack-'));
try {
  const bundle=join(temp,'boot.js');
  const esbuild=process.env.ESBUILD_BINARY||'esbuild';
  execFileSync(esbuild,['--bundle','--format=esm','--platform=browser','--target=es2022','--minify','--legal-comments=inline','--outfile='+bundle,join(base,'boot.js')],{stdio:'inherit'});
  const src=readFileSync(bundle,'utf8').replace(/<\/script/gi,'<\\/script');
  let html=readFileSync(join(base,'index.html'),'utf8');
  // the bodies and their moves travel inside the page
  const models=Object.fromEntries(['ronin.glb','dead.glb','crowd.glb','troll.glb','moves.bin'].map(n=>[n,'data:application/octet-stream;base64,'+readFileSync(join(base,'models',n)).toString('base64')]));
  function replaceOnce(pattern,replacement) {
    if (!pattern.test(html)) throw Error('Sange preview input no longer matches '+pattern);
    html=html.replace(pattern,()=>replacement);
  }
  for(const name of ['style','boot']) {
    replaceOnce(new RegExp('<link rel="stylesheet" href="'+name+'\\.css(?:\\?[^"]*)?">'),'<style>\n'+readFileSync(join(base,name+'.css'),'utf8')+'\n</style>');
  }
  replaceOnce(/<link rel="preload" href="font\/yuji\.woff2"[^>]*>\n/,'');
  replaceOnce(/url\(font\/yuji\.woff2\)/,'url(data:font/woff2;base64,'+readFileSync(join(base,'font/yuji.woff2')).toString('base64')+')');
  replaceOnce(/<script type="module" src="boot\.js(?:\?[^"]*)?"><\/script>/,'<script>globalThis.SANGE_MODELS='+JSON.stringify(models)+'</script>\n<script type="module">\n'+src+'\n</script>');
  replaceOnce(/<script type="module" src="\.\.\/hub\/shell\.js"><\/script>/,'');
  writeFileSync(dest,html);
  console.log(dest);
} finally {rmSync(temp,{recursive:true,force:true});}
