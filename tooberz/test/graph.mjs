// EVERYTHING AT ONCE (v40): index.html asks for every module the title needs in one go, instead of finding them one
// import behind the other. This walks the imports and says when the list has drifted.
//   node test/graph.mjs           check it
//   node test/graph.mjs --write   put it right
import { existsSync, readFileSync, writeFileSync } from 'fs'; import { dirname, join, relative } from 'path'; import { fileURLToPath } from 'url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), page = join(root, 'index.html'), list = new Map();
const map = { three: 'vendor/three.module.min.js' };
const walk = (file, token = '') => { if (list.has(file)) return; list.set(file, token); const text = readFileSync(join(root, file), 'utf8');
  for (const m of text.matchAll(/(?:^|[;\n}])\s*(?:import|export)\s*(?:[^'"();]*?\bfrom\s*)?['"]([^'"]+)['"]/g)) { const [spec, q] = m[1].split('?'), to = map[spec] || relative(root, join(root, dirname(file), spec)); if (!existsSync(join(root, to))) throw new Error(`${file} imports ${m[1]}, which is not there`); walk(to, q ? '?' + q : ''); } };
walk('js/main.js', readFileSync(join(root, 'js/boot.js'), 'utf8').match(/main\.js(\?v=\d+)/)[1]);
const first = new Set(list.keys()), boot = join(root, 'js/boot.js'), code = readFileSync(boot, 'utf8'), v = code.match(/main\.js(\?v=\d+)/)[1], title = [...list];
for (const f of ['js/view.js', 'js/globe.js']) walk(f, v);              // what the title imports later, unless 3D is off
const scene = [...list].filter(([f]) => !first.has(f)).map(([f, q]) => `'./${f}${q}'`), reS = /const SCENE = \[[^\]]*\];/, line = `const SCENE = [${scene.join(', ')}];`;
const html = readFileSync(page, 'utf8'), want = title.map(([f, q]) => `<link rel="modulepreload" href="./${f}${q}">`).join('\n'), re = /<!-- all of it at once[^\n]*-->\n(?:<link rel="modulepreload"[^\n]*\n)*/, block = `<!-- all of it at once: written by test/graph.mjs --write -->\n${want}\n`;
if (process.argv.includes('--write')) { writeFileSync(page, re.test(html) ? html.replace(re, block) : html.replace('</head>', block + '</head>')); writeFileSync(boot, code.replace(reS, line)); console.log(`${list.size} modules written`); }
else { const good = html.match(re)?.[0] === block && code.includes(line); console.log(good ? `  ok   the page asks for all ${list.size} modules of the title at once` : '  FAIL the list in index.html or js/boot.js has drifted: node test/graph.mjs --write'); process.exit(good ? 0 : 1); }
