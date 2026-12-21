#!/usr/bin/env node
/*
  selftest.mjs: test the skill's own checkers, so a check that silently passes everything can't hide.

    node evals/selftest.mjs [--quick]

  1. SKILL.md frontmatter is valid YAML (python3 + PyYAML if available, otherwise a strict structural check),
     with name ml-explainer and a description ≤ 1024 characters.
  2. evals.json parses; every "AUTO: name" it uses exists in autograde.mjs; every "REVIEW dim" is a rubric dimension.
  3. The example companion (assets/companion-example/gradient-descent.* against assets/player-template.html) passes companion.mjs.
  4. Mutations of that companion each FAIL in the expected area: a hand-edited number in the notes, a lab value the
     player doesn't show, $…$ maths and a missing tab in the cards, a missing section, unhidden answers, a crashing lab,
     no TORCH line, too many cards.
  5. lint.mjs rejects an unknown beat role (skipped with --quick).
  6. teach.mjs passes the template and fails each broken teaching design for the right reason (skipped with --quick).
  Exit 1 if anything is wrong. Takes ~1 minute (headless Chromium for the player cross-checks).
*/
import { readFileSync, writeFileSync, mkdtempSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..'), S = join(ROOT, 'scripts');
const EX = join(ROOT, 'assets', 'companion-example', 'gradient-descent'), PLAYER = join(ROOT, 'assets', 'player-template.html');
const QUICK = process.argv.includes('--quick');
let fails = 0; const ok = (cond, msg) => { console.log(`${cond ? '  pass' : '  FAIL'}  ${msg}`); if (!cond) fails++; };

/* 1. frontmatter */
console.log('SKILL.md frontmatter');
const skill = readFileSync(join(ROOT, 'SKILL.md'), 'utf8');
const fm = (skill.match(/^---\n([\s\S]*?)\n---\n/) || [])[1];
ok(!!fm, 'has a --- frontmatter block ---');
const py = spawnSync('python3', ['-c', 'import sys, yaml, json; print(json.dumps(yaml.safe_load(sys.stdin.read())))'], { input: fm || '', encoding: 'utf8' });
let meta = null;
if (py.status === 0) { meta = JSON.parse(py.stdout); ok(true, 'parses as YAML (PyYAML)'); }
else if (/No module named/.test(py.stderr || '')) {
  // structural fallback: name is a plain word; description is a folded/literal block scalar or a quoted string
  const name = (fm.match(/^name:\s*([\w-]+)\s*$/m) || [])[1];
  const block = fm.match(/^description:\s*[>|][-+]?\s*\n((?:[ \t]+.*\n?)+)/m);
  const desc = block ? block[1].split('\n').map(l => l.trim()).filter(Boolean).join(' ') : null;
  ok(!!name && !!desc, 'structurally valid (no PyYAML): name + block-scalar description');
  meta = { name, description: desc };
} else ok(false, 'parses as YAML: ' + (py.stderr || '').trim().split('\n').pop());
if (meta) {
  ok(meta.name === 'ml-explainer', `name is ml-explainer (got ${meta.name})`);
  ok(typeof meta.description === 'string' && meta.description.length <= 1024, `description is a string ≤ 1024 chars (${meta.description && meta.description.length})`);
  ok(Object.keys(meta).every(k => ['name', 'description', 'license', 'allowed-tools', 'metadata', 'compatibility'].includes(k)), 'only known frontmatter keys');
}

/* 2. evals.json against autograde */
console.log('evals.json');
const evals = JSON.parse(readFileSync(join(HERE, 'evals.json'), 'utf8')).evals;
const grader = readFileSync(join(HERE, 'autograde.mjs'), 'utf8');
const checks = new Set([...grader.matchAll(/^\s{2}(\w+): \(\) =>/gm)].map(m => m[1]));
const DIMS = ['concept', 'math', 'prereq', 'numbers', 'implementation', 'transfer', 'accuracy', 'relevance', 'retention'];
const used = evals.flatMap(e => e.expectations.map(t => (t.match(/^AUTO:\s*(\w+)/) || [])[1]).filter(Boolean));
const dims = evals.flatMap(e => e.expectations.map(t => (t.match(/^REVIEW\s+(\w+)/) || [])[1]).filter(Boolean));
ok(evals.length >= 10 && new Set(evals.map(e => e.name)).size === evals.length, `${evals.length} evals with unique names`);
ok(used.every(u => checks.has(u)), `every AUTO check exists in autograde (${[...new Set(used)].filter(u => !checks.has(u)).join(', ') || 'all ' + new Set(used).size})`);
ok(dims.every(d => DIMS.includes(d)), 'every REVIEW line names a rubric dimension');
ok(new Set(evals.map(e => e.category)).size >= 6, `evals cover ≥ 6 categories (${[...new Set(evals.map(e => e.category))].join(', ')})`);

/* 3–4. companion checker */
const run = (stem, player) => {
  const r = spawnSync('node', [join(S, 'companion.mjs'), stem, ...(player ? ['--player', player] : ['--no-player']), '--json'], { encoding: 'utf8', maxBuffer: 32 << 20 });
  try { return JSON.parse(r.stdout); } catch { return { errors: ['unreadable: ' + (r.stderr || '').slice(0, 200)], areas: {} }; }
};
console.log('companion.mjs on the example');
const good = run(EX, PLAYER);
ok(good.errors && good.errors.length === 0, 'example companion passes: ' + (good.errors || []).slice(0, 3).join(' | '));
ok(good.areas && good.areas.lab && /TORCH (ok|skipped)/.test(good.areas.lab.info.torch || ''), 'lab reports a TORCH status');

console.log('companion.mjs on broken copies (each must fail where expected)');
const tmp = mkdtempSync(join(tmpdir(), 'mlx-selftest-'));
const fresh = () => { for (const x of ['.study.md', '.lab.py', '.anki.txt']) copyFileSync(EX + x, join(tmp, 'gd' + x)); return join(tmp, 'gd'); };
const edit = (stem, ext, fn) => { const p = stem + ext; writeFileSync(p, fn(readFileSync(p, 'utf8'))); };
const expectFail = (label, area, mutate, withPlayer = false, why = /./) => {
  const stem = fresh(); mutate(stem); const r = run(stem, withPlayer ? PLAYER : null);
  const hit = r.areas && r.areas[area] && r.areas[area].errors.some(e => why.test(e));   // fails for the RIGHT reason
  ok(hit, `${label} → fails in "${area}"${hit ? ': ' + r.areas[area].errors[0].slice(0, 90) : ' (it did not: ' + (r.errors || []).slice(0, 2).join(' | ') + ')'}`);
};
try {
  expectFail('notes say 10.93 where the lab computes 10.92', 'numbers', s => edit(s, '.study.md', t => t.replace('and L = (5.5² + 1.5² + 0.5²)/3 = 10.92', 'and L = (5.5² + 1.5² + 0.5²)/3 = 10.93')), false, /10\.93/);
  expectFail('lab computes a value the player never shows', 'numbers', s => edit(s, '.lab.py', t => t.replace('check("L1", loss(w1, b1))', 'check("L1", loss(w1, b1) + 0.07)')), true, /CHECK L1 = 3\.07/);
  expectFail('a card uses $…$ instead of \\( … \\)', 'anki', s => edit(s, '.anki.txt', t => t.replace('\\(\\theta_{t+1}=\\theta_t-\\eta\\,\\nabla L(\\theta_t)\\)', '$\\theta_{t+1}=\\theta_t-\\eta\\nabla L$')));
  expectFail('a card lost its tab', 'anki', s => edit(s, '.anki.txt', t => t.replace('Why must the learning rate be small?\t', 'Why must the learning rate be small? ')));
  expectFail('25 cards', 'anki', s => edit(s, '.anki.txt', t => { const L = t.trim().split('\n'), cards = L.filter(l => !l.startsWith('#'));
    return [...L, ...Array.from({ length: 13 }, (_, i) => `Extra ${i}?\t${cards[0].split('\t')[1]}`)].join('\n') + '\n'; }));
  expectFail('#separator:Comma header', 'anki', s => edit(s, '.anki.txt', t => t.replace('#separator:Tab', '#separator:Comma')));
  expectFail('Sources section deleted', 'study', s => edit(s, '.study.md', t => t.replace(/## Sources[\s\S]*$/, '')));
  expectFail('recall answers not hidden', 'study', s => edit(s, '.study.md', t => t.replace(/<details>/g, '<div>')));
  expectFail('notes padded to 3000+ words', 'study', s => edit(s, '.study.md', t => t.replace('## Mental model', 'padding '.repeat(1200) + '\n\n## Mental model')));
  expectFail('lab crashes', 'lab', s => edit(s, '.lab.py', t => t.replace('assert np.allclose(g0, fd, atol=1e-5), (g0, fd)', 'assert False, "broken derivation"')));
  expectFail('lab prints no TORCH line', 'lab', s => edit(s, '.lab.py', t => t.replace(/print\("TORCH [^"]*"\)/g, 'pass')));
} finally { rmSync(tmp, { recursive: true, force: true }); }

/* 5. lint rejects an unknown role */
if (!QUICK) {
  console.log('lint.mjs');
  const t2 = mkdtempSync(join(tmpdir(), 'mlx-selftest-'));
  try {
    const p = join(t2, 'bad-role.html');
    writeFileSync(p, readFileSync(PLAYER, 'utf8').replace("role: 'bridge'", "role: 'brige'"));
    let out; try { out = execFileSync('node', [join(S, 'lint.mjs'), p, '--json', '--no-layout'], { encoding: 'utf8' }); } catch (e) { out = e.stdout; }
    const r = JSON.parse(out);
    ok(r.errors.some(e => /role "brige"/.test(e)), 'lint reports role "brige" as an error');
  } finally { rmSync(t2, { recursive: true, force: true }); }
}

/* 6. teach.mjs: the template passes the teaching audit; broken teaching designs each fail for the right reason */
if (!QUICK) {
  console.log('teach.mjs');
  const t3 = mkdtempSync(join(tmpdir(), 'mlx-selftest-'));
  const run = (name, mutate) => {
    const p = join(t3, name + '.html'); writeFileSync(p, mutate(readFileSync(PLAYER, 'utf8')));
    let out; try { out = execFileSync('node', [join(S, 'teach.mjs'), p, '--json'], { encoding: 'utf8' }); } catch (e) { out = e.stdout; }
    try { return JSON.parse(out); } catch { return { errors: ['unreadable'], warnings: [] }; }
  };
  try {
    const good = run('good', s => s);
    ok(good.errors.length === 0, `the template passes (${good.errors.length} errors: ${good.errors[0] || ''})`);
    const cases = [
      ['no TEACH map', s => s.replace('const TEACH = {', 'const TEACH_OFF = {'), /no TEACH map/],
      ['formula chapter before the problem', s => s.replace("stages: ['hook', 'problem', ['intuition', 'build', 'example'], 'formal',", "stages: ['hook', 'formal', ['intuition', 'build', 'example'], 'problem',"), /"formal" comes before "problem"/],
      ['opens with a definition', s => s.replace("cap: () => `Three data points, and a line", "cap: () => `Gradient descent is a method for minimising a loss. Three data points, and a line"), /opens with a definition/],
      ['analogy without its breaking point', s => s.replace(/breaks: 'a real ball[^']*' \}/, "breaks: '' }"), /TEACH\.analogy\.breaks/],
      ['stage dropped without a reason', s => s.replace("['apply', 'consolidate']]", "['consolidate']]"), /stage "apply" is neither/],
      ['checkpoint option without a why', s => s.replace(/whys: \['∇L is the steepest way up[^\]]*\],/, ''), /every option needs its own why/],
    ];
    for (const [label, mutate, re] of cases) { const r = run(label.replace(/\W+/g, '-'), mutate); ok(r.errors.some(e => re.test(e)), `${label} → fails (${(r.errors.find(e => re.test(e)) || r.errors[0] || 'no error').slice(0, 70)})`); }
  } finally { rmSync(t3, { recursive: true, force: true }); }
}

console.log(fails ? `\n${fails} self-test failure(s)` : '\nall self-tests passed');
process.exit(fails ? 1 : 0);
