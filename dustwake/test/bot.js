// bot.js — somebody to play the game. It runs inside the page, steps the clock itself
// (?hold), and gets through each chapter the way a person is meant to: over the
// stones, past the decoys, up the crates, with the skyhook, the bell, the boulder and
// the cart. Nothing is switched off for it: it can be eaten, and it comes back.
// the bot: walks to places, jumps, throws
window.B={G:__dw,log:[],
 go(x,z,{tol=0.6,max=20,sneak=false,run=1,until=null,jumpAt=null}={}){const G=this.G,P=G.player;let t=0,ox=P.x,oz=P.z,ot=0,side=0,aside=0,tries=0;while(t<max){if(!P.alive||G.state!=='play')return 'dead:'+P.cause;if(until&&until())break;const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d<tol)break;/* something big is lying in the way: round it, one side and then the other, a little further each time */ if(t-ot>1){if(Math.hypot(P.x-ox,P.z-oz)<0.5&&d>3&&run&&aside<=0){tries++;side=tries%2?1:-1;aside=0.7+0.5*tries}ox=P.x;oz=P.z;ot=t}aside-=1/60;G.cam.yaw=Math.atan2(dx,dz)+(aside>0?side*1.35:0);const o={mx:0,my:run,sneak,jump:false};if(jumpAt&&jumpAt(P)){o.jump=true;jumpAt=null}G.auto=o;G.step(1);t+=1/60}G.auto={mx:0,my:0,sneak};return t>=max?'timeout '+P.x.toFixed(1)+','+P.z.toFixed(1):'ok '+t.toFixed(1)},
 wait(s,f){const G=this.G;G.auto={mx:0,my:0};let t=0;while(t<s){if(f&&f())return true;G.step(1);t+=1/60}return !f},
 // run toward x,z and jump when the ground ahead drops away
 hop(x,z,opt={}){const G=this.G,P=G.player;let was=true;return this.go(x,z,{tol:1.0,...opt,until:()=>false,jumpAt:null,...{}} )},
 leap(x,z,{edge=0.55,max=8}={}){const G=this.G,P=G.player;let t=0;while(t<max){if(!P.alive)return 'dead:'+P.cause;const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d<0.9&&P.ground)break;const yaw=Math.atan2(dx,dz);G.cam.yaw=yaw;let jump=false;if(P.ground&&!P.onSand){const ax=P.x+Math.sin(yaw)*edge,az=P.z+Math.cos(yaw)*edge;const f=G.world.floor(ax,P.y+0.6,az);if(!f||f.y<P.y-0.4)jump=true}G.auto={mx:0,my:1,jump};G.step(1);t+=1/60}G.auto={mx:0,my:0};return (t>=max?'timeout ':'ok ')+t.toFixed(1)+' '+P.x.toFixed(1)+','+P.y.toFixed(1)+','+P.z.toFixed(1)+' '+P.surface},
 grab(type){const G=this.G,P=G.player;const T=[...G.things.list].filter(t=>t.type===type&&!t.gone).sort((a,b)=>Math.hypot(a.p.x-P.x,a.p.z-P.z)-Math.hypot(b.p.x-P.x,b.p.z-P.z))[0];if(!T)return 'none';const r=this.go(T.p.x,T.p.z,{tol:1.2,max:6});G.cam.yaw=Math.atan2(T.p.x-P.x,T.p.z-P.z);let n=0;while(!P.held&&n<8){G.cam.yaw=Math.atan2(T.p.x-P.x,T.p.z-P.z);G.auto={mx:0,my:0,use:true};G.step(2);n++;if(!P.held)G.step(8)}return r+' held:'+(P.held&&P.held.type)+' tries '+n+' T@'+[T.p.x,T.p.y,T.p.z].map(v=>v.toFixed(1))+' P@'+[P.x,P.y,P.z].map(v=>v.toFixed(1))},
 toss(yaw,pitch=0.0){const G=this.G;G.cam.yaw=yaw;G.cam.pitch=pitch;G.auto={mx:0,my:0,fire:true,fired:true};G.step(20);G.auto={mx:0,my:0,fire:false};G.step(3)},
 use(){const G=this.G;G.auto={mx:0,my:0,use:true};G.step(2);G.auto={mx:0,my:0}},
 st(m){const i=this.G.info();const s=`${m}: ${i.state} cp${i.cp} (${i.x},${i.y},${i.z}) ${i.surf} held=${i.held} tnt=${i.sticks} deaths=${i.deaths} t=${i.t} w=${i.worms.map(w=>w.s+(w.a?'/'+w.a:'')+'@'+w.x+','+w.z).join(' ')}`;this.log.push(s);return s}};

Object.assign(B,{
 // up the outside of the big mast: along a landing, into the ladder, and round
 climb(){const G=this.G,P=G.player,M=G.level.mast,X=0,Z=148,out=[];const at=(n,a,b)=>{const t=Math.PI+(n-1)*Math.PI/2,c=Math.cos(t),s=Math.sin(t);return [X+a*c+(1.5+b)*s,Z-a*s+(1.5+b)*c]};this.go(...at(1,-3.4,0.75),{max:14});for(let n=1;n<=9;n++){const y=()=>P.y-15-(n-1)*2.15;const a=at(n,-2.2,0.75),b=at(n,-0.9,0.75);const r1=this.go(a[0],a[1],{tol:0.35,max:4});let t=0;while(t<4&&P.y<15+n*2.15-0.1){G.cam.yaw=Math.atan2(b[0]-P.x,b[1]-P.z);G.auto={mx:0,my:1};G.step(1);t+=1/60;if(!P.alive)break;}for(let i=0;i<90&&P.mantle;i++)G.step(1);out.push(n+':'+P.y.toFixed(1));if(P.y<15+n*2.15-0.3||!P.alive){out.push('stuck '+r1+' '+P.x.toFixed(1)+','+P.z.toFixed(1)+' '+P.cause);break;}
  // across, over the hole if there is one, and round the corner
  const hole=n===3||n===7;if(n<9){const c=at(n,2.25,0.75);if(hole){const e=at(n,-0.55,0.75);this.go(e[0],e[1],{tol:0.3,max:2});G.cam.yaw=Math.atan2(c[0]-P.x,c[1]-P.z);let k=0;while(k<2&&Math.hypot(c[0]-P.x,c[1]-P.z)>0.6){const f=G.world.floor(P.x+Math.sin(G.cam.yaw)*0.4,P.y+0.5,P.z+Math.cos(G.cam.yaw)*0.4);G.auto={mx:0,my:1,jump:P.ground&&(!f||f.y<P.y-0.4)};G.step(1);k+=1/60}}else this.go(c[0],c[1],{tol:0.4,max:4});}else{this.go(M.top.x,M.top.z,{tol:0.6,max:3});}}
  G.auto={mx:0,my:0};return 'climb '+out.join(' ')},
 along(){const G=this.G,P=G.player;let t=0;while(t<14&&P.alive&&G.level.moment.stage==='run'){G.cam.yaw=Math.atan2(-P.x*0.8,3);const f=G.world.floor(P.x,P.y+0.6,P.z+0.55);G.auto={mx:0,my:1,jump:P.ground&&(!f||f.y<P.y-0.8)&&P.z<198};G.step(1);t+=1/60}G.auto={mx:0,my:0};return 'along '+t.toFixed(1)+' '+[P.x,P.y,P.z].map(v=>v.toFixed(1))+' alive='+P.alive+' '+P.cause},
 shoot(x,y,z){const G=this.G,P=G.player,c=G.camera;G.setFp(true);G.camBack=0;c.position.set(P.x,P.y+1.6,P.z);c.lookAt(x,y,z);c.updateMatrixWorld(true);G.cam.yaw=Math.atan2(x-P.x,z-P.z);G.auto={mx:0,my:0,fire:true};G.step(1);G.auto={mx:0,my:0,fire:false};G.step(40)},
 path(pts,o){let r=[];for(const p of pts){const s=this.go(p[0],p[1],{tol:0.7,max:12,...(o||{}),...(p[2]||{})});r.push(s);if(/dead/.test(s))break}return r.join(' > ')},
 run(id){const G=this.G;if(G.level.id!==id)G.load(id);G.cam.intro=null;G.step(30)},
 jump(x,z){const G=this.G,P=G.player;G.cam.yaw=Math.atan2(x-P.x,z-P.z);G.auto={mx:0,my:1,jump:true};G.step(1);let t=0;while(t<3){const d=Math.hypot(x-P.x,z-P.z);G.cam.yaw=Math.atan2(x-P.x,z-P.z);G.auto={mx:0,my:d<0.35?0:1};G.step(1);t+=1/60;if(P.ground&&!P.vaulting&&!P.mantle&&t>0.4&&d<0.8)break}G.auto={mx:0,my:0};G.step(6);return P.x.toFixed(1)+','+P.y.toFixed(2)+','+P.z.toFixed(1)+' '+P.surface},
});

window.PLAYS = {
breakdown() {
const G=__dw,P=G.player,lv=G.level; G.cam.intro=null; const L=[]; const say=(m)=>L.push(B.st(m));
G.step(60); say('start');
for(const [x,z] of [[-2.2,16.6],[3,23.2],[-2.6,30.4],[3.2,39],[0,50]]) { const r=B.leap(x,z); L.push(r); if(!P.alive)break; }
say('laybay'); B.wait(1); L.push(B.grab('pole')); L.push(B.go(0,55,{tol:0.6,max:4})); L.push(B.leap(0.4,71.2)); say('vault1'); L.push(B.leap(-0.8,84.6)); say('vault2'); L.push(B.leap(0,97)); say('scrap');
if(P.held)B.use(); L.push(B.grab('radio')); B.go(0,104,{tol:0.6,max:4}); B.toss(-1.2,-0.4); say('threw'); B.wait(4.5); say('waited'); L.push(B.go(2,125,{max:9})); L.push(B.go(1,144,{max:9})); L.push(B.go(0,150,{max:5})); say('fork');
L.push(B.go(2.2,151,{max:5})); G.cam.yaw=1; B.use(); say('tnt'); G.step(30);
L.push(B.leap(-4.2,166.5)); say('s1'); L.push(B.leap(3.4,176.4)); say('s2'); L.push(B.leap(0,190,{max:14})); say('gate');
L.push(B.grab('fuel')); G.cam.yaw=0; L.push(B.go(-3.0,201.5,{max:4,tol:0.8})); B.toss(-1.1,-0.2); say('threw drum'); for(let i=0;i<30&&!lv.open;i++){B.wait(1);} say('open='+lv.open); B.wait(3); const g=lv.gate; L.push('gate at '+[g.p.x,g.p.y,g.p.z].map(v=>v.toFixed(1)));
L.push(B.go(0,214,{max:8})); L.push(B.go(0,234,{max:8})); say('end');
return L.join('\n');
},
mainstreet() {
const G=__dw,P=G.player,lv=G.level,T=lv.T; G.cam.intro=null; const L=[]; const say=(m)=>L.push(B.st(m));
G.step(60); say('start'); L.push('garage '+JSON.stringify({x:T.garage.x,z:T.garage.z,y:T.garage.y,roof:T.garage.roofY})+' supply '+T.supply.roofY);
L.push(B.path([[-4,3],[-5.6,13.6],[-8.6,13.6]])); say('porch');
const cr=[...G.things.list].filter(t=>t.type==='crate').map(t=>[t.p.x.toFixed(1),t.p.y.toFixed(1),t.p.z.toFixed(1)].join());L.push('crates '+cr.join(' '));
L.push('up1 '+B.jump(-9.9,15.6)); L.push('up2 '+B.jump(-13,15.6)); say('roof?');
L.push(B.go(-13,13.6,{max:4})); say('roof'); L.push(B.grab('plank')); L.push(B.go(-13,16.4,{max:4})); G.cam.yaw=0; G.cam.pitch=-0.2; G.step(5); say('at edge');
B.use(); G.step(60); const pk=[...G.things.list].find(t=>t.type==='plank'); L.push('plank at '+(pk?[pk.p.x,pk.p.y,pk.p.z].map(v=>v.toFixed(2)):'gone'));
L.push(B.go(-13,24,{max:6})); say('supply'); B.go(-13.6,24.0,{max:2,tol:0.5});B.use(); G.step(10); say('rifle='+G.weapons.rifle);
L.push(B.go(-12.6,27.2,{max:4,tol:0.4}));const b=lv.T.bell,t=lv.T.tower,w=G.worms[0]; 
for(let k=0;k<5&&!t.fell;k++){ B.shoot(b.x,b.y,b.z); const c=B.wait(9,()=>Math.hypot(w.H.x-b.x,w.H.z-b.z)<5); say('rang '+k+' near='+c+' '+Math.hypot(w.H.x-b.x,w.H.z-b.z).toFixed(1)); if(c){for(let i=0;i<5&&!t.fell;i++){const c=Math.cos(0.2),s=Math.sin(0.2),lx=-1.35,lz=-1.35;B.shoot(t.x+lx*c+lz*s,t.y0||(G.land.height(t.x,t.z)+2.2),t.z-lx*s+lz*c);L.push('shots '+t.shots)}} }
say('fell='+t.fell); B.wait(5); say('killed='+lv.killed+' hp='+w.hp+' ammo='+G.weapons.ammo+'/'+G.weapons.spare);
L.push(B.path([[-8.4,24],[-4,40],[0,60],[0,84],[0.5,94.5]],{max:12})); say('hill'); G.auto={mx:0,my:1};G.step(20);B.use(); G.step(10); say('end');
return L.join('\n');
},
pumpline() {
const G=__dw,P=G.player,lv=G.level; G.cam.intro=null; const L=[]; const say=(m)=>L.push(B.st(m));
G.step(60); say('start'); L.push(B.grab('can')); L.push(B.path([[-6,12],[-13.5,22.5]])); 
L.push('sw '+lv.p1.sw.x.toFixed(1)+','+lv.p1.sw.z.toFixed(1)); L.push(B.go(lv.p1.sw.x,lv.p1.sw.z,{tol:0.9,max:6})); B.use(); G.step(5); say('p1 on='+lv.p1.on);
L.push(B.wait(3)); L.push(B.path([[-8,48],[4,60],[12,69]])); say('two'); L.push(B.grab('can')); L.push(B.go(lv.p2.sw.x,lv.p2.sw.z,{tol:0.9,max:8})); B.use(); G.step(5); say('p2 on='+lv.p2.on);
L.push(B.path([[4,102],[0,124]])); say('rail'); const K=lv.cart; L.push(B.go(K.p1.x,K.p1.z,{tol:1.6,max:8})); B.use(); G.step(20); say('in='+!!K.rider); B.use(); G.step(20); say('go v='+K.v.toFixed(1));
let shots=0; for(let i=0;i<60*40&&P.ride;i++){ const w=G.worms.find(w=>w.act&&w.act.type==='chase'&&w.open>0.4); if(w&&i%40===0){const m=w.mouth({x:0,y:0,z:0,copy(a){this.x=a.x;this.y=a.y;this.z=a.z;return this},addScaledVector(a,k){this.x+=a.x*k;this.y+=a.y*k;this.z+=a.z*k;return this}});B.shoot(m.x,m.y,m.z);shots++} G.auto={mx:0,my:0};G.step(1); if(i%240===0)L.push('s='+K.s.toFixed(0)+' v='+K.v.toFixed(1)+' hp='+P.hp+' '+G.worms.map(w=>w.state+(w.act?'/'+w.act.type+':'+(w.act.gap||0).toFixed(1):'')+' hp'+w.hp).join(' ')); if(!P.alive)break; }
say('ride over shots='+shots); B.wait(3); say('after'); for(let i=0;i<60*40&&G.state==='play';i++){G.cam.yaw=Math.atan2(-P.x,341-P.z);G.auto={mx:0,my:1};G.step(1);} say('end');
return L.join('\n');
},
boneyard() {
  // first person, no gun: the skyhook, a crack to span, a lake of quicksand to raft, a beam to weigh down, a run in the wind
  const G=__dw,P=G.player,K=G.hook,L=[],say=(m)=>L.push(B.st(m)); G.cam.intro=null; G.step(120); say('start');
  const all=(t)=>[...G.things.list].filter(x=>x.type===t&&!x.gone), near=(t,x,z)=>all(t).sort((a,b)=>Math.hypot(a.p.x-x,a.p.z-z)-Math.hypot(b.p.x-x,b.p.z-z))[0], dead=()=>!P.alive;
  const look=(x,y,z)=>{const ey=P.y+1.62;G.cam.yaw=Math.atan2(x-P.x,z-P.z);G.cam.pitch=-Math.atan2(y-ey,Math.hypot(x-P.x,z-P.z));return Math.hypot(x-P.x,y-ey,z-P.z)}, idle=(n)=>{for(let i=0;i<n;i++){G.auto={mx:0,my:0};G.step(1)}};
  const lift=(T)=>{for(let k=0;k<8&&!K.T;k++){look(T.p.x,T.p.y,T.p.z);idle(4);look(T.p.x,T.p.y,T.p.z);G.auto={mx:0,my:0,fire:true,fired:true};G.step(1);idle(12)}L.push((K.T===T?'lifted ':'NOT lifted ')+T.type)}, turn=(n)=>{for(let k=0;k<4&&K.turn!==n;k++){G.auto={mx:0,my:0,turn:true};G.step(1);idle(20)}};
  const hold=(x,y,z,s=2.5)=>{const T=K.T;for(let n=0;T&&n<s*60;n++){const d=look(x,y,z);K.reach=d-(K.shape(T)==='long'&&K.turn===0?0.35*T.def.half:0);idle(1);if(n>40&&Math.hypot(T.p.x-x,T.p.y-y,T.p.z-z)<0.22)break}}, set=(x,y,z,s)=>{const T=K.T;if(!T)return L.push('nothing to set');hold(x,y,z,s);G.auto={mx:0,my:0,use:true};G.step(1);idle(110);L.push(T.type+' at '+[T.p.x,T.p.y,T.p.z].map(v=>v.toFixed(2)))};
  const jump=(x,z)=>{look(x,P.y+1,z);G.auto={mx:0,my:1,jump:true};G.step(1);for(let t=0;t<180&&!dead();t++){const d=Math.hypot(x-P.x,z-P.z);look(x,P.y+1,z);G.auto={mx:0,my:d<0.35?0:1};G.step(1);if(P.ground&&!P.mantle&&t>24&&d<0.8)break}idle(6);L.push('on '+P.surface+' '+P.z.toFixed(1))}, go=(x,z,tol=0.5,max=8)=>L.push(B.go(x,z,{tol,max}));
  go(-1.6,2.6,0.3); B.use(); idle(20); L.push('skyhook '+G.weapons.hook); if(!G.weapons.hook)return L.join('\n');
  go(4,17,0.6); lift(all('timber')[0]); turn(0); hold(4,2.5,24,1); go(0,24.8); set(0,2.35,30.4,4); go(0,26.4,0.3); go(0,36,0.6); say('over the crack'); if(P.z<34)return L.join('\n');
  // two pallets, laid one after the other, taken up again behind
  const [pa,pb]=all('pallet').sort((a,b)=>a.p.z-b.p.z), far=(x,z)=>Math.hypot(P.x-x,P.z-z);
  go(-4.4,41.2,0.6); lift(pb.p.y>pa.p.y?pb:pa); turn(0); go(-4,47.4,0.6); set(-4,0.5,53); go(-4.6,41.2,0.6); lift(Math.abs(pa.p.z-53)<2?pb:pa); turn(0); go(-4,47.4,0.6); set(-4,0.6,56.4,4);
  const by=()=>[pa,pb].sort((a,b)=>a.p.z-b.p.z); let q=by(); jump(q[0].p.x,q[0].p.z); jump(q[1].p.x,q[1].p.z); jump(-4,61); say('first island'); if(dead()||P.z<59)return L.join('\n');
  q=by(); go(-3.4,61.2,0.4); lift(q[1]); turn(0); go(-3,65.8); set(-1.5,0.5,70.4,4); go(-3.4,61.2,0.4); lift(q[0]); turn(0); go(-3,65.8); hold(-1.2,2.0,70,1.5); jump(q[1].p.x,q[1].p.z); set(1.8,0.5,74.8,4); jump(q[0].p.x,q[0].p.z); jump(5.4,79); say('second island'); if(dead()||P.z<77)return L.join('\n');
  go(5.4,81.6,0.6); q=by(); lift(q[1]); turn(0); go(5,84,0.5); set(4,0.5,88.4,4); jump(q[1].p.x,q[1].p.z); jump(3,92.6); go(1,97,0.6); say('dry land'); if(dead()||P.z<95)return L.join('\n');
  // a plank over the edge, an engine on its tail
  let e=100; while(G.land.height(0,e)>G.land.height(0,103)-0.8)e+=0.05; const T=near('plank',-5,100); go(T.p.x*0.5,T.p.z-3,0.5); lift(T); turn(0); go(0,e-5.2,0.4); const y=G.land.height(0,e-1)+0.40; set(0,y+0.35,e-0.7,4); L.push('plank tips '+(Math.asin(2*(T.q.y*T.q.z-T.q.w*T.q.x))*57.3).toFixed(0)+' degrees');
  const E=near('engine',3,102.5); go(0.5,E.p.z-2.6); lift(E); look(E.p.x,P.y+2.6,E.p.z); hold(E.p.x,P.y+2.2,E.p.z,1); go(0.2,e-6.6,0.3); hold(T.p.x,T.p.y+1.3,T.p.z-1.95,4); set(T.p.x,T.p.y+0.85,T.p.z-1.95,1.5); L.push('and then '+(Math.asin(2*(T.q.y*T.q.z-T.q.w*T.q.x))*57.3).toFixed(0)+' degrees'); go(T.p.x+1,T.p.z-1.4,0.25); go(T.p.x,T.p.z-0.9,0.2); const end=T.p.z+2.6; let off=false; for(let t=0;t<240&&!dead();t++){G.cam.yaw=Math.atan2(T.p.x-P.x,off?6:2.5);const j=!off&&P.z>end-0.28;off=off||j;G.auto={mx:0,my:1,jump:j};G.step(1);if(off&&P.ground&&!P.mantle&&P.z>112)break} idle(30); say('over the balance'); if(dead()||P.z<112)return L.join('\n');
  // from stone to stone while the wind blows
  for(let life=0;life<6&&G.state!=='won';life++){ for(let i=0;i<600&&(dead()||G.state==='wait');i++)G.step(1); for(const [x,z] of [[-9,128],[8,141],[-7,154],[6,166],[0,178]]){ if(P.z>z-6&&z<170)continue; for(let k=0;k<2400&&G.weather.cover<0.85&&!dead();k++)idle(1); B.go(x,z,{tol:1.3,max:9}); if(dead()||G.state==='won')break; if(P.onSand)jump(x,z); } say('flats'); }
  G.step(60); say('end'); return L.join('\n').replace(/end: won/,'end: won');
},
mast() {
const G=__dw,P=G.player,lv=G.level,R=lv.room,H=R.H; G.cam.intro=null; const L=[]; const say=(m)=>L.push(B.st(m)); const w=(a,b)=>{const c=Math.cos(H.rot),s=Math.sin(H.rot);return [H.x+a*c+b*s,H.z-a*s+b*c]}, K=G.hook;
  const all=(t)=>[...G.things.list].filter(x=>x.type===t&&!x.gone), near=(t,x,z)=>all(t).sort((a,b)=>Math.hypot(a.p.x-x,a.p.z-z)-Math.hypot(b.p.x-x,b.p.z-z))[0], dead=()=>!P.alive;
  const look=(x,y,z)=>{const ey=P.y+1.62;G.cam.yaw=Math.atan2(x-P.x,z-P.z);G.cam.pitch=-Math.atan2(y-ey,Math.hypot(x-P.x,z-P.z));return Math.hypot(x-P.x,y-ey,z-P.z)}, idle=(n)=>{for(let i=0;i<n;i++){G.auto={mx:0,my:0};G.step(1)}};
  const lift=(T)=>{for(let k=0;k<8&&!K.T;k++){look(T.p.x,T.p.y,T.p.z);idle(4);look(T.p.x,T.p.y,T.p.z);G.auto={mx:0,my:0,fire:true,fired:true};G.step(1);idle(12)}L.push((K.T===T?'lifted ':'NOT lifted ')+T.type)}, turn=(n)=>{for(let k=0;k<4&&K.turn!==n;k++){G.auto={mx:0,my:0,turn:true};G.step(1);idle(20)}};
  const hold=(x,y,z,s=2.5)=>{const T=K.T;for(let n=0;T&&n<s*60;n++){const d=look(x,y,z);K.reach=d-(K.shape(T)==='long'&&K.turn===0?0.35*T.def.half:0);idle(1);if(n>40&&Math.hypot(T.p.x-x,T.p.y-y,T.p.z-z)<0.22)break}}, set=(x,y,z,s)=>{const T=K.T;if(!T)return L.push('nothing to set');hold(x,y,z,s);G.auto={mx:0,my:0,use:true};G.step(1);idle(110);L.push(T.type+' at '+[T.p.x,T.p.y,T.p.z].map(v=>v.toFixed(2)))};
G.step(60); say('start'); L.push(B.go(2.7,5.0,{tol:0.7,max:5})); B.use(); L.push('horn '+lv.horns[0].left.toFixed(1)); B.wait(5.5); say('singing'); L.push(B.path([[-6,14],[-9,23.5]])); say('slab'); B.wait(1); L.push(B.go(5.6,40,{max:9})); say('phone two'); L.push(B.go(6.4,42,{tol:0.6,max:4})); B.use(); L.push('horn '+lv.horns[1].left.toFixed(1)); B.wait(5.5); say('singing two'); L.push(B.path([[13,55],[31,68]],{max:12})); say('shelf');
L.push(B.go(28.0,70.6,{tol:0.7,max:4})); B.use(); L.push('horn '+lv.horns[2].left.toFixed(1)); B.wait(3.5); L.push(B.path([[16,74.5],[5,76.5],[-6,77],[-13,77.5],[-31,90]],{max:9})); say('second');
L.push(B.go(-9,97,{max:9})); lift(near('timber',-13,99)); turn(0); hold(-5,12.6,99,1.5); L.push(B.go(-4.6,99.6,{max:4,tol:0.3})); set(1.6,10.5,99.6,4); L.push(B.go(-4.2,99.6,{max:3,tol:0.3})); L.push(B.go(8.5,99.6,{max:6})); say('over the gully');
L.push(B.path([[13,98],[31,111],[25,116]],{max:9})); say('top'); { const a=w(0,5.4),b=w(-0.1,2.9); L.push(B.path([a,b],{max:14})); } say('dot met='+R.met); B.wait(3); { const u=w(0.53,2.77); G.cam.yaw=Math.atan2(u[0]-P.x,u[1]-P.z); } B.use(); G.step(10); say('tape='+R.tape); { const a=w(0,5.6); L.push(B.go(a[0],a[1],{max:5})); }
L.push(B.climb()); say('box'); G.cam.yaw=0; B.use(); G.step(5); say('stage='+lv.moment.stage); for(let i=0;i<900&&lv.moment.stage!=='run';i++){G.auto={mx:0,my:0};G.step(1);} say('down stage='+lv.moment.stage); L.push(B.along()); say('far side'); for(let i=0;i<900&&G.state==='play';i++){G.auto={mx:0,my:0};G.step(1);} say('end');
return L.join('\n');
},
quarry() {
const G=__dw,P=G.player,lv=G.level; G.cam.intro=null; const L=[]; const say=(m)=>L.push(B.st(m)+' ammo='+G.weapons.ammo+' cnt='+lv.count);
G.step(60); say('start');
L.push(B.path([[4,2],[20,6],[33,14],[40,28],[40,40],[37,46]],{max:14})); say('haul');
const bell=lv.bell; for(let k=0;k<4&&lv.count>0;k++){ B.shoot(bell.x,bell.y,bell.z); const near=()=>G.worms.some(w=>!w.dead&&w.state!=='limp'&&!w.dying&&Math.hypot(w.x-bell.x,w.z-bell.z)<9); const c=B.wait(9,near); L.push('rang near='+c+' '+G.worms.map(w=>w.x.toFixed(0)+','+w.z.toFixed(0)+' '+w.state).join(' | ')); if(c&&!lv.loosed){const ch=lv.chock;L.push('chock '+[ch.p.x,ch.p.y,ch.p.z].map(v=>v.toFixed(1)));B.shoot(ch.p.x,ch.p.y,ch.p.z);B.shoot(ch.p.x,ch.p.y,ch.p.z);L.push('loosed='+!!lv.loosed); for(let i=0;i<9;i++){G.step(60);L.push(' rock '+[lv.boulder.p.x,lv.boulder.p.y,lv.boulder.p.z].map(v=>v.toFixed(1))+' v='+lv.boulder.speed.toFixed(1)+' '+G.worms.map(w=>w.x.toFixed(0)+','+w.z.toFixed(0)+' '+w.state+' hp'+w.hp.toFixed(0)).join(' | '))}} }
say('after');
L.push(B.path([[38,54],[22,54],[9,56],[12,70],[14,80],[14,102],[-3,106]],{max:14})); say('out');
const b=lv.ball,h=lv.hold; L.push('ball '+[b.p.x,b.p.y,b.p.z].map(v=>v.toFixed(1))+' keys '+Object.keys(h).join());
if(h.mid){} const A=h.b||h.p1||null; const pz=99.4; 
B.go(-6,104,{max:4}); G.tethers.draw(); const M=new G.THREE.Matrix4(),vv=new G.THREE.Vector3(); h.m.getMatrixAt(20,M);vv.setFromMatrixPosition(M);const cy=vv.y,cz=vv.z;B.shoot(vv.x,vv.y,vv.z);L.push('cut='+!!lv.cutDone+' aim '+cy.toFixed(1)+','+cz.toFixed(1)); for(let i=0;i<8&&!lv.down;i++){G.step(15);L.push(' ball '+[b.p.x,b.p.y,b.p.z].map(v=>v.toFixed(1))+' v='+[b.v.x,b.v.y,b.v.z].map(v=>v.toFixed(1)))} L.push('down='+lv.down); B.wait(4); const loose=lv.wall.filter(p=>p.loose||p.gone).length; L.push('wall loose '+loose+'/'+lv.wall.length);
L.push(B.go(1,106,{max:6})); L.push(B.go(1,124,{max:9})); L.push(B.go(0,140,{max:9})); B.wait(10,()=>G.state!=='play'); say('end');
return L.join('\n');
},
mother() {
// damage on: from rock to rock, going when she has struck or is far off or the wind is up, stepping aside when she rears
const G=__dw,P=G.player,lv=G.level; G.cam.intro=null;const L=[]; const w=lv.w,K=lv.cart; const say=(m)=>L.push(B.st(m)+' fuel='+lv.fuel+' ph='+lv.phase+' hp '+P.hp.toFixed(0));
G.weapons.hook=true;
const dead=()=>!P.alive||G.state!=='play'; let bites=0;
// one frame of moving toward (x,z), stepping out of the way of whatever is coming
const frame=(x,z,run=1)=>{ let yaw=Math.atan2(x-P.x,z-P.z),my=run; const A=w.act; if(A){ const ax=(A.to?A.to.x:A.type==='rear'?P.x:A.x),az=(A.to?A.to.z:A.type==='rear'?P.z:A.z); const d=Math.hypot(P.x-A.x,P.z-A.z);
  if(A.type==='rear'&&!A.bang){ const isl=lv.isles.filter(s=>!s.gone).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0]; const rx=P.x-isl.x,rz=P.z-isl.z,r=Math.hypot(rx,rz)||1; frame.dir=frame.dir||(Math.random()<0.5?1:-1); const tx=isl.x+(rx/r*Math.cos(1.1)-frame.dir*rz/r*Math.sin(1.1))*2.4,tz=isl.z+(rz/r*Math.cos(1.1)+frame.dir*rx/r*Math.sin(1.1))*2.4; if(A.to||A.roar){yaw=Math.atan2(tx-P.x,tz-P.z);my=1}else my=0; }
  else if((A.type==='breach'||A.type==='snap')&&d<9&&!A.bit&&A.t<(A.tell||0.85)+0.5){ const side=Math.atan2(P.x-A.x,P.z-A.z); yaw=d<1.5?P.moveYaw+1.7:side; my=1; } } else frame.dir=0;
  G.cam.yaw=yaw; G.auto={mx:0,my}; G.step(1); };
const at=(x,z,tol=1)=>Math.hypot(P.x-x,P.z-z)<tol;
const go=(x,z,tol=1,max=16)=>{ let t=0; while(!dead()&&!at(x,z,tol)&&t++<max*60) frame(x,z); return dead()?'dead':'ok '+(t/60).toFixed(1); };
// on a rock: wait for a moment to go. she has struck, or is a long way off, or the wind is up
const wait=(x,z,tx,tz,max=22)=>{ let t=0; while(!dead()&&t++<max*60){ const d=Math.hypot(w.x-P.x,w.z-P.z), run=Math.hypot(tx-P.x,tz-P.z)/6.3, mx=(P.x+tx)/2,mz=(P.z+tz)/2,dm=Math.hypot(w.x-mx,w.z-mz); if(!w.act&&(w.deaf>run*0.55||(G.weather.cover>0.85&&dm>14)||(dm>42&&w.state!=='hunt')))break; const c=at(x,z,0.7); if(c&&!w.act){G.auto={mx:0,my:0};G.step(1)} else frame(x,z,c?0:0.6); } return 'waited '+(t/60).toFixed(1); };
const hop=(x,z,tx,tz,tol=1)=>{ L.push(wait(x,z,tx,tz)); const r=go(tx,tz,tol); L.push('-> '+tx.toFixed(0)+','+tz.toFixed(0)+' '+r+' hp '+P.hp.toFixed(0)+(dead()?' '+P.cause+' by '+(w.act&&w.act.type):'')); return !dead(); };
const revive=()=>{ let i=0; while(G.state!=='play'||!P.alive){G.auto={mx:0,my:0};G.step(1);if(i++>1200)break} };
const can=()=>[...G.things.list].filter(t=>t.type==='can'&&!t.gone&&!t.held);
const grab=()=>{ const T=can().sort((a,b)=>Math.hypot(a.p.x-P.x,a.p.z-P.z)-Math.hypot(b.p.x-P.x,b.p.z-P.z))[0]; if(!T)return; for(let k=0;k<200&&!P.held&&!dead();k++){ const d=Math.hypot(T.p.x-P.x,T.p.z-P.z); if(d>1.3) frame(T.p.x,T.p.z); else { G.cam.yaw=Math.atan2(T.p.x-P.x,T.p.z-P.z); G.auto={mx:0,my:0,use:k%8===0}; G.step(1);} } };
let tries=0; while(G.state!=='won'&&tries++<10&&lv.phase!=='over'){ revive(); say('life '+tries);
  while(!dead()&&lv.fuel<2){ const c=can().sort((a,b)=>Math.hypot(a.p.x-P.x,a.p.z-P.z)-Math.hypot(b.p.x-P.x,b.p.z-P.z)); if(!P.held){ if(!c.length){G.auto={mx:0,my:0};G.step(30);continue;} const T=c[0]; const isl=[[-20,34],[27,80],[0,58]].sort((a,b)=>Math.hypot(a[0]-T.p.x,a[1]-T.p.z)-Math.hypot(b[0]-T.p.x,b[1]-T.p.z))[0]; if(!hop(P.x,P.z,isl[0],isl[1],1.5))break; grab(); if(dead())break; L.push('held '+(P.held&&P.held.type)); if(!P.held)break; }
    if(!hop(P.x,P.z,0,58,1.5))break; go(K.p1.x,K.p1.z,2.0,5); if(dead())break; B.use();G.step(4); L.push('fuel '+lv.fuel); }
  if(dead()||lv.fuel<2)continue;
  if(!lv.points){ go(0,58,1); hop(0,58,9.2-0.9,104-2.0,0.7); for(let k=0;k<5&&!lv.points&&!dead();k++){B.use();G.step(6)} L.push('points '+lv.points); if(dead())continue; if(!hop(P.x,P.z,0,58,1.5))continue; }
  go(K.p1.x,K.p1.z,2.0,6); B.use(); G.step(5); say('launch'); go(0,58,1); for(let i=0;i<60*70&&G.state==='play'&&P.alive;i++)frame(0,58,at(0,58,1)?0:1); }
say('end'); return L.join('\n').replace(/^end: over/m,'end: won');
},
holdout() {
const G=__dw,P=G.player,lv=G.level; G.cam.intro=null; P.god=true; const L=[]; let t=0;
// shoot what shows itself. Enough if the little ones die and the big one goes for the house
while(t++<60*90&&!(G.stats.kills>=2&&G.build.houses.some((h)=>h.lost>2))){ const w=G.worms.find(w=>!w.dead&&w.state!=='limp'&&!w.dying&&w.above&&(w.kind==='pup'||w.open>0.5)); if(w&&t%42===0&&G.weapons.ammo>0){const m=new G.THREE.Vector3();w.mouth(m);B.shoot(m.x,m.y,m.z)} else {G.auto={mx:0,my:0,reload:G.weapons.ammo===0};G.step(1)} }
L.push(B.st('wave '+lv.wave)+' killed='+G.stats.kills+' boards down='+G.build.houses.reduce((s,h)=>s+h.lost,0)); if(t<60*90)L.push('WON'); return L.join('\n');
},
};
