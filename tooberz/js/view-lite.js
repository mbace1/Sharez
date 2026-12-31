// Compatible 3D: world-space meshes projected through a chase camera and
// rasterized with Canvas, without asking the browser for a WebGL context.
// This view does not own the race. It reads the same rigid bodies and river.
import { haunt } from './level-lite.js?v=57';
import { COLORS, CREW } from './palette.js?v=57';
import { HOLD, alone } from './homecoming.js?v=57';
import { BANK } from './last.js?v=57';
import { friend, leant } from './holding.js?v=57';
import { adrift, climb, gear, line } from './lite-toys.js?v=57';
import { mama, tourAir, tourGear } from './lite-tour-toys.js?v=57';
import { chase, river, water, walls, trees, rain } from './lite-canyon.js?v=57';

const PI = Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TAU = PI * 2;
const BOX = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
// Offset a piece in body space so heads, gear and feet actually tumble with
// the rigid body. Flat face details reuse the box's front surface.
const FRONT = [[4,5,6,7]];
const BOX_FACES = [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]];
const OCT = [[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]];
const OCT_FACES = [[0,2,1],[0,3,2],[0,4,3],[0,1,4],[5,1,2],[5,2,3],[5,3,4],[5,4,1]];
const waterColors = Array.from({length: 28}, (_, i) => {
  const t = i / 27;
  return `rgb(${Math.round(20+t*156)},${Math.round(112+t*125)},${Math.round(160+t*84)})`;
});
const tones = new Map();
function shade(color, v) {
  let levels = tones.get(color);
  if (!levels) {
    const n = parseInt(color.slice(1),16);
    levels = Array.from({length:8},(_, i) => {
      const t = i / 7, k = .64 + t*.40;
      return `rgb(${[n>>16,(n>>8)&255,n&255].map(x => Math.min(255,Math.round(x*k+22*t))).join(',')})`;
    });
    tones.set(color, levels);
  }
  return levels[v];
}
const U = 12, V = 5, ring = [], ringFaces = [];
for (let i=0;i<U;i++) for (let j=0;j<V;j++) {
  const a=i*TAU/U, b=j*TAU/V, r=.9+.26*Math.cos(b);
  ring.push([r*Math.cos(a),.28*Math.sin(b),r*Math.sin(a)]);
  ringFaces.push([i*V+j, i*V+(j+1)%V, ((i+1)%U)*V+(j+1)%V, ((i+1)%U)*V+j]);
}

export class ViewCompatible {
  constructor(host) {
    this.BALL=[OCT,OCT_FACES];
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-label', 'Tooberz 3D river, compatibility graphics');
    // Prefer a CPU-backed Canvas on Chromium. A GPU reset must not put
    // the compatibility rasterizer back on the driver path that just failed.
    this.ctx = this.canvas.getContext('2d', {alpha:false,willReadFrequently:true});
    if (!this.ctx) throw Error('Canvas is not available');
    this.compatible = true;
    this.lost = false;
    this.focus = {x:0,y:0,z:0};
    this.camera = {x:0,y:0,z:0};
    this.sprays = [];
    host.replaceChildren(this.canvas);
    this.resize();
  }
  resize() {
    this.w = this.canvas.clientWidth || innerWidth;
    this.h = this.canvas.clientHeight || innerHeight;
    const dpr = Math.min(1, Math.sqrt(1050000 / (this.w*this.h)), devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.round(this.w*dpr));
    this.canvas.height = Math.max(1, Math.round(this.h*dpr));
    this.ctx.setTransform(this.canvas.width/this.w,0,0,this.canvas.height/this.h,0,0);
    this.tall = this.w < this.h;
    this.aim(0, this.tall ? .39 : .30, .92);
    this.sky = this.ctx.createLinearGradient(0,0,0,this.h*.47);
    this.sky.addColorStop(0,'#6da4d7'); this.sky.addColorStop(.66,'#c6def2'); this.sky.addColorStop(1,'#ffdea6');
  }
  // where the lens points: round from straight down the course, down from level, and how tight
  aim(yaw, pitch, tight) {
    this.yaw = yaw; this.sy = Math.sin(yaw); this.cy = Math.cos(yaw);
    this.sin = Math.sin(pitch); this.cos = Math.cos(pitch);
    this.focal = Math.min(this.h*tight, this.w*(this.chasing ? 1.25 : .98));
  }
  setSim(sim) {
    this.sim = sim;
    const s = sim.river.START_S + 1;
    Object.assign(this.focus,{x:sim.river.cx(s),y:sim.river.surfY(s),z:-s});
    this.sprays.length=0;
    this.chasing=false;
    this.moveCamera(0);
  }
  moveCamera(dt) {
    const sim=this.sim, f=this.focus;
    const players = sim.tubers.filter(t=>!t.finished && !t.bot);
    if (sim.river.canyon && players.length===1 && sim.phase==='run') return chase(this,players[0],dt);
    // stay with a finisher for a moment before going to look at the rest
    const me = sim.river.canyon && alone(sim), out = sim.last && alone(sim);
    // out, and on the bank: behind whoever you are aiming at, with you ahead of them at the water's edge
    const mark = out?.out && sim.phase==='run' ? sim.tubers[out.bank.target] : null;
    if (mark && sim.river.canyon) { if (this.aimed!==mark.id) this.chasing=false; this.aimed=mark.id; chase(this,mark,dt); return this.lookAcross(out,dt); }
    if (!me?.finished || me.out) this.homeT = 0; else if ((this.homeT += dt) < HOLD) return chase(this,me,dt);
    if (this.chasing || this.yaw) { this.chasing=false; this.aim(0,this.tall ? .39 : .30,.92); }
    const pack = players.length ? players : sim.tubers.filter(t=>!t.finished);
    const view = mark ? [mark,mark,out] : pack.length ? pack : sim.tubers;
    let x=0,y=0,z=0;
    for (const t of view) {
      const p=t.rider.translation(); x+=p.x; y+=p.y; z+=p.z;
    }
    const n=Math.max(1,view.length), k=1-Math.exp(-dt*5);
    f.x+=(x/n-f.x)*k; f.y+=(y/n-.5-f.y)*k; f.z+=(z/n-f.z)*k;
    const cam=this.camera, mid=sim.river.cx(-f.z);
    cam.x=f.x*.77+mid*.23;
    cam.y=f.y+(this.tall ? 7.6 : 6.6);
    cam.z=f.z+(this.tall ? 13 : 11.5);
  }
  // a narrow picture: turn a little toward the rider on the bank, as far as the one they are after can spare
  lookAcross(me,dt) {
    const p=me.rider.translation(), q=this.toScreen(p.x,p.y,p.z), d=q.x-this.w*.5, most=Math.atan((this.w*.5-46)/this.focal);
    const want=q.depth>1.3 ? Math.sign(d)*Math.min(most,Math.max(0,Math.atan(Math.abs(d)/this.focal)-most)) : 0;
    this.lean=(this.lean||0)+(want-(this.lean||0))*(1-Math.exp(-dt*4));
    this.aim(this.yaw+this.lean,Math.asin(this.sin),this.focal/this.h);
  }
  toScreen(x,y,z,out={}) {
    const dy = y-this.camera.y, dx = x-this.camera.x, ez = this.camera.z-z, dz = dx*this.sy+ez*this.cy;
    const depth = dz*this.cos-dy*this.sin, up = dy*this.cos+dz*this.sin;
    const k = this.focal / Math.max(1.25,depth);
    out.x=this.w*.5+(dx*this.cy-ez*this.sy)*k; out.y=this.h*.485-up*k; out.depth=depth;
    out.on=depth>1.25 && depth<135 && out.x>-40 && out.x<this.w+40 && out.y>-40 && out.y<this.h+40;
    return out;
  }
  polygon(p,color,seal=false) {
    if (p.some(a=>a.depth<=1.25) || !p.some(a=>a.depth<135)) return;
    if (p.every(a=>a.x < -5) || p.every(a=>a.x > this.w+5) || p.every(a=>a.y < -5) || p.every(a=>a.y > this.h+5)) return;
    const c=this.ctx;
    c.beginPath(); c.moveTo(p[0].x,p[0].y);
    for(let i=1;i<p.length;i++) c.lineTo(p[i].x,p[i].y);
    c.closePath(); c.fillStyle=color; c.fill();
    // Sub-pixel stroke hides hairline cracks between ground/water tiles.
    if(seal){c.lineWidth=.85;c.strokeStyle=color;c.stroke();}
  }
  landscape() {
    if(this.sim.river.canyon) return river(this);
    const c=this.ctx, w=this.w, h=this.h;
    c.fillStyle=this.sky;c.fillRect(0,0,w,h);
    const horizon=h*.485-this.focal*this.sin/this.cos;
    for(let layer=0;layer<3;layer++){
      c.fillStyle=['#a7cdd7','#8ab7be','#64968f'][layer];
      c.beginPath();c.moveTo(0,h);
      for(let x=0;x<w+28;x+=28){
        const t=x*.019+this.camera.x*(.021+layer*.006);
        const y=horizon+10+layer*11-Math.abs(Math.sin(t+layer*2.7)*Math.sin(t*.51+3.1))*(11+layer*6);
        c.lineTo(x,y);
      }
      c.lineTo(w,h);c.fill();
    }
    const {river:r,water}=this.sim, rows=[], slots=[-2.8,-1.24,-1,-.8,-.52,-.25,0,.25,.52,.8,1,1.24,2.8];
    const start=-this.camera.z+1.9;
    for(let d=0; d<123; d+=d<17 ? 1.4 : d<36 ? 2.45 : d<71 ? 4.2 : 8) {
      const s=start+d, z=-s, mid=r.cx(s), hw=r.halfW(s), base=r.surfY(s);
      rows.push(slots.map(u=>{
        const x=mid+u*hw, y=Math.abs(u)<=1 ? water.height(x,z) : r.ground(x,z);
        const p=this.toScreen(x,y,z);
        p.crest=y-base;
        return p;
      }));
      rows.at(-1).s=s;
    }
    const dam=r.GATES.length>0;
    for(let i=rows.length-2;i>=0;i--){
      const a=rows[i], b=rows[i+1];
      for(let j=0;j<slots.length-1;j++){
        const s=a.s, u=(slots[j]+slots[j+1])*.5;
        let color;
        if(Math.abs(u)>1) color=Math.abs(u)>1.3 ?
          (dam ? (i%2?'#7ea799':'#87aea3') : (i%2?'#6fac70':'#79b879')) : (dam?'#cdc1a5':'#e3cf9b');
        else {
          const y=(a[j].crest+a[j+1].crest+b[j].crest+b[j+1].crest)*.25;
          const crest=Math.max(0,y);
          const light=.19+.18*Math.abs(u)+.085*Math.sin(s*.43-water.t*4+u*6)+crest*.9+r.rapid(s)*.077;
          color=waterColors[clamp(Math.round(light*27),0,27)];
        }
        this.polygon([a[j],a[j+1],b[j+1],b[j]],color,true);
      }
    }
    // Foam ribbons follow the same waves and current as the floaters.
    const f={x:0,z:0}, limit=start+68;
    let n=0;
    for(let s=Math.ceil(start/2.6)*2.6; s<limit;s+=2.6,n++) for(let j=0;j<4;j++){
      const dx=Math.sin(s*7+j*67)*.085, u=(j*2/3-1)*.84+dx;
      const x0=r.cx(s)+u*r.halfW(s);
      water.flow(x0,-s,f);
      const speed=clamp(-f.z,0,12), off=(water.t*speed*.27 + j*.7+s*.13)%2.6;
      const ss=s+off, x=r.cx(ss)+u*r.halfW(ss), z=-ss;
      if(speed<2.8 && (n+j)%3!==0) continue;
      const l=.4+speed*.16, wid=speed*.04+.07;
      const points=[[x-wid,z],[x+wid,z],[x-.2*wid,z-l]].map(([xx,zz])=>this.toScreen(xx,water.height(xx,zz)+.08,zz));
      this.polygon(points,speed>6?'#ebffff':'#7bcbd7');
    }
  }
  mesh(points, faces, x,y,z,sx,sy,sz,color,q=null,material=null) {
    const ahead=(this.camera.z-z)*this.cy+(x-this.camera.x)*this.sy;
    if(ahead<1 || ahead>120) return;
    const p=points.map(([a,b,c])=>{
      a*=sx;b*=sy;c*=sz;
      if(q){
        const u=2*(q.y*c-q.z*b),v=2*(q.z*a-q.x*c),w=2*(q.x*b-q.y*a);
        a+=q.w*u+q.y*w-q.z*v;b+=q.w*v+q.z*u-q.x*w;c+=q.w*w+q.x*v-q.y*u;
      }
      return this.toScreen(x+a,y+b,z+c);
    });
    for(let i=0;i<faces.length;i++){
      const f=faces[i].map(j=>p[j]), [a,b,c]=f;
      if(a.depth<1.25||b.depth<1.25||c.depth<1.25) continue;
      const area=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
      if(area>=0)continue;
      this.faces.push({f,d:f.reduce((sum,v)=>sum+v.depth,0)/f.length,c:material ? material(i) : shade(color,[3,5,1,3,7,0,2,4][i%8])});
    }
  }
  actors() {
    const {sim,camera}=this, r=sim.river, w=sim.water;
    this.faces.length=0;this.labels.length=0;haunt(this);
    const s0=-camera.z+2,s1=s0+105;
    const visible=s=>s>s0&&s<s1;
    const box=(x,y,z,sx,sy,sz,col)=>this.mesh(BOX,BOX_FACES,x,y,z,sx,sy,sz,col);
    const round=(x,y,z,sx,sy,sz,col)=>this.mesh(OCT,OCT_FACES,x,y,z,sx,sy,sz,col);
    const canyon=r.canyon, stone=r.level?.stones||(canyon?'#5d5450':'#8e9da9');
    // nobody else sits between you and your own lens
    const inLens=t=>this.chasing&&t?.bot&&this.toScreen(t.rider.translation().x,t.rider.translation().y,t.rider.translation().z).depth<3.2;
    if(canyon){walls(this);trees(this,box,round);}
    for(let s=Math.ceil(s0/4.7)*4.7;s<s1&&!canyon;s+=4.7){
      for(const side of [-1,1]){
        const gen=Math.sin(s*128.7+side*71);
        const z=-s,x=r.cx(s)+side*(r.halfW(s)+4+gen*2), y=r.ground(x,z);
        const a=1.6+Math.abs(gen)*1.3;
        box(x,y+.9,z,.19,1,.19,'#977859');
        round(x,y+2.7,z,a*.74,a,a*.7,side===1?'#559d73':'#6aa86c');
        if(gen>.32) round(x+.67,y+3.2,z-.47,a*.56,a*.65,a*.59,'#a4bf6c');
      }
    }
    for(const [i,s] of [27,154,281,405,526].filter(s=>!canyon && s<r.LENGTH-20 && !r.GATES.some(g=>Math.abs(g.s-s)<17)).entries()){
      if(!visible(s))continue;
      const side=i%2?1:-1,z=-s,x=r.cx(s)+side*(r.halfW(s)+4.8), y=r.ground(x,z);
      box(x,y+.9,z,3.2,.17,2,'#80583d');
      box(x,y+2,z,1.9,1.1,1.36,'#bc885b');
      box(x,y+3.26,z,2.4,.15,1.75,'#854b3d');
      box(x,y+2.42,z+1.4,1.54,.42,.04,'#513f38');
      box(x,y+1.5,z+1.5,1.76,.08,.19,'#eee3be');
      box(x,y+2.93,z+1.59,2.2,.08,.60,'#e8a84a');
    }
    for(const g of r.GATES){
      if(!visible(g.s))continue;
      const s=g.s,z=-s,x=r.cx(s),y=r.surfY(s),hw=r.halfW(s),u=r.gateLane(s);
      const status=r.gateState(g,w.t);
      for(const side of [-1,1]) box(x+side*(hw+.5),y+3.9,z,1.1,5,2.2,'#9babb7');
      box(x,y+7.5,z,hw+1.2,.77,1.25,'#4e6378');
      box(x,y+8.29,z,hw+1.2,.13,1.3,'#e7b655');
      box(x+u,y+5.9+status.lift*1.7,z,2.4,.85,.39,'#cd895f');
      round(x+u,y+6.6,z+1.6,.56,.58,.55,status.open?'#5eff9a':'#ffb04e');
      for(const side of [-1,1]) {
        box(x+side*u,y+7.35,z+1.25,2.6,.44,.07,side<0?'#478fae':'#b57650');
        const p=this.toScreen(x+side*u,y+7.35,z+1.34);
        const size=this.focal*.52/p.depth;
        if(p.on && size>5) this.labels.push({p,size,text:side<0?'‹ BYPASS':'SURGE ›'});
      }
    }
    for(const s of [r.START_S+9,...sim.last?sim.last.arches.map(k=>k.s):[r.LENGTH]]) {
      if(!visible(s))continue;
      const x=r.cx(s),y=r.surfY(s),hw=r.halfW(s)+.8, z=-s;
      for(const side of [-1,1])box(x+side*hw,y+2.9,z,.44,3.8,.47,'#e94d95');
      box(x,y+6.95,z,hw,.52,.65,'#ef5f9a');
      const arch=sim.last&&sim.last.arches.findIndex(k=>k.s===s);
      if(sim.last&&arch>=0){
        const left=sim.last.arches.length-arch, p=this.toScreen(x,y+6.95,z+.75), size=this.focal*(left>1?1.05:.72)/p.depth;
        if(p.on&&size>5)this.labels.push({p,size,max:46,text:left>1?left+' GO ON':'LAST ONE AFLOAT'});
      } else
      for(let j=-Math.floor(hw);j<hw;j+=2)box(x+j,y+6.94,z+.6,.41,.42,.09,'#fef4ef');
    }
    for(const a of sim.rocks) if(visible(a.s)&&!a.hide) {
      round(a.x,a.y,a.z,a.r,a.r,a.r,stone);
      round(a.x-a.r*.26,a.y-.06,a.z+.17,a.r*.75,a.r*.77,a.r*.77,canyon?'#6a5c50':'#8796a2');
    }
    for(const a of sim.crates) if(visible(a.s)&&a.respawn<=0) {
      const y=w.height(a.x,a.z)+.24;
      box(a.x,y,a.z,.46,.39,.46,'#ffb84f');
      box(a.x,y+.39,a.z,.42,.027,.1,'#fff0bf');
      box(a.x,y,a.z+.45,.1,.32,.022,'#fff0bf');
    }
    for(const a of sim.floats) if(a.alive){
      const p=a.body?.translation() ?? {x:a.x,y:w.height(a.x,a.z),z:a.z};
      if(!visible(-p.z))continue;
      if(a.kind==='log')this.mesh(BOX,BOX_FACES,p.x,p.y+.1,p.z,.28,.35,1.3,'#906d51',a.body?.rotation());
      else if(a.kind==='ball') round(p.x,p.y+.14,p.z,.45,.48,.43,'#ff8b89');
      else {
        box(p.x,p.y,p.z,.32,.34,.27,'#ae5644');
        box(p.x,p.y+.35,p.z,.35,.08,.29,'#e8dbc1');
      }
    }
    for(const a of sim.mines) if(a.alive){
      const p=a.body?.translation() ?? {x:a.x,y:w.height(a.x,a.z),z:a.z};
      if(!visible(-p.z))continue;
      round(p.x,p.y+.13,p.z,.35,.29,.45,'#ffd44e');
      round(p.x,p.y+.4,p.z-.24,.22,.24,.22,'#ffdb54');
    }
    for(const a of sim.shots) if(Number.isFinite(a.x+a.y+a.z))round(a.x,a.y,a.z,.19,.19,.19,'#fff386');
    for(const p of sim.pebbles){
      const v=p.body.translation();round(v.x,v.y,v.z,.16,.15,.17,'#e9edf0');
    }
    for(const t of sim.tubes){
      if(inLens(t.rider))continue;
      const p=t.body.translation(), q=t.body.rotation(), color=COLORS[(t.rider?.color??t.id)%COLORS.length];
      this.mesh(ring,ringFaces,p.x,p.y,p.z,1,1,1,color,q,i=>shade((i/V|0)%3===1?'#fff5dc':color,[6,7,5,3,2][i%V]));
    }
    for(const t of sim.tubers){
      const {p,q,turn}=t.rim?climb(t,w.t):leant(sim.scuffle,t), color=COLORS[t.color % COLORS.length], person=CREW[t.color % CREW.length];
      if(!visible(-p.z)||inLens(t))continue;
      const piece=(points, faces, a,b,c, sx,sy,sz,col)=>{
        const u=2*(q.y*c-q.z*b),v=2*(q.z*a-q.x*c),w=2*(q.x*b-q.y*a);
        this.mesh(points,faces,p.x+a+q.w*u+q.y*w-q.z*v,p.y+b+q.w*v+q.z*u-q.x*w,
          p.z+c+q.w*w+q.x*v-q.y*u,sx,sy,sz,col,q);
      };
      piece(OCT,OCT_FACES,0,.02,0,.48*person.build,.51,.34,person.suit||person.skin);
      piece(OCT,OCT_FACES,0,-.10,0,.51,.38,.38,color);
      piece(OCT,OCT_FACES,0,.46,0,.35,.38,.34,person.skin);
      piece(OCT,OCT_FACES,0,.63,0,.35,.19,.33,person.hair);
      if(person.hat==='bucket'||person.hat==='visor'||person.hat==='trucker'){
        piece(BOX,BOX_FACES,0,.63,.03,.43,.045,.41,person.hat==='bucket'?'#cb9e60':color);
        if(person.hat!=='visor')piece(OCT,OCT_FACES,0,.72,0,.34,.18,.33,person.hat==='bucket'?'#e1bd79':'#758797');
      }
      if(person.hat==='perm')piece(OCT,OCT_FACES,0,.76,-.03,.56,.42,.5,person.hair);
      if(person.hat==='cone'){piece(OCT,OCT_FACES,0,.62,-.02,.29,.78,.29,'#fff2d6');piece(OCT,OCT_FACES,0,1.38,-.02,.13,.13,.13,'#ff5f9e');}
      if(p.z > camera.z-24) {
        const glasses=person.hat==='glasses', brow=glasses?'#252c3e':'#f9e9cc';
        piece(BOX,FRONT,-.12,.49,.25,.081,.052,.006,brow);
        piece(BOX,FRONT,.12,.49,.25,.081,.052,.006,brow);
        if(!glasses){
          piece(BOX,FRONT,-.10,.48,.259,.022,.03,.006,'#2d252a');
          piece(BOX,FRONT,.10,.48,.259,.022,.03,.006,'#2d252a');
        }
        piece(BOX,FRONT,0,.38,.255,t.seated?.09:.075,t.seated?.020:.055,.006,'#743b32');
      }
      if (t.beer) {
        const b=t.beer, a=b.age*9, cup={ x: Math.sin(a/2), y: 0, z: 0, w: Math.cos(a/2) };
        this.mesh(BOX,BOX_FACES,b.x,b.y,b.z,.13,.29,.13,person.cup,cup);
        this.mesh(BOX,BOX_FACES,b.x,b.y,b.z,.135,.08,.135,'#ffffff',cup);
      }
      const close = p.z>camera.z-24;
      const flail = Math.min(1,(t.flopT??0)/.32);
      if (close) for(const side of [-1,1]){
        const swing=Math.sin(w.t*(t.seated?7:13)+side*1.5+t.id*2);
        piece(OCT,OCT_FACES,side*(.21+flail*.09),-.28+(t.seated?.05:.18)*swing+flail*swing*.2,
          t.seated?.35:-.25,.13,.15,t.seated?.32:.30,person.shorts);
      }
      if(t.seated) {
        if(!close)piece(BOX,BOX_FACES,0,-.31,0,.32,.17,.48,person.shorts);
        const a=t.arms[0].translation();
        const sip=Math.max(0,1-Math.abs(((w.t+t.id*2.27)%10)-5.9)*1.32);
        const lift=r.rapid(t.s)<.25&&!t.charging?sip*sip:0;
        const x=a.x+(p.x-a.x)*lift, y=a.y-.16+(p.y+.36-a.y)*lift, z=a.z+(p.z-a.z)*lift;
        if(t.beerBack<=0&&!t.rim){box(x,y+.1,z,.12,.28,.12,person.cup);box(x,y+.1,z,.125,.08,.125,'#ffffff');box(x,y+.395,z,.1,.02,.1,'#e4e6dc');}
      }
      if(sim.scuffle)gear(this,t,turn,close,person);
      if(sim.scuffle?.extra)tourGear(this,t,turn);
      if(t.rim)continue;                                    // gear() has drawn both arms, on the rim
      const o=sim.scuffle&&friend(t);                       // the arm that has hold of somebody stretches
      if(o){
        const b=o.rider.translation(), dx=b.x-p.x, dy=b.y-p.y, dz=b.z-p.z, l=Math.hypot(dx,dy,dz)||1, k=t.grip?.5:.27;
        const c=Math.acos(clamp(dy/l,-1,1))/2, n=Math.sin(c)/(Math.hypot(dz,dx)||1);
        this.mesh(OCT,OCT_FACES,p.x+dx*k,p.y+.3+dy*k,p.z+dz*k,.1,l*k,.1,person.skin,{x:dz*n,y:0,z:-dx*n,w:Math.cos(c)});
      }
      for(const a of o?[t.arms[1]]:t.arms){
        const v=turn(a.translation());this.mesh(OCT,OCT_FACES,v.x,v.y,v.z,.15,.29,.15,person.skin,turn.q(a.rotation()));
      }
    }
    if(sim.scuffle){for(const t of sim.tubers)line(this,t);adrift(this,visible);}
    if(sim.scuffle?.extra){tourAir(this);mama(this);}
    this.faces.sort((a,b)=>b.d-a.d);
    // a river that goes over an edge: what stands below it first, then the water on this side of it once more
    const lip=sim.river.level?.lip, over=lip+camera.z>1&&lip+camera.z<115?this.toScreen(sim.river.cx(lip),sim.river.surfY(lip),-lip).depth:0;let under=0;
    if(over){while(this.faces[under]?.d>over+.5)under++;for(let i=0;i<under;i++)this.polygon(this.faces[i].f,this.faces[i].c,true);water(this,lip+2);}
    for(let i=under;i<this.faces.length;i++)this.polygon(this.faces[i].f,this.faces[i].c,true);
    const c=this.ctx;
    c.fillStyle='#fff9e7';c.textAlign='center';c.textBaseline='middle';
    for(const {p,size,text,max=28,ink} of this.labels) {
      c.fillStyle=ink||'#fff9e7';
      c.font='800 '+Math.min(size,max)+'px system-ui';c.fillText(text,p.x,p.y);
    }
  }
  // LAST ONE AFLOAT: where a throw from the bank comes down, and where yours would
  marks() {
    const {sim}=this, w=sim.water, c=this.ctx, r=BANK.splat[sim.scuffle?1:0];
    const lay=(x,z,r,color,width,fill)=>{
      const p=[];for(let i=0;i<20;i++){const a=i*TAU/20,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;p.push(this.toScreen(u,w.height(u,v)+.08,v));}
      if(p.some(q=>q.depth<=1.25||q.depth>70))return;
      c.beginPath();c.moveTo(p[0].x,p[0].y);for(const q of p)c.lineTo(q.x,q.y);c.closePath();
      if(fill){c.globalAlpha=fill;c.fillStyle=color;c.fill();c.globalAlpha=1;}
      if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke();}
    };
    for(const h of sim.shots)if(h.lob){const col=COLORS[h.owner.color%COLORS.length];lay(h.tx,h.tz,r,col,4,.34);lay(h.tx,h.tz,r*(1+1.3*clamp(1-h.age/h.T,0,1)),'#ffffff',2);}
    if(sim.phase==='run')for(const t of sim.tubers)if(t.bank&&!t.bot&&t.bank.at.ok&&t.item){c.setLineDash([9,7]);lay(t.bank.at.x,t.bank.at.z,r,COLORS[t.color%COLORS.length],4,.12);c.setLineDash([]);}
  }
  event(e) {
    if(e.t==='splash' && !(e.slam>.35 || e.big))return;
    if(e.t==='piece' && e.what==='bucket')e={...e,t:'splash',slam:.7};
    if(!['drop','dunk','boom','bump','rescue','beer','grab','pileup','splash','steal','freshtube','rim','rimoff','thunk','snapitem'].includes(e.t)||!Number.isFinite(e.x+e.y+e.z))return;
    if(this.sprays.length>=18)this.sprays.shift();
    this.sprays.push({x:e.x,y:e.y,z:e.z,t:0,amp:e.t==='boom'?2.1:e.t==='steal'||e.t==='freshtube'?1.4:/^(rim|thunk|snapitem)/.test(e.t)?.6:e.t==='pileup'?1.26+(e.power??0)*.62:e.t==='splash'?1.12+(e.slam??0)*.56:1, beer:e.t==='beer'&&(CREW[(this.sim.tubers[e.id]?.color??0)%CREW.length].cup), impact:e.t==='pileup'||e.t==='splash'});
  }
  foam(dt) {
    const c=this.ctx;
    for(let i=this.sprays.length-1;i>=0;i--){
      const e=this.sprays[i], t=e.t+=dt;
      if(t>.55){this.sprays.splice(i,1);continue;}
      c.globalAlpha=clamp(1-t/.55,0,1);
      for(let j=0;j<9;j++){
        const a=j*TAU/9, k=t*6*e.amp, l=e.impact?6.6:5;
        const p=this.toScreen(e.x+Math.sin(a)*k,e.y+l*t-10*t*t,e.z+Math.cos(a)*k);
        if(!p.on)continue;
        c.fillStyle=e.beer?(j%3?'#fff':e.beer):'#e7fcff';c.beginPath();c.arc(p.x,p.y,clamp(this.focal*.12/p.depth,1,5),0,TAU);c.fill();
      }
    }
    c.globalAlpha=1;
  }
  update(dt) {
    if(!this.sim)return;
    this.moveCamera(dt);
    this.faces ||= [];this.labels ||= [];
    this.landscape();if(this.sim.last)this.marks();this.actors();this.foam(dt);
    if(this.sim.river.canyon)rain(this);
  }
}
