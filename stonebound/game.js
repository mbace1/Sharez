import * as T from './vendor/three.module.min.js'
import R from './vendor/rapier.js'
await R.init()
const scene=new T.Scene(), camera=new T.OrthographicCamera(), renderer=new T.WebGLRenderer({antialias:true})
const canvas=renderer.domElement, head=document.querySelector('header'), foot=document.querySelector('footer'), stop=document.querySelector('#stop')
document.body.prepend(canvas)
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
camera.position.set(12,19,16);camera.lookAt(0,0,0)
scene.add(new T.HemisphereLight(0xfffaff,0xffd5bd,1.8))
const sun=new T.DirectionalLight(0xffefd6,2.1)
sun.position.set(-5,9,3);scene.add(sun)
const cube=new T.BoxGeometry(), cone=new T.ConeGeometry(.65,1,6), rock=new T.DodecahedronGeometry(.55), barrel=new T.CylinderGeometry(.5,.5,1,10)
const materials=new Map(), landscape=new T.Group()
scene.add(landscape)
function part(parent,x,y,z,w,h,d,color,shape=cube,spin=0){
 if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,flatShading:true}))
 const m=new T.Mesh(shape,materials.get(color))
 m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=spin;parent.add(m);return m
}
function batch(){
 const groups=new Map()
 for(const m of landscape.children){
 const key=m.geometry.id+'-'+m.material.id
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push(m)
 }
 landscape.clear()
 for(const a of groups.values()){
 const mesh=new T.InstancedMesh(a[0].geometry,a[0].material,a.length)
 a.forEach((m,i)=>{m.updateMatrix();mesh.setMatrixAt(i,m.matrix)})
 landscape.add(mesh)
 }
}
function resize(){
 let w=innerWidth,h=innerHeight,wide=h<=540&&w>h
 renderer.setSize(w,h)
 let top=wide?0:head.getBoundingClientRect().bottom,bottom=wide?h:foot.getBoundingClientRect().top
 let scale=Math.min(w*(wide?.51:.98)/16.6,(bottom-top)/13.7)
 scale=Math.max(6,scale)
 camera.left=-w/2/scale;camera.right=-camera.left
 camera.top=(top+bottom)/2/scale;camera.bottom=camera.top-h/scale
 camera.updateProjectionMatrix()
}
window.onresize=resize
new ResizeObserver(resize).observe(foot)
const world=new R.World({x:0,y:-16,z:0})
world.createCollider(R.ColliderDesc.cuboid(30,.1,30).setTranslation(0,-.1,0))
const rubble=[]
function smash(x,z,color){
 for(let i=0;i<8;i++){
 const y=.3+i*.2,b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,y,z))
 world.createCollider(R.ColliderDesc.cuboid(.16,.11,.14).setRestitution(.4),b)
 b.setLinvel({x:Math.random()*6-3,y:Math.random()*4,z:Math.random()*6-3},true)
 b.setAngvel({x:6,y:i,z:4},true)
 rubble.push({b,m:part(scene,x,y,z,.32,.22,.28,color),life:2})
 }
}
const cells=Array.from({length:121},(_,i)=>i),X=i=>i%11-5,Z=i=>Math.floor(i/11)-5
const sites=[60,64,16,56],wood='#844d32',cream='#ffe2ad',red='#bc3c38',blue='#265ba9'
const rnd=a=>a[Math.floor(Math.random()*a.length)]
let honors=0,noticeFinal=false
try{honors=Number(localStorage.stonebound)||0}catch{}
let wave,stage,coast,walls,guns,owned,enemy=[],shots=[],hp,power,speed,armor,time,cool,spawn,paused,piece,weapon,stock,selected,notice
const shapes=[[0,1],[0,1,11],[0,1,-1],[0,11,12],[0]]
const weapons=['Cannon','Ballista','Catapult','Trebuchet']
function territory(){
 const open=new Set(cells.filter(i=>Math.max(Math.abs(X(i)),Math.abs(Z(i)))===5&&!walls.has(i)))
 for(const i of open)for(const j of [i-11,i+11,i-1,i+1]){
 if(j>=0&&j<121&&Math.abs(X(i)-X(j))<=1&&!walls.has(j))open.add(j)
 }
 owned=new Set(cells.filter(i=>!walls.has(i)&&!open.has(i)))
}
function flag(g,x,y,z,c){
 part(g,x,y+.42,z,.045,.95,.045,wood)
 part(g,x+.28,y+.72,z,.55,.31,.05,c)
}
function draw(){
 territory()
 landscape.children.forEach(m=>m.dispose());landscape.clear()
 const box=(...args)=>part(landscape,...args)
 scene.background=new T.Color(coast?'#62bdca':'#a0bd83')
 let seed=92
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let n=0;n<550;n++){
 let x=rand()*36-18,z=rand()*36-18
 if(Math.max(Math.abs(x),Math.abs(z))<5.8)continue
 if(coast)box(x,-.33,z,.2+rand(),.025,.06,n%3?'#8ddadb':'#d4f5e1')
 else if(n%4===0){
 box(x,-.1,z,.2,1,.2,wood)
 box(x,.65,z,1,1+rand(),1,n%3?'#497e62':'#6d9858',cone)
 }
 }
 box(0,-.68,0,11.25,1,11.25,'#b99162')
 for(const i of cells){
 const x=X(i),z=Z(i),held=owned.has(i)
 box(x,-.1,z,.984,.2,.984,held?'#96ce99':(x*7+z*13)%3?'#afc876':'#c3d58a')
 if(walls.has(i)){
 box(x+.11,.012,z-.08,1.06,.02,1.04,'#79915c')
 const c=walls.get(i)===1?'#bd8e6e':'#f3d9ae'
 box(x,.27,z,.98,.53,.98,c)
 for(let a of [-.32,.32])for(let b of [-.32,.32])box(x+a,.63,z+b,.31,.24,.31,c)
 }else if(sites.includes(i)){
 let c=held?blue:'#b46743'
 if(i===56){
 for(let k=-1;k<=1;k++)box(x+k*.25,.27,z,.4,.58,.48,'#988478',rock)
 flag(landscape,x,.45,z,c)
 }else{
 box(x,.52,z,.92,1.04,.92,cream)
 box(x,.45,z+.47,.3,.65,.05,wood)
 box(x,1.35,z,1.15,.85,1.15,c,cone)
 if(i===60)for(const a of [-.51,.51])for(const b of [-.51,.51]){
 box(x+a,.69,z+b,.42,1.4,.42,cream,barrel)
 box(x+a,1.65,z+b,.57,.72,.57,blue,cone)
 }
 flag(landscape,x,1.7,z,c)
 }
 }else if(guns.has(i)){
 box(x,.18,z,.78,.36,.67,held?blue:wood)
 const t=guns.get(i)
 box(x,.57,z,.36,1,.36,'#344055',barrel).rotation.x=-1
 if(t)box(x,.62,z-.19,.94,.13,.14,wood)
 }else if(Math.max(Math.abs(x),Math.abs(z))===5&&(i%4===0)){
 box(x,.25,z,.17,.5,.17,wood);box(x,.78,z,.72,1.06,.72,'#3b7856',cone)
 }else if(i%3===0)box(x+.22,.04,z,.13,.09,.13,'#fff2bb',rock)
 }
 batch()
}
function unit(type,x,z){
 const g=new T.Group(),p=(...a)=>part(g,...a)
 scene.add(g);g.position.set(x,0,z)
 if(type===0){
 p(0,.15,0,1.65,.65,.95,wood,rock);p(0,.95,0,.07,1.6,.07,wood)
 p(0,1.11,0,1,.88,.09,red);p(0,1.1,.06,.17,.87,.03,cream)
 }else if(type===1){
 p(0,.38,0,.62,.75,.6,red);p(0,.91,0,.59,.56,.59,'#727683',barrel)
 p(0,.95,0,.23,.75,.24,red)
 }else{
 p(0,.4,0,.96,.8,.9,wood)
 p(0,.85,0,1,.21,1,red)
 if(type===2)p(0,1.21,0,.2,1.6,.2,wood).rotation.z=.62
 else p(0,1.35,0,.78,1,.78,wood)
 flag(g,0,1.65,0,red)
 }
 enemy.push({g,type,h:1+Math.floor(wave/4)+(type===3?1:0),wait:2.5})
}
function reset(){
 noticeFinal=false;ghost.clear();wave=1;hp=5;power=1;speed=1;armor=2;coast=true;paused=false
 map()
}
function clear(){
 for(const e of enemy)scene.remove(e.g)
 for(const s of shots)scene.remove(s.m)
 enemy=[];shots=[]
}
function map(){
 clear();walls=new Map();guns=new Map([[71,0]])
 for(const i of cells)if(Math.max(Math.abs(X(i)),Math.abs(Z(i)))===2)walls.set(i,armor)
 draw()
}
function action(label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;foot.append(b)
}
function message(s){foot.innerHTML='<p>'+s+'</p>'}
function title(){
 stage='title';stop.hidden=true
 head.innerHTML='<small>◆ &nbsp; The nine sieges &nbsp; ◆</small><h1>STONEBOUND</h1>'
 message('Hold the blue keep. Capture the valley.<small>'+honors+' honors · '+(honors>=9?'All banners unlocked':honors>=6?'Next · Highland kingdom at 9':honors>=3?'Next · Captain Ada at 6':'Next · Trebuchet at 3')+'</small>')
 action('Start campaign',()=>{reset();if(honors>=6)choose();else build()})
 action('How to play',guide)
 for(let i=0;i<4;i++)unit(0,-4+i*2.7,-6)
 resize()
}
function guide(){
 message('Close a ring around your keep. Extend it to the north village for extra time, east fort for a gun or west quarry for stronger walls. Tap enemies to fire. Each exposed keep hit costs a shield. Survive nine waves.')
 action('Back',()=>{clear();title()})
}
function choose(){
 message('Choose your commander')
 action('Ada · +2 shields',()=>{hp+=2;kingdom()})
 action('Rowan · faster fire',()=>{speed*=1.18;kingdom()})
}
function kingdom(){
 if(honors<9)return build()
 message('Choose your kingdom')
 action('Coast · +1 damage',()=>{power++;build()})
 action('Highlands · +1 stone',()=>{coast=false;armor++;map();build()})
}
function hud(){
 head.innerHTML='<small>'+(coast?'Saltwind Bay':'Briar Vale')+' · '+wave+' / 9</small>'+stage+' &nbsp; '+Math.ceil(time)+'s &nbsp; ♜ '+hp
}
function build(){
 stage='Fortify';stop.hidden=false;time=30+(owned.has(16)?8:0);piece=[0,1];selected=null;notice='';preview();controls()
}
function arm(){
 if(!owned.has(60)){notice='Seal the blue keep first';controls();return}
 if(noticeFinal)return reward()
 stage='Arm';weapon=0;stock=owned.has(64)?2:1;time=12;preview();controls()
}
function fight(){
 battery=[...guns].filter(([i])=>owned.has(i));stage="Battle";time=47;spawn=0;cool=0;preview();controls()
}
function controls(){
 hud()
 if(paused){
 message('Siege paused');action('Resume',pause);action('Quit run',()=>{reset();title()});return
 }
 if(stage==='Fortify'){
 message((notice|| (owned.has(60)?'Keep secure':'Breach! Close the ring'))+' · Tap a tile to preview, then place.')
 action(selected===null?(noticeFinal?'Secure keep':'Arm guns'):'Place',selected===null?arm:place)
 action('Rotate',()=>{piece=piece.map(d=>-(X(d+60))*11+Z(d+60));preview()})
 action('Swap',()=>{piece=shapes[(shapes.indexOf(piece)+1)%shapes.length];preview()})
 if(selected!==null)action('Cancel',()=>{selected=null;preview();controls()})
 }else if(stage==='Arm'){
 message('Tap enclosed grass to deploy · '+stock+' left')
 action(weapons[weapon]+' ↻',()=>{weapon=(weapon+1)%(honors>=3?4:3);controls()})
 action('Battle',fight)
 }else message('Tap red units to fire · Each active gun fires in turn')
 resize()
}
const ghost=new T.Group();scene.add(ghost)
function legal(){
 return selected!==null&&piece.every(d=>{
 let i=selected+d
 return i>=0&&i<121&&Math.abs(X(i)-X(selected))<=2&&!sites.includes(i)&&!guns.has(i)&&!walls.has(i)
 })
}
function preview(){
 ghost.clear()
 if(stage!=='Fortify'||selected===null)return
 for(const d of piece){
 let i=selected+d
 if(i>=0&&i<121)part(ghost,X(i),.33,Z(i),.94,.66,.94,legal()?'#ffd334':'#e53535')
 }
}
function place(){
 if(!legal()){notice='Choose empty tiles';controls();return}
 for(const d of piece)walls.set(selected+d,armor+(owned.has(56)?1:0))
 selected=null;piece=rnd(shapes);notice='';draw();preview();controls()
}
function pause(){paused=!paused;controls()}
stop.onclick=pause
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!stop.hidden&&!paused)pause()})
function finish(win){
 clear();ghost.clear();stop.hidden=true;stage='end'
 head.innerHTML='<h1>'+(win?'Victory':'Keep fallen')+'</h1>'
 message('Siege '+wave+' of 9 · '+honors+' permanent honors')
 action('New run',()=>{reset();title()})
}
function reward(){
 clear();stage='reward';stop.hidden=true;honors++
 try{localStorage.stonebound=honors}catch{}
 if(wave===9)return finish(true)
 head.innerHTML='<small>Siege '+wave+' held</small>Choose a reward'
 message(wave%3===0?'March to a new battlefield':'Prepare for the next assault')
 const choices=[['Iron shot +1',()=>power++],['Fire rate +20%',()=>speed*=1.2],['Shields +2',()=>hp+=2],['New walls +1',()=>armor++]]
 choices.splice(Math.floor(Math.random()*4),1)
 for(const [name,fn] of choices)action(name,()=>{
 fn();wave++;if(wave%3===1){coast=!coast;map()}build()
 })
}
const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0)
let nextGun=0,battery=[]
canvas.onpointerdown=e=>{
 if(paused)return
 const mouse=new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
 if(stage==='Battle'){
 if(cool>0)return
 let best=Infinity,target
 for(const u of enemy){
 const p=u.g.position.clone();p.y=.72;p.project(camera)
 const dist=Math.hypot((p.x-mouse.x)*innerWidth,(p.y-mouse.y)*innerHeight)/2
 if(dist<best){best=dist;target=u}
 }
 if(!target||best>Math.max(46,innerWidth/(camera.right-camera.left)*1.3))return
 const active=battery
 if(!active.length)return
 const [i,t]=active[nextGun++%active.length]
 cool=[1,.65,1.3,1.65][t]/speed/Math.sqrt(active.length)
 launch(X(i),Z(i),target,t);return
 }
 ray.setFromCamera(mouse,camera)
 const p=ray.ray.intersectPlane(ground,new T.Vector3())
 if(!p||Math.max(Math.abs(p.x),Math.abs(p.z))>=5.5)return
 const i=60+Math.round(p.x)+11*Math.round(p.z)
 if(stage==='Fortify'){
 if(selected===i)return place()
 selected=i;notice='';preview();controls()
 }else if(stage==='Arm'&&owned.has(i)&&!sites.includes(i)&&!guns.has(i)){
 guns.set(i,weapon);draw();if(--stock===0)fight();else controls()
 }
}
function launch(x,z,target,t){
 shots.push({x,z,target,t,age:0,m:part(scene,x,1,z,.3,.3,.3,t<0?red:'#252739',rock)})
}
function tick(dt){
 time-=dt
 if(Math.ceil(time)!==Math.ceil(time+dt))hud()
 if(time<=0){
 if(stage==='Fortify')return owned.has(60)?arm():finish(false)
 if(stage==='Arm')return fight()
 if(wave===9&&!owned.has(60)){stage='Fortify';time=30;piece=[0];selected=null;noticeFinal=true;notice='Final repair';clear();preview();controls();return}
 return reward()
 }
 if(stage!=='Battle')return
 cool-=dt;spawn-=dt
 if(spawn<=0&&enemy.length<12){
 let a=Math.floor(Math.random()*4),v=Math.random()*9-4.5
 unit(coast&&a===0?0:rnd([1,1,2,3]),[v,-5.7,5.7,v][a],[-5.7,v,v,5.7][a])
 spawn=4.2-wave*.25
 }
 for(const u of enemy){
 const p=u.g.position
 let i=60,dist=Infinity
 for(const j of (owned.has(60)?walls.keys():[])){
 let d=Math.hypot(p.x-X(j),p.z-Z(j))
 if(d<dist){dist=d;i=j}
 }
 if((u.type===1||u.type===3)&&Math.hypot(p.x-X(i),p.z-Z(i))>1){
 p.x+=(X(i)-p.x)*dt*.48;p.z+=(Z(i)-p.z)*dt*.48
 }else if((u.wait-=dt)<=0){
 launch(p.x,p.z,i,-1);u.wait=5.5-wave*.18
 }
 }
 for(const s of [...shots]){
 let hostile=s.t<0,p=hostile?{x:X(s.target),z:Z(s.target)}:s.target.g.position
 let a=Math.min(1,s.age+=dt*(hostile?1.15:2.4))
 s.m.position.set(s.x+(p.x-s.x)*a,.65+Math.sin(a*Math.PI)*2,s.z+(p.z-s.z)*a)
 if(a<1)continue
 scene.remove(s.m);shots.splice(shots.indexOf(s),1)
 if(hostile){
 let i=s.target
 if(!walls.has(i)){if(i===60&&!owned.has(60)){hp--;hud();if(hp<=0)return finish(false)}}
 else{
 walls.set(i,walls.get(i)-1)
 if(!walls.get(i)){walls.delete(i);smash(p.x,p.z,cream)}
 // Battery crews remain on duty until the next build phase.
 draw()
 }
 }else for(const u of [...enemy]){
 if(u!==s.target&&u.g.position.distanceTo(p)>[0,0,1.8,2.4][s.t])continue
 u.h-=power+(s.t===3?2:0)
 if(u.h<=0){smash(u.g.position.x,u.g.position.z,wood);scene.remove(u.g);enemy.splice(enemy.indexOf(u),1)}
 }
 }
}
reset();title()
let last=performance.now(),acc=0
renderer.setAnimationLoop(now=>{
 const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now
 if(!paused){
 if(!stop.hidden)tick(dt)
 acc+=dt
 while(acc>=1/60){if(rubble.length)world.step();acc-=1/60}
 for(let i=rubble.length-1;i>=0;i--){
 const r=rubble[i];r.m.position.copy(r.b.translation());r.m.quaternion.copy(r.b.rotation())
 if((r.life-=dt)<0){world.removeRigidBody(r.b);scene.remove(r.m);rubble.splice(i,1)}
 }
 }
 renderer.render(scene,camera)
})
