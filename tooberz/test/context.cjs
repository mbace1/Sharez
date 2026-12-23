// Touch rendering smoke: force a context loss and verify the actual race repaints.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const pathname = new URL(req.url, 'http://localhost').pathname;
 if (!pathname.startsWith('/Sharez/')) { res.writeHead(404); res.end(); return; }
 let f = path.join(root, pathname.slice('/Sharez/'.length));
 if(fs.existsSync(f)&&fs.statSync(f).isDirectory()) f=path.join(f,'index.html');
 if(!f.startsWith(root+'/')||!fs.existsSync(f)){res.writeHead(404);res.end();return}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{let b;try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:412,height:891},deviceScaleFactor:2.625,hasTouch:true,isMobile:true});
 const errors = []; p.on('pageerror', e => errors.push(e.message));
 await p.addInitScript(()=>{window.requestAnimationFrame=f=>1});
 await p.goto('http://127.0.0.1:'+server.address().port+'/Sharez/tooberz/?seed=3&course=classic');   // the shacks are on the old river
 await p.waitForFunction(()=>window.__tz?.view?.renderer,null,{polling:100});
 await p.evaluate(()=>{__tz.debug.start();__tz.debug.advance(200);__tz.view.update(.016)});
 const art=await p.evaluate(()=>({cups:__tz.view.riders.filter(r=>r.cup.visible).length,grid:__tz.view.wPos.length/3,particles:__tz.view.pN,shacks:__tz.view.shacks.length}));
 assert(art.cups>=1&&art.grid===3960&&art.particles===164&&art.shacks>=2,JSON.stringify(art));
 const caps=await p.evaluate(()=>({dpr:__tz.view.renderer.getPixelRatio(),mobile:__tz.view.phone,shadows:__tz.view.renderer.shadowMap.enabled,env:!!__tz.view.scene.environment,overflow:document.documentElement.scrollWidth>innerWidth}));
 assert(caps.mobile&&caps.dpr<=1.15&&!caps.shadows&&!caps.env&&!caps.overflow,JSON.stringify(caps));
 await p.evaluate(()=>{
  const r=__tz.view.renderer;
  window.lostState={lost:false,restored:false};
  r.domElement.addEventListener('webglcontextlost', e=>{lostState.lost=e.defaultPrevented});
  r.domElement.addEventListener('webglcontextrestored',()=>{lostState.restored=true});
  window.loseExt=r.getContext().getExtension('WEBGL_lose_context');
  if(!loseExt) throw new Error('No WEBGL_lose_context test extension');
  loseExt.loseContext();
 });
 await p.waitForFunction(()=>window.lostState.lost,null,{polling:100,timeout:5000});
 await p.evaluate(()=>loseExt.restoreContext());
 await p.waitForFunction(()=>window.lostState.restored,null,{polling:100,timeout:10000});
 const paints=await p.evaluate(()=>{const v=__tz.view; v.update(.016);
  const a=document.createElement('canvas');a.width=64;a.height=36;
  const c=a.getContext('2d');c.drawImage(v.renderer.domElement,0,0,64,36);
  const d=c.getImageData(0,0,64,36).data,set=new Set();
  for(let i=0;i<d.length;i+=4)set.add((d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4));
  return set.size;});
 assert(paints>12,'Context restored but scene not repainted: '+paints);assert.deepEqual(errors,[]);
 console.log('Touch DPR cap, overflow, forced context loss/restoration, and repaint passed.',caps,paints);
 }finally{if(b)await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
