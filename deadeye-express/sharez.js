import { createInput, BUTTONS } from '../lib/input.js';
import { goFull, keepAwake } from '../lib/phone.js';
import { rumble } from '../lib/rumble.js';

// The game's existing touch controls remain in charge of the screen.
const input=createInput({keys:Object.fromEntries(BUTTONS.map(b=>[b,[]]))});
const $=id=>document.getElementById(id);
const coarse=matchMedia('(pointer:coarse)').matches;
if(coarse){
  document.querySelector('.controlGrid').innerHTML='<b>LEFT THUMB</b><span>Move across the roof</span><b>RIGHT THUMB</b><span>Drag to aim and shoot</span><b>DODGE</b><span>A brief invincible sidestep</span><b>RETURN</b><span>Swat nearby gold shots back</span><b>DEADEYE</b><span>Slow time with a full meter</span>';
}
const score=new Audio(new URL('./audio/score.mp3',import.meta.url));
score.loop=true;score.preload='none';score.volume=.3;
const clips={shot:'shot',hit:'hit',kill:'impact',return:'return',hurt:'impact',dash:'dash',focus:'focus'};
const pools=new Map();let unlocked=false,musicWanted=false,playTried=false;
const enabled=()=>$('audio').textContent==='SOUND ON';
function playEffect(kind){
  if(!unlocked||!enabled()||document.hidden)return;
  const name=clips[kind];if(!name)return;
  if(!pools.has(name))pools.set(name,Array.from({length:name==='shot'?6:2},()=>{const a=new Audio(new URL(`./audio/${name}.mp3`,import.meta.url));a.preload='auto';a.volume=name==='shot'?.32:.44;return a;}));
  const pool=pools.get(name),a=pool.find(a=>a.paused||a.ended)||pool[0];a.currentTime=0;a.play().catch(()=>{});
}
function syncAudio(active){
  const want=unlocked&&active&&enabled()&&!document.hidden;
  if(want&&!playTried){playTried=true;score.play().catch(()=>{});}
  if(!want){score.pause();playTried=false;}
  musicWanted=want;
}
function unlock(){unlocked=true;playTried=false;syncAudio(window.deadeye?.getState().mode==='play');}
document.addEventListener('pointerdown',unlock,{passive:true});
document.addEventListener('keydown',unlock,{passive:true});
window.addEventListener('deadeye-audio-init',unlock);
window.addEventListener('deadeye-sfx',e=>playEffect(e.detail));
// in the hands: a revolver's kick is short and sharp, a hit on you is long and low
const FEEL={shot:[[[0,.35,.75,26,'flat'],[26,.3,.12,70,'hit']]],hit:['tap'],kill:['hit'],return:['clash'],hurt:['hurt'],dash:['swish',1.2],focus:['heart']};
window.addEventListener('deadeye-sfx',e=>{const f=FEEL[e.detail];if(f)rumble.play(...f);});
rumble.button($('audio'),{before:true});
window.addEventListener('deadeye-new-run',()=>{score.currentTime=0;playTried=false;});
$('start').addEventListener('click',()=>{goFull();keepAwake(true);});
$('modalAction').addEventListener('click',()=>{goFull();keepAwake(true);});
window.addEventListener('pagehide',()=>{score.pause();for(const pool of pools.values())for(const a of pool)a.pause();keepAwake(false);});
document.addEventListener('visibilitychange',()=>{if(document.hidden)score.pause();});

let wasPad=false,owner='pointer',ax=innerWidth*.5,ay=innerHeight*.4,last=performance.now(),lastMode='';
document.addEventListener('pointerdown',()=>owner='pointer',{passive:true});
document.addEventListener('pointermove',e=>{if(owner==='pointer'){ax=e.clientX;ay=e.clientY;}},{passive:true});
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  const api=window.deadeye;if(!api)return;
  const mode=api.getState().mode,active=mode==='play';
  if(mode!==lastMode){keepAwake(active);lastMode=mode;}
  syncAudio(active);
  input.update();
  const hasPad=[...(navigator.getGamepads?.()||[])].some(Boolean);
  if(!hasPad){if(wasPad){api.setPadMove(0,0);api.setPadAim(ax,ay,false);}wasPad=false;return;}
  wasPad=true;
  const l=input.stick(),r=input.stick('right');
  const fire=input.trigger('rt')>.2;
  const any=Math.abs(l.x)+Math.abs(l.y)+Math.abs(r.x)+Math.abs(r.y)>0||BUTTONS.some(b=>input.down(b));
  if(any){owner='pad';unlocked=true;}
  if(owner!=='pad')return;
  if(mode==='title'||mode==='help'||mode==='victory'||mode==='defeat'){
    if(input.pressed('a')||input.pressed('start')){api.start();ax=innerWidth*.5;ay=innerHeight*.4;playTried=false;}
    return;
  }
  if(input.pressed('start'))api.pause();
  if(mode==='pause'){if(input.pressed('a'))api.pause();if(input.pressed('b'))api.title();return;}
  api.setPadMove(l.x,l.y);
  ax=Math.max(8,Math.min(innerWidth-8,ax+r.x*dt*innerWidth*.8));
  ay=Math.max(8,Math.min(innerHeight-8,ay+r.y*dt*innerHeight*.8));
  api.setPadAim(ax,ay,fire);
  if(input.pressed('a'))api.dodge();
  if(input.pressed('x'))api.returnFire();
  if(input.pressed('y'))api.deadeye();
}
requestAnimationFrame(frame);
