import * as T from './vendor/three.module.min.js'
import R from './vendor/rapier.js'
await R.init()
const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,90), renderer=new T.WebGLRenderer({antialias:true})
const canvas=renderer.domElement, head=document.querySelector('header'), foot=document.querySelector('footer'), stop=document.querySelector('#stop')
document.body.prepend(canvas)
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
camera.position.set(12,19,16);camera.lookAt(0,0,0)
scene.add(new T.HemisphereLight(0xfffaff,0xffd5bd,1.32))
const sun=new T.DirectionalLight(0xffefd6,2.5)
sun.position.set(-5,9,3);scene.add(sun)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
sun.castShadow=true
sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-9,right:9,bottom:-9,top:9,near:.1,far:25})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.018
sun.shadow.bias=-.0003
const cube=new T.BoxGeometry(), cone=new T.ConeGeometry(.65,1,6), rock=new T.DodecahedronGeometry(.55), barrel=new T.CylinderGeometry(.5,.5,1,10)
const materials=new Map(), landscape=new T.Group()
scene.add(landscape)
function part(parent,x,y,z,w,h,d,color,shape=cube,spin=0){
 if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,flatShading:true}))
 const m=new T.Mesh(shape,materials.get(color))
 m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=spin;parent.add(m);return m
}
const paint=new T.MeshStandardMaterial({flatShading:true,roughness:.92})
function batch(group){
 const groups=new Map()
 for(const m of group.children){
 if(!groups.has(m.geometry))groups.set(m.geometry,[])
 groups.get(m.geometry).push(m)
 }
 group.clear()
 for(const [shape,a] of groups){
 const mesh=new T.InstancedMesh(shape,paint,a.length)
 a.forEach((m,i)=>{m.updateMatrix();mesh.setMatrixAt(i,m.matrix);mesh.setColorAt(i,m.material.color)})
 mesh.castShadow=mesh.receiveShadow=true
 group.add(mesh)
 }
 renderer.shadowMap.needsUpdate=true
}
function resize(){
 let w=innerWidth,h=innerHeight,wide=h<=540&&w>h
 if(canvas.clientWidth!==w||canvas.clientHeight!==h)renderer.setSize(w,h)
 let top=wide?0:head.getBoundingClientRect().bottom,bottom=wide?h:foot.getBoundingClientRect().top
 let scale=Math.min(w*(wide?.51:.98)/16.6,(bottom-top)/13.7)
 scale=Math.max(6,scale)*(stage==="title"?1.065:.97)*zoom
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
 if(cinematic&&color===cream){focus=.82;fx=x;fz=z}
 shake=.12;burst(x,.4,z,10)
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
const realms=['Saltwind Bay','Amberfields','Twin Bridges','Frostwatch','Crimson Citadel']
let realm=0, angle=.67,goal=.67,zoom=1,shake=0,clock=0
const island=new T.Group(), life=new T.Group(),grid=new T.GridHelper(11,11,0xfff7ce,0xfff7ce)
grid.position.y=.045;grid.material.transparent=true;grid.material.opacity=.55
scene.add(island,life,grid)
const ocean=new T.Mesh(new T.PlaneGeometry(110,110),new T.ShaderMaterial({
 uniforms:{t:{value:0},lava:{value:0}},
 vertexShader:'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 p;uniform float t,lava;
 void main(){
 float r=length(p)+.28*sin(p.x*3.+t)+.24*cos(p.y*4.-t);
 float v=sin(p.x*3.+p.y*11.+t*2.+sin(p.x*2.+t))+cos(p.y*17.-t*1.6+sin(p.x+p.y*2.));
 vec3 c=mix(vec3(.29,.83,.79),vec3(.055,.37,.56),smoothstep(6.,15.,r+.35*v));
 c+=.026*v+.35*smoothstep(1.86,2.,v)+.33*(1.-smoothstep(.0,.13,abs(fract(r*.77-t*.27)-.5)))*(1.-smoothstep(6.,8.5,r));
 gl_FragColor=vec4(mix(c,vec3(.32,.20,.27)+vec3(.54,.17,.01)*max(0.,v-.65),lava),1.);}`
}))
ocean.rotation.x=-Math.PI/2;ocean.position.y=-.54;scene.add(ocean)
const ridge=new T.CylinderGeometry(.56,.59,1,9),roof=new T.ConeGeometry(.74,1,4),disk=new T.CylinderGeometry(.5,.5,1,28)
const moss=['#98bd69','#d5aa51','#81ac72','#e4eff5','#957e70']
const stone=['#f2d6ac','#ddba94','#f7e6c6','#cfae88']
function erase(group){for(const m of group.children)m.dispose?.();group.clear()}
function terrain(){
 erase(island);life.clear()
 let seed=123+realm
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const b=(...a)=>part(island,...a), snow=realm===3, land=moss[realm]
 ocean.material.uniforms.lava.value=realm===4?1:0
 function tree(x,z,s){
 b(x,.43*s,z,.17*s,s,.17*s,wood)
 if(realm===1||realm===0&&rand()<.4){
 for(let k=0;k<4;k++)b(x+Math.sin(k*2)*s*.29,(k===3?1.43:1.04)*s,z+Math.cos(k*2)*s*.25,.99*s,s,.89*s,realm===1?['#c25429','#e7862c','#f0b836'][k%3]:['#497945','#76a040','#a0bc47'][k%3],rock)
 }else for(let k=0;k<3;k++)b(x,(.62+.43*k)*s,z,(1-k*.19)*s,1.15*s,(1-k*.19)*s,snow&&k>0?'#f7ffff':['#205655','#33795f','#549865'][k],cone)
 }
 b(0,-.52,0,11.02,1.04,11.02,land)
 b(0,-.51,0,12.85,.98,12.85,land,disk)
 for(let n=0;n<118;n++){
 let a=n*.0533,r=Math.max(6.23,5.48/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))))+rand()*.28
 let x=Math.cos(a)*r,z=Math.sin(a)*r
 b(x,-.86,z,.7+rand(),1.42+rand()*.22,1.1,['#ae8980','#c8a58d','#deb998'][n%3],ridge,a)
 b(x,-.16,z,.98,.2,1.03,land,ridge,a)
 if(n%4===0)b(x*1.1,-.53,z*1.1,.88,rand()*.95,.8,'#89868a',rock)
 if(n%7===0&&Math.abs(z)<5.3)tree(x,z,.55+rand()*.37)
 }
 if(realm===2){
 for(let side of [-1,1]){
 b(0,-.7,side*23.5,72,1,25,land)
 b(side*21,-.7,0,31,1,24,land)
 }
 }else if(!coast)b(0,-.72,0,80,1,80,land)
 for(let n=0;n<105;n++){
 let a=rand()*6.28,r=10+rand()*18,x=r*Math.cos(a),z=r*Math.sin(a)
 if(!coast){
 if(realm===2&&Math.abs(x)<6)continue
 b(x,-1.19,z,6,2.26,6,land,rock)
 tree(x,z,.6+rand())
 }else if(n%6===0){
 b(x,-.82,z,2.4,1.55,2.1,'#818580',rock)
 tree(x,z,.82)
 }
 }
  if(realm===4){
 for(let k=-3;k<=3;k++){
 b(k*1.35,1,-9,1.42,3.8,1.4,'#463741')
 for(let j=-1;j<=1;j++)b(k*1.35+j*.44,3.12,-9,.32,.5,1.32,'#614454')
 if(k%2===0){
 b(k*1.35,1.8,-9,1.86,5.6,1.86,'#564653',ridge)
 b(k*1.35,5.48,-9,2.4,2.7,2.4,'#892d31',cone)
 b(k*1.35,3.5,-7.95,.49,1.82,.12,red)
 }
 }
 }
 if(realm===1||realm===3){
 for(let j=0;j<20;j++){
 let a=j*.314,r=11+rand()*3,h=2+rand()*4
 let x=r*Math.cos(a),z=r*Math.sin(a)
 if(snow){
 b(x,.3,z,5,h,5,'#758598',cone)
 b(x,.3+h*.32,z,1.9,h*.38,1.9,'#f8faff',cone)
 }else{
 for(let k=0;k<8;k++)b(x+k*.31,-.06,z,.26,.38,2.6,k%2?'#dd9b36':'#f6c55b')
 }
 }
 }
 if(realm===1){
 for(const x of [-5,5]){
 b(x,.86,-4,1,1.86,1,cream,ridge)
 b(x,2,-4,1.38,1.26,1.38,'#a13924',cone)
 const rotor=new T.Group();rotor.userData.mill=true;rotor.position.set(x,1.45,-3.36);life.add(rotor)
 for(let j=0;j<4;j++){
 const a=j*Math.PI/2
 part(rotor,.55*Math.sin(a),.55*Math.cos(a),0,.19,1.04,.08,'#fff0c8').rotation.z=-a
 }
 }
 }
 if(realm===2)for(let side of [-1,1])for(let n=0;n<26;n++){
 let z=(6+n*.21)*side
 b(0,0,z,1.6,.15,.19,wood)
 for(let x of [-.75,.75])b(x,.32,z,.1,.1,.22,wood)
 }
 for(let n=0;n<600;n++){
 let x=rand()*11-5.5,z=rand()*11-5.5
 if(Math.abs(x)<.46||Math.abs(z)<.36)b(x,.005+n*.000007,z,.23+rand()*.31,.023,.34,'#d7b57f',ridge,rand())
 else if(n%4===0){
 b(x,.045,z,.065,.16,.065,'#628746',cone)
 b(x+.06,.113,z,.088,.08,.08,n%3?'#fff5ce':'#f6984a',rock)
 }else b(x,-.003+n*.000005,z,.1+rand()*.5,.014,.1+rand()*.33,snow?'#c2dbe3':realm===1?'#e7be68':realm===4?'#856864':n%2?'#aec973':'#88af5b',ridge,rand())
 }
 for(let x of [-4.7,4.7])for(let z of [-4.7,4.7]){
 for(let k=0;k<4;k++)tree(x+rand()-.5,z+rand()-.5,.45+rand()*.53)
 }
 for(let k=0;k<6;k++){
 let g=new T.Group();life.add(g)
 part(g,0,.2,0,.19,.3,.19,k%2?blue:wood,barrel)
 part(g,0,.42,0,.21,.23,.21,cream,rock)
 part(g,0,.53,0,.28,.16,.28,wood,cone)
 }
 batch(island)
}
const cloth=new T.Group();scene.add(cloth)
function flag(g,x,y,z,c){
 part(g,x,y+.51,z,.046,1.06,.046,wood)
 part(g,x,y+1.07,z,.13,.15,.13,'#ffb947',rock)
 for(let i=0;i<5;i++)part(cloth,x+.085+i*.151,y+.82-i*.018,z+.06*Math.sin(i*1.5),.17,.43-i*.043,.077,c)
 part(cloth,x+.23,y+.8,z+.11,.09,.24,.055,cream)
}
function draw(){
 territory();erase(landscape);cloth.clear()
 const b=(...a)=>part(landscape,...a)
 function tower(x,z,w,h,c){
 b(x,h/2,z,w,h,w,cream,ridge)
 for(let y of [.12,h-.18,h])b(x,y,z,w*1.15,.105,w*1.15,y===.12?'#ab856f':stone[0],ridge)
 for(let k=0;k<8;k++){
 let a=k*Math.PI/4
 b(x+Math.sin(a)*w*.55,h-.47,z+Math.cos(a)*w*.55,.105,.29,.085,'#443343',cube,a)
 }
 for(let k=0;k<3;k++)b(x,h+w*(.57+k*.29),z,w*(1.3-k*.31),w*(1.15-k*.21),w*(1.3-k*.31),c,cone)
 b(x,h+w*1.53,z,.13,.21,.13,'#ffc251',rock)
 }
 for(const i of cells){
 let x=X(i),z=Z(i),held=owned.has(i),c=held?blue:'#b94629'
 if(held)b(x,.021,z,.98,.016,.98,'#91bb88')
 if(walls.has(i)){
 for(let row=0;row<3;row++)for(let k=0;k<2;k++){
 let d=k*.49-.245
 b(x+(row%2?d:0),row*.19+.1,z+(row%2?0:d),row%2?.484:.99,.186,row%2?.99:.484,walls.get(i)===1?'#a16a56':stone[(i+row+k)%4])
 }
 b(x,.6,z,1.02,.1,1.02,'#ffe7c0')
 for(let a of [-.35,.35])for(let d of [-.35,.35])b(x+a,.76,z+d,.27,.25,.27,stone[0])
 }else if(i===60){
 tower(x,z,1.08,1.97,c)
 for(let a of [-.65,.65])for(let d of [-.65,.65])tower(x+a,z+d,.53,1.33,c)
 b(x,.56,z+.68,.64,1.14,.28,cream)
 b(x,.43,z+.85,.39,.86,.06,wood)
 flag(landscape,x,3.54,z,c)
 }else if(i===64){
 tower(x,z,.92,1.34,c);flag(landscape,x,2.62,z,c)
 }else if(i===16){
 for(let d of [-.42,.42]){
 b(x+d,.39,z,.73,.77,.89,cream)
 b(x+d,1,z,1.02,.8,1.11,c,roof,Math.PI/4)
 b(x+d,.29,z+.46,.22,.58,.04,wood)
 b(x+d+.24,.49,z+.46,.12,.19,.04,'#533a36')
 b(x+d-.23,1.13,z-.22,.18,.62,.18,stone[3])
 }
 flag(landscape,x,1,z,c)
 }else if(i===56){
 for(let k=-1;k<=1;k++)b(x+k*.31,.27,z,.46,.84,.69,'#908285',rock)
 flag(landscape,x,.52,z,c)
 }else if(guns.has(i)){
 let t=guns.get(i)
 b(x,.25,z,.67,.26,.7,wood)
 for(let s of [-1,1])b(x+s*.36,.25,z,.48,.13,.48,'#49333a',barrel).rotation.z=1.57
 b(x,.56,z,t?.15:.37,1,t?.15:.37,t?wood:'#24354a',barrel).rotation.x=t>1?-.53:-1.19
 if(t===1)b(x,.66,z-.24,.99,.1,.12,wood)
 if(t>1)b(x,.98,z-.25,.46,.17,.46,wood,barrel)
 }
 }
 batch(landscape)
}
function unit(type,x,z){
 const g=new T.Group(),p=(...a)=>part(g,...a)
 scene.add(g);g.position.set(x,0,z)
 if(type===0){
 p(0,.15,0,1.96,.79,1.02,wood,rock)
 p(0,.37,0,1.61,.12,.74,'#dda35c')
 for(let j=-2;j<=2;j++)p(j*.28,.29,.37,.24,.1,.24,j%2?red:cream,barrel).rotation.x=1.57
 p(0,1.61,0,1.24,.06,.06,wood)
 p(.24,1.87,0,.49,.21,.08,red)
 p(0,.95,0,.07,1.6,.07,wood)
 p(0,1.11,0,1,.88,.09,red);p(0,1.1,.06,.17,.87,.03,cream)
 }else if(type===1){
 p(0,.38,0,.62,.75,.6,red);p(0,.91,0,.59,.56,.59,'#727683',barrel)
 p(0,.95,0,.23,.75,.24,red)
 p(0,.91,.29,.5,.1,.08,'#242333')
 p(-.29,.51,.34,.48,.12,.48,red,barrel).rotation.x=1.57
 p(.39,.92,0,.08,1.54,.08,wood)
 p(.39,1.81,0,.21,.41,.21,cream,cone)
 }else{
 p(0,.4,0,.96,.8,.9,wood)
 for(let x of [-.54,.54])for(let z of [-.32,.32])p(x,.25,z,.53,.15,.53,'#432d36',barrel).rotation.z=1.57
 p(0,.85,0,1,.21,1,red)
 if(type===2)p(0,1.21,0,.2,1.6,.2,wood).rotation.z=.62
 else p(0,1.35,0,.78,1,.78,wood)
 flag(g,0,1.65,0,red)
 }
 enemy.push({g,type,h:1+Math.floor(wave/4)+(type===3?1:0),wait:2.5})
}
function reset(){
 focus=0
 noticeFinal=false;ghost.clear();wave=1;hp=5;power=1;speed=1;armor=2;realm=0;zoom=1;goal=.67;paused=false
 map()
}
function clear(){
 for(const e of enemy)scene.remove(e.g)
 for(const s of shots)scene.remove(s.m)
 enemy=[];shots=[]
}
function map(){
 coast=realm===0||realm===4;terrain()
 clear();walls=new Map();guns=new Map([[71,0]])
 for(const i of cells)if(Math.max(Math.abs(X(i)),Math.abs(Z(i)))===2)walls.set(i,armor)
 draw()
}
function action(label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;foot.append(b)
}
function message(s){foot.innerHTML='<p>'+s+'</p>'}
function title(){
 document.body.className='intro';stage='title';stop.hidden=true
 head.innerHTML='<small>✦ &nbsp; The nine sieges &nbsp; ✦</small><h1>STONEBOUND</h1>'
 message('Defend the keep · Conquer five realms<small>'+honors+' honors · '+(honors>=9?'All banners unlocked':honors>=6?'Next · Highland kingdom at 9':honors>=3?'Next · Captain Ada at 6':'Next · Trebuchet at 3')+'</small>')
 action('Start campaign',()=>{document.body.className='';reset();resize();if(honors>=6)choose();else build()})
 action('How to play',guide)
 for(let i=0;i<4;i++)unit(0,-3.6+i*2.45,-7.65)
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
 action('Highlands · +1 stone',()=>{realm=1;armor++;map();build()})
}
function hud(){
 head.innerHTML='<small>'+realms[realm]+' · '+wave+' / 9</small>'+stage+' &nbsp; '+Math.ceil(time)+'s &nbsp; <span class=shield>'+hp+'</span>'
}
function build(){
 stage='Fortify';resize();stop.hidden=false;time=30+(owned.has(16)?8:0);piece=[0,1];selected=null;notice='';preview();controls()
}
function arm(){
 if(!owned.has(60)){notice='Seal the blue keep first';controls();return}
 if(noticeFinal)return reward()
 stage='Arm';weapon=0;stock=owned.has(64)?2:1;time=12;preview();controls()
}
function fight(){
 zoom=1
 battery=[...guns].filter(([i])=>owned.has(i));if(!battery.length)battery=[[60,0]];stage="Battle";time=47;spawn=0;cool=0;preview();controls()
}
function controls(){
 grid.visible=stage==='Fortify'||stage==='Arm'
 hud()
 if(paused){
 message('Siege paused');action('Resume',pause);action('Impact camera '+(cinematic?'on':'off'),()=>{cinematic=!cinematic;controls()});action('Quit run',()=>{reset();title()});return
 }
 if(stage==='Fortify'){
 message((notice|| (owned.has(60)?'Keep secure':'Breach! Close the ring'))+' · Tap twice to build.')
 action(selected===null?(noticeFinal?'Secure keep':'Arm guns'):'Place',selected===null?arm:place)
 foot.insertAdjacentHTML('beforeend','<span id=tray></span>');tray()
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
function tray(){
 const el=document.querySelector('#tray')
 if(!el)return
 el.innerHTML=''
 for(let d of piece){
 let cell=document.createElement('i')
 cell.style.left=19+X(60+d)*9+'px'
 cell.style.top=19+Z(60+d)*9+'px'
 el.append(cell)
 }
}
function preview(){
 tray()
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
 for(const d of piece){
 const x=X(selected+d),z=Z(selected+d)
 burst(x,.26,z,6)
 const frame=new T.Group();scene.add(frame)
 for(let k of [-.54,.54]){
 part(frame,x+k,.52,z+.52,.07,1.1,.07,wood)
 part(frame,x,.63+k*.45,z+.52,1.21,.09,.08,wood)
 }
 setTimeout(()=>scene.remove(frame),720)
 }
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
 message(wave%2===0?'Next · '+realms[(realm+1)%5]:'Prepare for the next assault')
 const choices=[['Iron shot +1',()=>power++],['Fire rate +20%',()=>speed*=1.2],['Shields +2',()=>hp+=2],['New walls +1',()=>armor++]]
 choices.splice(Math.floor(Math.random()*4),1)
 for(const [name,fn] of choices)action(({'Iron':'⚔','Fire':'➶','Shields':'♜','New':'▦'}[name.split(' ')[0]])+' '+name,()=>{
 fn();wave++;if(wave%2===1){realm=(realm+1)%5;map()}build()
 })
}
const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0)
let nextGun=0,battery=[]
canvas.onclick=e=>{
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
 burst(x,.8,z,4)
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
 if(realm===2&&Math.random()<.65){v=0;a=Math.random()<.5?0:3}
 if(realm===0&&a===0)unit(0,v*.83,-7.35)
 else unit(realm===4&&a===0?3:rnd([1,1,2,3]),[v,-5.7,5.7,v][a],[-5.7,v,v,5.7][a])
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
 if(a<1){if(Math.random()<.42)burst(s.m.position.x,s.m.position.y,s.m.position.z,1);continue}
 burst(p.x,.65,p.z,5)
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
let cinematic=false,focus=0,fx=0,fz=0
const dust=[]
function burst(x,y,z,n){
 for(let i=0;i<n&&dust.length<64;i++){
 let m=part(scene,x,y,z,.1,.1,.1,i%3?'#dac3ae':'#ffb53d',rock)
 dust.push({m,v:new T.Vector3(Math.random()-.5,Math.random()+.4,Math.random()-.5),age:0})
 }
}
function animate(dt){
 clock+=dt
 cloth.children.forEach((m,i)=>{
 const k=i%6
 if(m.userData.start===undefined)m.userData.start=m.position.z
 m.position.z=m.userData.start+.022*(k===5?1:k)*Math.sin(clock*4-k)
 })
 ocean.material.uniforms.t.value=clock
 angle+=(goal-angle)*Math.min(1,dt*7)
 const a=angle+(stage==='title'?.14*Math.sin(clock*.22):0)
 camera.position.set(20*Math.sin(a),stage==='title'?14:19,20*Math.cos(a))
 shake*=Math.exp(-dt*12)
 const punch=.45*Math.sin(Math.PI*focus/.82)
 focus=Math.max(0,focus-dt)
 if(camera.zoom!==1+punch){camera.zoom=1+punch;camera.updateProjectionMatrix()}
 camera.position.x+=fx*punch;camera.position.z+=fz*punch
 camera.lookAt(Math.sin(clock*120)*shake+fx*punch,0,fz*punch)
 camera.updateMatrixWorld()
 for(let j=0;j<life.children.length;j++){
 let g=life.children[j],pos=Math.sin(clock*.42+j)*4.5
 if(g.userData.mill){g.rotation.z=clock*.65;continue}
 g.visible=stage!=='Battle'&&!walls.has(60+(j%2?1:11)*Math.round(pos))
 g.position.set(j%2?pos:.19,.04*Math.abs(Math.sin(clock*6+j)),j%2?-.16:pos)
 }
 for(const u of enemy){
 if(u.type===0){u.g.rotation.z=Math.sin(clock*1.6+u.g.position.x)*.07;u.g.position.y=-.51+.08*Math.sin(clock*2)}
 if(u.type===1)u.g.rotation.z=.09*Math.sin(clock*9)
 }
 for(let i=dust.length-1;i>=0;i--){
 const d=dust[i];d.age+=dt
 d.m.position.addScaledVector(d.v,dt)
 d.m.scale.setScalar(.32*Math.sin(Math.min(1,d.age/.68)*Math.PI))
 if(d.age>.68){scene.remove(d.m);dust.splice(i,1)}
 }
 grid.visible=!paused&&(stage==='Fortify'||stage==='Arm')
}
function magnify(v){zoom=Math.min(2.4,Math.max(.82,v));resize()}
document.querySelector('#left').onclick=()=>goal-=Math.PI/4
document.querySelector('#right').onclick=()=>goal+=Math.PI/4
document.querySelector('#zoom').onclick=()=>magnify(zoom>1?1:1.55)
canvas.onwheel=e=>magnify(zoom*Math.exp(-e.deltaY*.001))
let pinch=0
canvas.ontouchmove=e=>{
 if(e.touches.length!==2)return
 const [a,b]=e.touches,d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
 if(pinch)magnify(zoom*d/pinch)
 pinch=d
}
canvas.ontouchend=()=>pinch=0
reset();title()
let last=performance.now(),acc=0
renderer.setAnimationLoop(now=>{
 const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now
 if(!paused){
 if(!stop.hidden)tick(focus>0?dt*.58:dt)
 acc+=focus>0?dt*.58:dt
 while(acc>=1/60){if(rubble.length)world.step();acc-=1/60}
 for(let i=rubble.length-1;i>=0;i--){
 const r=rubble[i];r.m.position.copy(r.b.translation());r.m.quaternion.copy(r.b.rotation())
 if((r.life-=dt)<0){world.removeRigidBody(r.b);scene.remove(r.m);rubble.splice(i,1)}
 }
 }
 animate(paused?0:dt);renderer.render(scene,camera)
})
