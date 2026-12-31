// WHAT GETS SHOUTED. One thing happening has several words for it, said in turn, never the same one twice
// running, and every river has a few of its own. Only what is a REACTION lives here: a word that says what to
// press (LET GO! HOP TO BREAK! GRAB THE ROPE!) is learnt by being the same every time, so it stays where it is.
// The view says these and nothing else does: no rule reads a word, and the dice are not the sim's.

/** the longest a word may be: a phone has to carry two of them side by side */
export const LONG = 16;

export const SHOUTS = {
  // a low bridge (low.js): here it comes, and there it was
  duck: ['DUCK!', 'HEADS DOWN!', 'SIT DOWN!'], bridge: ['BONK!', 'MIND YOUR HEAD!', 'LOW BRIDGE!'],
  // Mama Duck (boss.js): here she is, she means you, that hurt, and good riddance
  mama: ['MAMA DUCK!', 'IT’S MAMA!', 'BIG DUCK!'], lookout: ['LOOK OUT!', 'MOVE!', 'SHE’S COMING!'], quack: ['QUACK!', 'BONK!', 'HONK!'], burst: ['DUCK DOWN!', 'PFFFFFT!', 'BYE, MAMA!'],
  // over the edge of the Big Falls, and down in a ring (leap.js)
  leap: ['WHEEEEE!', 'GERONIMO!', 'WE CAN FLY!', 'OH NOOOO!'], bull: ['BULLSEYE!', 'PERFECT!', 'IN THE RING!'], flat: ['NICE LANDING!', 'SMOOTH!', 'STUCK IT!'],
  // you put in somebody who had put you in (grudge.js)
  payback: ['PAYBACK!', 'EVEN!', 'REVENGE!'],
  // the big wave is right behind you (bore.js)
  bigone: ['BIG WAVE!', 'SURF IT!', 'HERE IT COMES!', 'PADDLE!'],
  // over whoever a shove would put in. The first one is what the help calls it, so that is said first
  tippy: ['TIPPY!', 'WOBBLY!', 'WHOA!', 'GOING OVER!', 'UH-OH!', 'TEETERING!', 'NEARLY IN!', 'WIBBLE!'],
  grab: ['GRABBED!', 'GOTCHA!', 'COME HERE!', 'GOT YOU!', 'HUGS!'],
  plunged: ['PLUNGED!', 'THWOP!', 'HOOKED!', 'REELED IN!'],
  shaken: ['SHAKEN OFF!', 'GET OFF!', 'NOT TODAY!', 'BYE BYE!'],
  yanked: ['YANKED!', 'OUT YOU COME!', 'POP!'],
  slipped: ['SLIPPED FREE!', 'TOO SLIPPERY!', 'LIKE SOAP!', 'MISSED ME!'],
  arms: ['ARMS GAVE OUT!', 'NOODLE ARMS!', 'JELLY ARMS!'],
  snap: ['SNAP!', 'CRACK!', 'IT’S HAD IT!', 'BROKEN!'],
  brolly: ['INSIDE OUT!', 'BLOWN OUT!', 'POOR BROLLY!'],
  stuck: ['STUCK!', 'STICKY!', 'GLUED!', 'BUNGED UP!'],
  bye: ['SEE YA!', 'OFF YOU GO!', 'BYE BYE!'],
  friends: ['BEST FRIENDS!', 'SO CLOSE!', 'AWW!'],
  rip: ['RIP!', 'UNPEELED!', 'PING!'],
  fizz: ['PSSSHHH!', 'WHOOSH!', 'FIZZ POWER!'],
  anvil: ['UP, UP...', 'LOOK UP!', 'INCOMING!'], drain: ['WHO PULLED THAT?', 'ROUND WE GO!', 'WHIRLPOOL!'], spat: ['SPAT OUT!', 'DIZZY!', 'PTOOEY!'], beach: ['BOINGGG!', 'STRIKE!', 'BOWLED!'],
  flat: ['FIZZLED OUT!', 'ALL GONE!', 'GONE FLAT!'],
  block: ['BOING!', 'NOPE!', 'DENIED!', 'NOT TODAY!'],
  whisk: ['AAAH!', 'WHOAAA!', 'NOT AGAIN!', 'UP, UP, UP!'],
  mend: ['MENDED!', 'GOOD AS NEW!', 'PATCHED UP!'],
  pileup: ['PILE-UP!', 'SQUASH!', 'CRUNCH!', 'BUNDLE!', 'OOF!'],
  bubbled: ['BUBBLED!', 'IN A BUBBLE!', 'FLOATY!'],
  fling: ['WHEEEE!', 'WAHOO!', 'YIPPEE!', 'WOOHOO!'],
  loved: ['THEY LOVED THAT!', 'TEN OUT OF TEN!', 'ENCORE!'],
  up: ['UP YOU GO!', 'LIFT-OFF!', 'ALLEY-OOP!'],
  five: ['HIGH FIVE!', 'UP TOP!', 'NICE ONE!', 'SLAP!'],
  geyser: ['GEYSER!', 'HOT! HOT! HOT!', 'BLAST OFF!', 'WARM SEAT!'],
  hippo: ['HIPPO!', 'PARDON ME!', 'WRONG SEAT!', 'HE LIVES HERE!'],
  scoop: ['UP YOU GO!', 'GOING UP!', 'GOT YOUR VEST!', 'WHEEE!'],
  boing: ['BOING!', 'SPROING!', 'BOUNCE!'],
  cheers: ['CHEERS!', 'HERE YOU GO!', 'ON THE HOUSE!'],
  oi: ['OI!', 'HEY!', 'WATCH IT!', 'HOW RUDE!'],
  soaked: ['SOAKED!', 'SPLOSH!', 'BULLSEYE!'], wet: ['KEEP GOING!', 'SOAK THEM!', 'NEARLY!'],
  missed: ['MISSED!', 'SO CLOSE!', 'NOT EVEN WET!'],
  rescue: ['AIRLIFT!', 'TAXI!', 'UP YOU COME!'],
  photo: ['TOO CLOSE!', 'SAY CHEESE!', 'NICE FACE!'],
  sloppy: ['WOBBLY!', 'SLOPPY!', 'NEARLY!', 'OUCH!'],
  trick1: ['NICE!', 'SWEET!', 'TIDY!', 'CLEAN!'],
  trick2: ['SMOOTH! x2', 'BUTTERY! x2', 'SLICK! x2'],
  trick3: ['TUBULAR! x3', 'UNREAL! x3', 'OH MY! x3'],
  trick4: ['LEGEND! x4', 'ROYALTY! x4', 'TOO GOOD! x4'],
  swim: ['SWIMMING!', 'DOGGY PADDLE!', 'KICK, KICK!', 'GLUG GLUG!'],
  // in the water, by what put them there
  'in:shot': ['DUNKED!', 'BULLSEYE!', 'SPLASHDOWN!'], 'in:paddle': ['BONK!', 'WALLOP!', 'THWACK!'], 'in:squirt': ['SOAKED!', 'HOSED!', 'SQUIRTED!'],
  'in:bucket': ['DRENCHED!', 'SPLOSH!'], 'in:mine': ['QUACK-BOOM!', 'DUCKED!', 'BAD DUCK!'], 'in:homing': ['QUACK-BOOM!', 'QUACKED!', 'BAD DUCK!'],
  'in:balloon': ['SPLOOSH!', 'SPLAT!', 'BURST!'], 'in:noodle': ['NOODLED!', 'BOINKED!', 'AL DENTE!'], 'in:bump': ['RAMMED!', 'BUMPED OFF!', 'SHUNTED!'],
  'in:flip': ['FLIPPED!', 'UPSIDE DOWN!', 'TURTLED!'], 'in:crash': ['WIPEOUT!', 'KERSPLASH!', 'BELLY FLOP!', 'SPLASHDOWN!'], 'in:toss': ['OVERBOARD!', 'IN YOU GO!', 'HEAVE-HO!'],
  'in:anvil': ['FLATTENED!', 'CLANG!', 'ANVILLED!'], 'in:plug': ['FLUSHED!', 'DOWN THE DRAIN!'], 'in:beach': ['STRIKE!', 'BOWLED OVER!', 'SKITTLED!'],
  'in:steal': ['STOLEN!', 'MY TUBE NOW!', 'YOINK!'], 'in:brolly': ['BOUNCED!', 'BROLLIED!'], 'in:bun': ['UNSTUCK!', 'COME UNDONE!'], 'in:yank': ['YANKED IN!', 'REELED IN!', 'DOWN THE DRAIN!'],
  'in:knockout': ['KNOCKED OUT!', 'LIGHTS OUT!', 'SEEING STARS!'], 'in:recoil': ['BACKFIRED!', 'OWN GOAL!'], 'in:slip': ['BACKFIRED!', 'WHOOPS!', 'OWN GOAL!'],
};

/** and what only this river would say */
export const LOCAL = {
  'kalja-kellunta': { tippy: ['HUI!', 'OHO!'], grab: ['SAIN SUT!'], shaken: ['HEI HEI!'], fling: ['JIPPII!'], cheers: ['KIPPIS!'], up: ['NO NIIN!'], swim: ['MOLSKIS!'], trick1: ['HIENO!'], 'in:crash': ['HUPS!', 'MOLSKIS!'], 'in:toss': ['MOLSKIS!'], 'in:shot': ['OSUI JA UPPOSI!'] },
  'dinosaur-valley': { tippy: ['TIPASAURUS!'], grab: ['CHOMP!'], fling: ['PTERRIFIC!'], oi: ['RAWR!'], pileup: ['STOMPED!'], trick1: ['DINO-MITE!'], swim: ['SWIMOSAUR!'], 'in:crash': ['EXTINCT!'], 'in:toss': ['EXTINCT!'] },
  'the-nile': { tippy: ['TUT TUT!'], grab: ['IT’S A WRAP!'], slipped: ['PHARAOH NUFF!'], whisk: ['MUMMYYY!'], pileup: ['PYRAMID!'], swim: ['IN DE-NILE!'], trick1: ['GOLDEN!'], 'in:crash': ['IN DE-NILE!'], 'in:knockout': ['MUMMIFIED!'] },
  'vang-vieng': { cheers: ['SABAIDEE!', 'TAM JOK!'], fling: ['MUAN! MUAN!'], tippy: ['HANG LOOSE!'], loved: ['MUAN! MUAN!'], trick1: ['LAID BACK!'], swim: ['MUDDY!'], 'in:crash': ['MUD BATH!'] },
  'west-coast': { tippy: ['DUUUDE!'], five: ['RIGHTEOUS!', 'COWABUNGA!'], fling: ['SURF’S UP!'], trick1: ['GNARLY!', 'RAD!'], trick2: ['RADICAL! x2'], oi: ['NOT COOL!'], swim: ['BUMMER, DUDE!'], 'in:crash': ['BUMMER!'], 'in:knockout': ['TIMBERRR!'] },
  'flooded-town': { tippy: ['MIND THE GAP!'], snap: ['LOST PROPERTY!'], oi: ['NO DIVING!'], pileup: ['TRAFFIC JAM!'], swim: ['WET FLOOR!'], trick1: ['POSH!'], 'in:crash': ['WET FLOOR!'], 'in:toss': ['MIND THE GAP!'] },
  venice: { tippy: ['MAMMA MIA!'], grab: ['CIAO!'], fling: ['BRAVO!'], oi: ['SCUSI!'], pileup: ['TRAFFICO!'], swim: ['CANAL WATER!'], trick1: ['BRAVISSIMO!'], 'in:crash': ['CIAO CIAO!'], 'in:toss': ['ARRIVEDERCI!'] },
  'the-big-falls': { tippy: ['LOOKING DOWN!'], fling: ['GERONIMO!'], swim: ['TOO LATE!'], trick1: ['THUNDEROUS!'], 'in:crash': ['OVER YOU GO!'], 'in:toss': ['DOWN YOU GO!'] },
};

export class Shouts {
  constructor() { this.begin(null); }
  /** a new race: every bag is full again. Dice of its own, from the race's seed: the sim never hears of them */
  begin(river, seed = 1) { this.river = river; this.a = seed | 0; this.bags = {}; this.last = {}; this.held = new Map(); }
  dice() { let t = this.a = this.a + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  words(key) { return [...(SHOUTS[key] || []), ...(LOCAL[this.river]?.[key] || [])]; }
  /** the next word for it. The very first is always the plain one, so nobody has to guess what a joke is about,
   *  and then this river's own: some things happen only two or three times in a race */
  say(key) {
    const all = this.words(key); if (!all.length) return '';
    let bag = this.bags[key];
    if (!bag) { const n = SHOUTS[key].length; bag = this.bags[key] = [...this._mix(all.slice(1, n)), ...this._mix(all.slice(n)), all[0]]; }      // they come off the end
    else if (!bag.length) { bag = this.bags[key] = this._mix(all); if (bag.length > 1 && bag.at(-1) === this.last[key]) bag.unshift(bag.pop()); }
    return this.last[key] = bag.pop();
  }
  _mix(l) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.dice() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  /** what is true for a while keeps its word for as long as it is: who, what, and which time it is */
  hold(who, key, time = 0) {
    const h = this.held.get(who + key); if (h && h.time === time) return h.word;
    const word = this.say(key); this.held.set(who + key, { time, word }); return word;
  }
}
/** the one mouth of the page */
export const shouts = new Shouts();
