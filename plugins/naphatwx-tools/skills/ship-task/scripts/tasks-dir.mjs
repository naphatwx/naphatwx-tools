#!/usr/bin/env node
// Picks the ship-task tasks folder for a repo from NAPHATWX_SHIP_TASK_DIRS, saves a new map, or finds a task.
//   node tasks-dir.mjs [<repo root>]     print the folder for that repo (default: current folder)
//   node tasks-dir.mjs --find [<number | path>]   print "<ship-task|speckit>\t<task folder>";
//                                        no arg: the task folder the current folder is in; exit 1 none, 2 several
//   node tasks-dir.mjs --list            print the saved map
//   node tasks-dir.mjs --save '<json>'   check, create the folders, write ~/.claude/settings.json env
//   node tasks-dir.mjs --self-test
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';

const KEY = 'NAPHATWX_SHIP_TASK_DIRS';
const SETTINGS = join(homedir(), '.claude', 'settings.json');

export const expand = (p, home = homedir()) =>
  (p === '~' ? home : p.startsWith('~/') ? join(home, p.slice(2)) : p).replace(/(.)\/+$/, '$1');

// The longest folder key that holds the repo root wins; none → "default".
export function pick(map, root, home = homedir()) {
  let best, len = -1;
  for (const [key, dir] of Object.entries(map)) {
    if (key === 'default') continue;
    const base = expand(key, home);
    if ((root === base || root.startsWith(base + '/')) && base.length > len) [best, len] = [dir, base.length];
  }
  const dir = best ?? map.default;
  return dir === undefined ? undefined : expand(dir, home);
}

export function check(map, home = homedir()) {
  if (!map || typeof map !== 'object' || Array.isArray(map)) return ['the value must be a JSON object'];
  const errors = [];
  for (const [key, dir] of Object.entries(map)) {
    if (key !== 'default' && !isAbsolute(expand(key, home))) errors.push(`key is not an absolute path: ${key}`);
    if (typeof dir !== 'string' || !isAbsolute(expand(dir, home))) errors.push(`tasks folder is not an absolute path: ${key} → ${dir}`);
  }
  return errors;
}

// settings.json first: it holds what setup just saved, while process.env is fixed at session start.
function load() {
  let raw;
  try { raw = JSON.parse(readFileSync(SETTINGS, 'utf8')).env?.[KEY]; } catch {}
  raw ??= process.env[KEY];
  if (!raw) return undefined;
  try { return JSON.parse(raw); } catch { fail(`${KEY} is not valid JSON. Run /ship-task setup.`); }
}

// A task folder: NNN-slug holding plan.md (ship-task) or status.md (ship-task-with-speckit, under specs/).
const isTask = (dir) => /^\d+-/.test(basename(dir)) && (existsSync(join(dir, 'plan.md')) || existsSync(join(dir, 'status.md')));
const kind = (dir) => (basename(dirname(dir)) === 'specs' ? 'speckit' : 'ship-task');

// `parents`: folders that hold task folders (the tasks folder, then specs/ and tasks/ of each checkout).
export function find(arg, parents, cwd = process.cwd()) {
  if (arg && !/^\d+$/.test(arg)) {
    const dir = resolve(cwd, expand(arg));
    return isTask(dir) ? [dir] : [];
  }
  if (!arg) {
    for (let dir = resolve(cwd); dir !== dirname(dir); dir = dirname(dir)) if (isTask(dir)) return [dir];
    return [];
  }
  const hits = parents.flatMap((p) => {
    try { return readdirSync(p).filter((n) => Number(n.split('-')[0]) === Number(arg)).map((n) => join(p, n)); }
    catch { return []; }
  });
  return [...new Set(hits)].filter(isTask);
}

function parents() {
  const out = [];
  const git = (...a) => { try { return execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
  // git can fail (sandbox, no git): still search the current folder as the checkout.
  const root = git('rev-parse', '--show-toplevel') || process.cwd();
  const map = load();
  const dir = map && root && pick(map, root);
  if (dir) out.push(dir);
  const checkouts = git('worktree', 'list', '--porcelain').split('\n').filter((l) => l.startsWith('worktree ')).map((l) => l.slice(9));
  for (const c of checkouts.length ? checkouts : [root]) out.push(join(c, 'specs'), join(c, 'tasks'));
  return out;
}

function fail(msg) { process.stderr.write(msg + '\n'); process.exit(1); }

function selfTest() {
  const h = '/home/u';
  const map = { default: '~/work/tasks', '~/personal': '~/personal/tasks', '~/personal/client': '/x/tasks/' };
  assert.equal(pick(map, '/home/u/personal/app', h), '/home/u/personal/tasks');
  assert.equal(pick(map, '/home/u/personal', h), '/home/u/personal/tasks');
  assert.equal(pick(map, '/home/u/personal-old/app', h), '/home/u/work/tasks');
  assert.equal(pick(map, '/home/u/personal/client/app', h), '/x/tasks');
  assert.equal(pick({ '~/personal': '~/p' }, '/home/u/work/app', h), undefined);
  assert.deepEqual(check(map, h), []);
  assert.equal(check({ default: 'tasks', 'work': '/t' }, h).length, 2);
  assert.equal(check([], h).length, 1);
  const t = mkdtempSync(join(tmpdir(), 'tasks-dir-'));
  try {
    const mk = (dir, file) => { mkdirSync(join(t, dir), { recursive: true }); writeFileSync(join(t, dir, file), ''); };
    mk('tasks/043-csv', 'plan.md'); mk('repo/specs/007-login', 'status.md'); mk('repo/specs/043-dup', 'status.md'); mk('tasks/044-x/sub', 'a');
    const ps = [join(t, 'tasks'), join(t, 'repo/specs'), join(t, 'missing')];
    assert.deepEqual(find('7', ps), [join(t, 'repo/specs/007-login')]);
    assert.equal(kind(find('007', ps)[0]), 'speckit');
    assert.equal(find('043', ps).length, 2);
    assert.deepEqual(find('044', ps), []); // no plan.md or status.md
    assert.deepEqual(find('099', ps), []);
    assert.deepEqual(find(join(t, 'tasks/043-csv'), ps), [join(t, 'tasks/043-csv')]);
    assert.equal(kind(join(t, 'tasks/043-csv')), 'ship-task');
    assert.deepEqual(find('tasks/043-csv', ps, t), [join(t, 'tasks/043-csv')]);
    assert.deepEqual(find(undefined, ps, join(t, 'repo/specs/007-login/contracts')), [join(t, 'repo/specs/007-login')]);
    assert.deepEqual(find(undefined, ps, join(t, 'repo')), []);
  } finally { rmSync(t, { recursive: true, force: true }); }
  process.stdout.write('self-test ok\n');
}

const args = process.argv.slice(2);
if (args[0] === '--self-test') selfTest();
else if (args[0] === '--find') {
  const hits = find(args[1], parents());
  for (const dir of hits) process.stdout.write(`${kind(dir)}\t${dir}\n`);
  if (hits.length !== 1) process.exit(hits.length ? 2 : 1);
} else if (args[0] === '--list') process.stdout.write(JSON.stringify(load() ?? {}, null, 2) + '\n');
else if (args[0] === '--save') {
  let map;
  try { map = JSON.parse(args[1]); } catch { fail('--save needs a JSON object'); }
  const errors = check(map);
  if (errors.length) fail(errors.join('\n'));
  for (const dir of Object.values(map)) mkdirSync(expand(dir), { recursive: true });
  const settings = existsSync(SETTINGS) ? JSON.parse(readFileSync(SETTINGS, 'utf8')) : {};
  settings.env = { ...settings.env, [KEY]: JSON.stringify(map) };
  mkdirSync(dirname(SETTINGS), { recursive: true });
  writeFileSync(SETTINGS, JSON.stringify(settings, null, 2) + '\n');
  process.stdout.write(`saved ${KEY} in ${SETTINGS}\n`);
} else {
  const map = load();
  if (!map) fail(`No ${KEY} on this device. Run /ship-task setup.`);
  const root = resolve(args[0] ?? process.cwd());
  const dir = pick(map, root);
  if (!dir) fail(`No tasks folder for ${root}: no key holds it and there is no "default". Run /ship-task setup.`);
  process.stdout.write(dir + '\n');
}
