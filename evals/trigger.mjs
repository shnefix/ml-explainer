#!/usr/bin/env node
/*
  trigger.mjs: does the skill's description make Claude pick it for the right requests? Runs evals/trigger_evals.json.

    node evals/trigger.mjs [--only 0,3,7] [--jobs 4] [--model <id>]        run it from the project root

  Each query is a real `claude -p` call, so it uses your plan. It is stopped at the first skill, the sixth other tool call, or the answer: nothing gets built.
  Tools that change files are off, and so are hooks (the project's Stop hook would commit and push). "expect" names another skill that should win.
*/
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
let L = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'trigger_evals.json'), 'utf8')).map((e, i) => ({ ...e, i }));
if (opt('--only')) { const s = new Set(opt('--only').split(',').map(Number)); L = L.filter(e => s.has(e.i)); }
const ask = e => new Promise(res => {
  const c = spawn('claude', ['-p', e.query, '--output-format', 'stream-json', '--verbose', '--settings', '{"disableAllHooks":true}', '--disallowedTools', 'Bash,Write,Edit,NotebookEdit,Agent', ...(opt('--model') ? ['--model', opt('--model')] : [])], { stdio: ['ignore', 'pipe', 'ignore'] });
  let buf = '', done = false; const after = [];   /* it may look at files first; six calls without a skill is a no */ const end = v => { if (done) return; done = true; clearTimeout(tm); c.kill(); res(v); }, tm = setTimeout(() => end({ err: 'timed out' }), 90000);
  c.on('error', x => end({ err: x.message })); c.on('close', () => end({ err: 'ended without an answer' }));
  c.stdout.on('data', d => { buf += d; const lines = buf.split('\n'); buf = lines.pop();
    for (const l of lines) { let m; try { m = JSON.parse(l); } catch { continue; }
      if (m.type === 'result') return end(m.is_error ? { err: String(m.result).slice(0, 120) } : { skill: null, after });
      for (const b of (m.type === 'assistant' && m.message.content) || []) if (b.type === 'tool_use') { if (b.name === 'Skill') return end({ skill: b.input.skill, after }); after.push(b.name); if (after.length >= 6) return end({ skill: null, after }); } } });
});
let bad = 0, errs = 0; const q = [...L];
await Promise.all(Array.from({ length: +opt('--jobs', 4) }, async () => { for (let e; (e = q.shift());) {
  const r = await ask(e), hit = r.skill === 'ml-explainer', ok = !r.err && hit === e.should_trigger && (!e.expect || r.skill === e.expect);
  if (r.err) errs++; else if (!ok) bad++;
  console.log(`${r.err ? 'ERROR' : ok ? 'pass ' : 'FAIL '} ${String(e.i).padStart(2)}  picked ${r.err || r.skill || 'no skill'}${r.after && r.after.length ? ` after ${r.after.join(', ')}` : ''}  (wanted ${e.should_trigger ? 'ml-explainer' : e.expect || 'not ml-explainer'})  ${e.query}`); } }));
console.log(`${L.length - bad - errs} of ${L.length} right${errs ? `, ${errs} could not run` : ''}`); process.exit(bad || errs ? 1 : 0);
