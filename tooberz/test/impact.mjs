// Rowdy integration: exercise Rapier at 60 Hz with ordinary player inputs.
import assert from 'node:assert/strict';
import { Sim, initPhysics, noInput } from '../js/sim.js?v=14';
import { CLASSIC } from '../js/river.js?v=14';

await initPhysics();
const x = CLASSIC.cx(32), z = -32;
const player = values => ({...noInput(), ...values});
const make = (n, rowdy) => new Sim({ seed:3, players:Array.from({length:n}, () => ({})), countdown:0, river:CLASSIC, rowdy });
function line({ n=3, gap=2.65, speed=11, slip=0, rowdy=true, ticks=120 }={}) {
  const sim = make(n, rowdy);
  try {
    sim.step();
    sim.tubers.forEach((t,i) => sim.teleport(t, x+(i-(n-1)/2)*gap, z,
      { x:i ? 0 : speed, y:0, z:-5+(i ? 0 : slip) }));
    let thirdSpeed = 0, tilt = 0, flail = 0;
    for (let i=0; i<ticks; i++) {
      sim.step();
      const rider = sim.tubers[1], r = rider.rider.rotation(), arm = rider.arms[0].rotation();
      tilt = Math.max(tilt, 2*(r.x*r.x+r.z*r.z));
      flail = Math.max(flail, 2*(arm.x*arm.x+arm.z*arm.z));
      if (n>=3) thirdSpeed = Math.max(thirdSpeed, sim.tubes[2].body.linvel().x);
    }
    return {
      hits:sim.events.filter(e => e.t==='bump' || e.t==='pileup'),
      dunks:sim.events.filter(e => e.t==='dunk'),
      spin:sim.tubes.map(t => t.body.angvel().y),
      seated:sim.tubers.every(t => t.seated), thirdSpeed, tilt, flail
    };
  } finally { sim.free(); }
}
const race = line();
assert.deepEqual(race, line(), 'identical replays, including directional impact and recovery');
assert.deepEqual(race.hits.slice(0,2).map(e => [e.t,e.by,e.id,e.depth]), [['bump',0,1,1],['pileup',0,2,2]]);
assert(race.thirdSpeed>2 && race.tilt>.35 && race.flail>1, 'real transfer, loose torso and shoulder motion');
assert(race.dunks.some(e => e.by===0 && e.id===2) && race.seated, 'original pusher gets one dunk and the victim can remount');
assert.equal(race.dunks.length, 1);
const pack = line({n:6,gap:2.4,ticks:25});
assert.deepEqual(pack.hits.map(e => e.depth),[1,2,3], 'a moving chain can outlive the first pair lock');
assert(pack.hits.every(e => e.power>0 && e.power<=1 && Number.isFinite(e.x+e.y+e.z)));
assert.equal(line({gap:2.3,speed:1}).hits.length,0,'a gentle rub stays gentle');
assert(!line({rowdy:false}).hits.some(e => e.t==='pileup' || 'power' in e),'Daily retains the old collision rules');
const spin = slip => line({n:2,gap:2.15,speed:5,slip,ticks:3}).spin;
assert(spin(-4).every(y => y<-.8) && spin(4).every(y => y>.8) && spin(0).every(y => Math.abs(y)<.1));
console.log('Chain transfer, attribution, recovery, side-scrub, six riders and Daily isolation passed.');

function toss(hold, swipe) {
  const s = make(3,true), [a,b,c] = s.tubers;
  try {
    s.teleport(a,x-1.15,z,{x:0,y:0,z:-5});
    s.teleport(b,x+1.15,z,{x:0,y:0,z:-5});
    s.teleport(c,x,z+18,{x:0,y:0,z:-3});
    s.step(); s.step([player({grab:true,ax:1})]);
    for (let i=0; i<hold; i++) s.step([player({grab:true,mx:-.55})]);
    s.step([player({mz:swipe})]);
    const e = s.events.find(ev => ev.t==='toss'), origin = b.rider.translation(), launch = b.rider.linvel();
    assert(e && !b.seated && !a.grip && !b.grippedBy && b.flopT>0);
    assert(a.rider.linvel().x<0 && launch.x>0, 'thrower recoils opposite launch');
    let height = 0;
    for (let i=0; i<340 && !b.seated; i++) {
      const p = b.rider.translation(), q = s.tubes[1].body.translation();
      height = Math.max(height,p.y-origin.y);
      const d = Math.hypot(q.x-p.x,q.z-p.z) || 1;
      s.step([noInput(),player({mx:(q.x-p.x)/d,mz:(q.z-p.z)/d})]);
    }
    assert(b.seated && !b.flopT && !b.stats.rescues, 'a swimmer can recover from even a full throw');
    return {power:e.power,sweep:e.sweep,height,vz:launch.z};
  } finally { s.free(); }
}
const short = toss(17,0), full = toss(40,0), up = toss(40,1), down = toss(40,-1);
assert(short.power<.2 && full.power===1 && full.height>short.height+.2);
assert(up.sweep>.7 && down.sweep<-.7 && up.vz>down.vz+5);
console.log('Brace, directional release and swim recovery passed. Rise:',short.height.toFixed(2),'→',full.height.toFixed(2),'m.');

// v17: a hard hit on someone still reeling from the last knock puts them over;
// the same hit on a steady rider does not, and the Daily Rush never does it.
{
  const knock = (wob, rowdy = true, why = null) => {
    const s = make(2, rowdy);
    try {
      s.step();
      s.tubers.forEach((t, i) => s.teleport(t, x + (i - .5) * 2.65, z, { x: i ? 0 : 7, y: 0, z: -5 }));
      s.tubers[1].wob = wob; s.tubers[1].safeT = 0;
      let out = false;
      for (let i = 0; i < 60; i++) { s.step(); if (s.events.some(e => e.t === 'dunk' && e.id === 1 && (!why || e.why === why))) out = true; s.events.length = 0; }
      return out;
    } finally { s.free(); }
  };
  assert(knock(1), 'a reeling rider is knocked out by a hard hit');
  assert(!knock(0), 'a steady rider takes the same hit and stays in');
  assert(!knock(1, false, 'knockout'), 'the Daily Rush has no knockouts');
  console.log('Knockouts: a reeling rider goes over, a steady one stays, Daily is clean.');
}
