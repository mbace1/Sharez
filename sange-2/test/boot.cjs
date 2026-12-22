const assert=require('node:assert/strict');
const path=require('node:path');
const http=require('node:http');
const fs=require('node:fs');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'), offline=path.resolve(process.argv[2]||'Sange-preview.html');
const server=http.createServer((req,res)=>{
 let f=path.join(root,new URL(req.url,'http://localhost').pathname);
 if(fs.existsSync(f)&&fs.statSync(f).isDirectory()) f=path.join(f,'index.html');
 if(!f.startsWith(root+'/')||!fs.existsSync(f)){res.writeHead(404);res.end();return}
 res.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BINARY, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const url='http://127.0.0.1:'+server.address().port+'/sange-2/';
  const delayed=await b.newPage({viewport:{width:640,height:360}});
  let unblock;
  const hold=new Promise(r=>unblock=r);
  await delayed.route('**/main.js?*',async r=>{await hold; await r.continue()});
  await delayed.goto(url,{waitUntil:'domcontentloaded'});
  assert(await delayed.locator('.sange-boot').isVisible());
  assert(await delayed.locator('#title').evaluate(e=>e.inert));
  unblock();
  await delayed.waitForFunction(()=>window.__sange?.s.mode==='title'&&document.querySelector('.sange-boot').hidden);
  assert(!await delayed.locator('#title').evaluate(e=>e.inert));
  await delayed.keyboard.press('Tab');
  assert(await delayed.evaluate(()=>__sange.s.mode==='title'));
  await delayed.locator('[data-m=horde]').focus();
  await delayed.keyboard.press('Enter');
  await delayed.waitForFunction(()=>__sange.s.mode==='play');
  await delayed.evaluate(()=>{
   window.activeFighter=__sange.s.players[0];
   const canvas=document.querySelector('#c');
   window.loseExt=(canvas.getContext('webgl2')||canvas.getContext('webgl')).getExtension('WEBGL_lose_context');
   if (!loseExt) throw Error('missing context test capability');
   loseExt.loseContext();
  });
  await delayed.waitForFunction(()=>__sange.s.paused&&!document.querySelector('.sange-boot').hidden);
  await delayed.evaluate(()=>loseExt.restoreContext());
  await delayed.waitForFunction(()=>document.querySelector('.sange-boot').hidden);
  assert(await delayed.evaluate(()=>__sange.s.paused&&__sange.s.players[0]===activeFighter));
  await delayed.locator('#resumeBtn').click();
  assert(await delayed.evaluate(()=>!__sange.s.paused));
  console.log('Delayed module protects the menu. Context loss keeps the fighter and allows resume.');
  await delayed.close();

  const fail=await b.newPage({viewport:{width:393,height:873},hasTouch:true,isMobile:true});
  await fail.addInitScript(()=>{const fn=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(key,...a){return key.includes('webgl')?null:fn.call(this,key,...a);}});
  await fail.goto(url,{waitUntil:'domcontentloaded'});
  await fail.getByRole('heading',{name:'Could not start Sange',exact:true}).waitFor();
  assert(await fail.locator('.sange-boot-retry').isVisible());
  assert.match(await fail.locator('.sange-boot-light').getAttribute('href'),/graphics=compatible/);
  console.log('Blocked graphics gives an honest retry rather than dead controls.');
  await fail.close();

  for(const light of [false,true]){
   const p=await b.newPage(light?{viewport:{width:360,height:640},hasTouch:true,isMobile:true}:{viewport:{width:640,height:360}});
   const req=[],errors=[];
   p.on('request',r=>{if(/^https?:/.test(r.url()))req.push(r.url())});
   p.on('pageerror',err=>errors.push(err.message));
   await p.route(/^https?:/,r=>r.abort());
   await p.goto('file://'+path.resolve(offline)+(light?'?graphics=compatible':''));
   await p.waitForFunction(()=>window.__sange?.s.mode==='title'&&document.querySelector('.sange-boot').hidden);
   // one real tap: with no graphics card a frame takes half a second, and locator.tap() wants several of them
   const at=await p.locator('[data-m=horde]').boundingBox();
   if(light)await p.touchscreen.tap(at.x+at.width/2,at.y+at.height/2);else await p.mouse.click(at.x+at.width/2,at.y+at.height/2);
   await p.waitForFunction(()=>__sange.s.mode==='play');
   assert.equal(await p.evaluate(()=>__sange.s.gameMode),'horde');
   assert.deepEqual(req,[]);assert.deepEqual(errors,[]);
   console.log(light?'Offline file: the night begins on a phone held upright, in lighter 3D.':'Offline file: the night begins on a desktop with the network blocked.');
   await p.close();
  }
 }finally{await b.close();server.close()}
})().catch(err=>{console.error(err);server.close();process.exitCode=1;});
