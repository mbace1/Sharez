// Render Sange's real characters at inspection distance using the production
// renderer. The staging seam is injected into the test browser only.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const out=process.argv[3] && process.argv[3]!=='-' ? path.resolve(process.argv[3]):null;
const movie=process.argv.includes('--movie');const mobile=process.argv.includes('--mobile');
const sequence=['ronin','spearman','archer','shinobi','oni'];
const ext={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.mjs':'text/javascript'};
const stage=String.raw`
const startCast = (name, phase) => {
  if (titleF) {titleF.remove();titleF=null;}
  const pos=[0,-5.2];
  const spawn={spearman:spawnSpear,archer:spawnArcher,shinobi:spawnShinobi,oni:spawnOni}[name];
  const actor = spawn ? spawn(...pos) :
    new Fighter({...PLAYER_LOOK,x:pos[0],z:pos[1],name:'Ronin'});
  enemies.length=0; titleF=actor; actor.yaw=0; actor.setStance(1);
  actor.stanceT=1; actor.stagger=0;
  setPhase(phase,true);
  return actor;
};
window.castAudit = {show(name, phase=0){
  startCast(name,phase);
  window.__camO={p:[1.05,1.52,-2.05],l:[0,.95,-5.18]};
  for(let i=0;i<9;i++)frame(last+16.6667);
}, step(name,i,clip,capture){
  const f=titleF;
  if (name==='oni') window.__camO={p:[1.65,1.85,-1.62],l:[0,1.20,-5.14]};
  else {
    const z=clip? -2.63+(i*.003):-2.18;
    window.__camO={p:[clip ? 1.03-i*.021:.77,1.46,z],l:[0,.94,-5.1]};
  }
  if(i===7){
    const type={ronin:'cut',spearman:'pike',shinobi:'thrust',oni:'smash'}[name];
    if(type) f.attack(type);
    else if(name==='archer') f.drawT=.7;
  }
  if(i>=7 && name==='archer' && i<=16) f.drawT=Math.max(.02,.7-(i-7)*.07);
  if(i===22){
    if(name==='ronin'||name==='shinobi')f.evade('left');
    else if(name==='spearman')f.setStance(0);
    else if(name==='archer')f.drawT=0;
  }
  frame(last+20.833);
  renderer.info.reset();
  const auto = renderer.info.autoReset;
  renderer.info.autoReset = false;
  try { frame(last+20.833); } finally { renderer.info.autoReset = auto; }
  const items=[f.root,...f.parts,f.hipsG,...f.footM];
  if(!items.every(q=>q.matrixWorld.elements.every(Number.isFinite)))throw Error('non-finite pose for '+name);
  const gl=renderer.getContext();
  if(gl.isContextLost())throw Error('lost context in cast study');
  return {draws:renderer.info.render.calls,tris:renderer.info.render.triangles,
    stance:f.stance,phase:f.atk?.phase||'',active:f.evT>0,picture:capture?(clip?canvas.toDataURL('image/jpeg',.91):canvas.toDataURL('image/png')):null};
}, vista(name,i){
  if(i===0)setPhase(name==='bell'?2:3,true);
  window.__camO=name==='bell'?{p:[-6-i*.012,1.52,-8-i*.011],l:[-16.8,3,-16]}:
    {p:[1+i*.021,1.68,6.35+i*.012],l:[0,4.55,24.2]};
  frame(last+20.833);frame(last+20.833);
  return canvas.toDataURL('image/jpeg',.91);
}};
`;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BINARY, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage(mobile?{viewport:{width:393,height:873},deviceScaleFactor:2.6,hasTouch:true,isMobile:true}:{viewport:{width:960,height:540}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 try {
  await p.addInitScript(()=>{
   let s=81731;
   Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)|0;return (s>>>0)/4294967296};
   const native=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f.name==='frame'?1:native(f);
  });
  await p.route('**/*',r=>{
   const url=new URL(r.request().url()), prefix='/Sharez/';
   const f=path.resolve(root,url.pathname.slice(prefix.length));
   if(!url.pathname.startsWith(prefix)||!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.abort();
   if(f===path.join(root,'sange/main.js'))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f,'utf8')+stage});
   return r.fulfill({path:f, contentType:ext[path.extname(f)]||'application/octet-stream'});
  });
  await p.goto('http://localhost/Sharez/sange/index.html'+(mobile?'?graphics=compatible':''));
  await p.waitForFunction(()=>window.castAudit&&document.querySelector('.sange-boot')?.hidden,null,{polling:100});
  if(out)fs.mkdirSync(out,{recursive:true});
  let frame=0;
  for(const name of sequence){
   await p.evaluate(name=>castAudit.show(name,0),name);
   let check;
   for(let i=0;i<(movie?30:16);i++){
    const capture=!!out&&(movie||i===1||i===13);
    check=await p.evaluate(({name,i,clip,capture})=>castAudit.step(name,i,clip,capture),{name,i,clip:movie,capture});
    if(movie && out)fs.writeFileSync(path.join(out,String(frame++).padStart(3,'0')+'.jpg'),Buffer.from(check.picture.split(',')[1],'base64'));
    if(out && !movie&&(i===1||i===13)){
      fs.writeFileSync(path.join(out,name+'-'+i+'.png'),Buffer.from(check.picture.split(',')[1],'base64'));
    }
   }
   assert(check.tris>0 && check.draws>0,name+' did not render');
   console.log(name,check.draws,check.tris,check.phase||'rest');
  }
  if(movie&&out)for(const name of ['bell','hall']) {
    for(let i=0;i<30;i++){
      const data=await p.evaluate(({name,i})=>castAudit.vista(name,i),{name,i});
      fs.writeFileSync(path.join(out,String(frame++).padStart(3,'0')+'.jpg'),Buffer.from(data.split(',')[1],'base64'));
    }
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
