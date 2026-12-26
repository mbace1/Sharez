# Fights and items: the plan

Step 1 (HOLD ON) shipped in v19; the next section says what changed on the way. Steps 2 to 4 are not. The owner asked for *"fun drinking beer and picking fights"* and put fights and items before the new river portions (2026-12-22). The questions near the end are still open. Numbers marked as measured are bot runs on v19.

## Step 1 as built

Rules in `js/scuffle.js` (every number in `HOLD`, every bot habit in `MANNERS`), the arm and the solo lens in `js/holding.js`, checks in `test/hold.mjs`. `sim.scuffle` is the flag: an object in the canyon with friends, null everywhere else.

DIFFERENT FROM THE PLAN, AND WHY
- The slingshot, squirt gun, homing duck and bubble wand are still in the canyon crates. The owner has not decided on items, so they only obey the balance rule. Because some of them still charge, HANDS pressed with an item and nobody in reach belongs to the item until it is let go.
- The arm rests at 1.95 m (was 1.42) and pulls half through the shoulders and half through the seat. Pulling on the shoulders alone folded both riders flat and hid the arm.
- A shove that only wobbles somebody is 40% softer than one that puts them in. At full strength they were 6 m away before the wobble could be read.
- The wait after being thrown in is 1.5 s (plan 1.4). What it costs is in "Tippy" below.
- Bots hop out 34% of the time after 0.5 to 1.0 s (plan 45%, 0.35 to 0.9). Shorter than that, grips never got going.
- The balloon knocks everyone within 2.6 m, thrower included, but still has its charge.
- Letting go under 0.28 s does nothing. Taking the can is step 2, the 6 s rescue is step 3, and crates still float in the last 40 m.

TIPPY: THE RULE MADE VISIBLE

The first build added the strength of the hit to the tilt. Only 42% of the dunks the rule decided followed anything a player could have seen. Now strength is no part of the question. You go in when somebody knocks you and you are REELING or TIPPY, and both can be seen.

- `t.tippy` is one number and three things read it: the body (over the low side, see-sawing, arms out, wide eyes), the word TIPPY! and the rule. It fills while the tube tilts past 0.44 or for half a second after a hard landing. It takes at least 0.4 s to fill, empties more slowly, and lets go at 0.15.
- TIPPY! means exactly "a shove now puts you in", so a reel says it too. It is hidden in the moments a shove would do nothing (just hit, just climbed in, in a bubble). It stands over anybody within about 6 m and on your own card. On the couch it stands in each player's pane, and in the shared lens, over the nearest one or two, people included. Two on one spot are one word, and somebody sat on the lens, who is not drawn, gets none.
- A reel lasts 2 s (was 1.5) and goes round twice, wider.
- Winding up hauls the held tube over, up to 0.70 of tilt. That is the skill: lie back on it, wait for the word, let go. Bots wait for it as well (80% of the time with each other, 40% with a person). They pick tippy targets first and go back for a second shove three times in four, but only with each other. Most hold on while they are the tippy one themselves.
- Pool noodle: nothing to a steady rider, sets a tippy one reeling, puts a reeling one in.
- Thrown in by somebody: swimmer and empty tube get 0.45 of the current, climbing in takes 0.7 s without a paddle, and the river's help for whoever is behind stays away for 5 s. After 2.1 s in the water the tube comes to them, so nobody sits out.
- Throw somebody backwards and you ride their splash for up to 1.5 s (card: SPLASH RIDE!).
- A paddle or a noodle hit a swimmer (3 kg) as hard as a tube with a rider in it (9 kg). That was what threw bodies over 25 m/s. A third of it now, canyon only.
- While your hop is cooling down the card says HANG ON!, then HOP TO BREAK! when a hop works.
- In a grip, heads go up and hats back for whoever faces the lens. The one with their back to us still shows the back of a hat; the camera may not turn.

THE POSE, SECOND TRY

The first tippy pose leaned the wrong way, toward the HIGH side, and hardly more than ordinary sitting (23 degrees against 21). `t.tipX` and `t.tipZ` point at the high side, where you throw your weight to save it. The body has to go the other way.

- Two parts, one state. The physics leans the rider over the low side as far as the joints allow. The view draws the rest: `scuffle.pose(t)` gives one more turn about the hips, about 56 degrees at full, swaying by 11, legs coming up. A reel goes round instead. `js/holding.js` applies it for both renderers. The sim never reads it back, so the drawn head is not where the body the physics hits is.
- In a grip the free arm is flung over the high side, for either of the two.
- The card while you hold somebody: PULL AWAY!, then PULL... while wound up and they are steady, LET GO! only when they are shaky, a shove works and you are not shaky yourself, YOU'RE TIPPY! when you are the one, ARMS GOING! in the last 0.4 s.
- Long swims came from drops: the empty tube was close but more than 1.6 m above or below, out of climbing range, or too far off to be pulled in, or somebody else took it. Now the height limit is 3 m once a thrown rider has waited 2.1 s, and at 2.9 s they are put in the nearest empty tube within 4 m, or rescued.
- The paddle swing is a thin quick arc low at tube height, canyon only. It was a big white fan over the face of whoever was hit.

Six bots, 66 runs, and 72 never-fights. The "before" pose numbers are 4 runs of the last build; the other "before" numbers are the table below.

| | before | now | target |
|---|---|---|---|
| body angle, steady / at risk (median) | 21 / 23 | 22 / 51 | 15 more |
| the same in a grip | 29 / 38 | 30 / 51 | 15 more |
| rule dunks with 0.4 s of clear POSE in the second before | not measured | 81% | two thirds |
| rule dunks by the state alone, as before | 99% | 99.7% | |
| drawn over the low side | | 91% of the time | |
| TIPPY! while a knock cannot work | 9.5% | 0 | 0 |
| LET GO! while they are steady / you are shaky | 82% / 19% | 0 / 0 | 0 |
| thrown swims over 3 s, longest | 4.8%, 9 s | 0.7%, 4.7 s | about 3 s |
| dunks a rider | 3.73 | 3.70 | 3.5 to 4.5 |
| shove: wobble / only they swim / only you / both | 54 / 37 / 7 / 3 | 59 / 33 / 4 / 4 | half / a third / you 6 to 12 |
| winning time | 88.2 s | 88.9 s (77 to 98) | 80 to 95 |
| a bot that never fights wins | 15.4% | 18.1% (13 of 72) | 13 to 23% |
| bodies over 25 m/s | 0 | 0, fastest 20 | 0 |
| share of the run in a grip, holding or held | 6.3% | 7.0% | 8 to 12% |

"Clear pose" is the drawn body more than 36 degrees from upright and the lean mostly on. Steady riders pass 36 degrees too, 17% of the time and 36% in a grip, because rough water throws everybody about. What sets a tippy rider apart then is the flung arm, the legs and the sway, and nobody but me has judged that by eye.

MEASURED, FIRST TIPPY BUILD (six bots. First plan step: 200 runs, and 68 more for the "seen" rows. Tippy: 65 runs, 65 never-fights, 22 with a bot's hands on a person's seat)

| | step 1 | tippy | target | |
|---|---|---|---|---|
| rule dunks after a reel of 0.25 s or a tippy pose of 0.4 s | 42% | 99% | over 67% | met |
| of those: reel / tippy pose | | 48 / 51 | | |
| at risk, share of time in the tube (calm water) | | 15.6% (9.1%) | mostly steady | met |
| at risk, times a rider, how long | | 8.1, median 1.07 s, nine in ten under 2.6 s | | |
| shove: wobble / only they swim / only you / both | 51 / 35 / 4 / 10 | 54 / 37 / 7 / 3 | half / a third / you 8 to 12 in all | met |
| dunks a rider | 3.99 | 3.73 | 3.5 to 4.5 | met |
| grip length | 1.10 s | 1.02 s | 1.1 to 1.5 | just short |
| grips started a rider | 2.89 | 2.83 | 2.5 to 3.5 | met |
| share of the run in a grip | 7.4% | 6.3% | 8 to 12% | short |
| median swim, nine in ten under | 1.50, 3.8 s | 1.50, 2.2 s | 1.5 to 2.0, 4 s | met |
| swims over 6 s | 7.4% | 1.3% | none | nearly |
| swimming a rider | 8.4 s | 5.7 s | 6 to 9 | a little under |
| winning time | 83.5 s | 88.2 s (79 to 103) | 80 to 95 | average met |
| a bot that never fights wins | 18.0% | 15.4% (10 of 65) | 13 to 20% | met, small sample |
| bot grips on a person | 1.8 a run, most 4 | 1.6 a run, most 3, 8 s apart | 6, 7 s | met |
| being thrown in costs, 6 s later | about 4 m, 0.7 s | 7.6 m, 1.2 s | 1 to 2 s | met |
| in the water when thrown in | | mean 2.0 s, 6 of 75 over 3 s | under about 3 s | nearly |
| throwing somebody behind you gains, 6 s later | about 1 m | 2.4 m, give or take 1.2 | 3 m | about |
| runs with a body over 25 m/s | 2 of 68 | 0 of 65 | 0 | met |

The two costs come from running a race twice, the same to the last bit until one throw, and comparing: 75 pairs, 42 with the victim behind. The spread between single races is still bigger than the averages. "Seen" is worked out from the sim's own state. It says the pose was there, not that a person looked at it or that nothing stood in front. Bots cannot say whether any of it is funny.

## The tour's own toys (v25)

Four toys on the World Tour rivers and nowhere else (`js/tour-toys.js`; `sim.scuffle.extra` is the object on a tour river and null on the others, so the old rivers do not move). Drawn in `tour-box.js` and `lite-tour-toys.js`, checks in `test/tour-toys.mjs`. One job each:

| toy | what it is for | uses | who finds it |
|---|---|---|---|
| Fizz Rocket | going faster: 0.7 s of shaking (a knock bursts it), then 1.5 s of jet that you can lean, and a kick for whoever is right behind | 2 | the back |
| Big Brolly | a wall in front for 2.6 s. Paddle, noodle, balloon, bubble, bun, hands and the squirt gun bounce off, and whoever hit it wobbles. Nothing from behind | 3 bounces, or 6 openings that stop nothing; stays with you when you fall | the front |
| Sticky Bun | the two of you are stuck for up to 6 s. The same way is faster. After 1.5 s the first to hop gets a kick and the other wobbles; nobody hops and you are both thrown forward, friends | 1 | the back |
| Birch Whisk | steadies you and everybody within 2.6 m and gives you all a push. Alone it is half as good. Kalja Kellunta only | 4 | anybody |

A pair may not grab each other, ram each other or take each other's tube. A bubble, an airlift, a rope, the finish or a swim lets the other one go. A plunger pulls a brolly out of your hands. Rockets never go faster than a drop does.

## Keeping what you hold (v22)

Owner, 2026-12-24, asked if a weapon should stay in your hand when you fall in: *"most yes"*. So a keeper is only dropped when a person's hands put you in (`TOYS.taken`: toss, yank, steal). Every other way in, you come up holding it. 18 runs of six bots each, the same seeds:

| dropped by | one hold, median | drops a run | worn out a run | dunks a rider | something in hand |
|---|---|---|---|---|---|
| every fall (v21) | 9.5 s | 12.6 | 1.4 | 4.6 | 49% |
| any person | 15 s | 9.1 | 2.0 | 4.0 | 58% |
| hands only (built) | 28 s | 2.4 | 2.3 | 3.9 | 65% |
| a stolen tube only | 47 s | 0.5 | 2.1 | 4.0 | 67% |

It meets the 18 to 30 s v21 missed, and it makes hands the answer to a paddle. The price is fewer toys to fish out.

## Steps 3 and 4 as built (v21)

Owner, 2026-12-23. Taking tubes: *"sure, maybe the other spawns a tube soon or can hit back"*. The plunger for the slingshot: *"yes"*. *"Maybe some weapons are available longer, extrapolate on best designs"*.

Rules in `js/rim.js` (numbers in `RIM`), `js/plunger.js` (`PLUNGE`) and `js/toys.js` (`TOYS`). Pictures in `js/toybox.js`, `js/lite-toys.js` and `js/holding.js`; every word on the cards in `js/words.js`. Checks in `test/rim.mjs` and `test/toys.mjs`.

- TAKING A TUBE. Hold HANDS within 1.9 m of an occupied tube. 1.25 s pushing toward it, 1.55 s just holding on, half speed while the owner leans away. The owner goes over the far side first and the guest sits down after, or the two bodies overlap. Letting go after 0.35 s is a yank, which obeys the one rule: steady people reel, shaky people go in. 3 s at most, 1 s of rest.
- PAYBACK. The robbed may take the thief's rim at once, through the thief's safe time. After that the first thief leaves that person alone for 8 s, so it goes back and forth once.
- THE NEW TUBE. The one empty tube comes up beside them 2.1 s after the robbery. It waits for clear water, and for a hand to come off a rim.
- THE PLUNGER. One press fires and holds on. It is the hand grip on a long line: tow, pull away, let go. Reeled right in it becomes a hand grip. Bots never swing round boulders on purpose.
- KEEPERS (paddle 7 hits, noodle 8, plunger 5 that stick, squirt gun 14 s in all with a tank that refills) stay in your hand until you go in. Then they float for 10 s, for anybody. BANGS (balloon 3, mine 2, horn 2, bubble 1, homing duck 1) stay short.
- A crate mends a toy that is worn by half. It never swaps one.
- No bot aims a keeper at the same person twice in 6 s. Without that, toys that last doubled the hits on a person who does not fight.
- In the water, however you got there, 6 s is the most (9 elsewhere).

DIFFERENT FROM THE PLAN: friends are not towed by hand while swimming (the plunger does it), the squirt gun, bubble wand and homing duck are still in the crates, and there is no keg, no grabbable ball or duck.

MEASURED, 42 runs of six bots, the same seeds before (v20) and after. The 6 s limit came after this table.

| | v20 | v21 | target |
|---|---|---|---|
| winning time | 88.9 s | 90.5 s (84 to 98) | 80 to 95 |
| dunks a rider | 3.54 | 4.14 | 3.5 to 4.7 |
| hand grabs a rider | 2.85 | 2.95 | no fewer |
| rim hangs / steals a run | | 4.6 / 1.5 | 4 to 10 / 1 to 4 |
| plunger shots / yanks a run | | 11.1 / 3.4 | |
| something in hand | not measured | 51% | 45 to 65% |
| one hold of a keeper, median | | 10 s | 18 to 30, not met |
| a keeper's whole life, all owners | | 22 s | |
| bodies over 25 m/s | 0 | 0, fastest 24 | 0 |

One hold cannot reach 18 s while people go in every 13 s: going in is what ends it, and only 1 hold in 14 ends by wearing out. 24 more runs with one to four people mashing buttons found no lost tube, no hand left on somebody who was gone, and the same race twice from the same seed. Nobody has played it on a couch, a real pad or a real phone yet.

## The idea

THE PLAN IN ONE LINE: steady people wobble, wobbly people swim. Players start the scuffle, the river usually ends it, and one hand does everything.

THE RULE EVERYTHING HANGS ON
No shove, bonk or throw puts a steady rider in the water. It makes them reel for 1.5 s. A second knock while reeling, or any knock while their tube is already tipping, puts them in. The same test applies to the attacker. Ducks are the one exception.

WHAT I MEASURED
I ran the current code in bare node with six bots in Whitewater Canyon, 6 to 24 seeds a set. Samples are small and bots are not people. All my scripts stayed in the scratchpad and no project file changed.
- Fights already happen constantly, but nobody can read them. Each rider starts about 5 grabs a run, and I work out the average grip at about 0.4 s. Riders are gripped for only 5% of the run, though they are within 3 m of someone for 26% of it.
- There are already too many dunks: 5.6 to 6.2 a rider a run, about half of them throws. We need fewer and better ones.
- Being thrown costs almost nothing. The median swim is 1.2 s. Six seconds later the victim is level with the others or slightly ahead.
- Throwing backwards already pays. The thrower gains about 3 to 4 m on the pack if the victim was behind, and 0 to 1 m if the victim was ahead.
- Fighting does not pay overall yet. A bot that never starts a grab won 8 of 24 races, where an even share is 4. That is suggestive, not proven.
- The obvious version of the river rule fails. At the moment of a throw, only 8% of victims are tipped past 0.42, so pure tilt almost never decides anything. Counting the strength of the throw as well (tilt + 0.2 x wind-up over 0.34) gave 52% wobble, 39% victim in, 3% thrower in and 6% both in. Dunks fell to 4.8 a run and the race did not slow. That is my starting setting.

THE SHAPE
Take from the first proposal: hands, the backfire on a hop, and the toast. From the second: the lean rule, and throw backwards to go forwards. From the third: scuffle in the pools, pay in the rapids, and one grip for people and floating things.

WHERE IT LIVES
One flag, scuffle = rowdy and river.canyon, set in the Sim constructor. Original River, Dam Break and the Daily Rush never see it. rowdy is live on both old rivers, so nothing may be changed under that flag itself.

Every new number in this plan is a starting value unless I say it was measured.

## Controls

ONE RULE ON EVERY DEVICE: a stick, HANDS and HOP.

HANDS (the button that is USE today)
- Hold with someone in reach: grab. Let go: throw if you were wound up, otherwise release.
- Tap with an item: use it.
- Tap with empty hands and nobody in reach: a sip of beer.
- Empty-handed near someone, the grab starts on the first frame, as USE does today. Only when you hold an item does the game wait 0.18 s to tell a tap from a hold. The arm starts reaching at once to hide that wait.
- This works because nothing in the canyon needs charging or holding any more.

HOP is a tap. It clears small holes, slips a grip and shakes off a hitchhiker.

THE STICK paddles, leans, winds up a throw (pull away from them) and curves it on release.

PAD
- Left stick paddles, right stick aims.
- RT, RB or X is HANDS. A is HOP.
- LT stays as an instant grab for people who want it, with no 0.18 s wait.

KEYBOARD HALVES
- Left: WASD, SPACE for HANDS, Q or left Shift for HOP, E for instant grab. HANDS on SPACE frees the thumb, because holding E while steering ties up the fingers on W and D.
- Right: arrows, ENTER for HANDS, full stop or right Shift for HOP, / for instant grab.
- Q and full stop are new. Tapping Shift five times opens Sticky Keys on Windows, in the middle of a race.
- Some keyboards drop keys when two people press many at once. Test held-key combinations on real keyboards.

TOUCH, TWO THUMBS (default)
- The floating stick stays on the left. In the canyon the right side drops from three buttons to two: HANDS (112 px) and HOP (78 px).

TOUCH, ONE THUMB (an option)
- Drag anywhere to paddle. Push toward a rival in reach for 0.3 s and you grab them.
- Your thumb on the glass IS the hand on your friend. Drag away to wind up, lift your thumb to let go.
- A tap (under 0.2 s, under 12 px) does the most urgent thing: hop if held, use an item if you have one, sip in calm water with nobody near, otherwise hop.
- input.js only sends "one thumb, down, tapped". The sim decides what it means, so replays stay exact.
- This is unproven. Two thumbs ships first.

ONE TRAP
main.js turns the stick by view.yaw. If the camera turned during a grip, "pull away" would change meaning under your thumb. The fight camera may slide and pull back, but must never change yaw.

## Rules

All numbers are starting values, active only under the scuffle flag.

OFF BALANCE (one function, used by everything)
- You are off balance if you are reeling (a new timer, 1.5 s after any solid knock), or if tilt + 0.2 x strength of the knock is over 0.34.
- Knocked while steady: you flop and reel. Knocked while off balance: you go in.
- Use a new timer. Today wob falls 0.45 a second, so its 0.62 knockout window lasts only 0.84 s, too short to see.

1. GRABBING
- Reach 3 m, mostly in front, height gap under 1.22 m, as in _grabTarget. People first; things only if no person is in reach.
- The pull is today's soft equal-and-opposite spring in _clinch (66 N cap, breaks at 3.6 m or a 1.65 m height gap). Never a rigid joint. Keep that height limit: side by side you go over a drop together, nose to tail the lip pulls you apart.
- Longest grip 2.0 s, up from 1.15. That is about 9 m in a pool and up to 20 m in a rapid, and nobody stops racing.
- Held tubes share weight: half of your lean also counts for the other tube. Two friends can hold each other up, or one can lean the wrong way on purpose.
- Holding does not spill beer any more. Today every grab throws both cans.

2. LETTING GO
- Under 0.28 s: you come away with their can.
- Later, not wound up: nothing happens. That is a friendly tow.
- Wound up (brace 0.24 or more): the shove. Both people get today's equal and opposite push, then BOTH take the off-balance test. The thrower is tested on tilt alone, at 0.42. Results: they wobble, they swim, you swim, or both swim.
- Throwing someone upstream pushes you downstream. This already works in _toss; keep the numbers.
- Held to 2.0 s while wound up: your arms give out and YOU reel.

3. SLIPPING FREE
- HOP always works and wins the tie, as breakGrab does now. If they were wound up, there is nothing on the end of their arm: they flop backwards and reel, or go in if they were off balance.
- The hop still costs 1.5 s of cooldown, so baiting it is a real play.

4. IN THE WATER
- Automatic climbing back into any empty tube within 1.35 m stays. The wait stays 0.9 s, but becomes 1.4 s after a player throws you in, so a throw costs something.
- _reach keeps pulling a swimmer to an empty tube within 5 m.
- A seated friend can grab a swimmer and tow them, or throw them at an empty tube.

5. CLIMBING ABOARD (when your own tube is gone)
- Hold HANDS within 1.9 m of an occupied tube and you hang off its rim on a soft spring. That side sinks and you are towed.
- Push toward the tube for 1.4 s and you climb in. The owner is tipped out of the far side with the normal _unseat, then you use the normal _seat. Never two people in one tube: a tube has one joint and one rider.
- The owner sees it coming and has two answers: HOP throws you off, leaning away from you halves your climb.
- Longest hang 3 s, then you slip off and cannot grab again for 1 s. Automatic remounting, _reach and the overboard clock pause while you hang.
- Most swims end in 1.2 s, so this will be rare. That is right for its size.

6. RESCUE AND FAIRNESS
- Overboard rescue at 6 s in the canyon instead of 9. The 60 m, dry and stall rules stay.
- 1.5 s of safety after climbing in stays. You cannot be grabbed or hung on during it.
- The same pair cannot grab each other again for 1.0 s after a finished grip.
- No crates in the last 40 m. Hands still work.

7. WHAT MUST NOT MOVE
- Before the first edit, record position hashes for both old rivers, rowdy and Daily, five seeds each, and require exact matches in core.mjs.
- No edits to _float, _floatTube, water.js, or existing TUNE values used by the old rivers. The shared lean and the rim drag are extra impulses applied outside those functions.
- New dice use their own seeded stream, never sim.rnd or populate's stream.

## Beer (DROPPED)

Owner, 2026-12-23: *"It's just a theme. Maybe cans can be like fizzy grandes"*. v20 made every can a Fizzy Grande, a soda, and it never changes play: no meter, no sips that count, no switch. What follows is the old plan, kept as a record. Ideas elsewhere in this file that lean on beer (stealing a can, CHEERS, STILL COLD) are only looks if they come back.

THE RULE IN ONE SENTENCE: beer makes you better at people and worse at rivers.

AS AN OBJECT
- Everyone starts with one full can, three sips, in the free hand where the cup is already drawn.
- A can can be knocked out, stolen with a quick grab, caught in the air by anyone with an empty hand within 0.9 m, or picked up floating within 1.2 m.
- In the canyon it no longer comes back by itself after 2.4 s. Today cans fly nearly ten times per rider per run, which is noise.
- Loose cans are simple points drifting with sim.water, like the balloons, not physics bodies. Six float in each of the three pools (around s 128, 246 and 412), at most 12 loose at once.
- Cross the line with an unopened can and the results give you a line of your own: STILL COLD. No points and no place, but everyone will try to ruin it.

AS A METER
- Uses the existing buzz, 0 to 1. Start at 0.2. A sip takes 0.6 s, adds 0.22 and fades over about 12 s. Falling in halves it, so the person you threw comes back steadier than you.
- Spilling no longer raises it.
- GOOD: you shrug off more (the off-balance line rises from 0.34 to about 0.46 at full) and your shoves are up to 25% stronger.
- BAD: your high-side save is up to 35% weaker and you sway more. The sway alone is not a real cost: it moves the rider and not the tube. The weaker save is what hurts.
- Above 0.7 you HICCUP every 4 to 7 s, with a half-second tell in the cheeks and shoulders. It is a small hop that breaks any grip. Sometimes it ruins your throw, sometimes it saves you.
- No on-screen meter. You read it from the slump, the arms, the hiccup and the voice.
- The stick is never reversed, bent or taken away, and the camera never sways with the drinker.

CHEERS
Two riders sipping within 3 m and one second of each other clink. Both get a refilled sip and 2 s of extra pull, about the strength of surfing a wake (24 N). Being friendly is honestly fast. Your hands are also up, so it is the best moment to be betrayed.

TONE
Adults on a float trip. No sickness, no passing out, no contest, no score for drinking. A FIZZY POP switch in the options keeps every rule and swaps the art, words and hiccup sound. The Daily Rush stays dry. This replaces the older release note that ruled out any intoxication mechanic, so it is question 1.

## Items

- **Hands (no item)** (change): The main event. Grab, hold, shove, steal a can, tow a friend, hang on. Every item below only bends this.
- **Paddle** (change): 4 swings. Same 0.13 s wind-up and big shove, but it knocks a steady rider into a reel and only puts an unsteady one in. Today it dunks everyone it touches. It also bats ducks, kegs and balls. A clean miss spins the swinger half round. Sound: hollow bonk.
- **Pool noodle** (keep): 3 sweeps, long reach, spins the tube. Shorten the scrambled paddling from 1.8 s to 1.0 s. Sound: wet squeak.
- **Water balloon** (change): 2 uses. A tap lobs it to the target's range, with no charging. No dunk circle: it lands as a real wave through water.splash and a knock for everyone near, thrower included. The river finishes it.
- **Air horn** (change): 2 blasts. Keeps the 6.5 m shove. New: everyone in range lets go of whatever they hold and throws their beer in the air. The perfect thing to do to two people who are busy.
- **Plunger on a cord** (new): 2 shots, about 9 m. It sticks to the first person, keg or boulder and becomes an ordinary grip on a long line that reels in for 1.5 s. On a person it is a grab from afar. On a boulder it swings you round it. Replaces the slingshot, the squirt gun and the homing duck's catch-up job. Better odds at the back.
- **Duck mine** (change): Crate and wild ducks as now, and still the one thing that dunks a steady person. New: you can grab one, which starts a loud 2 s quacking fuse. Throw it or lose.
- **Keg** (new): One in each of the three pools, using today's 5 kg barrel body, held with the same grip. Throw it upstream and it shoves you downstream. Tap HANDS while hugging it to open the tap: about 2.5 s of foam thrust that hardly steers. The best comeback on the river and the worst idea on it.
- **Beach ball** (change): Existing 0.5 kg ball, now grabbable. Harmless to a steady rider, enough to finish a reeling one. Being put in by a beach ball is the joke.
- **Loose cans** (new): Floating beers in the three pools, plus every can knocked loose. A small reason to be in the same bit of water as everyone else.
- **Logs and buoy lines** (drop): Logs stay as river furniture but cannot be grabbed: a 2.6 m, 9 kg capsule fights the soft grip. No buoy lines in the canyon, because hanging from a fixed post stops the race.
- **Slingshot** (drop): Dropped from canyon crates only. It keeps people apart and needs a held charge. Unchanged on the older rivers and Daily Rush.
- **Squirt gun** (drop): Dropped from canyon crates only. A held stream breaks the one-button rule and a slow soak has no punchline.
- **Homing duck** (drop): Dropped from canyon crates only. It finds its own target, so nobody did anything funny.
- **Bubble wand** (drop): Dropped from canyon crates only. It takes a player's controls away for 3.2 s of a run of about 84 s.

## Bots

TODAY a bot grabs whoever is in reach whenever a sine wave says so. That is why it feels like weather. Replace it, under the scuffle flag only, with one small referee and six manners.

THE REFEREE (fairness first)
- At most one bot may be hunting, holding or hanging on any one human.
- At least 7 s between bot-started grips on the same human. None in the first 8 s, and none for 3 s after they climb back in.
- Three quarters of bot fights are with other bots, chosen where the human can see them ahead.
- A bot must show it first: 0.35 s of leaning in with an arm up and eyes on you, then the grab.
- Bots prefer to come from the side or ahead. A grab from behind the lens is not funny.
- Most start fights in the pools and calm water. Two of the six do it at the lip of a drop, because they are idiots.
- No catch-up cheating: a manner decides who and when, never how strong.

MANNERS, one per character
- DECKHAND, the hugger: grabs for company, forgets to let go, goes over the drop with you.
- MUSTACHE, the racer: only grabs people behind him, throws them backwards and leaves. He teaches the best move by doing it to you.
- AVIATOR, the charmer: comes alongside, clinks cans, then betrays you about half the time.
- SUNBURN, the grudge: goes after whoever put him in last, past easier targets.
- DAD BOD, the thief: quick grabs for your can, hugs every keg he meets.
- AFTER HOURS, the guest: when swimming, she would rather have your tube than her own.
- AQUA FIT, the coach (v25): short and firm, and on to the next one.
- BIRTHDAY, the clingy one (v25): it is her day and you are staying for it.

HOW THEY LOSE
- They hop out of a grip after 0.35 to 0.9 s, about 45% of the time, a little more often if you have been winding up for long.
- They lean to save themselves two times in five, as now. They drink at bad moments. They refuse to let go when they should.
- All choices come from a scuffle dice stream seeded from the run, so a seed replays exactly.

WHAT THE BOTS ARE MISSING TODAY
They must learn to use a tap balloon, throw and hug a keg, throw a hot duck, hang on a rim, shake off a guest and pick up cans. Until then solo play hides half the design, so each build step includes its bot habits.

## Build order

- STEP 1: HOLD ON (built, see the top). Record exact hashes of both old rivers first. Add the scuffle flag, the off-balance rule with the reel timer, 2.0 s grips, shared leaning, the hop backfire and arms giving out. Paddle, balloon and bumps obey the same rule. Bot referee plus the Deckhand, Mustache and Sunburn manners. HANDS on every device, HOP on Q and full stop, two touch buttons. Slingshot, squirt gun, homing duck and bubble leave the canyon crates. THE CLOSE CAMERA MUST BE DONE HERE, or fights cannot be judged. In a grip it eases over 0.25 s to 1.8 m further back and 0.5 m higher, and slides a third of the way toward the other person. It never turns. HOW IT LOOKS: an arm stretches like elastic, both tubes tilt toward each other, the loser hangs over the low side with arms going round, and eyes meet (face.js can already look at a rider). A reel is a big slow wobble you can count: one, two, splash. HOW IT SOUNDS: rubber squeak on the grab, a creak that climbs with the wind-up, a pop on release, a rising 'uh-oh' from the wobbler, then a yelp or a chuckle. PLAYABLE TEST: grey boxes, no beer, no new items. If holding on is not already funny with friends, stop and fix it here.
- STEP 2: BEER. The can as an object (three sips, spill, steal, catch, float), buzz as a real trade, hiccups, CHEERS, STILL COLD, and the fizzy pop switch from the first day. Aviator and Dad Bod manners. HOW IT LOOKS: head back and one arm up for a sip, both cans meeting with a splash of foam, cheeks puffing before a hiccup, a can turning over in the air above three reaching hands. HOW IT SOUNDS: tab crack, gulp, a bright two-can clink, a voice-pitched hiccup for each character. PLAYABLE TEST: the same canyon run, now with something to protect and a reason to sit beside someone.
- STEP 3: OVERBOARD FRIENDS. Swimmers can be towed and thrown, hang on a rim, and take a seat. After Hours manner. Longer remount wait after a throw, 6 s rescue. HOW IT LOOKS: a hand slaps the rim, the tube sags on one side, a face rises over the edge right behind you, and a clear lurch says which way to lean. HOW IT SOUNDS: wet slap, straining grunts that rise as they climb, a smug chuckle from the new owner, a gargle from the old one. PLAYABLE TEST: revenge now exists. This step has the most new code, so it comes after the first two are proven.
- STEP 4: THE TOY BOX. The grip learns to hold things: keg, beach ball, hot duck. Add the plunger and cord, and the horn's break-everything rule. One item at a time, each played before the next. HOW IT LOOKS: a cord drawn tight, foam jet and spray behind a keg that is steering its owner, a duck flashing faster. HOW IT SOUNDS: thunk of the plunger, a two-note 'boing' as the line goes tight, a roaring fizz, quacks that speed up. Then one-thumb touch as an option. PLAYABLE TEST: the full version. New river portions start after this.

## What to measure

MEASURED NOW is six bots in the canyon, per rider per run. TARGET is where I would tune to. Bot numbers catch breakage; they cannot say whether it is funny.

FIGHTS
- Average grip length: about 0.4 s now (worked out from totals). Target 1.1 to 1.5 s.
- Grips started per rider: 5.1 now. Target 2.5 to 3.5. Fewer, longer, readable.
- Share of a run spent in a grip: 5% now. Target 8 to 12%. Over 15% it has stopped being a race.
- What a wound-up shove does: always a dunk now. Target 50 to 60% wobble, 30 to 40% they swim, 8 to 12% you swim (both included). My prototype gave 52%, 39%, and 9% for thrower or both.

FALLS
- Dunks per rider: 5.6 to 6.2 now. Target 3.5 to 4.5.
- Median swim: 1.2 s now. Target 1.5 to 2.0 s. Nine in ten under 4 s (2.8 s now). None over 6 s (9 s now).
- Total time swimming: 9.8 s now. Target 6 to 9 s.

TIME
- Being thrown: costs nothing measurable now. Target 1 to 2 s behind where you would have been, never over 5 s.
- Throwing someone behind you: gains about 3 to 4 m over 6 s now. Keep it at 3 to 5 m. Over 6 m, cut the recoil first.
- Winning time: about 81 to 84 s now. Must stay between 80 and 95 s.

FAIRNESS (even share is 1 win in 6, or 17%, over at least 200 seeds)
- A bot that never fights: 8 of 24 now, 33%. Target 13 to 20%.
- A bot that never drinks and one that sips once a pool: both 13 to 20%.
- Bot-started grips on a human: at most 6 a run, never under 7 s apart.
- Taking a seat: at most 1 in 8 swims.

SAFETY OF THE BUILD
- Both old rivers and the Daily Rush match their recorded hashes exactly.
- 200 seeds with no body above 25 m/s that a drop does not explain, and no grip left holding a missing person.
- Check frame time on a phone at every step. I have not measured it.

WITH REAL PEOPLE (the only test that counts)
- After each dunk, ask "why did you go in?" At least 2 in 3 should answer correctly. If not, fix the picture before the numbers.
- Count laughs at the attacker as well as at the victim. Aim for at least 1 in 4.
- After three runs, someone names an incident without being asked.

## Cut, and why

- HAT STEALING. A good joke, but half the crew wear glasses, a braid or a bandana, and hats exist only in the drawing. Stealing the can does the same job with an object the sim already throws around.
- COOLER. Loose cans in the pools give the same reason to gather, with no new body and no inventory.
- SOAP, BEACH UMBRELLA, BUCKET, VALVE PLUG. Each is one gag with its own rules. The hop already answers a grab, and the keg already does the rocket joke.
- TOW ROPE between two tubes. The plunger cord gives the same tangle using the grip we already have. A second joint over a 5 m drop is where bodies would fly apart.
- GRABBING LOGS AND BUOY LINES. Logs are too long for the soft grip, and a rope tied to a post stops the race.
- EMPTY-HAND SPLASH. A third meaning on one button. HANDS already holds, uses and sips.
- AIR HORN SETTING OFF THE CANYON WALLS. Lovely, but it changes the simulated water for a gag few would notice. Revisit with the new river portions.
- HOP ONTO SOMEONE'S RIM as a special move. Tubes already bounce and shove when they meet, so leave it to the physics.
- TWO PEOPLE IN ONE TUBE. One tube has one joint and one rider everywhere in the code. Climbing aboard swaps them instead.
- TILT AS THE ONLY JUDGE. My first test showed only 8% of victims are tipped enough at the moment of a throw. The reel and the strength of the shove have to count too.
- A LONGER HEIGHT LIMIT so grips survive any drop. Side-by-side pairs already stay together, and nose-to-tail pairs snapping apart at the lip is a better picture.
- WALLOPING ITEMS THAT DUNK ON CONTACT. Paddle and balloon lose their instant dunk in the canyon. Only the duck keeps it.
- A DRUNK METER ON SCREEN, blurred or tilted views, and reversed steering. The body is the joke, and control must stay honest.
- POINTS FOR FIGHTING OR DRINKING. First across still wins. The results may tell the story but never pay for it.

## Questions for the owner

- **ANSWERED: no, it is a theme (see Beer).** The question was: should beer be ** better at people, worse at rivers? An earlier release note promised there would be no drinking bonus or intoxication mechanic, and it may raise the age rating on stores.** Recommended: Yes, as a trade and never a reward: no points, no contest, nobody sick or passed out. Build the fizzy pop switch at the same time, with identical rules, and keep the Daily Rush dry.
- **ANSWERED: yes, with payback and a new tube (see the top).** The question was: **can a swimmer climb aboard and take your tube, leaving you in the water? It is the strongest betrayal in the plan, and the one most likely to annoy someone.** Recommended: Yes, in step 3. It takes 1.4 s, you see and hear it coming, and one hop throws them off. If people groan instead of laugh, a guest only gets a tow.
- **Fights read best up close, and with 2 to 4 players the sofa camera is still undecided. Do we settle that before building fights, or after the first step?** Recommended: After step 1. Build and judge it with one player and bots on the close camera. Then use that scuffle to compare split screen, a closer shared view and the mix, before step 2 adds beer.

## Pictures to make

- THE HOLD (the poster). Low close camera, one tube-length behind. Two friends locked by one stretched arm each, tubes tilting together, both looking at each other and neither at the big drop three metres ahead. A third rider alongside looks at us. Shows the whole idea in one picture.
- STEADY, WOBBLY, SWIMMING (three panels, same camera, same character). Sitting up; hanging over the low side with arms going round; a pair of feet and a hat-shaped splash. Shows the one rule, and tests whether it can be read without any text.
- THROW BACKWARDS, GO FORWARDS. Seen from the bank side: one rider flies upstream with a surprised face while the thrower shoots downstream, looking pleased. Two simple arrows. Explains why fighting is also racing.
- THE TOAST (two frames). Two cans meet in a calm green pool, foam in the air, both beaming. One second later the same pair: one is still smiling with a can raised, the other is already winding up. Sells the beer and the betrayal together.
- THE GUEST. From behind your own tube: one wet hand and two eyes over the back rim, the tube sagging, your character turning round slowly. Shows climbing aboard, and helps answer question 2.
- THE KEG. A rider hugging a foaming keg goes from last to first in a white streak, mouth open, plainly not steering, with the lip of the drop just ahead.
- THE PHONE. One thumb on a portrait screen: thumb down is holding a friend, dragging back stretches the arm, thumb lifted sends them off. Three small frames, no buttons in sight.
- CAMERA COMPARISON for question 3. The same grip drawn three ways at true size on a television: split screen, closer shared view, and the mix. Shows how large a wobble looks in each.
