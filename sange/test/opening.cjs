// Exercise the real title loop, including repeat, reduced motion and launch.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const out=process.env.SANGE_OPENING_MEDIA;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const instrumentation=`
window.openingAudit = {
  step(dt, render) {
    const draw=renderer.render;
    if(!render) renderer.render=()=>{};
    try { frame(last+dt); } finally { renderer.render=draw; }
    const f=titleF;
    return f && {beat:openerCue,phase:f.atk?.phase||'',move:f.atk?.type||'',finite:Object.values(f.cur).every(Number.isFinite),
      pos:f.pos.toArray(), ink:scene.fog.color.getHex(), rt:rt.height, time:openerTime};
  }, shot(){return canvas.toDataURL('image/jpeg',.91);}
};`;
async function main(){
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_BINARY,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try {
    for(const mobile of [false,true]){
      const p=await b.newPage(mobile?{viewport:{width:393,height:873},hasTouch:true,isMobile:true}:{viewport:{width:960,height:540}});
      try {
        const errors=[];
        p.on('pageerror',e=>errors.push(e.message));
        p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
        await p.addInitScript(()=>{
          const native=window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame=f=>f.name==='frame'?1:native(f);
        });
        await p.route('**/*',r=>{
          const u=new URL(r.request().url()), prefix='/Sharez/';
          const f=path.resolve(root,u.pathname.slice(prefix.length));
          if(!u.pathname.startsWith(prefix)||!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.abort();
          if(f===path.join(root,'sange/main.js'))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f,'utf8')+instrumentation});
          return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
        });
        await p.goto('http://localhost/Sharez/sange/index.html'+(mobile?'?graphics=compatible':''));
        await p.waitForFunction(()=>window.openingAudit&&document.querySelector('.sange-boot').hidden);
        const metrics=await p.evaluate(()=>{
          openingAudit.step(16.7,true);
          const attacks=new Set(), seams=[];
          let prev=0;
          for(let i=0;i<1010;i++){
            const o=openingAudit.step(1000/60,false);
            if(!o.finite) throw Error('invalid title pose');
            if(o.phase==='a')attacks.add(o.move);
            if(o.time<prev)seams.push(o.pos);
            prev=o.time;
          }
          return {attacks:[...attacks],seams,final:openingAudit.step(17,true)};
        });
        assert.deepEqual(metrics.attacks,['cut','sweep','thrust']);
        assert(metrics.seams.length===2);
        for(const [x,y,z] of metrics.seams) assert(Math.hypot(x-.6,y,z+6.8)<.03,'no visible jump at the wrap');
        assert.equal(metrics.final.ink,0x263645);
        assert.equal(metrics.final.rt,mobile?420:360);   // upright phones draw more lines, on a narrower picture
        if(out) {
          fs.mkdirSync(out,{recursive:true});
          await p.screenshot({path:path.join(out,mobile?'title-mobile.png':'title.png')});
          if(!mobile) {
            for(let i=0;i<396;i++){
              const img=await p.evaluate(()=>{openingAudit.step(1000/48,true);return openingAudit.shot();});
              fs.writeFileSync(path.join(out,String(i).padStart(3,'0')+'.jpg'),Buffer.from(img.split(',')[1],'base64'));
            }
          }
        }
        await p.emulateMedia({reducedMotion:'reduce'});
        const held=await p.evaluate(()=>{
          const a=openingAudit.step(17,false);
          for(let i=0;i<40;i++)openingAudit.step(17,false);
          const b=openingAudit.step(17,true);
          return [a.time,b.time];
        });
        assert.equal(held[0],held[1],'the title holds still with reduced motion');
        const controls=p.getByText('How to play',{exact:true});
        await controls.focus(); await p.keyboard.press('Enter');
        assert(await p.locator('.titleControls').evaluate(e=>e.open));
        assert.equal(await p.evaluate(()=>__sange.s.mode),'title');
        await p.keyboard.press('Enter');
        const duel=p.locator('.modeBtn[data-m=duel]');
        if(mobile)await duel.tap(); else { await duel.focus(); await p.keyboard.press('Enter'); }
        await p.waitForFunction(()=>__sange.s.mode==='play'&&__sange.s.gameMode==='duel');
        await p.evaluate(()=>{openingAudit.step(17,true);});
        assert.deepEqual(errors,[]);
        console.log(mobile?'Portrait Light 3D':'Desktop Standard 3D',metrics.attacks.join(' / '),'two continuous loops, controls + Duel launch');
      } finally {await p.close();}
    }
  } finally {await b.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
