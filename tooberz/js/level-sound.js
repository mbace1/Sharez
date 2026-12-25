// LEVEL SOUND — what each World Tour river sounds like. Three things, all from data:
//
//   TUNES    a tune each, for the house band (music.js) and a guest or two, on the house's grid.
//            Plain data and pure functions, so bare node can read every bar of it.
//   PLACES   the air: three quiet beds and a few creatures, by stretch, like the light table.
//   BIG      a voice for each set piece, placed by where it is. What it does is read off how it MOVES,
//            so a level can change its clock and the sound follows. An id nobody has met gets a fair one.
//
// Every note goes to the music gain, everything else to the effects gain. Synthesised, nothing sampled.
import { LOOP, STEP } from './music.js?v=25';

// ── THE TUNES ──────────────────────────────────────────────────────────────
// form    [metres, part]: the part from there on. It changes on a bar line; `now` cuts in at once,
//         `top` starts the loop again, `open` is struck as it arrives
// prog    a bar each: the bass root, then the chord
// house   how much of the house band is in: kick, shaker, clap, pan
// bass    [voice, [step, semitones above the root, level, sixteenths long]...]
// chop    [voice, steps, level, length]: the chord, off the beat
// drums   [voice, midi, steps, level, heat it waits for]        x loud, o soft
// riff    [voice, bars of semitones above the root, level, length, heat]
// arp     [voice, sixteen places on the chord, level, heat]
// lead    [voice, level]: plays `hook` in rough water, `calm` when it is not. 0 holds the note before
// second  [voice, semitones or 'third', level]: joins the lead when it is really rough
// gain    the whole part a little up or down
// scale   the notes the place is in (C is 0), for whoever writes the next bar; a chord may bring its own
const _ = 0, Z = -1;                                                       // Z: stop the note here
const OOMPAH = [[0, 0, .36, 2], [4, 7, .3, 2], [8, 0, .33, 2], [12, 7, .3, 2]], HOUSE = [[0, 0, .36, 3], [6, 7, .24, 3], [10, 0, .32, 3], [14, 12, .18, 2]];

const kellunta = {
  scale: [2, 4, 5, 7, 9, 10, 0],
  form: [[0, 'float'], [144, 'sauna'], [256, 'home']],
  parts: {
    float: {
      prog: [[38, [62, 65, 69]], [38, [62, 65, 69]], [43, [62, 67, 70]], [38, [62, 65, 69]], [46, [62, 65, 70]], [41, [60, 65, 69]], [45, [61, 64, 67]], [38, [62, 65, 69]]],
      house: { kick: .8, shaker: .8, clap: .5, pan: .55 }, bass: ['tuba', ...OOMPAH], chop: ['accordion', '..x...x...x...x.', .02, 1],
      drums: [['snare', 0, '..o...o...o...oo', .07], ['snare', 0, '....x.......x...', .06, .3]],
      lead: ['accordion', .046], second: ['accordion', 'third', .032],
      hook: [[74, _, _, 77, _, _, 76, _, 74, _, _, _, 69, _, _, _], [69, _, _, 70, _, _, 69, _, 65, _, _, _, Z, _, 72, _], [74, _, _, 79, _, _, 77, _, 74, _, _, _, 70, _, _, _], [72, _, 70, _, 69, _, _, _, _, _, Z, _, 69, _, 72, _],
        [77, _, _, _, 74, _, 77, _, 82, _, _, _, 79, _, 77, _], [79, _, _, 77, _, _, 72, _, _, _, Z, _, 72, _, 74, _], [76, _, _, 73, _, _, 76, _, 79, _, 77, _, 76, _, 73, _], [74, _, _, _, 69, _, _, _, 74, _, _, _, Z, _, _, _]],
      calm: [[69, _, _, _, _, _, _, _, Z, _, _, _, 77, _, 76, _], [74, _, _, _, _, _, _, _, _, _, _, _, Z, _, _, _], [74, _, _, _, _, _, _, _, 70, _, _, _, _, _, _, _], [69, _, _, _, _, _, _, _, _, _, _, _, Z, _, _, _],
        [70, _, _, _, _, _, _, _, 74, _, _, _, _, _, _, _], [72, _, _, _, _, _, _, _, 69, _, _, _, _, _, _, _], [67, _, _, _, 69, _, _, _, 73, _, _, _, _, _, _, _], [74, _, _, _, _, _, _, _, _, _, Z, _, _, _, _, _]],
    },
    // the shore in the mist: the band is somewhere behind the trees and only the accordion came along
    sauna: {
      prog: [[43, [62, 67, 70]], [38, [62, 65, 69]], [46, [62, 65, 70]], [41, [60, 65, 69]], [43, [62, 67, 70]], [38, [62, 65, 69]], [45, [61, 64, 67]], [38, [62, 65, 69]]],
      house: { kick: .45, shaker: .5, clap: .2, pan: .8 }, bass: ['tuba', [0, 0, .32, 3], [8, 7, .24, 3]], pad: .035, lead: ['accordion', .05], second: ['accordion', 'third', .026],
      hook: [[79, _, _, _, _, _, 77, _, 74, _, _, _, _, _, _, _], [77, _, _, _, _, _, 76, _, 74, _, _, _, 69, _, _, _], [74, _, _, _, _, _, 72, _, 70, _, _, _, _, _, _, _], [72, _, _, _, 69, _, _, _, _, _, _, _, Z, _, _, _],
        [70, _, _, _, 74, _, _, _, 79, _, _, _, _, _, _, _], [77, _, _, _, 74, _, _, _, 69, _, _, _, _, _, _, _], [73, _, _, _, 76, _, _, _, 79, _, _, _, 76, _, _, _], [74, _, _, _, _, _, _, _, _, _, _, _, Z, _, _, _]],
    },
    home: {
      prog: [[41, [60, 65, 69]], [36, [60, 64, 67]], [38, [62, 65, 69]], [45, [61, 64, 69]], [46, [62, 65, 70]], [41, [60, 65, 69]], [45, [61, 64, 67]], [38, [62, 65, 69]]],
      house: { kick: .95, shaker: 1, clap: .7, pan: .6 }, bass: ['tuba', ...OOMPAH], chop: ['accordion', '..x...x...x...x.', .022, 1],
      drums: [['snare', 0, '..o...o...o...oo', .08], ['snare', 0, '....x.......x...', .07, .3]], lead: ['accordion', .048], second: ['accordion', 'third', .034],
      hook: [[77, _, _, 81, _, _, 79, _, 77, _, _, _, 72, _, _, _], [76, _, 74, _, 72, _, _, _, 79, _, _, _, Z, _, 76, _], [77, _, _, 74, _, _, 69, _, 74, _, 76, _, 77, _, _, _], [76, _, _, _, 73, _, _, _, 69, _, _, _, 73, _, 76, _],
        [82, _, _, 81, _, _, 77, _, 74, _, _, _, 77, _, _, _], [81, _, _, 79, _, _, 77, _, 72, _, _, _, 74, _, 76, _], [79, _, _, 76, _, _, 73, _, 76, _, 77, _, 79, _, 76, _], [74, _, _, _, 77, _, _, _, 74, _, _, _, Z, _, _, _]],
      calm: [[69, _, _, _, _, _, _, _, 72, _, _, _, _, _, _, _], [76, _, _, _, _, _, 74, _, 72, _, _, _, _, _, _, _], [74, _, _, _, _, _, _, _, 69, _, _, _, _, _, _, _], [73, _, _, _, _, _, _, _, Z, _, _, _, _, _, _, _],
        [74, _, _, _, _, _, _, _, 77, _, _, _, _, _, _, _], [77, _, _, _, 72, _, _, _, _, _, _, _, Z, _, _, _], [76, _, _, _, 73, _, _, _, 69, _, _, _, _, _, _, _], [74, _, _, _, _, _, _, _, _, _, _, _, Z, _, _, _]],
    },
  },
};

const N = null, LOGS = [[0, N, N, 7, N, N, 12, N, 0, N, 10, N, N, 7, N, N], [0, N, N, 7, N, 12, N, N, 10, N, 7, N, 0, N, 7, N]];
const dinosaurs = {
  scale: [7, 9, 10, 0, 2, 3, 5],
  form: [[0, 'swamp'], [178, 'herd'], [308, 'lava'], [446, 'evening']],
  parts: {
    swamp: {
      prog: [[43, [62, 67, 70]], [43, [62, 67, 70]], [36, [60, 63, 67]], [43, [62, 65, 70]], [39, [63, 67, 70]], [46, [62, 65, 70]], [36, [60, 63, 67]], [38, [62, 66, 69]]],
      house: { kick: .8, shaker: 1.1, clap: .3, pan: .6 }, bass: ['bass', ...HOUSE], riff: [['log', LOGS, .15, 1]],
      drums: [['conga', 60, 'x..o..x...x.o...', .09], ['conga', 67, '..o..o..x..o..xo', .06], ['tom', 43, '..........x..x..', .16, .3]],
      lead: ['horn', .042], second: ['horn', 12, .02],
      hook: [[55, _, _, 58, _, _, 62, _, Z, _, _, _, 60, _, 58, _], [55, _, _, _, Z, _, _, _, _, _, 53, _, 55, _, Z, _], [60, _, _, 63, _, _, 67, _, Z, _, _, _, 65, _, 63, _], [62, _, _, _, _, _, Z, _, _, _, _, _, 58, _, 60, _],
        [63, _, _, 67, _, _, 70, _, Z, _, _, _, 67, _, 65, _], [65, _, _, 62, _, _, 58, _, _, _, Z, _, _, _, _, _], [60, _, _, 63, _, _, 62, _, 60, _, _, _, Z, _, 58, _], [57, _, _, _, 54, _, _, _, 57, _, _, _, 62, _, Z, _]],
      calm: [[43, _, _, Z, _, _, _, _, _, _, _, _, _, _, _, _], [Z], [48, _, _, Z, _, _, 51, _, Z, _, _, _, _, _, _, _], [50, _, _, _, Z, _, _, _, _, _, _, _, _, _, _, _], [51, _, _, Z, _, _, _, _, _, _, _, _, _, _, _, _], [Z], [48, _, _, Z, _, _, 50, _, 48, _, _, _, Z, _, _, _], [50, _, _, _, _, _, Z, _, _, _, _, _, _, _, _, _]],
    },
    // room for very large feet
    herd: {
      prog: [[43, [62, 67, 70]], [46, [62, 65, 70]], [36, [60, 63, 67]], [43, [62, 67, 70]]],
      house: { kick: .75, shaker: .8, clap: .25, pan: .9 }, bass: ['bass', [0, 0, .38, 4], [10, 0, .28, 3]], riff: [['log', [[0, N, N, N, N, N, 7, N, N, N, 12, N, N, 10, N, N], [0, N, N, N, 7, N, N, N, 12, N, N, 7, N, N, N, N]], .17, 1]],
      drums: [['tom', 36, 'x.......x.......', .2], ['conga', 62, '..o...o...o..oo.', .07]], lead: ['horn', .04], second: ['horn', 'third', .024],
      hook: [[55, _, _, _, _, _, 62, _, _, _, _, _, 60, _, _, _], [58, _, _, _, _, _, _, _, 53, _, _, _, Z, _, _, _], [60, _, _, _, _, _, 63, _, _, _, _, _, 60, _, 58, _], [55, _, _, _, _, _, _, _, _, _, Z, _, _, _, _, _]],
    },
    lava: {
      prog: [[43, [62, 67, 70]], [44, [63, 68, 72]], [43, [62, 67, 70]], [41, [60, 65, 69]], [43, [62, 67, 70]], [44, [63, 68, 72]], [48, [63, 67, 72]], [38, [62, 66, 69]]],
      house: { kick: 1, shaker: 1.2, clap: .8, pan: .4 }, bass: ['bass', [0, 0, .38, 2], [3, 0, .3, 2], [6, 0, .3, 2], [8, 12, .2, 1], [10, 0, .32, 2], [14, 7, .24, 2]], riff: [['log', LOGS, .15, 1]],
      chop: ['horn', 'x..x..........o.', .02, 2], drums: [['tom', 41, 'x..x..x...x.x...', .16], ['tom', 48, '.....x.......oxx', .13, .3], ['conga', 67, 'o.o.x.o.o.x.o.xo', .07]],
      lead: ['horn', .045], second: ['horn', 12, .024],
      hook: [[67, _, _, _, 70, _, 67, _, 65, _, 67, _, Z, _, _, _], [68, _, _, _, 72, _, 68, _, 63, _, 65, _, Z, _, _, _], [67, _, _, _, 70, _, 74, _, 72, _, 70, _, 67, _, _, _], [65, _, _, _, 69, _, _, _, 65, _, 60, _, Z, _, _, _],
        [67, _, _, 67, _, _, 70, _, 74, _, _, _, 70, _, _, _], [72, _, _, 72, _, _, 68, _, 63, _, _, _, 68, _, _, _], [67, _, _, _, 63, _, _, _, 60, _, 63, _, 67, _, _, _], [66, _, _, _, 62, _, _, _, 57, _, 60, _, 62, _, 66, _]],
      calm: [[55, _, Z, 55, _, Z, _, _, _, _, _, _, _, _, 58, _], [56, _, Z, 56, _, Z, _, _, _, _, _, _, _, _, 56, _], [55, _, Z, 55, _, Z, _, _, _, _, _, _, 53, _, _, _], [57, _, _, _, _, _, Z, _, _, _, _, _, _, _, _, _]],
    },
    evening: {
      prog: [[46, [62, 65, 70]], [41, [60, 65, 69]], [36, [60, 63, 67]], [43, [62, 67, 70]], [39, [63, 67, 70]], [46, [62, 65, 70]], [41, [60, 65, 69]], [38, [62, 66, 69]]],
      house: { kick: 1, shaker: 1.1, clap: .8, pan: .8 }, bass: ['bass', ...HOUSE], riff: [['log', LOGS, .15, 1]], drums: [['conga', 60, 'x..o..x...x.o...', .09], ['conga', 67, '..o..o..x..o..xo', .06], ['tom', 43, '..........x..x..', .16, .3]],
      lead: ['horn', .042], second: ['horn', 12, .024],
      hook: [[65, _, _, 67, _, _, 70, _, 74, _, _, _, 70, _, 67, _], [69, _, _, 65, _, _, 60, _, _, _, Z, _, 60, _, 65, _], [67, _, _, 63, _, _, 67, _, 72, _, _, _, 67, _, 63, _], [70, _, _, 67, _, _, 62, _, _, _, _, _, Z, _, 67, _],
        [70, _, _, 72, _, _, 75, _, 70, _, _, _, 67, _, 63, _], [65, _, _, 70, _, _, 74, _, _, _, _, _, 70, _, _, _], [69, _, _, 72, _, _, 69, _, 65, _, _, _, 60, _, 65, _], [66, _, _, _, 62, _, _, _, 66, _, _, _, 69, _, _, _]],
      calm: [[58, _, _, Z, _, _, _, _, _, _, _, _, 58, _, 62, _], [65, _, _, _, _, _, Z, _, _, _, _, _, _, _, _, _], [60, _, _, Z, _, _, _, _, _, _, _, _, 60, _, _, _], [62, _, _, _, _, _, Z, _, _, _, _, _, _, _, _, _]],
    },
  },
};

// D E G A C: the open five-note scale they sing in along this bank. No third in it, so it is never quite glad or sad
const TAR = [['doum', 0, 'x.....x...x.....', .2], ['tek', 0, '...x.o..x..o.xo.', .06]];
const nile = {
  scale: [2, 4, 7, 9, 0],
  form: [[0, 'lazy'], [212, 'tomb'], [262, 'rowers'], [338, 'tomb'], [386, 'cataract']],
  parts: {
    lazy: {
      prog: [[38, [62, 67, 69]], [38, [62, 67, 69]], [36, [60, 64, 67]], [38, [62, 67, 69]], [43, [62, 67, 72]], [45, [60, 64, 69]], [36, [60, 64, 67]], [38, [62, 67, 69]]],
      house: { kick: .55, shaker: .9, clap: .45, pan: .8 }, bass: ['bass', [0, 0, .36, 3], [6, 7, .22, 3], [10, 0, .32, 3]], drums: [...TAR, ['tek', 0, 'o.o...o.o.o...oo', .035, .3]], lead: ['reed', .062], second: ['reed', -12, .04],
      hook: [[69, _, _, 72, _, _, 74, _, _, _, _, _, 72, _, 69, _], [67, _, _, 69, _, _, _, _, _, _, Z, _, _, _, 64, _], [67, _, _, _, 64, _, _, 62, _, _, 60, _, _, _, 62, _], [62, _, _, _, _, _, _, _, Z, _, _, _, 67, _, 69, _],
        [74, _, _, 76, _, _, 79, _, _, _, 76, _, 74, _, 72, _], [72, _, _, _, 76, _, _, _, 74, _, 72, _, 69, _, _, _], [67, _, _, 72, _, _, 67, _, 64, _, _, _, 62, _, 64, _], [62, _, _, _, _, _, _, _, Z, _, _, _, 69, _, _, _]],
      calm: [[69, _, _, _, _, _, _, _, _, _, _, _, 72, _, _, _], [74, _, _, _, _, _, _, _, _, _, Z, _, _, _, _, _], [67, _, _, _, _, _, _, _, 64, _, _, _, _, _, _, _], [62, _, _, _, _, _, _, _, _, _, Z, _, _, _, _, _],
        [74, _, _, _, _, _, 72, _, 69, _, _, _, _, _, _, _], [72, _, _, _, _, _, _, _, _, _, Z, _, _, _, _, _], [64, _, _, _, _, _, 67, _, _, _, _, _, _, _, _, _], [62, _, _, _, _, _, _, _, _, _, _, _, Z, _, _, _]],
    },
    // underground: a drum, what the walls make of it, and water
    tomb: {
      now: 1, prog: [[38, [62, 67, 69]], [38, [62, 67, 69]], [36, [60, 64, 67]], [38, [62, 67, 69]]], house: { kick: 0, shaker: 0, clap: 0, pan: 0 },
      bass: ['bass', [0, 0, .24, 6]], drums: [['cave doum', 0, 'x.....x.........', .27], ['cave tek', 0, '..........o..x..', .075], ['cave tek', 0, '....o.........oo', .06, .3], ['cave doum', 0, '...........x....', .16, .3]],
      riff: [['cave drip', [[N, N, N, 50, N, N, N, N, N, N, N, N, N, N, N, N], [], [N, N, N, N, N, N, N, N, N, 57, N, N, 52], []], .045, 1]],
      lead: ['cave reed', .03], hook: [[Z], [Z], [Z], [Z], [Z], [Z], [62, _, _, _, _, _, 64, _, _, _, _, _, 60, _, _, _], [62, _, _, _, _, _, _, _, _, _, _, _, Z, _, _, _]],
    },
    // the hall: the same dark, and somebody beating time for the oars
    rowers: {
      prog: [[38, [62, 67, 69]], [36, [60, 64, 67]], [38, [62, 67, 69]], [43, [62, 67, 72]]], house: { kick: 0, shaker: .3, clap: 0, pan: 0 },
      bass: ['bass', [0, 0, .3, 4], [8, 0, .24, 4]], drums: [['cave doum', 0, 'x.......x.......', .3], ['doum', 0, '....o.......o.oo', .2], ['cave tek', 0, '......o.......x.', .07], ['tek', 0, '..o.o.o...o.o.oo', .05, .3]],
      lead: ['cave reed', .04], second: ['reed', -12, .03], hook: [[62, _, _, _, _, _, 64, _, 67, _, _, _, _, _, _, _], [64, _, _, _, _, _, 62, _, 60, _, _, _, _, _, _, _], [62, _, _, _, _, _, 67, _, 69, _, _, _, 72, _, _, _], [69, _, _, _, 67, _, _, _, 62, _, _, _, Z, _, _, _]],
    },
    cataract: {
      open: [['crash', 0, .07, 0]], prog: [[43, [62, 67, 72]], [43, [62, 67, 72]], [36, [60, 64, 67]], [38, [62, 67, 69]], [43, [62, 67, 72]], [45, [60, 64, 69]], [36, [60, 64, 67]], [38, [62, 67, 69]]],
      house: { kick: .95, shaker: 1.1, clap: .8, pan: .7 }, bass: ['bass', ...HOUSE], drums: [...TAR, ['clap', 0, '...x..x.....x.x.', .07, .2], ['tek', 0, 'o.o.o.o.o.o.o.oo', .04, .3]], lead: ['reed', .064], second: ['reed', -12, .046],
      hook: [[79, _, _, 76, _, _, 74, _, 79, _, _, _, 81, _, 79, _], [76, _, _, 74, _, _, 72, _, 74, _, _, _, Z, _, 72, _], [72, _, _, 76, _, _, 79, _, 76, _, 74, _, 72, _, 67, _], [69, _, _, _, 74, _, _, _, _, _, Z, _, 74, _, 76, _],
        [79, _, _, 79, _, _, 81, _, 84, _, _, _, 81, _, 79, _], [81, _, _, 79, _, _, 76, _, 72, _, _, _, 74, _, 76, _], [79, _, _, 76, _, _, 72, _, 67, _, 69, _, 72, _, 76, _], [74, _, _, _, 69, _, _, _, 74, _, _, _, Z, _, _, _]],
      calm: [[74, _, _, _, _, _, _, _, 72, _, _, _, _, _, _, _], [67, _, _, _, _, _, _, _, Z, _, _, _, _, _, _, _], [72, _, _, _, _, _, 76, _, _, _, _, _, _, _, _, _], [74, _, _, _, _, _, _, _, _, _, Z, _, _, _, _, _]],
    },
  },
};

const SURF = [['snare', 0, '....x.x.....x...', .13], ['snare', 0, '..............oo', .1, .55]], DRIVE = [[0, 0, .34, 2], [2, 0, .2, 2], [4, 0, .28, 2], [6, 7, .24, 2], [8, 0, .32, 2], [10, 0, .22, 2], [12, 7, .26, 2], [14, 12, .2, 2]];
const westCoast = {
  scale: [4, 6, 8, 9, 11, 1, 3],
  form: [[0, 'trees'], [266, 'fog'], [476, 'boardwalk']],
  parts: {
    trees: {
      scale: [4, 6, 7, 9, 11, 0, 2],
      prog: [[40, [59, 64, 67]], [40, [59, 64, 67]], [36, [60, 64, 67]], [38, [57, 62, 66]], [40, [59, 64, 67]], [43, [59, 62, 67]], [45, [60, 64, 69]], [47, [59, 63, 66]]],
      house: { kick: .9, shaker: 1, clap: .3, pan: .45 }, bass: ['bass', ...DRIVE], chop: ['organ', '..x...x...x...x.', .024, 1], drums: SURF, lead: ['twang', .15], second: ['twang', 12, .06],
      hook: [[64, _, 64, 67, _, _, 66, _, 64, _, _, _, 59, _, 62, _], [64, _, _, _, _, _, _, _, 64, 64, 66, 66, 67, 67, 66, 66], [67, _, 67, 72, _, _, 71, _, 67, _, _, _, 64, _, 67, _], [69, _, _, _, 66, _, _, _, 62, _, _, _, 66, _, 69, _],
        [71, _, 71, 74, _, _, 71, _, 67, _, _, _, 64, _, 67, _], [71, _, _, _, 74, _, _, _, 71, 71, 69, 69, 67, 67, 69, 69], [72, _, _, 71, _, _, 69, _, 64, _, _, _, 69, _, 72, _], [71, _, _, _, 66, _, _, _, 63, _, _, _, 59, _, _, _]],
      calm: [[52, _, _, 52, _, _, 59, _, 57, _, _, _, 55, _, 54, _], [52, _, _, _, _, _, _, _, 55, _, _, _, _, _, _, _], [55, _, _, 55, _, _, 60, _, 64, _, _, _, 62, _, _, _], [57, _, _, _, _, _, _, _, 54, _, _, _, _, _, _, _],
        [52, _, _, 52, _, _, 59, _, 57, _, _, _, 55, _, 54, _], [55, _, _, _, 59, _, _, _, 62, _, _, _, _, _, _, _], [64, _, _, _, 60, _, _, _, 57, _, _, _, 60, _, _, _], [59, _, _, _, 54, _, _, _, 51, _, _, _, _, _, _, _]],
    },
    // out on the bay in the fog: the organ holds the horizon up
    fog: {
      gain: 1.18, open: [['crash', 0, .05, 0]], prog: [[45, [61, 64, 68]], [40, [59, 64, 68]], [42, [61, 64, 69]], [47, [59, 64, 66]], [45, [61, 64, 68]], [40, [59, 64, 68]], [37, [61, 64, 68]], [47, [59, 63, 69]]],
      house: { kick: .55, shaker: .8, clap: .45, pan: .5 }, bass: ['bass', [0, 0, .36, 5], [6, 7, .22, 3], [8, 0, .28, 5]], chop: ['organ', 'x...............', .026, 16], lead: ['twang', .14], second: ['organ', 0, .02],
      hook: [[76, _, _, _, _, _, _, _, 73, _, _, _, _, _, _, _], [71, _, _, _, _, _, _, _, 68, _, 69, _, 71, _, _, _], [73, _, _, _, _, _, _, _, 69, _, _, _, _, _, _, _], [66, _, _, _, _, _, _, _, 71, _, _, _, _, _, _, _],
        [76, _, _, _, _, _, _, _, 80, _, _, _, _, _, _, _], [78, _, _, _, 76, _, _, _, 71, _, _, _, _, _, _, _], [73, _, _, _, _, _, _, _, 76, _, _, _, 73, _, _, _], [71, _, _, _, _, _, _, _, 75, _, _, _, _, _, _, _]],
    },
    boardwalk: {
      prog: [[40, [59, 64, 68]], [40, [59, 64, 68]], [45, [61, 64, 69]], [47, [59, 63, 66]], [40, [59, 64, 68]], [37, [61, 64, 68]], [45, [61, 64, 69]], [47, [59, 63, 69]]],
      house: { kick: 1, shaker: 1, clap: .6, pan: .6 }, bass: ['bass', ...DRIVE], chop: ['organ', '..x...x...x...x.', .024, 1], drums: SURF, lead: ['twang', .15], second: ['organ', 'third', .026],
      hook: [[64, _, 64, 68, _, _, 71, _, 73, _, _, _, 71, _, 68, _], [71, _, _, _, _, _, _, _, 68, 68, 69, 69, 71, 71, 69, 69], [73, _, 73, 76, _, _, 73, _, 69, _, _, _, 73, _, 76, _], [75, _, _, _, 71, _, _, _, 66, _, _, _, 71, _, 75, _],
        [76, _, 76, 80, _, _, 76, _, 71, _, _, _, 68, _, 71, _], [73, _, _, _, 76, _, _, _, 73, 73, 71, 71, 68, 68, 71, 71], [73, _, _, 71, _, _, 69, _, 64, _, _, _, 69, _, 73, _], [71, _, _, _, 75, _, _, _, 78, _, _, _, 75, _, _, _]],
      calm: [[64, _, _, _, _, _, 68, _, _, _, _, _, 71, _, _, _], [68, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], [69, _, _, _, _, _, 73, _, _, _, _, _, 69, _, _, _], [66, _, _, _, _, _, _, _, 71, _, _, _, _, _, _, _]],
    },
  },
};

const ARP = [0, 1, 2, 3, 2, 1, 0, 2, 1, 3, 2, 4, 3, 2, 1, 2];
const floodedTown = {
  scale: [10, 0, 2, 3, 5, 7, 9],
  form: [[0, 'sunny'], [268, 'storm'], [462, 'neon']],
  parts: {
    sunny: {
      prog: [[46, [62, 65, 70]], [46, [62, 65, 70]], [39, [63, 67, 70]], [46, [62, 65, 70]], [43, [62, 67, 70]], [36, [60, 63, 67]], [41, [60, 63, 69]], [46, [62, 65, 70]]],
      house: { kick: .8, shaker: .6, clap: .4, pan: .45 }, bass: ['tuba', [0, 0, .4, 2], [4, 7, .32, 2], [8, 0, .38, 2], [12, 7, .3, 1], [14, 9, .22, 1]], chop: ['trombone', '..x...x...x...x.', .026, 1],
      drums: [['snare', 0, 'x.oox.o.x.oox.oo', .065], ['crash', 0, 'x...............', .02, .55]], lead: ['cornet', .05], second: ['cornet', 'third', .036],
      hook: [[74, _, 74, 72, 74, _, _, _, 77, _, _, _, 82, _, _, _], [79, _, _, 77, _, _, 74, _, 70, _, _, _, Z, _, _, _], [79, _, 79, 77, 75, _, _, _, 70, _, _, _, 75, _, _, _], [77, _, _, 75, _, _, 74, _, 70, _, _, _, Z, _, 65, _],
        [70, _, 70, 72, 74, _, _, _, 79, _, _, _, 74, _, _, _], [75, _, _, 74, _, _, 72, _, 67, _, _, _, 72, _, _, _], [69, _, 72, _, 75, _, _, _, 77, _, _, _, 75, _, 72, _], [74, _, _, _, 70, _, _, _, 70, _, Z, _, _, _, _, _]],
      calm: [[70, _, _, _, _, _, _, _, 74, _, _, _, _, _, _, _], [77, _, _, _, 74, _, _, _, Z, _, _, _, _, _, _, _], [75, _, _, _, _, _, _, _, 70, _, _, _, _, _, _, _], [74, _, _, _, _, _, _, _, Z, _, _, _, _, _, _, _],
        [74, _, _, _, _, _, _, _, 70, _, _, _, _, _, _, _], [72, _, _, _, 67, _, _, _, _, _, _, _, _, _, _, _], [69, _, _, _, 72, _, _, _, 75, _, _, _, _, _, _, _], [74, _, _, _, _, _, _, _, Z, _, _, _, _, _, _, _]],
    },
    // the band has gone indoors; something with a plug takes over, a bar at a time
    storm: {
      open: [['crash', 0, .06, 0]], prog: [[43, [62, 67, 70]], [39, [63, 67, 70]], [36, [60, 63, 67]], [38, [60, 62, 66]]],
      house: { kick: .95, shaker: .7, clap: .6, pan: .35 }, bass: ['synth bass', [0, 0, .11, 2], [2, 0, .07, 1], [3, 0, .07, 1], [6, 0, .1, 2], [8, 0, .1, 2], [10, 12, .06, 1], [11, 0, .08, 1], [14, 0, .09, 2]], pad: .04, arp: ['arp', [0, N, N, 2, N, N, 1, N, 3, N, N, 2, N, N, 1, N], .03],
      drums: [['tom', 38, '..............xx', .16, .3]], lead: ['synth', .026], second: ['synth', -12, .02],
      hook: [[74, _, _, _, _, _, _, _, 70, _, _, _, 67, _, _, _], [75, _, _, _, _, _, 74, _, 70, _, _, _, _, _, _, _], [72, _, _, _, _, _, _, _, 67, _, _, _, 72, _, _, _], [74, _, _, _, 72, _, _, _, 69, _, _, _, 66, _, _, _]],
      calm: [[Z], [Z], [67, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], [66, _, _, _, _, _, _, _, _, _, _, _, Z, _, _, _]],
    },
    neon: {
      prog: [[43, [62, 67, 70]], [39, [63, 67, 70]], [46, [62, 65, 70]], [41, [60, 65, 69]]],
      house: { kick: 1.1, shaker: 1, clap: 1, pan: .5 }, bass: ['synth bass', ...[0, 2, 4, 6, 8, 10, 12, 14].map(st => [st, st % 8 === 6 ? 12 : 0, st % 4 ? .085 : .1, 2])], arp: ['arp', ARP, .036], lead: ['synth', .032], second: ['cornet', 0, .03],
      hook: [[74, _, _, 74, _, _, 77, _, _, _, 74, _, 70, _, _, _], [72, _, _, 70, _, _, 67, _, _, _, Z, _, 67, _, 70, _], [74, _, _, 77, _, _, 82, _, _, _, 81, _, 77, _, _, _], [79, _, _, 77, _, _, 72, _, _, _, _, _, Z, _, _, _],
        [74, _, _, 74, _, _, 77, _, _, _, 74, _, 70, _, _, _], [79, _, _, 77, _, _, 75, _, _, _, 74, _, 70, _, _, _], [82, _, _, 81, _, _, 77, _, _, _, 74, _, 77, _, _, _], [72, _, _, _, 69, _, _, _, 77, _, _, _, Z, _, _, _]],
      calm: [[74, _, _, _, _, _, _, _, _, _, _, _, Z, _, _, _], [70, _, _, _, _, _, _, _, _, _, _, _, Z, _, _, _], [77, _, _, _, _, _, _, _, 74, _, _, _, _, _, _, _], [72, _, _, _, _, _, _, _, _, _, Z, _, _, _, _, _]],
    },
  },
};

// one little tune, too calm; then the same river with less and less room in it; then nothing at all; then everybody
const TOY = [[76, _, _, _, 79, _, _, _, 84, _, _, _, 79, _, _, _], [81, _, _, _, 77, _, _, _, 72, _, _, _, _, _, 74, _], [76, _, _, _, 79, _, _, _, 76, _, _, _, 72, _, _, _], [74, _, _, _, _, _, _, _, 67, _, _, _, _, _, _, _],
  [76, _, _, _, 81, _, _, _, 84, _, _, _, 81, _, _, _], [84, _, _, _, 81, _, _, _, 77, _, _, _, 81, _, _, _], [79, _, _, _, 83, _, _, _, 86, _, _, _, 83, _, _, _], [84, _, _, _, _, _, _, _, 79, _, _, _, _, _, _, _]];
const CALM = [[36, [60, 64, 67]], [41, [60, 65, 69]], [36, [60, 64, 67]], [43, [59, 62, 67]], [45, [60, 64, 69]], [41, [60, 65, 69]], [43, [59, 62, 67]], [36, [60, 64, 67]]], SAW = [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2];
const bigFalls = {
  scale: [0, 2, 4, 5, 7, 9, 11],
  form: [[0, 'calm'], [112, 'quick'], [214, 'quicker'], [318, 'last'], [444, 'edge'], [564, 'land']],
  parts: {
    calm: { prog: CALM, house: { kick: .25, shaker: .5, clap: 0, pan: .9 }, bass: ['bass', [0, 0, .34, 6], [8, 7, .2, 4]], pad: .06, lead: ['lead', .17], hook: TOY },
    quick: { prog: CALM, house: { kick: .7, shaker: .8, clap: .4, pan: .8 }, bass: ['bass', ...HOUSE], arp: ['strings', SAW.map((n, i) => i % 2 ? N : n), .03], lead: ['lead', .1], hook: TOY, second: ['horn', -12, .03] },
    quicker: { prog: CALM, house: { kick: 1, shaker: 1, clap: .8, pan: .7 }, bass: ['bass', ...DRIVE], arp: ['strings', SAW, .03], drums: [['tom', 40, '..........x..x..', .15], ['snare', 0, '.............ooo', .07, .3]], lead: ['lead', .11], hook: TOY, second: ['horn', -12, .038] },
    // a pedal under a chord that only ever goes up
    last: {
      prog: [[67, 71, 74], [68, 71, 74], [69, 72, 76], [71, 74, 77], [72, 76, 79], [74, 77, 80], [76, 79, 83], [77, 79, 83]].map(c => [43, c.map(n => n - 7 > 60 ? n - 12 : n)]),
      house: { kick: 1.15, shaker: 1.3, clap: 1, pan: .4 }, bass: ['bass', ...[0, 2, 4, 6, 8, 10, 12, 14].map(st => [st, st % 4 ? 12 : 0, st % 4 ? .2 : .34, 2])], arp: ['strings', SAW, .04],
      drums: [['tom', 43, 'x..x..x..x..x.x.', .15], ['snare', 0, 'oooooooooooooooo', .055], ['snare', 0, 'x...x...x...x.x.', .07, .5]], lead: ['horn', .042], second: ['strings', 12, .03],
      hook: [[62, _, _, _, _, _, 59, _, 62, _, _, _, _, _, _, _], [65, _, _, _, _, _, 62, _, 65, _, _, _, _, _, _, _], [67, _, _, _, _, _, 64, _, 67, _, _, _, _, _, _, _], [69, _, _, _, _, _, 65, _, 69, _, _, _, 71, _, _, _], [72, _, _, _, _, _, 67, _, 72, _, _, _, _, _, _, _], [74, _, _, _, _, _, 71, _, 74, _, _, _, _, _, _, _], [76, _, _, _, _, _, 71, _, 76, _, _, _, _, _, 77, _], [79, _, _, _, _, _, _, _, 77, _, 76, _, 74, _, 71, _]],
    },
    edge: { now: 1, hush: 1, prog: CALM, hook: [[Z]] },
    // everybody the tour has met: accordion, log drum, reed, twang, brass
    land: {
      now: 1, top: 1, open: [['crash', 0, .16, 0], ['tom', 36, .4, 0], ['kick', 0, .5, 0], ['horn', 48, .08, 0], ['horn', 60, .06, 0]], prog: CALM,
      house: { kick: 1.1, shaker: 1.1, clap: 1, pan: .7 }, bass: ['bass', ...DRIVE], chop: ['accordion', '..x...x...x...x.', .016, 1], riff: [['log', LOGS, .08, 1]], drums: [['snare', 0, '....x.x.....x.oo', .09], ['tom', 43, '..........x..x..', .15, .3]],
      lead: ['cornet', .046], second: ['reed', -12, .045],
      hook: [[76, _, _, 79, _, _, 84, _, _, _, 79, _, 76, _, _, _], [81, _, _, 77, _, _, 72, _, _, _, 72, _, 74, _, _, _], [76, _, _, 79, _, _, 76, _, 72, _, _, _, 67, _, 72, _], [74, _, _, _, _, _, 71, _, 67, _, _, _, 71, _, 74, _],
        [76, _, _, 81, _, _, 84, _, _, _, 81, _, 76, _, _, _], [84, _, _, 81, _, _, 77, _, _, _, 77, _, 81, _, _, _], [79, _, _, 83, _, _, 86, _, _, _, 83, _, 79, _, _, _], [84, _, _, _, 79, _, 76, _, 72, _, _, _, Z, _, _, _]],
      calm: TOY,
    },
  },
};

export const TUNES = { 'kalja-kellunta': kellunta, 'dinosaur-valley': dinosaurs, 'the-nile': nile, 'west-coast': westCoast, 'flooded-town': floodedTown, 'the-big-falls': bigFalls };

const HIT = { x: 1, o: .55, '.': 0 };
/** what a second voice sings under n: the nearest note of the chord that is at least a third below it */
function under(n, chord) { let m = n - 3; while (!chord.some(c => (c - m) % 12 === 0)) m--; return m; }
function along(n, scale, k) { let left = Math.abs(k); while (left) { n += Math.sign(k); if (scale.includes(((n % 12) + 12) % 12)) left--; } return n; }
// a bass figure and a riff are one shape for every chord: a note of it that is in neither the key nor the chord goes down a semitone
const fit = (n, chord, scale) => scale.includes(n % 12) || chord.some(c => (n - c) % 12 === 0) ? n : n - 1;
// [note, sixteenths until the next one] for every step of the loop, worked out once
const LINES = new WeakMap();
function line(bars) {
  if (LINES.has(bars)) return LINES.get(bars);
  const all = Array.from({ length: LOOP }, (q, i) => bars[(i >> 4) % bars.length][i % 16] || 0), out = [];
  for (let i = 0; i < LOOP; i++) if (all[i] > 0) { let n = 1; while (n < 16 && !all[(i + n) % LOOP]) n++; out[i] = [all[i], n]; }
  LINES.set(bars, out); return out;
}

/** which part of the tune belongs to s metres down the river: the first before a race, the last after it */
export function partAt(id, s, mood = 'race') {
  const form = TUNES[id].form; if (mood === 'lobby') return form[0][1]; if (mood !== 'race') return form[form.length - 1][1];
  let part = form[0][1]; for (const [from, name] of form) if (s >= from) part = name;
  return part;
}
/** what sounds on sixteenth i, as in music.js, with one more number: how many sixteenths it is held */
export function levelNotes(id, i, mood, heat = 0, name = partAt(id, 0)) {
  const T = TUNES[id], P = T.parts[name], out = []; if (P.hush) return out;
  const race = mood === 'race', st = i % 16, bar = i >> 4, [root, chord] = P.prog[bar % P.prog.length], H = P.house, k = race ? 1 : .8, key = P.scale || T.scale;
  const add = (v, n, vol, late = 0, len = 2) => { if (vol > .001) out.push([v, n, vol * (P.gain || 1), late, len]); };
  const [low, ...steps] = P.bass; for (const [at, up, vol, len] of steps) if (at === st) add(low, fit(root + up, chord, key), vol * k, 0, len);
  if (st % 4 === 2) chord.slice(1).forEach((n, j) => add('pan', n, (race ? .06 : .045) * H.pan, j * .008));
  if (P.chop && HIT[P.chop[1][st]]) chord.forEach((n, j) => add(P.chop[0], n, P.chop[2] * HIT[P.chop[1][st]] * k, j * .004, P.chop[3]));
  if ((P.pad || !race) && st === 0) for (const n of chord) add('pad', n - 12, P.pad || .03);
  if (race) {
    if (st % 4 === 0) add('kick', 0, (st ? .4 : .52) * H.kick);
    add('shaker', 0, (st % 2 ? .03 : .055) * H.shaker);
    if (st === 4 || st === 12) add('clap', 0, (.15 + heat * .08) * H.clap);
    if (heat > .55 && H.kick && (st === 7 || st === 15)) add('kick', 0, .28);
    for (const [v, n, at, vol, hot = 0] of P.drums || []) if (HIT[at[st]] && heat >= hot) add(v, n, vol * HIT[at[st]]);
    for (const [v, bars, vol, len, hot = 0] of P.riff || []) { const n = bars[bar % bars.length][st]; if (n != null && heat >= hot) add(v, fit(root + n, chord, key) + (root < 41 && v === 'log' ? 12 : 0), vol * (st % 4 ? .8 : 1), 0, len); }
    if (P.arp && heat >= (P.arp[3] || 0)) { const n = P.arp[1][st]; if (n != null) add(P.arp[0], chord[n % 3] + 12 * Math.floor(n / 3), P.arp[2] * (st % 4 ? .8 : 1), 0, 1); }
  }
  const rough = heat > .25, tune = line(race && !rough && P.calm || P.hook)[i];
  if (tune && (race || i >= LOOP / 2)) {
    const [n, len] = tune, [v, vol] = P.lead; add(v, n, race ? vol * (.85 + .4 * heat) : vol * .6, 0, len);
    if (race && heat > .55 && P.second) add(P.second[0], P.second[1] === 'third' ? under(n, chord) : n + P.second[1], P.second[2], 0, len);
  }
  return out;
}
const READY = {};
/** a level's tune as the Score wants it, or null: then it plays the house tune */
export const tuneOf = id => TUNES[id] ? READY[id] ||= { parts: TUNES[id].parts, part: (s, mood) => partAt(id, s, mood), notes: (i, mood, heat, part) => levelNotes(id, i, mood, heat, part) } : null;

// ── THE AIR ────────────────────────────────────────────────────────────────
// a row: [metres, low bed [Hz, level], mid bed, high bed, { creature: how many a minute }]. Rows are mixed
// on the way from one to the next, like the light. The beds are noise: wind, far water, insects, a crowd.
const row = (s, low, mid, high, calls = {}) => ({ s, beds: [low, mid, high], calls });
export const PLACES = {
  'kalja-kellunta': [
    row(0, [160, .012], [520, .03], [5200, .006], { finch: 9, cuckoo: 3, crowd: 6, dance: 6 }), row(104, [160, .012], [480, .012], [5200, .009], { finch: 11, cuckoo: 3 }),
    row(150, [120, .014], [300, .014], [6800, .004], { loon: 4, loyly: 5, dance: 5, crowd: 3 }), row(222, [120, .014], [300, .012], [6800, .004], { loon: 4, loyly: 3 }),
    row(268, [160, .012], [560, .034], [5200, .006], { finch: 5, crowd: 9 }), row(345, [160, .012], [560, .026], [5200, .006], { finch: 6, crowd: 7 }),
    row(376, [160, .03], [480, .014], [5200, .008], { finch: 5, wheel: 12 }), row(434, [160, .014], [480, .012], [5200, .008], { finch: 9, cuckoo: 3 }), row(552, [160, .012], [560, .04], [5200, .004], { crowd: 14, dance: 9, finch: 4 })],
  'dinosaur-valley': [
    row(0, [110, .016], [380, .01], [4600, .02], { frog: 22, hoot: 5, blub: 6 }), row(170, [110, .016], [380, .01], [4600, .017], { frog: 16, hoot: 5, blub: 10 }),
    row(210, [110, .02], [2300, .013], [5200, .006], { blub: 34, hoot: 2 }), row(296, [100, .03], [2300, .015], [5200, .004], { blub: 30 }),
    row(332, [70, .085], [900, .008], [3400, .004], { spit: 26 }), row(424, [70, .085], [900, .008], [3400, .004], { spit: 24 }), row(470, [100, .018], [380, .009], [4900, .016], { frog: 10, hoot: 7 }), row(640, [100, .014], [380, .009], [4900, .02], { frog: 14, hoot: 6 })],
  'the-nile': [
    row(0, [130, .01], [640, .024], [5600, .005], { dove: 9, kite: 2, crowd: 5 }), row(90, [130, .01], [560, .013], [5600, .008], { dove: 9, kite: 3, creak: 5 }), row(190, [130, .014], [420, .014], [5600, .005], { dove: 4, kite: 3 }),
    row(222, [84, .05], [250, .02], [7000, .0005], { drip: 34 }), row(374, [84, .05], [250, .02], [7000, .0005], { drip: 30 }), row(398, [140, .04], [700, .018], [5600, .003], { kite: 6 }), row(620, [140, .035], [700, .018], [5600, .004], { kite: 5, crowd: 3 })],
  'west-coast': [
    row(0, [120, .014], [420, .017], [5600, .004], { thrush: 9, knock: 5, raven: 3 }), row(240, [120, .014], [420, .018], [5600, .004], { thrush: 8, knock: 4, raven: 4 }),
    row(286, [90, .04], [520, .024], [3600, .005], { gull: 10, foghorn: 2 }), row(306, [80, .05], [440, .022], [3600, .004], { gull: 5, foghorn: 4.5, sealion: 8, buoy: 6 }), row(440, [80, .045], [440, .02], [3600, .004], { gull: 7, foghorn: 3, sealion: 3, buoy: 6 }),
    row(500, [120, .012], [620, .028], [4200, .003], { gull: 8, crowd: 7, arcade: 7 }), row(630, [120, .012], [620, .036], [4200, .003], { gull: 6, crowd: 12, arcade: 8 })],
  'flooded-town': [
    row(0, [130, .008], [620, .034], [4200, .004], { gull: 9, crowd: 9, bike: 4 }), row(200, [130, .01], [620, .03], [4200, .004], { gull: 8, crowd: 8, bike: 5 }), row(268, [110, .02], [480, .014], [4200, .006], { gull: 4 }),
    row(330, [90, .045], [340, .026], [2600, .013], { gutter: 40, shutter: 7 }), row(430, [90, .04], [340, .022], [2600, .013], { gutter: 44, shutter: 6 }), row(490, [100, .022], [620, .02], [2600, .006], { gutter: 16, hum: 9, arcade: 10, crowd: 5 }), row(640, [100, .018], [620, .03], [2600, .004], { gutter: 9, hum: 9, arcade: 12, crowd: 9 })],
  // the falls are in it from the first metre, and by the lip there is nothing else
  'the-big-falls': [
    row(0, [70, .02], [420, .007], [5200, .004], { finch: 12, dove: 5 }), row(110, [80, .06], [420, .008], [5200, .004], { finch: 9, dove: 3 }), row(214, [95, .14], [440, .012], [5200, .003], { finch: 4 }), row(320, [120, .28], [460, .02], [4000, .003]),
    row(420, [170, .46], [500, .05], [3000, .004]), row(446, [210, .56], [600, .09], [2600, .005]), row(530, [330, .68], [900, .17], [3000, .012]), row(566, [330, .68], [800, .15], [3000, .01]), row(600, [140, .3], [520, .04], [4000, .003], { crowd: 10 }), row(640, [110, .2], [540, .03], [4000, .003], { crowd: 16, finch: 5 })],
};
const AIR = 1.7;                                                            // the whole of it, against the band
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** the air s metres down a river: three beds [Hz, level] and how often each creature speaks */
export function airAt(id, s) {
  const T = PLACES[id] || PLACES['kalja-kellunta'].slice(1, 2); let i = 0; while (i < T.length - 1 && s > T[i + 1].s) i++;
  const a = T[i], b = T[Math.min(i + 1, T.length - 1)], k = b.s > a.s ? clamp((s - a.s) / (b.s - a.s), 0, 1) : 0, calls = {};
  for (const c of new Set([...Object.keys(a.calls), ...Object.keys(b.calls)])) calls[c] = mix(a.calls[c] || 0, b.calls[c] || 0, k);
  return { beds: a.beds.map((v, j) => [mix(v[0], b.beds[j][0], k), mix(v[1], b.beds[j][1], k)]), calls };
}

const rnd = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.random() * list.length | 0];
// who lives there. k is the Kit below, o where it stands, t when. Nothing here is louder than a paddle stroke
export const CALLS = {
  finch(k, o, t) { let f = rnd(3600, 4300); const n = 5 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) { k.tone(o, 'sine', f, f * .8, t + i * .07, .05, .016); f *= .95; } k.tone(o, 'sine', f, f * 1.5, t + n * .07, .13, .018); },
  cuckoo(k, o, t) { for (let i = 0; i < 2; i++) { k.tone(o, 'sine', 587, 580, t + i * 1.1, .17, .022, .02); k.tone(o, 'sine', 466, 458, t + .3 + i * 1.1, .26, .022, .02); } },
  loon(k, o, t) { k.tone(o, 'sine', 440, 660, t, .5, .03, .12); k.tone(o, 'sine', 660, 622, t + .45, .9, .034, .1); k.tone(o, 'sine', 622, 415, t + 1.3, .8, .024, .1); },
  crowd(k, o, t) { const f = rnd(150, 300); for (let i = 0, n = 2 + Math.random() * 3 | 0; i < n; i++) k.tone(o, 'sawtooth', f * rnd(1, 1.3), f * rnd(.8, 1.1), t + i * .16, .13, .012, .03, pick([620, 900, 1300])); if (Math.random() < .35) k.puff(o, 'bandpass', 1500, 1700, 1, t + .1, .9, .012, .3); },
  // a dance band on somebody's jetty, behind the trees: only the low end and a squeeze of it get here
  dance(k, o, t) { for (let i = 0; i < 8; i++) { const at = t + i * STEP * 2; if (i % 2) for (const f of [293, 349, 440]) k.tone(o, 'triangle', f, f, at, .1, .006, .01, 700); else k.tone(o, 'triangle', i % 4 ? 110 : 73, i % 4 ? 110 : 73, at, .16, .03, .01, 400); } },
  loyly(k, o, t) { k.puff(o, 'bandpass', 5200, 2200, .7, t, 1.5, .02, .05); k.tone(o, 'sawtooth', 220, 330, t + .9, .3, .009, .05, 900); },
  wheel(k, o, t) { k.tone(o, 'sawtooth', 92, 128, t, .5, .02, .1, 420, 6); k.puff(o, 'lowpass', 700, 300, .5, t + .3, .5, .025, .1); },
  frog(k, o, t) { const f = pick([92, 118, 156, 210]), n = f > 150 ? 3 : 1; for (let i = 0; i < n; i++) k.tone(o, 'sawtooth', f, f * 1.25, t + i * .19, .15, .02, .02, f * 5, 5); },
  hoot(k, o, t) { const f = rnd(230, 300); k.tone(o, 'triangle', f, f * 1.5, t, .3, .024, .08); k.tone(o, 'triangle', f * 1.5, f * .9, t + .34, .5, .026, .06); },
  blub(k, o, t) { for (let i = 0; i < 3; i++) k.tone(o, 'sine', rnd(110, 200), rnd(320, 480), t + i * rnd(.08, .16), .09, .03, .01); },
  spit(k, o, t) { k.puff(o, 'bandpass', rnd(300, 700), 160, 1.2, t, .3, .05, .02); for (let i = 0; i < 4; i++) k.puff(o, 'highpass', 3000, 3000, .7, t + rnd(0, .4), .02, .02, .002); },
  dove(k, o, t) { for (const [d, f, n] of [[0, 420, .16], [.24, 500, .32], [.66, 420, .2], [.94, 400, .3]]) k.tone(o, 'triangle', f, f * .94, t + d, n, .018, .04, 900); },
  kite(k, o, t) { k.tone(o, 'sine', 2900, 2300, t, .5, .012, .05); k.tone(o, 'sine', 2300, 2500, t + .5, .1, .01); k.tone(o, 'sine', 2600, 2000, t + .64, .34, .011, .03); },
  creak(k, o, t) { k.tone(o, 'sawtooth', 210, 260, t, .35, .012, .08, 800, 7); k.puff(o, 'lowpass', 500, 260, .6, t + .25, .6, .03, .12); },
  drip(k, o, t) { const f = pick([1320, 990, 1480, 880]); for (let i = 0; i < 4; i++) k.tone(o, 'sine', f, f * 1.45, t + i * .31, .06, .034 * .5 ** i, .003); },
  thrush(k, o, t) { const f = pick([2350, 2640, 3140, 2090]); k.tone(o, 'sine', f, f, t, 1.1, .011, .2); k.tone(o, 'sine', f * 1.012, f * 1.012, t, 1.1, .011, .2); },
  knock(k, o, t) { for (let i = 0; i < 9; i++) k.tone(o, 'triangle', 820, 500, t + i * .052, .03, .03 * (1 - i * .08), .002); },
  raven(k, o, t) { for (let i = 0; i < 2; i++) k.tone(o, 'sawtooth', 330, 250, t + i * .32, .2, .016, .02, 1200, 3); },
  gull(k, o, t) { for (let i = 0, n = 2 + Math.random() * 3 | 0; i < n; i++) k.tone(o, 'triangle', rnd(1250, 1400), 820, t + i * .27, .22, .019, .03, 3000); },
  foghorn(k, o, t) { k.tone(o, 'sawtooth', 87, 87, t, 1.7, .05, .15, 330); k.tone(o, 'sawtooth', 65, 64, t + 1.7, 1.5, .055, .08, 300); },
  sealion(k, o, t) { for (let i = 0; i < 4; i++) k.tone(o, 'sawtooth', 270, 205, t + i * .25, .16, .017, .02, 780, 4); },
  buoy(k, o, t) { for (const d of [0, .9, 1.5]) k.bell(o, 620, t + d, .014); },
  arcade(k, o, t) { const f = pick([523, 587, 698]); [1, 1.25, 1.5, 2].forEach((m, i) => k.tone(o, 'square', f * m, f * m, t + i * .08, .06, .006, .004, 2200)); },
  bike(k, o, t) { for (const d of [0, .11]) k.bell(o, 1850, t + d, .012); },
  gutter(k, o, t) { const f = pick([740, 980, 1240, 1660]); k.tone(o, 'sine', f, f * 1.3, t, .04, .022, .002); k.tone(o, 'triangle', f * .5, f * .5, t + .05, .05, .008, .002); },
  shutter(k, o, t) { for (const d of [0, .22, .34]) { k.puff(o, 'bandpass', 420, 260, 2, t + d, .07, .05, .003); k.tone(o, 'triangle', 160, 90, t + d, .08, .03, .003); } },
  hum(k, o, t) { k.tone(o, 'sawtooth', 100, 100, t, 1.4, .012, .1, 900, 3); k.puff(o, 'highpass', 5000, 5000, .7, t + .6, .05, .012, .004); },
};

// ── THE BIG THINGS ─────────────────────────────────────────────────────────
// reach   metres at which it can first be heard. With `before` that is ahead of its own start
// live    the sound it makes all the time, tuned every frame by how it is moving
// start   what `starts` sounds like, beat: every time round, given the piece. hit: it got somebody
// turn    body i began to swing: 1 if down, 0 if back
// thud    something heavy came down. toss: body i went up in the air
const rev = tau => .5 + .5 * Math.sin(tau * 7.4 - 1.4);
export const BIG = {
  rally: {
    reach: 105, before: 1, ref: 15, live: 'engine',
    tune(v, m) {                                                            // it revs, it flies, it is gone; then somebody else comes up to the line
      const w = m.warn || 2, wait = m.tau < 0, up = !wait && m.tau < w, fly = !wait && m.tau >= w && m.tau < w + 1.7, next = m.every ? m.every - m.tau : 9;
      v.level(wait ? .45 : up ? .7 + .3 * m.tau / w : fly ? 1 : Math.max(.1, next < 2 ? .4 : 1 - (m.tau - w - 1.7) * .34));
      v.pitch((wait ? 62 + 6 * Math.sin(m.now * 9) : up ? 70 + 150 * rev(m.tau) * (.4 + .6 * m.tau / w) : fly ? 262 - 34 * (m.tau - w) : 120) * m.doppler);
    },
    beat(k, o, t) { k.horn(o, [466, 554], t + .1, .12, .05); k.horn(o, [466, 554], t + .3, .12, .05); },
    thud(k, o, t) { k.puff(o, 'lowpass', 900, 160, .6, t, .4, .3, .004); k.tone(o, 'square', 170, 60, t, .16, .1, .004, 900); },
    hit(k, o, t) { k.puff(o, 'bandpass', 2300, 700, 1.4, t, .3, .3, .003); k.tone(o, 'square', 310, 92, t, .2, .16, .003, 1600); k.horn(o, [466, 554], t + .08, .35, .1); },
  },
  // somebody runs down the jetty and in: the feet and the shout, and the river has the splash
  dip: {
    reach: 48, ref: 11,
    beat(k, o, t) { for (let i = 0; i < 7; i++) { k.tone(o, 'triangle', 240 + i % 2 * 40, 120, t + 1.1 + i * .2, .06, .1, .003); k.puff(o, 'lowpass', 900, 400, .8, t + 1.1 + i * .2, .04, .06, .002); } k.tone(o, 'sawtooth', 330, 620, t + 2.45, .55, .05, .06, 1500, 2); },
  },
  moose: {
    reach: 55, ref: 12, live: 'air', voice: 6,
    tune(v, m) { v.level(clamp(m.speed / 5, 0, .22)); v.pitch(620 + 160 * Math.sin(m.now * 9)); },                        // wading
    say(k, o, t) { k.tone(o, 'sawtooth', 128, 176, t, .3, .08, .06, 620, 4); k.tone(o, 'sawtooth', 176, 112, t + .28, .7, .08, .04, 540, 4); },
    hit(k, o, t) { k.tone(o, 'sine', 150, 60, t, .24, .34, .004); k.tone(o, 'sawtooth', 190, 120, t + .05, .4, .1, .02, 700, 4); },
  },
  // a village and some birds, throwing things: the heave, the rock in the air, and a small cannon
  siege: {
    reach: 90, before: 1, ref: 15, voice: 3,
    say(k, o, t) { for (let i = 0; i < 3; i++) k.tone(o, 'triangle', rnd(700, 900), rnd(1100, 1500), t + i * .16, .1, .03, .01, 3000); k.tone(o, 'sawtooth', 210, 150, t + .5, .24, .03, .03, 800, 3); },
    toss(k, o, t, i) {                                                      // 0: the big one heaves, and the rock whistles. 1: the cannon
      if (i) { k.tone(o, 'sine', 260, 70, t, .18, .22, .003); k.puff(o, 'lowpass', 1600, 300, .8, t, .16, .2, .002); return; }
      k.tone(o, 'sawtooth', 120, 185, t, .3, .13, .04, 620, 4); k.puff(o, 'bandpass', 480, 1500, 1.4, t + .1, 1.3, .16, .6);
    },
    hit(k, o, t) { k.tone(o, 'sine', 130, 42, t, .3, .42, .003); k.puff(o, 'lowpass', 1200, 260, .8, t, .24, .3, .003); },
  },
  wall: {
    reach: 90, ref: 15,
    beat(k, o, t, p) { const w = (p.warn || 2.3) - 1; for (let i = 0; i < 6; i++) k.tone(o, 'sawtooth', 170 + i * 14, 120, t + w * i / 6, .12, .06, .02, 900, 8); for (const d of [0, .07, .16]) { k.puff(o, 'bandpass', 2200, 700, 1.1, t + w + d, .09, .24, .002); k.tone(o, 'triangle', 300 - d * 500, 110, t + w + d, .12, .14, .002); } },
    hit(k, o, t) { k.tone(o, 'triangle', 260, 90, t, .16, .34, .003); k.tone(o, 'triangle', 430, 210, t + .02, .08, .16, .002); k.puff(o, 'lowpass', 1300, 400, .7, t, .16, .2, .003); },
  },
  herd: {
    reach: 85, ref: 15, feet: 1, voice: 7, stride: .27,
    thud(k, o, t, vol) { k.tone(o, 'sine', 108, 44, t, .36, .21 * vol, .006); k.puff(o, 'lowpass', 760, 160, .5, t, .28, .2 * vol, .006); k.puff(o, 'bandpass', 1300, 600, .8, t + .05, .3, .1 * vol, .02); },
    say(k, o, t) { const f = rnd(104, 150); k.tone(o, 'sawtooth', f, f * 1.5, t, .7, .07, .18, 460, 2); k.tone(o, 'sawtooth', f * 1.5, f * .82, t + .7, 1.1, .08, .06, 420, 2); },
    hit(k, o, t) { k.tone(o, 'sine', 120, 38, t, .34, .4, .004); k.puff(o, 'lowpass', 700, 180, .7, t, .2, .24, .003); },
  },
  tail: {
    reach: 62, ref: 12, live: 'air', spin: 11,                              // the club end is this far from the hip
    tune(v, m) { v.level(clamp((m.speed - 1) / 9, 0, 1) * 1.7); v.pitch(150 + 60 * Math.min(12, m.speed)); },
    beat(k, o, t) { k.tone(o, 'sawtooth', 74, 116, t, .8, .2, .12, 520, 4); k.tone(o, 'sawtooth', 98, 70, t + .8, .6, .17, .05, 420, 4); for (let i = 0; i < 5; i++) k.tone(o, 'triangle', 520, 300, t + .35 + i * .24, .05, .05, .003); },      // a grumble, and the club ticking on its spikes
    hit(k, o, t) { k.tone(o, 'sine', 210, 52, t, .26, .4, .003); k.puff(o, 'bandpass', 1500, 380, .8, t, .24, .34, .003); k.tone(o, 'triangle', 480, 200, t, .07, .2, .003); },
  },
  // the big red one by the last bend: a long breath in, a roar on the way over, and the teeth (SNAP in dinosaur-valley.js)
  bite: {
    reach: 80, ref: 14,
    beat(k, o, t) {
      k.puff(o, 'bandpass', 300, 900, 1.2, t, .8, .16, .5); k.tone(o, 'sawtooth', 92, 205, t + .55, .35, .2, .08, 700, 3); k.tone(o, 'sawtooth', 205, 84, t + .9, .9, .22, .03, 620, 3); k.tone(o, 'sawtooth', 138, 61, t + .9, 1, .16, .05, 480, 4);
      for (const d of [0, .05]) { k.tone(o, 'triangle', 620 - d * 3000, 170, t + 2.05 + d, .07, .3, .002); k.puff(o, 'bandpass', 2400, 800, 1, t + 2.05 + d, .07, .26, .002); }
    },
    hit(k, o, t) { k.tone(o, 'sine', 150, 50, t, .3, .4, .003); k.puff(o, 'lowpass', 1100, 300, .8, t, .2, .28, .003); },
  },
  // the cry when its shadow has found somebody, then the wind in its wings on the way down
  flyer: {
    reach: 70, ref: 14, voice: 2.6, flap: .62,
    beat(k, o, t, p) { const w = Math.max(.6, (p.warn || 2) - 1); this.say(k, o, t + .15); k.puff(o, 'bandpass', 420, 2100, 1.2, t + w, 1.1, .34, 1); k.tone(o, 'sawtooth', 1900, 900, t + w, .7, .05, .1, 2600, 3); },
    say(k, o, t) { k.tone(o, 'sawtooth', 920, 1480, t, .16, .06, .02, 2600, 3); k.tone(o, 'sawtooth', 1480, 760, t + .15, .42, .07, .02, 2400, 3); },
    hit(k, o, t) { for (let i = 0; i < 5; i++) k.puff(o, 'lowpass', 900, 260, .7, t + i * .24, .2, .3 - i * .03, .05); k.tone(o, 'sawtooth', 1300, 2100, t, .12, .1, .01, 3200, 3); k.tone(o, 'sawtooth', 2100, 1100, t + .12, .5, .1, .02, 3000, 3); },
  },
  // stone men rowing in the dark: a shoulder grinds back, and the oar comes down
  colossus: {
    reach: 62, ref: 14, feet: 1,
    turn(k, o, t, down) { if (down) { k.puff(o, 'bandpass', 900, 260, .8, t, .8, .3, .4); return; } k.puff(o, 'bandpass', 210, 380, 2.4, t, 1, .5, .25); k.tone(o, 'sawtooth', 52, 66, t, .9, .12, .2, 300, 4); },
    hit(k, o, t) { k.tone(o, 'triangle', 240, 80, t, .2, .34, .003); k.tone(o, 'sine', 98, 42, t, .3, .34, .004); k.puff(o, 'lowpass', 1000, 300, .8, t, .2, .24, .003); },
  },
  sphinx: {
    reach: 90, ref: 18, live: 'stone', feet: 1,
    tune(v, m) { v.level(clamp(m.speed / 4.5, 0, 1) * .8 + clamp((m.other - 1.2) / 6, 0, 1) * .55); v.pitch(170 + 34 * Math.min(6, Math.max(m.speed, m.other))); },
    start(k, o, t) { k.tone(o, 'sawtooth', 48, 72, t, 1.6, .2, .4, 260, 3); k.puff(o, 'lowpass', 420, 140, .7, t, 1.8, .3, .3); },       // it gets up
    thud(k, o, t, vol) { k.tone(o, 'sine', 86, 38, t, .42, .3 * vol, .006); k.puff(o, 'lowpass', 700, 150, .6, t, .34, .28 * vol, .005); },
    hit(k, o, t) { k.tone(o, 'sine', 98, 34, t, .4, .44, .003); k.puff(o, 'lowpass', 1100, 200, .8, t, .3, .36, .003); },
  },
  whale: {
    reach: 95, before: 1, ref: 17, voice: 6.5, deep: 1,
    start(k, o, t) { k.tone(o, 'triangle', 98, 196, t, 1.1, .16, .3, 700); k.tone(o, 'triangle', 196, 147, t + 1.1, .9, .15, .06, 700); },
    say(k, o, t) { const f = pick([110, 131, 147]), g = f * pick([1.5, 2, .75]); k.tone(o, 'triangle', f, g, t, 1, .1, .25, 800); k.tone(o, 'sine', g, g * 1.06, t + 1, .7, .085, .05); k.tone(o, 'triangle', g * 1.05, f * .8, t + 1.7, .9, .075, .08, 700); },
    surface(k, o, t) { k.puff(o, 'bandpass', 900, 2600, .5, t, .22, .34, .02); k.puff(o, 'bandpass', 2400, 700, .45, t + .16, 1.4, .3, .05); k.tone(o, 'sine', 70, 110, t, .5, .16, .08); },
    hit(k, o, t) { k.tone(o, 'sine', 160, 66, t, .3, .36, .01); k.tone(o, 'triangle', 330, 520, t + .03, .16, .08, .01); k.puff(o, 'bandpass', 900, 400, .7, t, .3, .24, .01); },
  },
  // a raft of them, and they were asleep
  sealion: {
    reach: 60, ref: 12,
    start(k, o, t) { for (let i = 0; i < 6; i++) k.tone(o, 'sawtooth', 290 - i % 3 * 22, 205, t + i * .21, .15, .1, .02, 820, 4); },
    bump(k, o, t) { for (let i = 0; i < 4; i++) k.tone(o, 'sawtooth', 320, 215, t + i * .17, .13, .12, .015, 900, 4); },
    flop(k, o, t) { k.puff(o, 'bandpass', 1500, 500, .6, t, .34, .36, .004); k.tone(o, 'sine', 170, 62, t, .22, .3, .004); k.tone(o, 'sawtooth', 300, 200, t + .34, .16, .1, .02, 820, 4); },
  },
  buoy: { reach: 60, ref: 13, bump(k, o, t) { for (const d of [0, .34, .8]) k.bell(o, 620, t + d, .2 - d * .12); } },
  tram: {
    reach: 85, ref: 18, live: 'motor',
    tune(v, m) { const go = clamp(m.speed / 6, 0, 1); v.level(.25 + 1.4 * go); v.pitch((58 + 62 * go) * m.doppler); },
    beat(k, o, t) { for (const d of [0, .28, .56, 1.2, 1.48]) k.bell(o, 1175, t + d, .3); },
    hit(k, o, t) { k.puff(o, 'bandpass', 1200, 500, 1.6, t, .22, .34, .003); k.tone(o, 'square', 196, 88, t, .2, .16, .003, 1300); for (const d of [.05, .2, .35]) k.bell(o, 1175, t + d, .12); },
  },
  cruise: {
    reach: 130, before: 1, ref: 20, live: 'motor', voice: 11, soon: 1,
    tune(v, m) { v.level(.5); v.pitch(37 + 5 * Math.sin(m.now * 1.4)); },
    say(k, o, t) { for (const [d, n] of [[0, .5], [.75, 1.5]]) k.horn(o, [147, 185, 220], t + d, n, .085); },
    hit(k, o, t) { k.bell(o, 172, t, .26); k.tone(o, 'sine', 118, 58, t, .5, .32, .004); k.puff(o, 'lowpass', 900, 300, .8, t, .16, .2, .003); },
  },
  // two big plank doors on old hinges
  doors: { reach: 60, ref: 14, hit(k, o, t) { for (const d of [0, .34, .62]) { k.puff(o, 'lowpass', 900, 240, .7, t + d, .12, .34 - d * .4, .003); k.tone(o, 'triangle', 170, 84, t + d, .12, .24 - d * .3, .003); } k.tone(o, 'sawtooth', 240, 330, t + .1, .5, .04, .05, 900, 8); } },
  // up to its chest in the high street, and in no hurry
  buffalo: {
    reach: 60, ref: 12, voice: 6,
    say(k, o, t) { k.tone(o, 'sawtooth', 92, 128, t, .25, .1, .06, 480, 4); k.tone(o, 'sawtooth', 128, 80, t + .24, .8, .1, .04, 420, 4); },
    hit(k, o, t) { k.tone(o, 'sine', 140, 56, t, .26, .36, .004); k.tone(o, 'sawtooth', 150, 96, t + .06, .5, .12, .02, 560, 4); },
  },
  // the bamboo speaks for itself (audio.js)
  board: { reach: 1, ref: 10 }, deck: { reach: 1, ref: 10 },
  // somebody nobody told this file about: it whooshes as it moves, and it is heavy when it lands
  '*': {
    reach: 70, ref: 13, live: 'air', feet: 1,
    tune(v, m) { v.level(clamp((m.speed - 1.5) / 9, 0, .8)); v.pitch(170 + 44 * Math.min(12, m.speed)); },
    start(k, o, t) { k.tone(o, 'sawtooth', 82, 123, t, .7, .13, .12, 520); k.tone(o, 'sawtooth', 123, 92, t + .7, .6, .1, .05, 480); },
    thud(k, o, t, vol) { k.tone(o, 'sine', 100, 40, t, .34, .34 * vol, .005); k.puff(o, 'lowpass', 520, 160, .6, t, .24, .2 * vol, .005); },
    hit(k, o, t) { k.tone(o, 'sine', 165, 55, t, .24, .36, .003); k.puff(o, 'bandpass', 1200, 420, .8, t, .2, .28, .003); },
  },
};
// a new thing with a name like one of these sounds like it until it gets its own line
const LIKE = [[/lion|seal/, 'sealion'], [/buoy|bell/, 'buoy'], [/colossus|rower|giant/, 'colossus'], [/^dip|swim|diver/, 'dip'], [/moose|elk|deer|cow|bear/, 'moose'], [/siege|battle|cannon|catapult/, 'siege'], [/wall|tower|crane/, 'wall'], [/car|truck|bus|jeep|moto|racer/, 'rally'], [/tram|train|trolley|cable/, 'tram'], [/boat|ship|ferry|steamer|barge|yacht/, 'cruise'], [/bird|gull|ptero|wing|bat|kite/, 'flyer'], [/whale|orca|hippo|croc|seal|shark/, 'whale'], [/foot|neck|rex|saur|mammoth|elephant/, 'herd'], [/stone|statue|boulder|colossus|mummy/, 'sphinx'], [/tail|swing|club|log|branch/, 'tail']];
export const bigOf = id => BIG[id] || BIG[LIKE.find(([like]) => like.test(id || ''))?.[1]] || BIG['*'];

// a tube against something that floats
const knock = (k, o, t) => { k.tone(o, 'triangle', 205, 96, t, .12, .2, .003); k.tone(o, 'sine', 390, 250, t + .01, .08, .09, .003); k.puff(o, 'lowpass', 1300, 500, .7, t, .1, .1, .003); };

/** The few things all of the above are made of. Everything it starts ends by itself; `live` things are stopped. */
class Kit {
  constructor(ctx, noise) { this.ctx = ctx; this.noise = noise; }
  // type, from Hz, to Hz, when, how long, level, how soft the start is, and a lowpass with how sharp it is
  tone(out, type, f0, f1, t, dur, vol, a = .008, cut = 0, q = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); g.gain.value = 0;              // or it is 1 for the first sample, and ticks
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(a, dur * .6)); g.gain.setTargetAtTime(0, t + Math.max(a, dur * .55), dur * .13);
    if (cut) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = cut; b.Q.value = q; o.connect(b).connect(g); } else o.connect(g);
    g.connect(out); o.start(t); o.stop(t + dur * 1.25 + .02);
  }
  puff(out, type, f0, f1, q, t, dur, vol, a = .004) {
    const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), up = Math.min(a, dur * .6); g.gain.value = 0;
    s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); if (f1 !== f0) b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + up); g.gain.setTargetAtTime(0, t + up, dur * .24);
    s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + up + dur * 1.2 + .02);
  }
  bell(out, f, t, vol) { this.tone(out, 'sine', f, f, t, .7, vol, .002); this.tone(out, 'sine', f * 2.76, f * 2.76, t, .25, vol * .5, .002); this.tone(out, 'triangle', f * 5.4, f * 5.4, t, .06, vol * .3, .002); }
  horn(out, chord, t, dur, vol) { for (const f of chord) this.tone(out, 'sawtooth', f, f, t, dur, vol, .03, f * 5); }
}

/** One river's air and its big things, for as long as somebody is racing on it. */
export class Place {
  constructor(ctx, out, noise, sim) {
    this.ctx = ctx; this.sim = sim; this.id = sim.river.level.id; this.noise = noise; this.kit = new Kit(ctx, noise);
    const c = ctx, t = c.currentTime, main = this.main = c.createGain(); main.gain.setValueAtTime(0, t); main.gain.linearRampToValueAtTime(1, t + .6); main.connect(out);
    this.air = c.createGain(); this.air.gain.value = AIR; this.air.connect(main);
    const src = this.src = c.createBufferSource(); src.buffer = noise; src.loop = true;
    this.beds = ['lowpass', 'bandpass', 'bandpass'].map((type, i) => { const b = c.createBiquadFilter(), g = c.createGain(); b.type = type; b.Q.value = [.6, .7, 2.2][i]; g.gain.value = 0; src.connect(b).connect(g).connect(this.air); return { b, g }; });
    src.start(t, Math.random());
    this.due = {}; this.live = new Map(); this.busy = 0; this.quiet = 0; this.at = { x: 0, z: 0 }; this.last = t;
  }
  /** once a frame: the listener is where the lens looks */
  update(at) {
    const c = this.ctx, t = c.currentTime, dt = t - this.last; if (dt <= 0) return; this.last = t; this.at.x = at.x; this.at.z = at.z;
    const s = -at.z, A = airAt(this.id, s);
    A.beds.forEach(([f, v], i) => { const { b, g } = this.beds[i], breath = i === 2 ? .7 + .3 * Math.sin(t * 5.1) * Math.sin(t * .37) : 1 + .22 * Math.sin(t * (.31 + .17 * i) + i); b.frequency.setTargetAtTime(f, t, .3); g.gain.setTargetAtTime(v * breath, t, .3); });
    this.air.gain.setTargetAtTime(t < this.quiet ? AIR * .3 : AIR, t, t < this.quiet ? .04 : .5);
    // somebody speaks, one at a time, a little to one side
    for (const id in A.calls) {
      const rate = A.calls[id] / 60; if (rate < .004) { delete this.due[id]; continue; }
      this.due[id] ??= Math.random();
      if ((this.due[id] -= rate * dt) > 0 || t < this.busy || t < this.quiet) continue;
      this.due[id] = rnd(.6, 1.4); this.busy = t + .35;
      CALLS[id]?.(this.kit, this._spot(this.air, rnd(-.8, .8), 1, 5), t + .02);
    }
    for (const p of this.sim.pieces?.list || []) this._big(p, t, dt, s);
  }
  // a place to stand: a pan and a level, let go of when it has been quiet long enough
  _spot(out, pan, vol, life) {
    const c = this.ctx, g = c.createGain(), p = c.createStereoPanner(); g.gain.value = vol; p.pan.value = clamp(pan, -1, 1); g.connect(p).connect(out);
    (this.spots ||= []).push([c.currentTime + life, g, p]); while (this.spots.length && this.spots[0][0] < c.currentTime) { const [, a, b] = this.spots.shift(); a.disconnect(); b.disconnect(); }
    return g;
  }
  /** how loud and how far to the side something at x, z is from here */
  heard(x, z, ref = 13, reach = 80) { const dx = x - this.at.x, d = Math.hypot(dx, z - this.at.z), k = clamp(1 - d / reach, 0, 1); return { d, vol: Math.min(1, k * 2.5) / (1 + (d / ref) ** 2) ** .75, pan: clamp(dx / (8 + .6 * d), -.85, .85) }; }
  _once(f, x, z, B, more = 1, at = 0) { const h = this.heard(x, z, B.ref, B.reach); if (f && h.vol > .02) f.call(B, this.kit, this._spot(this.main, h.pan, h.vol, 5), this.ctx.currentTime + .01 + at, more); }

  _big(p, t, dt, s) {
    const B = bigOf(p.id), b = p.bodies?.[0]?.at; if (!b) return;
    let L = this.live.get(p); const R = this.sim.river, wait = p.on < 0; let x = wait ? R.cx(p.s) : b.x, z = wait ? -p.s : b.z;
    if (B.feet) for (const { at, parts } of p.bodies) if (parts?.length && Math.abs(at.z - this.at.z) + Math.abs(at.x - this.at.x) < Math.abs(z - this.at.z) + Math.abs(x - this.at.x)) { x = at.x; z = at.z; }      // the nearest of a herd
    const h = this.heard(x, z, B.ref, B.reach), away = p.done || h.d > B.reach + 12 || wait && !B.before;
    if (away) { if (L) { L.v?.stop(); this.live.delete(p); } return; }
    if (!L) { L = { v: B.live ? this._engine(B.live) : null, run: p.run, x: b.x, z: b.z, y: b.y, yaw: b.yaw, d: h.d, step: 0, say: B.soon ? .4 : rnd(.3, 1) * (B.voice || 1), flap: 0, old: p.bodies.map(q => ({ y: q.at.y, v: 0, roll: q.at.roll, r: 0 })), under: true, begun: false }; this.live.set(p, L); }
    // how it is moving, off its own poses
    const jump = Math.hypot(b.x - L.x, b.z - L.z) > 6 || dt > .25, cap = v => jump ? 0 : v / dt;
    const speed = cap(Math.hypot(b.x - L.x, b.y - L.y, b.z - L.z)) + (B.spin ? cap(Math.abs(b.yaw - L.yaw)) * B.spin : 0), closing = cap(L.d - h.d); let other = 0;
    p.bodies.forEach((q, i) => {
      const o = L.old[i] ||= { y: q.at.y, v: 0, roll: q.at.roll, r: 0 }, v = cap(q.at.y - o.y); if (Math.abs(v) > 40) { o.y = q.at.y; o.v = 0; return; } if (i && q.parts?.length) other = Math.max(other, Math.abs(v));
      // it was coming down and now it is not
      if (B.thud && !wait && o.v < -1.3 && v > o.v * .35 && t > L.step && (!B.feet && !i || B.feet && q.parts?.length)) { L.step = t + (B.stride || .16); this._once(B.thud, q.at.x, q.at.z, B, clamp(-o.v / 5, .35, 1)); }
      if (B.turn && !wait && q.parts?.length) { const r = cap(q.at.roll - o.roll); if (Math.abs(r) < 9) { if (r > .06 && o.r <= .06) this._once(B.turn, q.at.x, q.at.z, B, 0); if (r < -.5 && o.r >= -.5) this._once(B.turn, q.at.x, q.at.z, B, 1); o.r = r; } o.roll = q.at.roll; }
      if (B.toss && !wait && v > 4 && v < 25 && o.v < 2) this._once(B.toss, q.at.x, q.at.z, B, i);
      o.y = q.at.y; o.v = v;
    });
    L.speed = (L.speed || 0) + (speed - (L.speed || 0)) * Math.min(1, dt * 14); L.other = (L.other || 0) + (other - (L.other || 0)) * Math.min(1, dt * 14);
    if (L.v) { L.v.place(h.vol, h.pan); B.tune(L.v, { tau: wait ? -1 : p.tau, warn: p.warn, every: p.every, now: t, speed: L.speed, other: L.other, doppler: 1 + clamp(closing, -20, 20) / 340 * 1.6 }); }
    // a thing that waits for somebody to come (piece.wait) starts its beat when they do, not when it first comes in sight
    if (p.wait) { if (B.beat && p.wait.n !== L.go && p.wait.n) this._once(B.beat, x, z, B, p); L.go = p.wait.n; }
    else if (!wait && B.beat && (p.run !== L.run || !L.begun && p.tau < 1)) this._once(B.beat, x, z, B, p);
    if (!wait) L.begun = true;
    if (B.voice && (L.say -= dt) < 0) { L.say = B.voice * rnd(.8, 1.3); if (!(B.deep && b.y - R.surfY(-b.z) > -1)) this._once(B.say, x, z, B); }
    if (B.flap && (L.flap -= dt) < 0) { L.flap = B.flap; this._once((k, o, at) => k.puff(o, 'lowpass', 700, 240, .7, at, .26, .3, .06), x, z, B); }
    if (B.surface) { const under = b.y - R.surfY(-b.z) < -1.2; if (L.under && !under && !wait) this._once(B.surface, x, z, B); L.under = under; }
    L.run = p.run; L.x = b.x; L.y = b.y; L.z = b.z; L.yaw = b.yaw; L.d = h.d;
  }
  // the sounds that go on: an engine, a motor, moving air, stone on stone
  _engine(kind) {
    const c = this.ctx, t = c.currentTime, g = c.createGain(), at = c.createGain(), pan = c.createStereoPanner(), b = c.createBiquadFilter(), run = []; g.gain.value = at.gain.value = 0; b.connect(g).connect(at).connect(pan).connect(this.main);
    const osc = (type, k, vol) => { const o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.value = 60 * k; v.gain.value = vol; o.connect(v).connect(b); o.start(t); run.push(o); return f => o.frequency.setTargetAtTime(f * k, c.currentTime, .035); };
    const air = () => { const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true; n.connect(b); n.start(t, Math.random()); run.push(n); };
    let set = [], full = 1, cut = f => f, grit = null;
    if (kind === 'engine') { set = [osc('sawtooth', 1, .5), osc('square', .5, .4), osc('sawtooth', 1.507, .22)]; b.type = 'lowpass'; b.Q.value = 2; cut = f => 260 + f * 6; full = .72; }
    else if (kind === 'motor') { set = [osc('sawtooth', 1, .5), osc('triangle', 2.02, .6)]; b.type = 'lowpass'; b.Q.value = 1; cut = f => 180 + f * 3.4; full = .15; }
    else if (kind === 'stone') { air(); b.type = 'bandpass'; b.Q.value = 1.6; full = 1.7; const o = c.createOscillator(), d = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 13; o.connect(d).connect(at.gain); o.start(t); run.push(o); d.gain.value = 0; grit = d.gain; }
    else { air(); b.type = 'bandpass'; b.Q.value = 1.1; full = .75; }
    return {
      level: v => g.gain.setTargetAtTime(v * full, c.currentTime, .05), pitch: f => { for (const o of set) o(f); b.frequency.setTargetAtTime(cut(f), c.currentTime, .05); },
      place: (v, p) => { at.gain.setTargetAtTime(v, c.currentTime, .06); grit?.setTargetAtTime(v * .5, c.currentTime, .06); pan.pan.setTargetAtTime(p, c.currentTime, .06); },
      stop: () => { const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, .06); for (const o of run) o.stop(n + .4); setTimeout(() => pan.disconnect(), 600); },
    };
  }
  /** what the race said: a set piece woke or got somebody; or a cue the air must make room for */
  event(e) {
    if (e.t !== 'piece') { if (e.t === 'danger' || e.t === 'arch' || e.t === 'tick' || e.t === 'go') this.quiet = this.ctx.currentTime + .9; return; }
    const p = this.sim.pieces?.list?.find(q => q.id === e.id), raft = !p && e.what !== 'starts', B = bigOf(e.id), b = p?.bodies?.[0]?.at, x = e.x ?? b?.x ?? this.at.x, z = e.z ?? b?.z ?? this.at.z - 20;
    if (e.what === 'starts') this._once(B.start, x, z, B);
    else if (['bump', 'flop'].includes(e.what) && B[e.what]) this._once(B[e.what], x, z, B);
    else if (e.what === 'bump' || raft) this._once(knock, x, z, B);
    else this._once(B.hit || BIG['*'].hit, x, z, B);
  }
  stop() {
    const c = this.ctx, t = c.currentTime, g = this.main.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .3);
    for (const L of this.live.values()) L.v?.stop(); this.live.clear(); this.src.stop(t + .35); setTimeout(() => this.main.disconnect(), 700);
  }
}
