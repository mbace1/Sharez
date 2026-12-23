// node tools/check.mjs [folder]
//
// Checks every program on the disk (or one folder) for what breaks other
// people's evening: a missing or malformed sharez.json, two programs with the
// same EXE name, no way home, root-absolute URLs (they work on your machine and
// 404 on GitHub Pages, where the site lives under /Sharez/), files too big for
// GitHub, a cover that is not a cover. Bare node, no browser — CI runs it on
// every pull request before the browser smoke test.
//
// Exit code 1 on any ERROR. WARNINGS are printed and do not fail.

import { readdirSync, readFileSync, statSync, lstatSync, existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT, folders, readManifest, version, headings } from './disk.mjs';

const only = process.argv[2] && process.argv[2].replace(/\/$/, '');
const errors = [], warns = [];
const err = (d, m) => errors.push(`${d}: ${m}`);
const warn = (d, m) => warns.push(`${d}: ${m}`);
const MB = 1024 * 1024;

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (lstatSync(p).isSymbolicLink()) { out.push({ p, link: true }); continue; }
    if (e.isDirectory()) walk(p, out); else out.push({ p, size: statSync(p).size });
  }
  return out;
}

const all = folders();
const list = only ? all.filter((d) => d === only) : all;
if (only && !list.length) { console.log(`${only}: no sharez.json there`); process.exit(1); }

const exes = new Map();
for (const d of all) { try { const e = readManifest(d).exe; exes.set(e, [...(exes.get(e) || []), d]); } catch {} }

for (const d of list) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(d)) err(d, 'folder names are lowercase letters, digits and dashes (it becomes the URL)');
  let m;
  try { m = readManifest(d); } catch (e) { err(d, `sharez.json does not parse: ${e.message}`); continue; }
  for (const k of ['title', 'exe', 'author', 'blurb']) if (typeof m[k] !== 'string' || !m[k].trim()) err(d, `sharez.json needs "${k}"`);
  if (m.title && m.title.length > 28) warn(d, 'title over 28 characters gets cut in the listing');
  if (m.exe && !/^[A-Z0-9_-]{1,8}\.(EXE|COM|BAT)$/.test(m.exe)) err(d, `"exe" must be an 8.3 DOS name in capitals, like MYDEMO.EXE (got ${m.exe})`);
  if (m.exe && (exes.get(m.exe) || []).length > 1) err(d, `${m.exe} is also used by ${exes.get(m.exe).filter((x) => x !== d).join(', ')}`);
  if (m.blurb && m.blurb.length > 420) warn(d, 'blurb over 420 characters');
  if (m.keys && !Array.isArray(m.keys)) err(d, '"keys" is a list of lines');
  if (!m.keys || !m.keys.length) warn(d, 'no "keys": say how to play, including on a pad');
  if (!m.license) warn(d, 'no "license": say what others may do with it (e.g. "CC0-1.0", "MIT", "All rights reserved")');
  if (m.log && !version(d, m.log)) warn(d, `"log" ${m.log} has no "## vN — YYYY-MM-DD" heading, so no version shows`);
  if (m.log) {
    const h = headings(d, m.log);
    if (h.newest) err(d, `the newest heading in ${m.log} is "${h.newest.trim()}"; it must be "## vN — YYYY-MM-DD" (put a name on the next line), or the launcher shows the release before it`);
    if (h.bad.length) warn(d, `${h.bad.length} older heading(s) in ${m.log} are not "## vN — YYYY-MM-DD", starting with "${h.bad[0].trim()}"`);
  }
  if (m.line !== undefined && !(typeof m.line === 'string' && m.line.length <= 90)) err(d, '"line" is one sentence of at most 90 characters: it stands under the title on the TV');
  if (m.players !== undefined && !(typeof m.players === 'string' && /^[1-9]\d?(-[1-9]\d?)?$/.test(m.players))) err(d, `"players" is a string like "1" or "1-4" (got ${JSON.stringify(m.players)})`);

  const idx = path.join(ROOT, d, 'index.html');
  if (!existsSync(idx)) err(d, 'no index.html');
  else if (!/\.\.\/hub\/shell\.js/.test(readFileSync(idx, 'utf8'))) err(d, 'index.html must load the way home: <script type="module" src="../hub/shell.js"></script>');

  const cover = path.join(ROOT, d, 'cover.js');
  if (!existsSync(cover)) warn(d, 'no cover.js: it gets the test card');
  else if (!/export\s+default/.test(readFileSync(cover, 'utf8'))) err(d, 'cover.js must `export default function cover(g, { W, H, CGA })`');

  // the tape: what plays on the launcher's TV
  const [mp4, jpg] = ['tape.mp4', 'tape.jpg'].map((f) => path.join(ROOT, d, f));
  // a folder copied whole from elsewhere loses its film: it happened twice in one night
  if (!existsSync(mp4) && existsSync(path.join(ROOT, 'tools/tapes', `${d}.cjs`))) err(d, `its film is gone: tools/tapes/${d}.cjs is here but tape.mp4 is not. Bring it back (git log -- ${d}/tape.mp4, then git checkout <commit> -- ${d}/tape.mp4 ${d}/tape.jpg)`);
  if (existsSync(mp4) !== existsSync(jpg)) err(d, 'a tape is two files, tape.mp4 and tape.jpg (node tools/tape.cjs writes both)');
  else if (existsSync(mp4)) {
    const kb = Math.round(statSync(mp4).size / 1024), still = Math.round(statSync(jpg).size / 1024);
    if (kb > 1536) err(d, `tape.mp4 is ${kb} KB; everybody who stops on this channel downloads it, so keep it under 1536`);
    const film = readFileSync(mp4);
    if (kb < 20 || film.toString('latin1', 4, 8) !== 'ftyp' || film.indexOf('moov') < 0) err(d, 'tape.mp4 is not a finished film; run node tools/tape.cjs again');
    if (still > 256) err(d, `tape.jpg is ${still} KB; keep it under 256`);
  } else warn(d, 'no tape: the TV shows the cover instead of the game (see "The tape" in CONTRIBUTING.md)');

  let total = 0;
  for (const f of walk(path.join(ROOT, d))) {
    const rel = path.relative(ROOT, f.p);
    if (f.link) { err(d, `${rel} is a symlink (Pages does not follow them)`); continue; }
    total += f.size;
    if (f.size > 50 * MB) err(d, `${rel} is ${(f.size / MB).toFixed(1)} MB; GitHub refuses files over 100 MB and warns over 50`);
    else if (f.size > 20 * MB) warn(d, `${rel} is ${(f.size / MB).toFixed(1)} MB`);
    if (/\.(html|js|mjs|css)$/.test(f.p) && f.size < 4 * MB && !/vendor[\\/]/.test(rel)) {
      const src = readFileSync(f.p, 'utf8');
      const abs = src.match(/(?:src|href)\s*=\s*["']\/(?!\/)[^"']*|from\s+["']\/(?!\/)[^"']*|import\(\s*["']\/(?!\/)[^"']*|fetch\(\s*["']\/(?!\/)[^"']*/);
      if (abs) err(d, `${rel}: root-absolute path ${abs[0]} — use a relative one (the site lives under /Sharez/ on Pages)`);
    }
  }
  if (total > 150 * MB) err(d, `${(total / MB).toFixed(0)} MB in total; keep a program well under 150 MB`);
  else if (total > 60 * MB) warn(d, `${(total / MB).toFixed(0)} MB in total`);
}

// the launcher itself: every file its page names has to be there
if (!only) for (const m of readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/(?:src|href|content)="(?:https:\/\/mbace1\.github\.io\/Sharez\/)?(hub\/[^"?#]+)/g)) {
  if (!existsSync(path.join(ROOT, m[1]))) err('index.html', `names ${m[1]}, which is not there`);
}

for (const w of warns) console.log('  warn ', w);
for (const e of errors) console.log('  ERROR', e);
console.log(`${list.length} program(s) checked: ${errors.length} error(s), ${warns.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
