#!/usr/bin/env node
/*
  selftest.mjs: test the skill's own checkers, so a check that silently passes everything can't hide.

    node evals/selftest.mjs [--quick]          every section, at the same time
    node evals/selftest.mjs --part teach       one section: basics | companion | lint | teach | practice | review

  1. SKILL.md frontmatter is valid YAML (python3 + PyYAML if available, otherwise a strict structural check),
     with name ml-explainer and a description ≤ 1024 characters.
  2. evals.json parses; every "AUTO: name" it uses exists in autograde.mjs; every "REVIEW dim" is a rubric dimension.
  3. The example companion (assets/companion-example/gradient-descent.* against assets/player-template.html) passes companion.mjs.
  4. Mutations of that companion each FAIL in the expected area: a hand-edited number in the notes, a lab value the
     player doesn't show, $…$ maths and a missing tab in the cards, a missing section, unhidden answers, a crashing lab,
     no TORCH line, too many cards.
  5. lint.mjs rejects an unknown beat role (skipped with --quick).
  6. teach.mjs passes the template and fails each broken teaching design for the right reason (skipped with --quick).
  7. practice.mjs makes a file that stops at blank 1, can be finished with the original lines, and rejects a wrong one.
  8. review.mjs imports a results file once, finds the weak objective, schedules days 1/7/14, and never writes outside its library.
  Exit 1 if anything is wrong. Takes about half a minute (headless Chromium for the player checks).
*/
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makePractice, checksIn, runPy } from '../scripts/practice.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..'), S = join(ROOT, 'scripts');
const EX = join(ROOT, 'assets', 'companion-example', 'gradient-descent'), PLAYER = join(ROOT, 'assets', 'player-template.html');
const QUICK = process.argv.includes('--quick');
const PARTS = ['basics', 'companion', 'lint', 'teach', 'practice', 'review'], PART = process.argv.includes('--part') ? process.argv[process.argv.indexOf('--part') + 1] : null;
if (!PART) {
  const runs = PARTS.map(p => new Promise(res => { const c = spawn('node', [fileURLToPath(import.meta.url), '--part', p, ...(QUICK ? ['--quick'] : [])]); let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', code => res({ code, o })); }));
  let bad = 0; for (const r of runs) { const { code, o } = await r; process.stdout.write(o); if (code) bad++; }
  console.log(bad ? `\n${bad} section(s) failed` : '\nall self-tests passed'); process.exit(bad ? 1 : 0);
}
if (!PARTS.includes(PART)) { console.error('--part is one of ' + PARTS.join(', ')); process.exit(2); }
let fails = 0; const ok = (cond, msg) => { console.log(`${cond ? '  pass' : '  FAIL'}  ${msg}`); if (!cond) fails++; };

if (PART === 'basics') {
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

}

if (PART === 'companion') {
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

}

/* 5. lint rejects an unknown role */
if (PART === 'lint' && !QUICK) {
  console.log('lint.mjs');
  const t2 = mkdtempSync(join(tmpdir(), 'mlx-selftest-'));
  try {
    const p = join(t2, 'bad-role.html');
    writeFileSync(p, readFileSync(PLAYER, 'utf8').replace("role: 'bridge'", "role: 'brige'"));
    let out; try { out = execFileSync('node', [join(S, 'lint.mjs'), p, '--json', '--no-layout'], { encoding: 'utf8' }); } catch (e) { out = e.stdout; }
    const r = JSON.parse(out);
    ok(r.errors.some(e => /role "brige"/.test(e)), 'lint reports role "brige" as an error');
    const lint = (name, html) => { const f = join(t2, name); writeFileSync(f, html); const x = spawnSync('node', [join(S, 'lint.mjs'), f, '--json', '--no-layout'], { encoding: 'utf8' }); try { return JSON.parse(x.stdout); } catch { return { errors: [], warnings: [] }; } };
    const old = lint('no-chapters.html', '<!doctype html><title>x</title><script>window.__gd = { BEATS: [{ cap: "a" }], starts: [0], TOTAL: 1, seek() {}, setPlaying() {} }</script>');
    ok(old.errors.length > 0, `a player without chapters is reported, not a crash (${(old.errors[0] || 'nothing').slice(0, 70)})`);
    const long = lint('long.html', readFileSync(PLAYER, 'utf8').replace('/* @engine:player', "for (const b of BEATS) if (b.predict && b.predict.options) b.predict.options = b.predict.options.map((o, j) => j === b.predict.correct ? 'this is by far the longest option of them all, so it must be right' : 'short');\n/* @engine:player"));
    ok(long.warnings.some(w => /clearly the longest option/.test(w)), 'lint warns when the right answer is always the longest');
  } finally { rmSync(t2, { recursive: true, force: true }); }
}

/* 6. teach.mjs: the template passes the teaching audit; broken teaching designs each fail for the right reason */
if (PART === 'teach' && !QUICK) {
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
      ['objective no checkpoint tests', s => s.replace('tests: [1], ', ''), /objective 1 .* is never tested/],
      ['tests points at no objective', s => s.replace('tests: [1], ', 'tests: [9], '), /not a list of objective numbers/],
      ['quick explainer with a full one\'s length', s => s.replace('const TEACH = {', "const TEACH = { mode: 'quick',"), /a quick explainer has 6–12 beats/],
      ['checkpoint option without a why', s => s.replace(/whys: \['∇L is the steepest way up[^\]]*\],/, ''), /every option needs its own why/],
    ];
    for (const [label, mutate, re] of cases) { const r = run(label.replace(/\W+/g, '-'), mutate); ok(r.errors.some(e => re.test(e)), `${label} → fails (${(r.errors.find(e => re.test(e)) || r.errors[0] || 'no error').slice(0, 70)})`); }
    const quick = run('quick', s => s.replace('const DEFAULTS', `{ const keep = [0, 1, 2, 3, 6, 7, 8, 12, 13, 14, 43, 52].filter(i => BEATS[i]); const B = keep.map(i => BEATS[i]); BEATS.splice(0, BEATS.length, ...B); }\nconst DEFAULTS`)
      .replace('const TEACH = {', "const TEACH = { mode: 'quick',").replace(/objectives: \[[\s\S]*?\n  \],/, "objectives: ['say which way a step goes and why', 'predict what a bigger step size does'],").replace(/testedIn: \{[^\n]*\},/, "testedIn: { 1: 'the practice question', 2: 'the practice question' },").replace(/tests: \[\d\], /g, ''));
    ok(!quick.errors.some(e => /beats|objectives|transfer|stage "(intuition|formal|mechanism|apply|limits)"|checkpoint/.test(e)), `a 12-beat quick explainer isn't held to the full one's counts (${quick.errors[0] || 'no errors'})`);
  } finally { rmSync(t3, { recursive: true, force: true }); }
}

/* 7. practice labs */
if (PART === 'practice') {
  console.log('practice.mjs');
  const lab = readFileSync(EX + '.lab.py', 'utf8'), t4 = mkdtempSync(join(tmpdir(), 'mlx-selftest-'));
  const py4 = (name, text) => { writeFileSync(join(t4, name), text); return runPy(name, t4); };
  try {
    const checks4 = checksIn(py4('lab.py', lab).stdout), p = makePractice(lab, checks4, 'lab.py');
    ok(p.blanks >= 3 && !p.errors.length, `the example lab gives ${p.blanks} blanks`);
    ok(/Blank 1:/.test(py4('p.py', p.text).stderr), 'the practice file stops at blank 1');
    const solved = makePractice(lab, checks4, 'lab.py', true).text;
    ok(/blanks are right/.test(py4('s.py', solved).stdout), 'it can be finished with the original lines');
    ok(/✗ \w+: you got/.test(py4('w.py', solved.replace('dw = 2 * np.mean(r * x)', 'dw = np.mean(r * x)')).stderr), 'a wrong line is named');
    ok(makePractice('x = [  #? hint\n1]\n', [], 'x').errors.length > 0, 'a marker on half a statement is rejected');
  } finally { rmSync(t4, { recursive: true, force: true }); }
}

/* 8. review */
if (PART === 'review') {
  console.log('review.mjs');
  const t5 = mkdtempSync(join(tmpdir(), 'mlx-selftest-')), rv = (...a) => spawnSync('node', [join(S, 'review.mjs'), ...a], { encoding: 'utf8', env: { ...process.env, ML_VIZ_LIBRARY: join(t5, 'lib') } });
  try {
    mkdirSync(join(t5, 'lib', 'gd'), { recursive: true }); copyFileSync(EX + '.study.md', join(t5, 'lib', 'gd', 'gd.study.md'));
    const f = join(t5, 'gd.mlx-results.json'), at = '2026-01-05T12:00:00.000Z', q = (beat, score, tests) => ({ at, sitting: 's1', beat, kind: 'numeric', q: 'question ' + beat, picked: null, score, tests });
    writeFileSync(f, JSON.stringify({ slug: 'gd', title: 'GD', objectives: ['first thing', 'second thing'], log: [q(3, 2, [1]), q(5, 0, [2])] }));
    rv('import', f); ok(/ 0 new answer/.test(rv('import', f).stdout), 'importing the same file twice adds nothing');
    const prof = rv('profile').stdout; ok(/weak 0\.0\s+second thing/.test(prof) && !/weak .*first thing/.test(prof), 'profile names the weak objective only');
    ok(/nothing due/.test(rv('due', '--on', '2026-01-05').stdout) && /gd\s+day-1/.test(rv('due', '--on', '2026-01-06').stdout), 'first review is due the next day');
    ok(/ANSWER/.test(rv('quiz', 'gd').stdout), 'quiz prints recall questions with answers');
    ok(/2026-01-12/.test(rv('record', 'gd', '1:2,2:2', '--on', '2026-01-06').stdout), 'a pass on day 1 moves to day 7');
    ok(/2026-01-13/.test(rv('record', 'gd', '1:0,2:1', '--on', '2026-01-12').stdout), 'a miss comes back the next day');
    ok(/^Q1\./m.test(rv('quiz', 'gd', '--n', '1').stdout), 'the missed question is asked first');
    writeFileSync(f, JSON.stringify({ slug: '../../evil', log: [q(1, 1, [])] })); ok(/skipped/.test(rv('import', f).stdout), 'a results file with a path as its slug is refused');
  } finally { rmSync(t5, { recursive: true, force: true }); }
}

if (fails) console.log(`${fails} self-test failure(s) in ${PART}`);
process.exit(fails ? 1 : 0);
