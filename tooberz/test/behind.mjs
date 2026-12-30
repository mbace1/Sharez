// WHO IS BEHIND YOU (js/behind.js): who gets a mark, on which side, and which ducks are yours.   node test/behind.mjs
import { load, suite } from './_game.mjs';
const { marksFor, coming } = await load('behind'), { ok, part, end } = suite('behind');
await part('marks', () => {
  const me = { x: 0, z: -50 }, o = (id, x, z, more) => ({ id, x, z, kind: '', ...more });
  const m = marksFor(me, 0, [o(1, -3, -46), o(2, 4, -48), o(3, 0, -58), o(4, 0, -30), o(5, 1, -48, { seen: true })]);
  ok(m.map(q => q.id).join() === '2,1' , `two behind, nearest first; not whoever is ahead, far off or in the picture (${m.map(q => q.id)})`);
  ok(m.find(q => q.id === 1).side < 0 && m.find(q => q.id === 2).side > 0, 'left is left and right is right');
  // the lens turned a quarter: up the screen is another way, and so is behind
  const yaw = Math.PI / 2, c = Math.cos(yaw), q = Math.sin(yaw), on = (right, back) => o(9, me.x + right * c - back * q, me.z + right * q + back * c), t = marksFor(me, yaw, [on(3, 2)])[0]; ok(t && Math.abs(t.side - 3) < 1e-9 && Math.abs(t.back - 2) < 1e-9, 'round a bend too');
  ok(marksFor(me, 0, [1, 2, 3, 4, 5].map(i => o(i, i, -47))).length === 3, 'never more than three'); ok(marksFor(me, 0, [o(1, 0, -48), o('d', 0, -30, { duck: true })])[0].id === 'd', 'a duck comes first, and from further off');
  ok(coming({ x: 0, z: -40, vx: 0, vz: -1 }, me) && !coming({ x: 0, z: -40, vx: 1, vz: 0 }, me), 'and only one that is swimming at you');
});
end();
