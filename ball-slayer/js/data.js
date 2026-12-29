// Everything the run is made of, as data. Pure. The words are what a player
// reads, so the number in a line is the number run.js uses.

export const ROUNDS = 3, POCKETS = 5, FULL = 8, HALF = 5;
export const TICKETS = { full: 2, half: 5, early: 3 };
export const INTEREST = 0.05;

// ── the five vaults ── each has its own machine; debts are in balls
export const VAULTS = [
  { name: 'THE CELL', debt: 300, hue: 285, two: 190 },
  { name: 'THE WELL', debt: 1000, hue: 160, two: 320 },
  { name: 'THE RANGE', debt: 3000, hue: 18, two: 45 },
  { name: 'THE CRYPT', debt: 9000, hue: 230, two: 140 },
  { name: 'THE THRONE', debt: 30000, hue: 345, two: 45 },
];
// ── the machines ── `need` balls locked start a multiball of `out`
export const TABLES = [
  { name: 'JAWS', game: 'wall', need: 3, out: 5, lock: 'the mouth', text: 'Knock on the teeth till the jaws open. Feed it three balls: it spits out five.' },
  { name: 'HYDRA', game: 'plank', need: 3, out: 6, lock: 'the heads', text: 'Three heads, a ball each. Fill all three and every head spits two.' },
  { name: 'SIX-GUN', game: 'green', need: 4, out: 9, lock: 'the chambers', text: 'The cylinder turns. Load four chambers from below and it fires nine.' },
  { name: 'BONE WHEEL', game: 'drum', need: 4, out: 8, lock: 'the pockets', text: 'Every pocket pays its number. Four balls in the wheel and it throws eight.' },
  { name: 'THE KING', need: 5, out: 15, lock: 'the mouth', text: 'Four flippers, two rails, five to feed him. He gives back fifteen.' },
  { name: 'THE MOTH', game: 'drum', need: 1, out: 6, lock: 'the V', text: 'Spin a starter and the wings open. The moth eats what it catches, and a ball in the V starts a feast.' },
  { name: 'WHIRLPOOL', game: 'green', need: 1, out: 10, lock: 'the third bowl', text: 'Three bowls, three holes in each, one right. Through all three, the table falls upwards.' },
];
// ── the goals ── five a machine, all open at once, kept for the three rounds of a
// vault. Finish one and that part of the machine breaks: it pays three times.
// `of` names the pays that belong to it. The broken parts are a bet: THE GRATE
// buys them all at once, for LADDER of the debt; the fifth wakes the heart.
export const GOALS = {
  0: [
    { id: 'teeth', n: 10, name: 'TEETH', text: 'Knock out ten teeth.', of: ['tooth'] },
    { id: 'horns', n: 24, name: 'HORNS', text: 'Ride the horns 24 times.', of: ['ramp'] },
    { id: 'chain', n: 40, name: 'CHAIN', text: 'Spin the chain forty turns. It slips.', slip: 0.4, of: ['whirl'] },
    { id: 'lungs', n: 120, name: 'LUNGS', text: 'Hit the lungs 120 times.', of: ['bumper'] },
    { id: 'eyes', n: 5, name: 'EYES', text: 'Match the eyes five times.', of: ['crown'] },
  ],
};
export const KNOCK2 = 10;                 // seconds between the knock on the grate that asks and the one that sells
export const BROKEN = 3, LADDER = [0, 0.05, 0.15, 0.35, 0.7];
export const SLAY = { hp: 60, secs: 40, out: 12, hit: 0.008, kill: 1 };   // the heart: each hit, and the last one, as a share of the debt
// what the third round of each does to you
export const RULES = [
  { id: 'none', name: 'DEADLINE', text: 'The debt is due after this round.' },
  { id: 'heavy', name: 'DEAD WEIGHT', text: 'The balls are heavier and fall faster.' },
  { id: 'short', name: 'SAWN OFF', text: 'Your flippers are shorter.' },
  { id: 'dark', name: 'LIGHTS OUT', text: 'Only the balls and what they hit give light.' },
  { id: 'hungry', name: 'HUNGRY EYES', text: 'Every skull that shows eats 4% of the tray.' },
];

// ── the eyes ──
// w is how often a match is this one. `match` is how often a spin matches at all.
export const MATCH = 0.3;
export const SYMBOLS = {
  ball: { w: 8, name: 'BALLS', does: 'pays 25' },
  bolt: { w: 6, name: 'BOLTS', does: 'four more balls in play' },
  eye: { w: 6, name: 'EYES', does: 'a ball goes straight into the lock' },
  gem: { w: 4, name: 'GEMS', does: 'every ball in play splits in two' },
  sword: { w: 2, name: 'SWORDS', does: 'BIG ONE' },
  skull: { w: 4, name: 'SKULLS', does: 'eats half the tray' },
};
export const PAY = { bumper: 1, sling: 1, target: 3, lane: 2, crown: 3, teeth: 2, over: 10, ramp: 8, whirl: 1, split: 4, lock: 10, ball: 25, slayer: 20, full: 3, tooth: 3, lick: 4, tulip: 5, grate: 5, seal: 10 };
export const WHEEL = [5, 10, 5, 20, 5, 10, 5, 30, 5, 10, 5, 60];   // the numbers round the bone wheel
// ── the balls ── the cup is yours to fill. `worth` multiplies all that ball earns
export const BALLS = {
  steel: { worth: 1, name: 'STEEL', text: 'A ball.' },
  gold: { worth: 3, name: 'GOLD', text: 'All it does pays three times.' },
  glass: { worth: 6, name: 'GLASS', text: 'Pays six times. Breaks on its thirtieth knock.' },
  ember: { worth: 1, name: 'EMBER', text: 'What it touches burns for five seconds, and pays double to every ball.' },
  volt: { worth: 1, name: 'VOLT', text: 'Whatever it earns jumps to the ball nearest it, and pays again.' },
  frost: { worth: 1, name: 'FROST', text: 'Falls slowly. Easy to keep, and it counts for MULT all the while.' },
  lead: { worth: 2, name: 'LEAD', text: 'Heavy. Throws other balls about and pays double.' },
  pearl: { worth: 1, name: 'PEARL', text: 'Every twentieth knock, it lays another ball.' },
};
export const SAFE = 5;                      // seconds from the start of a multiball in which a lost ball comes back
export const SUPER = 3;                     // the third jackpot of one multiball opens the jackpot game, once a round
export const FEAST = { each: 4, count: 6, rounds: 8, super: 2, open: 1.3, shut: 0.55 };   // the moth: balls a round, and a V in it for another round
export const JACK = 0.3;                    // of everything a multiball pays goes into the jackpot as well
export const KNOCKS = 4;                    // on the shut teeth, and they open
export const JAWS = 14, FEVER = 12;         // seconds
export const LEAN = 45;                     // seconds after the last ball is fired, the table starts to lean
export const RAISE = { balls: 4, price: 0.05 };   // of the debt, and twice that the next time

// ── charms ── (r: 0 common, 1 uncommon, 2 rare)
export const CHARMS = {
  nails: { r: 0, cost: 3, name: 'RUBBER NAILS', text: 'Every nail a ball touches pays 1.' },
  loud: { r: 0, cost: 3, name: 'LOUD BUMPERS', text: 'Bumpers pay 3 instead of 1.' },
  deep: { r: 0, cost: 4, name: 'DEEP POCKETS', text: 'Two more balls every round.' },
  magnet: { r: 0, cost: 3, name: 'MAGNET', text: 'The crown pulls in balls that pass near it.' },
  lantern: { r: 0, cost: 3, name: 'LANTERN', text: 'All three lanes lit drop two balls, not one.' },
  pair: { r: 0, cost: 3, name: 'TWO’S COMPANY', text: 'Two alike in the eyes pay 10.' },
  left: { r: 0, cost: 2, name: 'LEFT PLUG', text: 'No more losing balls down the left side.' },
  right: { r: 0, cost: 2, name: 'RIGHT PLUG', text: 'No more losing balls down the right side.' },
  stub: { r: 0, cost: 3, name: 'TICKET STUB', text: 'Two more tickets every round.' },
  money: { r: 0, cost: 3, name: 'OLD MONEY', text: 'The bank grows 15% a round, not 5%.' },
  lball: { r: 0, cost: 2, name: 'FULL CUP', text: 'Balls match three times as often, and pay 50.' },
  leye: { r: 0, cost: 3, name: 'WIDE AWAKE', text: 'Eyes match twice as often.' },
  lbolt: { r: 0, cost: 3, name: 'LIVE WIRE', text: 'Bolts match twice as often.' },
  hot: { r: 1, cost: 5, name: 'HOT BATS', text: 'Each flipper shot makes that ball worth 15% more.' },
  peg: { r: 1, cost: 4, name: 'IRON PEG', text: 'A peg stands between the flippers.' },
  snow: { r: 1, cost: 4, name: 'SNOWBALL', text: 'Bumpers pay 1 more after every second round, for good.' },
  gold: { r: 1, cost: 5, name: 'GOLD BALL', text: 'Every fourth ball is gold. All it does pays ×3.' },
  grave: { r: 1, cost: 4, name: 'GRAVEDIGGER', text: 'Every skull that shows pays 8.' },
  long: { r: 1, cost: 4, name: 'LONG BATS', text: 'Longer flippers.' },
  lock: { r: 1, cost: 6, name: 'LOCKJAW', text: 'Every multiball needs one locked ball fewer.' },
  echo: { r: 1, cost: 5, name: 'ECHO', text: 'One spin in three goes round again.' },
  crowd: { r: 1, cost: 5, name: 'CROWD', text: 'MULT counts two balls more than there are.' },
  last: { r: 1, cost: 4, name: 'LAST BREATH', text: 'The last ball you fire pays ×3.' },
  twins: { r: 1, cost: 5, name: 'TWINS', text: 'One ball in three splits in two on its first bumper.' },
  steel: { r: 1, cost: 5, name: 'HARD STEEL', text: 'The jackpot builds twice as fast.' },
  credit: { r: 1, cost: 4, name: 'GOOD CREDIT', text: 'Four more balls at the end cost half.' },
  luck: { r: 2, cost: 7, name: 'LUCKY BONE', text: 'The eyes match half as often again.' },
  salt: { r: 2, cost: 6, name: 'SALT', text: 'Three skulls pay 50 and take nothing.' },
  blood: { r: 2, cost: 6, name: 'BLOOD PRICE', text: 'Everything pays double. Three balls fewer.' },
  memory: { r: 2, cost: 7, name: 'LONG MEMORY', text: 'Every round starts with one ball already locked.' },
  second: { r: 2, cost: 7, name: 'SECOND LIFE', text: 'The first three balls you lose each round come back.' },
};
export const RARITY = ['COMMON', 'UNCOMMON', 'RARE'], ODDS = [0.62, 0.3, 0.08];

// ── the phone ── one of three, after every debt
export const DEALS = {
  balls: { name: 'TWO MORE BALLS', text: 'Every round. Every debt grows 15%.' },
  pocket: { name: 'A SIXTH POCKET', text: 'Room for one more charm.' },
  swords: { name: 'SHARPER EYES', text: 'Swords match twice as often. So do skulls.' },
  tickets: { name: 'EIGHT TICKETS', text: 'Now, in your hand.' },
  match: { name: 'A THUMB ON THE SCALE', text: 'The eyes match a little more often.' },
  mult: { name: 'A HEAD START', text: 'MULT counts one ball more than there are.' },
  bump: { name: 'NEW SPRINGS', text: 'Bumpers pay double.' },
  bless: { name: 'NO MORE SKULLS', text: 'Off the eyes for good. One ball fewer.' },
  greed: { name: 'A BIGGER MOUTH', text: 'Every multiball throws two more balls.' },
};
