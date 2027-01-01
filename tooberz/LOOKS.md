# Dressing a World Tour level

A level is playable from its simple parts alone (`js/levels/<id>.js`). A **look** draws it properly.
The sim never knows: colliders stay the simple parts, and Compatible (canvas) and a look that will not
load both draw the simple parts, so keep those good enough to race in.

## Hooking it up

One line in `js/levels/<id>.js`, and a file `js/levels/<id>-look.js`:

    look: () => import('./<id>-look.js?v=26'),

It is fetched before the river is shown (menu too). If it 404s, throws or takes over 8 s, that river, or
just that one thing, is drawn the simple way and the console says why. So: **read the console**.

The file may export any of these. What you leave out stays simple, so work from the biggest eyesore down.

| export | gives back |
|---|---|
| `build(view, add, R, kit)` | everything of your own. Runs first; call `kit.signs` here. May return `{ update(dt, t), free() }` |
| `ground` | `(s, d, h, side) => colour`, or `{ colour, smooth, glsl }`. d: metres from the water, h: above it. `glsl` edits `col` per pixel; it has `d`, `h`, `vG` (world), `gn(vec2)` noise 0 to 1 |
| `scatter(i, kind, kit)` | for the i-th `scatter` entry of the level: a geometry, or `{ near: [..], far, at, end, sway, cast }` |
| `marks(i, mark, kit)` | for the i-th mark: a geometry or object, built round 0, 0, 0 |
| `piece(id, i, body, kit)` | for body i of set piece `id`: the same. It is moved to the body every frame |
| `raft(r, kit)` | the same for a raft (`r.hx, r.hy, r.hz` half sizes; its deck is at `+hy`) |
| `wet(map, R, kit)` | extra white water painted by hand: `map.post(x, z, r)`, `map.hull(x, z, L, H, fx, fz)`, `map.put(...)` |

`false` = draw nothing there (you did it in `build`). Nothing given back = the simple one. A piece that
moves by itself: return an object with `userData.tick = (t, dt, piece, body) => {}` (`piece.tau` is its
own clock). `t` is the picture's clock; anything that must match the race reads `kit.sim.clock`.

## Thirty lines that work

    import { KIND, reeds, palm, wall, gable } from '../look-kit.js?v=26';
    const { BOARD, PLANK, LOG, CLOTH, WOOD } = KIND;
    export const ground = { colour: (s, d) => d < 0 ? '#6a6040' : d < 1.2 ? '#b89a60' : '#8fae4c',
      glsl: 'if (h > .1) col *= .82 + .3 * gn(vG.xz * 9.);' };
    export function build(view, add, R, kit) {
      kit.signs([{ id: 'bread', w: 512, h: 128, draw(g, w, h, text) {
        g.fillStyle = '#1f5f7a'; g.fillRect(0, 0, w, h); text('FRESH BREAD', 60, w / 2, h / 2, '#ffe9b0'); } }]);
      // a house on the right bank and a jetty in front of it, one mesh
      const s = 58, x = R.cx(s) + R.halfW(s) + 4, y = R.ground(x, -s);
      kit.place(kit.mesh(kit.build(b => {
        b.move(x, y, -s, -.7);
        wall(b, kit.rnd(3), -3, 3, 0, 3, 2, '#b8482e', BOARD, [{ x0: -2, x1: -1, y0: 1, y1: 2.2, lit: 1 }, { x0: .4, x1: 1.5, y0: 0, y1: 2.2, door: '#2f6a4a' }], '#fff6e0');
        b.box(-3, 0, -2, 3, 3, 1.8, '#b8482e', BOARD, 'f'); gable(b, 6, 3, 1.6, 4, .4, '#8a8f98', '#b8482e', BOARD, '#fff6e0');
        b.sign('bread', -1.4, 2.4, 1.4, 3, 2.12); b.pop();
        b.move(R.cx(52) + R.halfW(52) - 1.5, R.surfY(52), -52); b.box(-2, .6, -1, 4, .75, 1, '#b98a54', PLANK);
        for (const a of [-1.8, 0, 1.8]) { b.pole([a, -2, .8], [a, .7, .8], .13, .12, '#8a6038', LOG); b.foot(a, .8, .13); }
        b.pop();
      })), 56, 6);
      // reeds both sides, a fence, smoke from the chimney
      kit.scatter(kit.along({ every: 2, d: [-.2, .9], chance: .8 }), reeds(kit.rnd(1)), null, { sway: 1, thin: 75 });
      kit.stretch('fence', kit.along({ every: 2, d: [2.2, 2.2], k: [1, 1], face: Math.PI / 2 }), b => {
        b.pole([0, -.2, 0], [0, 1, 0], .06, .05, '#8a6038', WOOD); b.beam([0, .8, -1], [0, .75, 1], .07, '#a97c4a', PLANK); });
      kit.puffs(kit.smoke(x, y + 4.8, -s)).flames([{ at: [x - 6, y + .1, -s + 3], w: .3, h: .6, k: .3 }]);
    }
    export const scatter = (i, kind, kit) => i ? undefined : { near: [1, 2, 3].map(n => palm(kit.rnd(n), kit.phone)), far: palm(kit.rnd(4), true), at: 55 };
    export const raft = (r, kit) => kit.build(b => b.box(-r.hx, -r.hy, -r.hz, r.hx, r.hy, r.hz, '#9a6a3c', PLANK), { at: 'float' });

`js/levels/the-nile-look.js` has a fuller raft (the market boat).

## People on rafts

A raft with `folk: 1` in the level's `afloat` list has a crew with a temper (`js/folk.js`): drift alongside gently
with empty hands and they hand you something, ram them and they shout, then throw a bucket of water. So give `folk: 1`
only to rafts with somebody drawn on them, and draw somebody on every raft that has it. While they are about to throw,
`r.mind?.cross` is set (`at` is the sim time of the throw): a good moment for arms in the air.
`ropes: [{ s, u, side, c, leaf }]` hangs a rope swing (`js/swings.js`): the tree that leans out with it and the rope
itself are drawn for you, in the colours you give (`leaf: 'none'` for a post, `tree: 'shaduf'` for the Nile's water crane, `tree: 'hoist'` for a beam out of a house front). Keep the lane under it clear.
The tree itself is `js/rope-tree.js`.
`fronts: s => true` says houses stand in the water there, so Compatible draws no bank before them; `lip: s` is the edge of a fall
you cannot see past, so Compatible lays the river over what is below it.
`noArch: [[from, to]]` in the level keeps the arches of Last one afloat off a stretch (a tram line, a tunnel, a fall).

## The kit (`js/look-kit.js`)

**Building.** `kit.build(b => ..., { at })` gives a geometry in the one painted material. `at`:
`'river'` (default) world metres, wet up to the river's surface; `'float'` round 0, 0, 0 with the waterline
at y = 0; `'land'` round 0, 0, 0 and dry. `kit.mesh(geo, { soft: 1 })` makes a mesh; soft melts away when it is
right at the lens (rafts and pieces get it by themselves). `kit.place(mesh, s, reach)` puts it on the river and
drops it out of range. **Merge**: one `build` per 60 m of bank, not one per thing.

`b`: `box(x0,y0,z0,x1,y1,z1,colour,kind,skip)` `pole(a,b,r0,r1,..)` `beam(a,b,w,..)` `cyl` `oval` `chunk` (ball with
corners) `tube` (rope, arm) `tor` `slab` (flat outline pulled thick) `loft(rings,..)` (hulls, necks, sails) `quad` `tri`
`sign(id,x0,y0,x1,y1,z)` `move(x,y,z,yaw,pitch,roll,scale)`/`pop` `sway({dir,from,to,hz}, draw)` `parts(list, kind)`
(the level's own parts in this paint: the quickest way to stay on the collider) and `foot(x,z,r)` / `hull(x,z,L,H)`: here it
meets the water, so foam and shade go round it. Rafts, the river's stones and hard `cyl` legs of marks get that without asking.

**Kinds** (4th thing you pass): TRIM plain, BOARD upright planks, LOG, PLANK deck, WOOD carved, BIRCH, TIN ribbed and
rusty, STONE, GLASS (lit windows: colour `[random, lit 0..1, 0]`), PAINT, CLOTH, SKIN, RUBBER, TOY and CLAY (round
figures; `b.gloss = 0..1` for CLAY), GOLD, JAR (fizzy glass), NEON (glows), SIGN. Colours are what you type: pick strong ones,
three or four a level, and keep the river, the bank and the sky apart.

**Many of a thing.** `kit.along({ from, to, every, d: [near, far], k: [scale], side, chance, tints, seed, wet, face })` makes the
places, `kit.scatter(places, near, far, o)` draws them in chunks: `at` where the cheap one takes over, `end` where it stops,
`cast: false` for small stuff. `kit.stretch(name, places, draw)` merges instead: fences, walls, bunting.
Plants: `palm reeds tuft pads` have a colour of their own (last argument). `spruce scotsPine broadleaf snag fern scrub`
come from the canyon and are pale on purpose: always give `along` some `tints`.

**Air and light.** `kit.puffs([...kit.steam(x,y,z,size), ...kit.smoke(), ...kit.dust(), ...kit.spray()])`,
`kit.flames([{ at, w, h, k }])` (the first four also lie on the water; `k` how strongly: .3 by day, .8 by night, 0 not at all),
`kit.beams([{ from, dir, r, len, k }])`. Call each **once** with everything in it: one call is one draw.

**Keeping.** `kit.keep('name', () => geometry)` for anything slow: racing again reuses it. `kit.phone` is true for half detail.
`kit.rnd(seed)` is the only randomness you may use.

## What it may cost

Measured with `renderer.info` over every pass, five on the river, the canyon at its heaviest:

| | draw calls | triangles | your level at most |
|---|---|---|---|
| desktop 1280 x 960 | 189 | 0.70 M | 190 calls, 0.90 M |
| phone 412 x 915 | 107 | 0.20 M | 107 calls, 0.28 M |

Since v25 the whole crew is one call. Riders, water, sky and ground alone are about 56 calls on the phone now (they were 90), so a
place has about **50 there and well over 60 on desktop** at any one spot; Vang Vieng at its busiest is 148 calls on desktop and 75 on
the phone, everything counted. On a phone it is the triangles that run out first now: walk the whole river, not five spots.
A person is 700 of them there (1,250 on desktop), so a crowd is what costs: build each stretch twice, once as it is and once inside
`b.coarse(.5, () => …)` (half the corners on everything round, no ends on sticks), and show the second from fifty metres off.
`vang-vieng-look.js` does it under "twice".
With **eight** in the race (the tour rivers) the crew and their rings are 53,000 triangles on a phone and 60,000 in every pass on
desktop, shadows too: that is what a place has to leave room for. `test/budget.cjs` runs all seven rivers with eight on a phone and
stops inside every party pool. Long stretches are what puts a phone over: one that starts 80 m away is drawn whole, so give a heavy
bank `{ len: 74 }` or less, or half that if the riders stop beside it. On desktop a stretch is drawn again for its shadow, unless its box is out of the light's reach or it is behind
the lens with the light ahead (`_shade` in `view.js`), so short ones help there too: Dinosaur Valley's are 31 m.

**The three dear things** (`post.js`, desktop with the finishing pass only; `view.post.fine` turns all three off, and a slow machine does
that by itself). The mirror: `post.js` keeps the last picture at half size with the distance to everything in its alpha, and
`bounced()` in `whitewater.js` follows each ray through it, so what is off the screen is not mirrored. The beams: twenty looks at the
shadow map between the lens and each pixel, at quarter size; `shaft` in the light of the hour says how strongly. The clouds: `heaps()`
in `view.js`. Several lenses share one pass, so split screen has the beams and the clouds and not the mirror. `test/fine.cjs`.

**Things from below** (`lifters.js`): the look draws each through `piece(id, i, body, kit)` like any set piece. `p.jets` says which are up
now, and `whitewater.js` throws the spray for all of them. A geyser is `kit.puffs` on a clock of its own (`spout` in
`dinosaur-valley-look.js`): anything made of balls reads as a cauliflower.

**Party pools** (`pool.js` rules, `pool-look.js` drawing). A level says `pool: withPool/partyPool({ name, wear, s, to, pads, giant,
boats … })` and gets the water, the boards, the boats, the crowd, the flags, the sign, the sound and the giant. `wear` picks a row in
`WEAR` (colours, sign, who is on the bank) and a function in `DRESS` (what turns a plain blown-up chute into a pike). A level's own
`piece()` and `raft()` are never asked about `giant`, `board` or a raft with `party`. The plain version for Compatible is
`plainGiant` and `crowd` in `pool.js`. Every giant has the same body for the rules, so a new one is only a drawing.

What is still drawn the simple way: marks along 62 m (126 on the phone) are one call together, each raft and each piece is its own.
A mark you draw yourself is a call of its own too: return `false` for it and build it into a stretch if there are many.
Each near variant in `scatter` is a call per stretch; a phone draws only the first variant.
A thing that casts a shadow is drawn twice on desktop. Signs: one sheet a level.

## Looking

    node shot.cjs desk the-nile:50     (or phone, lite; level:s[:tau of the first set piece[:u]]; a crew tool, not in the repo)

Look at the picture at full size, on desktop and phone, start, middle and finish, and once in Compatible.
Then `node test/tour.mjs <id> --quick` and `node test/pinned.mjs`: both must pass, but neither has eyes.

## Traps (paid for on the Finnish river)

- **Never outside the collider, never inside it.** A roof or an arm that sticks out past its body is a lie; a body bigger than its drawing is worse.
- The start is the heaviest spot: everybody is in the picture. Measure there, and at the busiest set piece.
- Steam, dust or a bush right at the lens hides the rider: keep puffs 3 m off the racing line and nothing tall within 1.5 m of the water on the inside of a bend.
- Any change to the level's own file (parts, pieces, course) moves what happens when. A look never needs one.
- No wall clock and no `Math.random`: `t`, `piece.tau`, `kit.rnd`. Never write to the sim.
- Big plain boxes show every fault: give them a kind, a trim, a dark foot. Fine stripes shimmer far away: go chunky.
- Textures, materials or geometry you make yourself and do not hang on a mesh: free them in `free()`.
- `scatter` and `marks` go by place in the level's list. Insert in the middle and yours shifts: add at the end.
- A new module you import needs `?v=26` like its neighbours, or the browser loads it twice.

## Outside tools worth trying

Tested 2026-12-29, details in `../TOOLS.md`. **Mesh2Motion** has free (CC0) clips for a
drunk walk, hooks, jabs, kicks, throws, insults and four dances.
