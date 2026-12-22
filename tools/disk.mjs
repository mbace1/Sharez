// node tools/disk.mjs [--check]
//
// Writes hub/disk.json: the catalogue the launcher reads. It is GENERATED from
// the folders, never hand-edited, so two people adding two games never touch
// the same file. Any top-level folder with a `sharez.json` is a program on the
// disk. For each one it records the manifest, the folder's size, and the
// version and date from the first `## vN — YYYY-MM-DD` heading of the
// folder's log (`"log"` in the manifest, usually VERSIONS.md).
//
// Run by tools/serve.mjs on every request for disk.json, by the smoke gate,
// and by the deploy workflow; hub/disk.json is in .gitignore.

import { readdirSync, readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['hub', 'lib', 'tools', 'test', 'node_modules', '.git', '.github']);

function du(dir) {
  let n = 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    n += e.isDirectory() ? du(p) : statSync(p).size;
  }
  return n;
}

export function folders() {
  return readdirSync(ROOT, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !SKIP.has(e.name) && !e.name.startsWith('.') && !e.name.startsWith('_'))
    .map((e) => e.name)
    .filter((d) => existsSync(path.join(ROOT, d, 'sharez.json')))
    .sort();
}

export function readManifest(dir) {
  try { return JSON.parse(readFileSync(path.join(ROOT, dir, 'sharez.json'), 'utf8')); } catch (e) { throw new Error(`${dir}/sharez.json: ${e.message}`); }
}

// Release headings that do not follow the form, newest first in the file. The
// first one matters most: with it wrong the launcher quietly shows the release
// before it.
export function headings(dir, log) {
  const f = path.join(ROOT, dir, log || 'VERSIONS.md');
  if (!existsSync(f)) return { newest: null, bad: [] };
  const all = readFileSync(f, 'utf8').split('\n').filter((l) => /^##\s*v\d/i.test(l)), good = (l) => /^##\s*v[\d.]+\s*[—–-]\s*\d{4}-\d{2}-\d{2}/.test(l);
  return { newest: all[0] && !good(all[0]) ? all[0] : null, bad: all.slice(1).filter((l) => !good(l)) };
}

export function version(dir, log) {
  const f = path.join(ROOT, dir, log || 'VERSIONS.md');
  if (!existsSync(f)) return null;
  const m = readFileSync(f, 'utf8').match(/^##\s*v([\d.]+)\s*[—–-]\s*(\d{4}-\d{2}-\d{2})/m);
  return m ? { v: m[1], date: m[2] } : null;
}

// `skip` is for the local server: somebody is always half way through editing
// one. Everywhere else a broken manifest stops the job.
export function buildDisk({ skip = null } = {}) {
  return folders().filter((dir) => { if (!skip) return true; try { readManifest(dir); return true; } catch (e) { skip(e.message); return false; } }).map((dir) => {
    const m = readManifest(dir);
    return { ...m, id: dir, dir: `${dir}/`, size: du(path.join(ROOT, dir)), version: version(dir, m.log), cover: existsSync(path.join(ROOT, dir, 'cover.js')),
      tape: ['tape.mp4', 'tape.jpg'].every((f) => existsSync(path.join(ROOT, dir, f))) };
  });
}

export function writeDisk(opts) {
  const disk = buildDisk(opts);
  writeFileSync(path.join(ROOT, 'hub', 'disk.json'), JSON.stringify({ generated: new Date().toISOString(), programs: disk }, null, 2) + '\n');
  return disk;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const disk = writeDisk();
  for (const p of disk) console.log(`${p.exe.padEnd(13)} ${String(p.size).padStart(10)}  ${p.version ? 'v' + p.version.v : '-'}  ${p.dir}`);
  console.log(`hub/disk.json: ${disk.length} program(s)`);
}
