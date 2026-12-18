#!/usr/bin/env node
/*
  sync-engine.mjs: copy the shared engine (assets/engine/*) into explainer files, so an engine fix reaches every player.

    node sync-engine.mjs <explainer.html> [more.html ...]     rewrite each file's engine regions in place
    node sync-engine.mjs --check <explainer.html> [...]        report files whose engine regions are out of date (exit 1)

  An engine region is everything between a pair of markers. The name picks the file in assets/engine/:
    JS / CSS:  /* @engine:timeline *\/ ... /* @end:timeline *\/        → assets/engine/timeline.js (or .css)
    HTML:      <!-- @engine:chrome --> ... <!-- @end:chrome -->         → assets/engine/chrome.html
  Everything outside the markers is the topic and is never touched. Files stay single and self-contained.
  Run it on assets/player-template*.html after editing assets/engine/, and on old explainers to upgrade them.
*/
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ENGINE = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'engine');
const files = readdirSync(ENGINE);
const engineSrc = name => {
  const f = files.find(x => x.replace(/\.[^.]+$/, '') === name);
  if (!f) throw new Error(`no engine file for region "${name}" in ${ENGINE}`);
  return readFileSync(join(ENGINE, f), 'utf8').replace(/\s+$/, '');
};

const args = process.argv.slice(2), check = args.includes('--check');
const targets = args.filter(a => !a.startsWith('--'));
if (!targets.length) { console.error('usage: node sync-engine.mjs [--check] <explainer.html> ...'); process.exit(2); }

const RE = /(\/\*\s*@engine:([\w-]+)\s*\*\/|<!--\s*@engine:([\w-]+)\s*-->)([\s\S]*?)(\/\*\s*@end:\2\s*\*\/|<!--\s*@end:\3\s*-->)/g;
let stale = 0;
for (const file of targets) {
  const src = readFileSync(file, 'utf8'); const names = [];
  const out = src.replace(RE, (m, open, jsName, htmlName, body, close) => {
    const name = jsName || htmlName; names.push(name);
    return `${open}\n${engineSrc(name)}\n${close}`;
  });
  if (!names.length) { console.log(`${file}: no engine regions (built before the shared engine; see references/engine.md § 14 to add markers)`); continue; }
  if (out === src) { console.log(`${file}: up to date (${names.join(', ')})`); continue; }
  stale++;
  if (check) console.log(`${file}: OUT OF DATE (${names.join(', ')})`);
  else { writeFileSync(file, out); console.log(`${file}: synced ${names.join(', ')}`); }
}
process.exit(check && stale ? 1 : 0);
