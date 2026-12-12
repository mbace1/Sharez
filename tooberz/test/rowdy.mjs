import assert from 'node:assert/strict';
import {Sim, initPhysics, noInput} from '../js/sim.js?v=13';
import {CLASSIC} from '../js/river.js?v=13';

await initPhysics();
const control=(values={})=>({...noInput(),...values});
const sims=[];
function run({rowdy=true, spacing=2.3, bots=false}={}) {
  const sim=new Sim({seed:3, players:[{bot:bots},{bot:bots},{}], river:CLASSIC, countdown:0, rowdy});
  sims.push(sim);
  const x=CLASSIC.cx(32), z=-32;
  sim.teleport(sim.tubers[0],x-spacing/2,z,{x:0,y:0,z:-5});
  sim.teleport(sim.tubers[1],x+spacing/2,z,{x:0,y:0,z:-5});
  sim.teleport(sim.tubers[2],x,z+18,{x:0,y:0,z:-3});
  sim.step([]);
  return sim;
}
function step(s,n,a={},b={},c={}) {
  const inputs=[control(a),control(b),control(c)];
  for(let i=0;i<n;i++)s.step(inputs);
}
try {
  let s=run(), [a,b]=s.tubers;
  step(s,1,{grab:true,ax:1});
  assert.equal(a.grip?.other,b); assert.equal(b.grippedBy,a);
  assert(a.beer && b.beer && a.beerBack>0);
  assert.equal(s.events.filter(e=>e.t==='beer').length,2);
  step(s,26,{grab:true,mx:-.55});
  assert((a.grip?.brace??0)>=.24, JSON.stringify(a.grip && {age:a.grip.age,brace:a.grip.brace}));
  step(s,1,{mx:-.55});
  assert(!b.seated && !a.grip && !b.grippedBy);
  assert.equal(a.stats.dunks,1);
  assert.equal(s.events.filter(e=>e.t==='dunk' && e.why==='toss').length,1);
  assert.equal(s.events.filter(e=>e.t==='toss').length,1);
  assert(b.rider.linvel().x > a.rider.linvel().x + 2);
  console.log('Close grip pulls two riders, bracing then releasing sends the opponent overboard with a real impulse.');
  s=run(); [a,b]=s.tubers;
  step(s,1,{fire:true,ax:1});
  assert(a.grip); step(s,1);
  assert(b.seated && !a.grip && !b.grippedBy);
  step(s,1,{grab:true,ax:1}); assert(!a.grip);
  console.log('Empty-handed USE grabs; a quick release lets go harmlessly and cannot be spammed.');
  s=run(); [a,b]=s.tubers;
  step(s,6,{grab:true,ax:1});
  assert(a.grip); assert(b.tube.wet>=2);
  step(s,1,{grab:true},{hop:true});
  assert(b.seated && !a.grip && !b.grippedBy && b.tube.body.linvel().y>1);
  assert(s.events.some(e=>e.t==='slipgrip'));
  console.log('A defender can hop out before the throw, even when the grabber keeps holding.');
  s=run({spacing:4});
  step(s,3,{grab:true,ax:1}); assert(!s.tubers[0].grip);
  s=run(); s.tubers[1].safeT=1;
  step(s,3,{grab:true,ax:1}); assert(!s.tubers[0].grip);
  s=run(); [a,b]=s.tubers;
  step(s,1,{grab:true,ax:1});
  assert(a.grip); s.teleport(b,CLASSIC.cx(90),-90);
  assert(!a.grip && !b.grippedBy);
  s=run({rowdy:false}); [a,b]=s.tubers;
  step(s,20,{grab:true,fire:true,ax:1});
  assert(!a.grip && !b.grippedBy && !b.beer);
  console.log('No grabs across distant tubes, on protected riders or in Daily rules; reset breaks both ends.');
  s=run({bots:true});
  s.clock=.17;
  step(s,24);
  assert(s.events.some(e=>e.t==='grab'),'CPU engages close riders');
  console.log('CPU riders can find close opponents and start a grapple.');
} finally { for(const s of sims)s.free(); }
