// THE CATALOGUE — one entry per program on the disk.
//
// Adding a game is two edits: an entry here and a cover in covers.js (keyed by
// `cover`). The launcher knows about no game in particular.
//
//   id      the short name, also the #fragment that selects it (/#todrop2)
//   exe     the 8.3 DOS filename shown in the listing — a costume, not a path
//   dir     the game's folder, relative to the site root, with a trailing slash
//   log     the game's VERSIONS.md; its first `## vN — YYYY-MM-DD` heading is
//           read at load, so the version on screen is the one the folder holds
//   size    what the folder weighs, for the listing (DOS showed bytes; so do we)
//   cover   the key of its picture in covers.js
//   blurb   one or two sentences, what it is before you read anything else
//   keys    the controls, one line each
//   from    where the copy came from, so it can be refreshed by the same route

export const GAMES = [
  {
    id: 'todrop2',
    title: 'TOKO DROP 2.0',
    exe: 'TODROP2.EXE',
    dir: 'toko-drop-2/',
    log: 'toko-drop-2/VERSIONS.md',
    size: 6389037,
    year: 2026,
    genre: 'TWIN-STICK ARENA',
    cover: 'todrop2',
    blurb: 'Gel against gel. Twin sticks across nine worlds and nine bosses: ARCADE, a DAILY run with the same waves for everyone, and a 36-room CAMPAIGN graded S to F. A HARD switch makes the corpses shoot back.',
    keys: [
      'WASD move · mouse aims · hold to fire · SPACE dash',
      'pad: left stick moves · right stick aims and fires',
      'touch: left half moves · right half aims, flick to dash',
    ],
    from: 'mbace1/Suds-Jack gh-pages:toko-drop-2/ (v165), copied whole',
  },
];
