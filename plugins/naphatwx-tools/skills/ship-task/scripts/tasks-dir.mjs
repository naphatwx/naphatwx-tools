#!/usr/bin/env node
// Picks the ship-task tasks folder for a repo from NAPHATWX_SHIP_TASK_DIRS, or saves a new map.
//   node tasks-dir.mjs [<repo root>]     print the folder for that repo (default: current folder)
//   node tasks-dir.mjs --list            print the saved map
//   node tasks-dir.mjs --save '<json>'   check, create the folders, write ~/.claude/settings.json env
//   node tasks-dir.mjs --self-test
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';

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
  process.stdout.write('self-test ok\n');
}

const args = process.argv.slice(2);
if (args[0] === '--self-test') selfTest();
else if (args[0] === '--list') process.stdout.write(JSON.stringify(load() ?? {}, null, 2) + '\n');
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
