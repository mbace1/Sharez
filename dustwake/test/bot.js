// bot.js — somebody to play the game. It runs inside the page, steps the clock itself
// (?hold), and gets through each chapter the way a person is meant to: over the
// stones, past the decoys, up the crates, with the bell, the boulder and the cart.
// Chapter five is walked with damage off: it is there to prove the way through works.
// the bot: walks to places, jumps, throws
window.B={G:__dw,log:[],
 go(x,z,{tol=0.6,max=20,sneak=false,run=1,until=null,jumpAt=null}={}){const G=this.G,P=G.player;let t=0;while(t<max){if(!P.alive||G.state!=='play')return 'dead:'+P.cause;if(until&&until())break;const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d<tol)break;G.cam.yaw=Math.atan2(dx,dz);const o={mx:0,my:run,sneak,jump:false};if(jumpAt&&jumpAt(P)){o.jump=true;jumpAt=null}G.auto=o;G.step(1);t+=1/60}G.auto={mx:0,my:0,sneak};return t>=max?'timeout '+P.x.toFixed(1)+','+P.z.toFixed(1):'ok '+t.toFixed(1)},
 wait(s,f){const G=this.G;G.auto={mx:0,my:0};let t=0;while(t<s){if(f&&f())return true;G.step(1);t+=1/60}return !f},
 // run toward x,z and jump when the ground ahead drops away
 hop(x,z,opt={}){const G=this.G,P=G.player;let was=true;return this.go(x,z,{tol:1.0,...opt,until:()=>false,jumpAt:null,...{}} )},
 leap(x,z,{edge=0.55,max=8}={}){const G=this.G,P=G.player;let t=0;while(t<max){if(!P.alive)return 'dead:'+P.cause;const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d<0.9&&P.ground)break;const yaw=Math.atan2(dx,dz);G.cam.yaw=yaw;let jump=false;if(P.ground&&!P.onSand){const ax=P.x+Math.sin(yaw)*edge,az=P.z+Math.cos(yaw)*edge;const f=G.world.floor(ax,P.y+0.6,az);if(!f||f.y<P.y-0.4)jump=true}G.auto={mx:0,my:1,jump};G.step(1);t+=1/60}G.auto={mx:0,my:0};return (t>=max?'timeout ':'ok ')+t.toFixed(1)+' '+P.x.toFixed(1)+','+P.y.toFixed(1)+','+P.z.toFixed(1)+' '+P.surface},
 grab(type){const G=this.G,P=G.player;const T=[...G.things.list].filter(t=>t.type===type&&!t.gone).sort((a,b)=>Math.hypot(a.p.x-P.x,a.p.z-P.z)-Math.hypot(b.p.x-P.x,b.p.z-P.z))[0];if(!T)return 'none';const r=this.go(T.p.x,T.p.z,{tol:1.2,max:6});G.cam.yaw=Math.atan2(T.p.x-P.x,T.p.z-P.z);let n=0;while(!P.held&&n<8){G.cam.yaw=Math.atan2(T.p.x-P.x,T.p.z-P.z);G.auto={mx:0,my:0,use:true};G.step(2);n++;if(!P.held)G.step(8)}return r+' held:'+(P.held&&P.held.type)+' tries '+n+' T@'+[T.p.x,T.p.y,T.p.z].map(v=>v.toFixed(1))+' P@'+[P.x,P.y,P.z].map(v=>v.toFixed(1))},
 toss(yaw,pitch=0.0){const G=this.G;G.cam.yaw=yaw;G.cam.pitch=pitch;G.auto={mx:0,my:0,fire:true,fired:true};G.step(20);G.auto={mx:0,my:0,fire:false};G.step(3)},
 use(){const G=this.G;G.auto={mx:0,my:0,use:true};G.step(2);G.auto={mx:0,my:0}},
 st(m){const i=this.G.info();const s=`${m}: ${i.state} cp${i.cp} (${i.x},${i.y},${i.z}) ${i.surf} held=${i.held} tnt=${i.sticks} deaths=${i.deaths} t=${i.t} w=${i.worms.map(w=>w.s+(w.a?'/'+w.a:'')+'@'+w.x+','+w.z).join(' ')}`;this.log.push(s);return s}};

Object.assign(B,{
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
L.push(B.grab('fuel')); G.cam.yaw=0; L.push(B.go(-3.0,201.5,{max:4,tol:0.8})); B.toss(-1.1,-0.2); say('threw drum'); for(let i=0;i<14&&!lv.open;i++){B.wait(1);} say('open='+lv.open); B.wait(3); const g=lv.gate; L.push('gate at '+[g.p.x,g.p.y,g.p.z].map(v=>v.toFixed(1)));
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
say('ride over shots='+shots); B.wait(3); say('after'); L.push(B.go(0,285,{max:12,tol:1.5})); say('truck'); B.use(); G.step(10); say('end');
return L.join('\n');
},
quarry() {
const G=__dw,P=G.player,lv=G.level; G.cam.intro=null; const L=[]; const say=(m)=>L.push(B.st(m)+' ammo='+G.weapons.ammo+' cnt='+lv.count);
G.step(60); say('start');
L.push(B.path([[4,2],[20,6],[33,14],[40,28],[40,40],[37,46]],{max:14})); say('haul');
const bell=lv.bell; for(let k=0;k<4&&lv.count>0;k++){ B.shoot(bell.x,bell.y,bell.z); const near=()=>G.worms.some(w=>!w.dead&&w.state!=='limp'&&!w.dying&&Math.hypot(w.x-bell.x,w.z-bell.z)<9); const c=B.wait(9,near); L.push('rang near='+c+' '+G.worms.map(w=>w.x.toFixed(0)+','+w.z.toFixed(0)+' '+w.state).join(' | ')); if(c&&!lv.loosed){const ch=lv.chock;L.push('chock '+[ch.p.x,ch.p.y,ch.p.z].map(v=>v.toFixed(1)));B.shoot(ch.p.x,ch.p.y,ch.p.z);B.shoot(ch.p.x,ch.p.y,ch.p.z);L.push('loosed='+!!lv.loosed); for(let i=0;i<9;i++){G.step(60);L.push(' rock '+[lv.rock.p.x,lv.rock.p.y,lv.rock.p.z].map(v=>v.toFixed(1))+' v='+lv.rock.speed.toFixed(1)+' '+G.worms.map(w=>w.x.toFixed(0)+','+w.z.toFixed(0)+' '+w.state+' hp'+w.hp.toFixed(0)).join(' | '))}} }
say('after');
L.push(B.path([[38,54],[22,54],[9,56],[12,70],[14,80],[14,102],[-3,106]],{max:14})); say('out');
const b=lv.ball,h=lv.hold; L.push('ball '+[b.p.x,b.p.y,b.p.z].map(v=>v.toFixed(1))+' keys '+Object.keys(h).join());
if(h.mid){} const A=h.b||h.p1||null; const pz=99.4; 
B.go(-6,104,{max:4}); G.tethers.draw(); const M=new G.THREE.Matrix4(),vv=new G.THREE.Vector3(); h.m.getMatrixAt(20,M);vv.setFromMatrixPosition(M);const cy=vv.y,cz=vv.z;B.shoot(vv.x,vv.y,vv.z);L.push('cut='+!!lv.cutDone+' aim '+cy.toFixed(1)+','+cz.toFixed(1)); for(let i=0;i<8&&!lv.down;i++){G.step(15);L.push(' ball '+[b.p.x,b.p.y,b.p.z].map(v=>v.toFixed(1))+' v='+[b.v.x,b.v.y,b.v.z].map(v=>v.toFixed(1)))} L.push('down='+lv.down); B.wait(4); const loose=lv.wall.filter(p=>p.loose||p.gone).length; L.push('wall loose '+loose+'/'+lv.wall.length);
L.push(B.go(1,106,{max:6})); L.push(B.go(0,126,{max:9})); say('end');
return L.join('\n');
},
mother() {
const G=__dw,P=G.player,lv=G.level; G.cam.intro=null;const L=[]; const w=lv.w,K=lv.cart; const say=(m)=>L.push(B.st(m)+' fuel='+lv.fuel+' ph='+lv.phase);
P.god=true;P.knock=()=>{};P.hurt=()=>{};
const to=(x,z,o)=>L.push('to '+[x.toFixed(0),z.toFixed(0)]+' '+B.go(x,z,{max:14,tol:1.0,...o}));
to(-20,33);L.push(B.grab('can'));to(0,57);to(K.p1.x,K.p1.z,{tol:2.2});B.use();G.step(5);say('p1');to(27,79);L.push(B.grab('can'));to(K.p1.x,K.p1.z,{tol:2.2});B.use();G.step(5);say('p2');
to(9.2,103);for(let i=0;i<4&&!lv.points;i++){B.use();G.step(20)}say('points='+lv.points+' held='+(P.held&&P.held.type));
to(K.p1.x,K.p1.z,{tol:2.2});B.use();G.step(5);say('launch');to(0,57);
for(let i=0;i<60&&G.state==='play';i++){G.auto={mx:0,my:0};G.step(60); if(i%3===0||lv.phase==='over')L.push('t'+i+' s='+K.s.toFixed(0)+'/'+K.track.len.toFixed(0)+' v='+K.v.toFixed(1)+' '+lv.phase+' w '+[w.H.x,w.H.y,w.H.z].map(v=>v.toFixed(0))+' '+w.state+' '+(w.act&&w.act.type)+' cart '+[K.p1.x,K.p1.y,K.p1.z].map(v=>v.toFixed(0)));}
say('end'); return L.join('\n');
},
holdout() {
const G=__dw,P=G.player,lv=G.level; G.cam.intro=null; P.god=true; const L=[]; let t=0;
// shoot what shows itself. Enough if the little ones die and the big one goes for the house
while(t++<60*90&&!(G.stats.kills>=2&&G.build.houses.some((h)=>h.lost>2))){ const w=G.worms.find(w=>!w.dead&&w.state!=='limp'&&!w.dying&&w.above&&(w.kind==='pup'||w.open>0.5)); if(w&&t%42===0&&G.weapons.ammo>0){const m=new G.THREE.Vector3();w.mouth(m);B.shoot(m.x,m.y,m.z)} else {G.auto={mx:0,my:0,reload:G.weapons.ammo===0};G.step(1)} }
L.push(B.st('wave '+lv.wave)+' killed='+G.stats.kills+' boards down='+G.build.houses.reduce((s,h)=>s+h.lost,0)); if(t<60*90)L.push('WON'); return L.join('\n');
},
};
