const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  try {
    const root=path.resolve(__dirname,'../..');
    for (const touch of [false,true]) {
      const p=await b.newPage(touch ? {viewport:{width:393,height:873},isMobile:true,hasTouch:true} : {viewport:{width:1280,height:720}});
      const errs=[];
      p.on('pageerror', e=>errs.push(e.message));
      await p.route('**/*',route=>{
        const url=new URL(route.request().url()), pathname=url.pathname;
        const file=path.resolve(root,'.'+pathname.slice('/Sharez'.length));
        if(!pathname.startsWith('/Sharez/') || !file.startsWith(root+path.sep))return route.abort();
        return route.fulfill({path:file});
      });
      // Keep time deterministic but go through the actual frame input/HUD path.
      await p.addInitScript(()=>{ window.requestAnimationFrame=f=>{window.frame=f;return 1}; });
      const pump=(n=1)=>p.evaluate(n=>{
        window.tick ??= 10;
        for(let i=0;i<n;i++)window.frame(window.tick+=17);
      },n);
      await p.goto('http://localhost/Sharez/tooberz/index.html?seed=3'+(touch?'&graphics=compatible':''));
      await p.waitForFunction(()=>window.__tz?.mode==='lobby',null,{polling:100});
      assert.equal(await p.evaluate(()=>!!__tz.view.compatible),touch);
      if (touch) {
        await p.locator('#count').tap(); await pump();
        if (await p.locator('#count').isVisible()){await p.locator('#count').tap(); await pump();}
      } else {
        await p.keyboard.press('Space'); await pump();
        await p.keyboard.press('Enter'); await pump();
        await p.locator('#count').click(); await pump();
      }
      assert.equal(await p.evaluate(()=>__tz.mode),'play');
      const stage=()=>p.evaluate(()=>{
        const {sim,R,debug}=__tz;
        debug.advance(200);
        const x=R.cx(32), z=-32;
        sim.tubers.forEach((t,i)=>{
          sim.teleport(t,i===0?x-1.15:i===1?x+1.15:x,z+Math.max(0,i-1)*23,{x:0,y:0,z:-5});
          t.safeT=0;
        });
      });
      await stage();
      const defend=await p.evaluate(()=>__tz.sim.tubers[1].seated);
      assert(defend);
      if(touch){
        // HOLD ON: in the canyon GRAB is part of the one HANDS button
        assert(!await p.locator('#tgrab').isVisible()); assert.equal(await p.locator('#tuse').textContent(),'HANDS');
        const q=await p.locator('#tuse').boundingBox();
        assert(q && q.y>=0 && q.y+q.height<=873);
        const client=await p.context().newCDPSession(p);
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:q.x+q.width/2,y:q.y+q.height/2}]});
        await pump(2);
        assert.equal(await p.evaluate(()=>__tz.sim.tubers[0].grip?.other.id),1);
        assert.equal(await p.locator('#st0').textContent(),'PULL AWAY!');
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await pump(2);
        assert(!await p.evaluate(()=>__tz.sim.tubers[0].grip));
      }else{
        await p.keyboard.down('d'); await p.keyboard.down('e'); await pump(2);
        await p.keyboard.up('d'); await p.keyboard.down('a'); await pump(25);
        assert.equal(await p.locator('#st0').textContent(),'PULL...');          // wound up, but they would only wobble
        // a steady friend only wobbles now: this one is already reeling, so the same shove puts them in
        await p.evaluate(()=>{__tz.sim.tubers[1].reelT=1}); await pump(1);
        assert.equal(await p.locator('#st0').textContent(),'LET GO!');
        await p.keyboard.up('e'); await pump(2); await p.keyboard.up('a');
        assert.equal(await p.evaluate(()=>__tz.sim.tubers[0].stats.dunks),1);
        assert.equal(await p.locator('#st1').textContent(),'SWIM!');
      }
      await p.keyboard.press('Escape'); await pump(2);
      await p.keyboard.press('q'); await pump(2);
      assert.equal(await p.evaluate(()=>__tz.mode),'pause');      // Q is HOP: it never leaves anything
      await p.locator('#pause [data-act=lobby]').click(); await pump(2);
      if (!touch) { await p.keyboard.press('Delete'); await pump(2); }
      await p.locator('[data-act=daily]').click(); await pump(2);
      assert(!(await p.locator('#grip-help').isVisible()));
      await p.locator('#count').click(); await pump(2);
      assert.equal(await p.evaluate(()=>__tz.mode),'play');
      assert.equal(await p.evaluate(()=>__tz.sim.rowdy),false);
      assert.deepEqual(errs,[]);
      console.log(touch?'Touch Compatible 3D: HANDS holds on and lets go. Daily stays clean.':'Keyboard WebGL: aimed grab, brace HUD, toss and swim. Daily stays clean.');
      await p.close();
    }
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
