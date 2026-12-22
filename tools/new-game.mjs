// node tools/new-game.mjs <folder> "<Title>" [--author handle] [--exe NAME.EXE]
//
// Starts a new program on the disk: copies the starter (hello/) to <folder>,
// fills in its sharez.json, resets its log to v1, and prints what to do next.
//   node tools/new-game.mjs plasma "Plasma Party" --author vortex

import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './disk.mjs';

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null; };
const author = flag('--author') || 'anonymous';
let exe = flag('--exe');
const [dir, title] = args;
if (!dir || !title) { console.log('usage: node tools/new-game.mjs <folder> "<Title>" [--author handle] [--exe NAME.EXE]'); process.exit(1); }
if (!/^[a-z0-9][a-z0-9-]*$/.test(dir)) { console.log('the folder name is lowercase letters, digits and dashes: it becomes the URL'); process.exit(1); }
const dest = path.join(ROOT, dir);
if (existsSync(dest)) { console.log(`${dir}/ already exists`); process.exit(1); }
exe = (exe || dir.replace(/[^a-z0-9]/gi, '').slice(0, 8).toUpperCase() + '.EXE').toUpperCase();

cpSync(path.join(ROOT, 'hello'), dest, { recursive: true });
const m = JSON.parse(readFileSync(path.join(dest, 'sharez.json'), 'utf8'));
Object.assign(m, { title: title.toUpperCase(), exe, author, year: new Date().getFullYear(), genre: 'DEMO',
  blurb: `${title}, by ${author}. (Say what it is here.)`, license: 'All rights reserved' });
delete m.starter;                                        // that one is the starter; this one is a program
for (const f of ['tape.mp4', 'tape.jpg']) rmSync(path.join(dest, f), { force: true });   // and it needs its own tape
writeFileSync(path.join(dest, 'sharez.json'), JSON.stringify(m, null, 2) + '\n');
const today = new Date().toISOString().slice(0, 10);
writeFileSync(path.join(dest, 'VERSIONS.md'), `# ${title} — versions\n\n## v1 — ${today}\n\nStarted from the SHAREZ starter.\n`);
const html = path.join(dest, 'index.html');
writeFileSync(html, readFileSync(html, 'utf8').replace(/<title>.*?<\/title>/, `<title>${title}</title>`));

console.log(`made ${dir}/ (${exe}) from the starter.

  node tools/serve.mjs              then open http://localhost:8000/#${dir}
  edit ${dir}/main.js and ${dir}/cover.js; fill in ${dir}/sharez.json
  node tools/check.mjs ${dir}       before you push
  git switch -c ${author}/${dir} && git add ${dir} && git commit -m "${exe}: first build"
  git push -u origin ${author}/${dir}    then open a pull request`);
