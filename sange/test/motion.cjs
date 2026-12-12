// node test/motion.cjs [output-dir] — real tick + rig, with optional rendered frames.
// SANGE_SOURCE=/path/to/main.js runs the same samples against a reference revision.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ executablePath:process.env.CHROMIUM_BINARY, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  try {
    const p = await b.newPage({ viewport:{ width:640, height:420 } });
    const root = path.resolve(__dirname, '../..'), errors = [];
    p.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    await p.route('**/*', route => {
      const prefix = '/Sharez/', url = new URL(route.request().url()), file = path.resolve(root, url.pathname.slice(prefix.length));
      if (!url.pathname.startsWith(prefix) || !file.startsWith(root + path.sep)) return route.abort();
      if (file !== path.join(root, 'sange/main.js')) return route.fulfill({ path:file });
      const src = fs.readFileSync(process.env.SANGE_SOURCE || file, 'utf8');
      return route.fulfill({contentType:'text/javascript',body:src+'\nwindow.rig={cam,scene,renderer,rt,postScene,postCam,DEATHB,DEATHS,DEATHK};'});
    });
    await p.addInitScript(() => {
      window.requestAnimationFrame = () => 1;
      let seed=127;
      Math.random = () => (seed=seed*16807%2147483647)/2147483647;
      window.clockMs = 1000;
      performance.now = () => clockMs;
    });
    await p.goto('http://localhost/Sharez/sange/index.html');
    await p.waitForFunction(() => window.__sange && window.rig, null, {polling:100});
    const result = await p.evaluate(paint => {
      const {cam,scene,renderer,rt,postScene,postCam} = rig;
      const trace=[], frames={}, metrics={poses:0, runLift:0, plantedError:0, gripError:0, wristError:0};
      function reset(st=1) {
        __sange.start({kind:'kb'},'horde');
        const f=__sange.s.players[0];
        f.pos.set(0,0,0); f.yaw=0; f.setStance(st);
        f.vel.set(0,0,0); f.lastPos=null; f.feetInit=false;
        for(let i=0;i<24;i++) step(f,1/60);
        return f;
      }
      function step(f,dt) {
        clockMs+=dt*1000; f.tick(dt); f.visual(dt); metrics.poses++;
        if(!Object.values(f.cur).every(Number.isFinite) || !f.tPos.every(Number.isFinite) ||
          !f.caps.every(c=>Number.isFinite(c.a.length()+c.b.length())) ||
          !f.footM.every(m=>m.position.y>=0 && Number.isFinite(m.position.length()+m.quaternion.length()))) throw Error('invalid pose');
        if(!f.dead && !f.down) for(let i=0;i<2;i++) {
          const ft=f.feet[i], grip=f.hands.localToWorld(f.gripL[i].clone());
          if(!f.running && !f.bowStr) metrics.gripError=Math.max(metrics.gripError,f.fist[i].position.distanceTo(grip));
          if(ft.p.y<.001 && ft.u>=1 && !f.atk && !f.evT && !f.stagger)
            metrics.plantedError=Math.max(metrics.plantedError,f.footM[i].position.distanceTo(ft.p));
          if(f.running) metrics.runLift=Math.max(metrics.runLift,f.footM[i].position.y);
          const L=f.caps[i*2], R=f.caps[i*2+1];
          if(Math.abs(L.a.distanceTo(L.b)-.45*f.S)>1e-4 || Math.abs(R.a.distanceTo(R.b)-.44*f.S)>1e-4) throw Error('leg stretch');
        }
      }
      function shoot(f,name) {
        if(!paint) return;
        cam.position.set(f.pos.x-2.85,1.22,f.pos.z+1.89);
        cam.lookAt(f.pos.x,.97,f.pos.z+.21);
        renderer.setRenderTarget(rt); renderer.render(scene,cam);
        renderer.setRenderTarget(null); renderer.render(postScene,postCam);
        frames[name]=renderer.domElement.toDataURL('image/png').split(',')[1];
      }
      for(const hz of [20,30,60,120]) {
        const d=1/hz;
        for(const t of ['cut','sweep','thrust','claw','pike','smash','kiai','dash','riposte']) {
          const basic=['cut','sweep','thrust'].includes(t);
          for(let st=basic?0:1;st<=(basic?2:1);st++) {
            const f=reset(st);
            for(let ch=0;ch<(basic?3:1);ch++) {
              if(t==='dash'){f.running=true;f.speedNow=5;}
              if(t==='riposte') f.riposteT=.26;
              if(!f.attack(t==='dash'?'cut':t==='riposte'?'thrust':t)) throw Error('attack refused');
              const a=f.atk;
              if(a.ch!==ch || !a.keys.every(([v],i,K)=>!i||v>K[i-1][0])) throw Error('bad phase keys');
              let phases='', n=0, last='w';
              while(f.atk && n++<hz*4) {
                step(f,d);
                const phase=f.atk?.phase||'X'; phases+=phase;
                if(last!==phase && (phase==='a'||phase==='r')) {
                  const ref=a.poses[phase==='a'?0:1];
                  metrics.wristError=Math.max(metrics.wristError,Math.abs(f.cur.rx-ref.rx),Math.abs(f.cur.ry-ref.ry));
                }
                last=phase;
              }
              if(f.atk) throw Error('stuck');
              trace.push([hz,t,st,a.ch,a.h,phases,f.pos.x,f.pos.z]);
            }
          }
        }
        for(const move of ['run','left','right','back','stagger','DEATHK','DEATHB','DEATHS']) {
          const f=reset();
          if(move==='stagger') f.stagger=.72;
          else if(move.startsWith('DEATH')) {f.dead=true; f.deathK=rig[move];}
          else if(move!=='run') f.evade(move);
          for(let i=1;i<=hz*(f.dead?2:1);i++) {
            if(move==='run'){f.running=true; f.pos.z+=5.2*d;}
            step(f,d);
          }
          trace.push([hz,move,f.pos.x,f.pos.z]);
        }
      }
      if(paint) for(const [move,keys] of Object.entries({run:[16,21,26],cut:[10,17,24,30],sweep:[18,25,32],thrust:[11,20,25],dash:[11,17,24],left:[5,10,16],back:[5,10,16],stagger:[6,19,32],DEATHS:[14,30,58]})) {
        const f=reset();
        if(move==='stagger') f.stagger=.72;
        else if(move==='DEATHS'){f.dead=true;f.deathK=rig[move];}
        else if(move==='left'||move==='back') f.evade(move);
        else if(move==='dash'){f.running=true;f.speedNow=5;f.attack('cut');}
        else if(move!=='run') f.attack(move);
        for(let i=1;i<=keys.at(-1);i++) {
          if(move==='run'){f.running=true;f.pos.z+=5.2/60;}
          step(f,1/60);
          if(keys.includes(i)) shoot(f,move+'-'+String(i).padStart(2,'0'));
        }
      }
      return {metrics,trace,frames};
    },!!out);
    assert.deepEqual(errors,[]);
    const {metrics,trace,frames}=result;
    if(process.env.SANGE_TRACE) fs.writeFileSync(process.env.SANGE_TRACE,JSON.stringify(trace));
    console.log(JSON.stringify({scenarios:trace.length,...metrics}));
    if (!process.env.SANGE_SOURCE) {
      assert(metrics.runLift>.14 && metrics.runLift<.34,'running recovers the foot without a high kick');
      assert(metrics.plantedError<.005,'support soles stay on their ground anchors in locomotion');
      assert(metrics.gripError<.046,'both grips remain within palm reach');
      assert(metrics.wristError<.001,'wind and strike endpoints arrive on the phase seam');
    }
    if(out){
      fs.mkdirSync(out,{recursive:true});
      fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify(trace));
      for(const [key,data] of Object.entries(frames)) fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(data,'base64'));
    }
  } finally { await b.close(); }
})().catch(err=>{console.error(err); process.exitCode=1;});
