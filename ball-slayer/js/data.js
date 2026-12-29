// Everything the run is made of, as data. Pure. The words are what a player
// reads, so the number in a line is the number run.js uses.

export const ROUNDS = 3, POCKETS = 5, FULL = 8, HALF = 5;
export const TICKETS = { full: 2, half: 5, early: 3 };
export const INTEREST = 0.05;

// ── the five vaults ──
export const VAULTS = [
  { name: 'THE CELL', debt: 600, hue: 285, two: 190 },
  { name: 'THE WELL', debt: 2000, hue: 185, two: 320 },
  { name: 'THE FURNACE', debt: 6500, hue: 18, two: 45 },
  { name: 'THE CRYPT', debt: 18000, hue: 140, two: 265 },
  { name: 'THE THRONE', debt: 65000, hue: 345, two: 45 },
];
// what the third round of each does to you
export const RULES = [
  { id: 'none', name: 'DEADLINE', text: 'The debt is due after this round.' },
  { id: 'heavy', name: 'DEAD WEIGHT', text: 'The balls are heavier and fall faster.' },
  { id: 'short', name: 'SAWN OFF', text: 'Your flippers are shorter.' },
  { id: 'dark', name: 'LIGHTS OUT', text: 'Only the balls and what they hit give light.' },
  { id: 'hungry', name: 'HUNGRY EYES', text: 'Every skull that shows eats 4% of the pot.' },
];

// ── the eyes ──
// w is how often a match is this one. `match` is how often a spin matches at all.
export const MATCH = 0.3;
export const SYMBOLS = {
  coin: { w: 9, name: 'COINS', does: 'pays 30' },
  bolt: { w: 6, name: 'BOLTS', does: 'four more balls' },
  eye: { w: 6, name: 'EYES', does: 'the jaws open' },
  gem: { w: 4, name: 'GEMS', does: 'MULT doubles' },
  sword: { w: 2, name: 'SWORDS', does: 'JACKPOT' },
  skull: { w: 4, name: 'SKULLS', does: 'takes half the pot' },
};
export const PAY = { bumper: 2, sling: 1, target: 5, lane: 3, crown: 5, teeth: 2, over: 20, eaten: 20, coin: 30, slayer: 40, full: 5 };
export const KNOCKS = 4;                  // on the shut teeth, for a spin
export const JAWS = 9, FEVER = 12;         // seconds
export const LEAN = 45;                    // seconds after the last ball is fired, the table starts to lean

// ── charms ── (r: 0 common, 1 uncommon, 2 rare)
export const CHARMS = {
  nails: { r: 0, cost: 3, name: 'RUBBER NAILS', text: 'Every nail a ball touches pays 1.' },
  loud: { r: 0, cost: 3, name: 'LOUD BUMPERS', text: 'Bumpers pay 5 instead of 2.' },
  deep: { r: 0, cost: 4, name: 'DEEP POCKETS', text: 'Two more balls every round.' },
  magnet: { r: 0, cost: 3, name: 'MAGNET', text: 'The crown pulls in balls that pass near it.' },
  lantern: { r: 0, cost: 3, name: 'LANTERN', text: 'The three lanes give 2 MULT, not 1.' },
  pair: { r: 0, cost: 3, name: 'TWO’S COMPANY', text: 'Two alike in the eyes pay 15.' },
  left: { r: 0, cost: 2, name: 'LEFT PLUG', text: 'No more losing balls down the left side.' },
  right: { r: 0, cost: 2, name: 'RIGHT PLUG', text: 'No more losing balls down the right side.' },
  stub: { r: 0, cost: 3, name: 'TICKET STUB', text: 'Two more tickets every round.' },
  money: { r: 0, cost: 3, name: 'OLD MONEY', text: 'The bank grows 15% a round, not 5%.' },
  lcoin: { r: 0, cost: 2, name: 'LOADED COIN', text: 'Coins match three times as often, and pay 60.' },
  leye: { r: 0, cost: 3, name: 'WIDE AWAKE', text: 'Eyes match twice as often.' },
  lbolt: { r: 0, cost: 3, name: 'LIVE WIRE', text: 'Bolts match twice as often.' },
  hot: { r: 1, cost: 5, name: 'HOT BATS', text: 'Each flipper shot makes that ball worth 15% more.' },
  peg: { r: 1, cost: 4, name: 'IRON PEG', text: 'A peg stands between the flippers.' },
  snow: { r: 1, cost: 4, name: 'SNOWBALL', text: 'Bumpers pay 1 more after every round, for good.' },
  gold: { r: 1, cost: 5, name: 'GOLD BALL', text: 'Every fourth ball is gold. All it does pays ×3.' },
  grave: { r: 1, cost: 4, name: 'GRAVEDIGGER', text: 'Every skull that shows pays 12.' },
  long: { r: 1, cost: 4, name: 'LONG BATS', text: 'Longer flippers.' },
  lock: { r: 1, cost: 4, name: 'LOCKJAW', text: 'The jaws stay open twice as long.' },
  echo: { r: 1, cost: 5, name: 'ECHO', text: 'One spin in three goes round again.' },
  crowd: { r: 1, cost: 5, name: 'CROWD', text: 'Everything pays 8% more for each ball in play.' },
  last: { r: 1, cost: 4, name: 'LAST BREATH', text: 'The last ball you fire pays ×3.' },
  twins: { r: 1, cost: 5, name: 'TWINS', text: 'One ball in three splits in two on its first bumper.' },
  luck: { r: 2, cost: 7, name: 'LUCKY BONE', text: 'The eyes match half as often again.' },
  salt: { r: 2, cost: 6, name: 'SALT', text: 'Three skulls pay 66 and take nothing.' },
  blood: { r: 2, cost: 6, name: 'BLOOD PRICE', text: 'MULT starts 2 higher. Two balls fewer.' },
  memory: { r: 2, cost: 7, name: 'LONG MEMORY', text: 'Half of your MULT stays for the next round.' },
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
  mult: { name: 'A HEAD START', text: 'MULT starts 1 higher.' },
  bump: { name: 'NEW SPRINGS', text: 'Bumpers pay double.' },
  bless: { name: 'NO MORE SKULLS', text: 'Off the eyes for good. One ball fewer.' },
  teeth: { name: 'LOOSE TEETH', text: 'Two knocks on the teeth spin the eyes, not four.' },
};
