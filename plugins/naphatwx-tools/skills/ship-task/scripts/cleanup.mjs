#!/usr/bin/env node
// Lists, then removes, what a merged task left on this device: dev servers, docker resources, worktree, local branch.
//   node cleanup.mjs '<json>'            check and list only
//   node cleanup.mjs '<json>' --apply    check again, then remove; a blocked repo is left alone
//   node cleanup.mjs --self-test
// <json>: { "task": "<task folder>", "workspace": "<file, optional>", "repos": [
//   { "main": "<main checkout>", "worktree": "<path>", "branch": "<name>", "merged": "<head sha of the merged MR, null when not merged>" } ] }
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';

const CACHES = new Set(['node_modules', '.nx', '.next', '.turbo', '.cache', '.venv', '__pycache__', 'dist', 'build', 'coverage', 'target', 'tmp']);
const TOOL_FOLDER = /(^|\/)(node_modules|\.nx|\.next|\.turbo)\//;
// Rewritten by the Spec Kit flow in every worktree and never committed.
const DISPOSABLE = '.specify/feature.json';
const AGENTS_AND_EDITORS = /^(claude|codex|kiro|kiro-cli|agy|code|code helper.*|cursor.*|tmux.*|login)$/i;
// The folders copy-reports.sh saves.
const REPORTS = /(^|\/)e2e-results(\/|$)|^scripts\/smoke\/results(\/|$)|^deploy-plans(\/|$)/;
const PROJECT = 'com.docker.compose.project';

const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28, ...opts }).replace(/\s+$/, '');
const attempt = (...a) => { try { return run(...a); } catch { return undefined; } };
const reason = (e) => String(e.stderr || e.message).trim();
const lines = (s) => (s ? s.split('\n') : []);
const real = (p) => { try { return realpathSync.native(p); } catch { return resolve(p); } };
// macOS and Windows paths ignore case, and docker keeps the case the user typed.
const fold = (p) => (process.platform === 'linux' ? p : p.toLowerCase());
const same = (a, b) => fold(real(a)) === fold(real(b));
const inside = (p, dir) => fold(p) === fold(dir) || fold(p).startsWith(fold(dir) + '/');

// Compose names a project after its folder; some repos add "-<hash>" to it.
export function ownsProject(project, worktree) {
  const name = basename(worktree).toLowerCase().replace(/[^a-z0-9_-]/g, '').replace(/^[_-]+/, '');
  return !!name && project.startsWith(name) && /^(-[0-9a-f]{6,64})*$/.test(project.slice(name.length));
}

// inventory: { containers: [{id, name, project, dir}], volumes: [{name, project}], networks: [{name, project}] }
export function pickDocker(inventory, worktree, others) {
  const byPath = inventory.containers.filter((c) => c.dir && inside(c.dir, worktree));
  const sameName = others.some((o) => fold(basename(o)) === fold(basename(worktree)));
  const projects = new Set(byPath.map((c) => c.project));
  for (const { project } of [...inventory.volumes, ...inventory.networks]) if (project && ownsProject(project, worktree)) projects.add(project);
  const out = [];
  for (const project of projects) {
    const all = inventory.containers.filter((c) => c.project === project);
    // Volumes hold data: take them only when the name is this worktree's and no other folder uses the project.
    const owned = !sameName && ownsProject(project, worktree) && all.every((c) => c.dir && inside(c.dir, worktree));
    const containers = byPath.filter((c) => c.project === project);
    const volumes = inventory.volumes.filter((v) => v.project === project).map((v) => v.name);
    const networks = inventory.networks.filter((n) => n.project === project).map((n) => n.name);
    if (owned) out.push({ project, containers, volumes, networks, kept: [] });
    else out.push({ project, containers, volumes: [], networks: [], kept: [...volumes, ...networks] });
  }
  return out;
}

export function groupLost(paths) {
  const caches = new Set(), reports = [], lost = new Map();
  for (const p of paths) {
    const name = basename(p);
    if (REPORTS.test(p)) reports.push(p);
    else if (CACHES.has(name) || TOOL_FOLDER.test(p)) caches.add(CACHES.has(name) ? name : p.match(TOOL_FOLDER)[2]);
    else lost.set(name, [...(lost.get(name) ?? []), p]);
  }
  return { caches: [...caches], reports, lost: [...lost].map(([name, all]) => (all.length > 3 ? `${name} (${all.length} places)` : all.join(', '))) };
}

const system = {
  // undefined: docker is not installed. Throws when it is installed and not running.
  inventory() {
    if (attempt('docker', ['--version']) === undefined) return undefined;
    const label = (l) => `{{.Label "${l}"}}`;
    const rows = (args, format, keys) =>
      lines(run('docker', [...args, '--format', format.join('\t')])).map((l) => { const v = l.split('\t'); return Object.fromEntries(keys.map((k, i) => [k, v[i]])); });
    return {
      containers: rows(['ps', '-a'], ['{{.ID}}', '{{.Names}}', label(PROJECT), label(`${PROJECT}.working_dir`)], ['id', 'name', 'project', 'dir']),
      volumes: rows(['volume', 'ls'], ['{{.Name}}', label(PROJECT)], ['name', 'project']),
      networks: rows(['network', 'ls'], ['{{.Name}}', label(PROJECT)], ['name', 'project']),
    };
  },
  // Only images compose built carry the project label; pulled ones do not.
  images: (project) => lines(run('docker', ['image', 'ls', '--filter', `label=${PROJECT}=${project}`, '--format', '{{.Repository}}:{{.Tag}}'])),
  docker: (args) => run('docker', args),
  // Process groups with a listening port whose folder is in the worktree. undefined: lsof is missing.
  servers(worktree) {
    if (attempt('lsof', ['-v']) === undefined) return undefined;
    const ports = new Map();
    let pid;
    for (const l of lines(lsof(['-nP', '-iTCP', '-sTCP:LISTEN', '-Fpn']))) {
      if (l[0] === 'p') pid = l.slice(1);
      else if (l[0] === 'n') ports.set(pid, new Set([...(ports.get(pid) ?? []), l.slice(l.lastIndexOf(':') + 1)]));
    }
    if (!ports.size) return [];
    const mine = attempt('ps', ['-o', 'pgid=', '-p', String(process.pid)])?.trim();
    const groups = new Map();
    for (const l of lines(lsof(['-a', '-p', [...ports.keys()].join(','), '-d', 'cwd', '-Fpn']))) {
      if (l[0] === 'p') pid = l.slice(1);
      if (l[0] !== 'n' || !inside(l.slice(1), worktree)) continue;
      const pgid = attempt('ps', ['-o', 'pgid=', '-p', pid])?.trim();
      if (!pgid || pgid === mine) continue;
      const leader = attempt('ps', ['-o', 'comm=', '-p', pgid]) ?? '';
      // An AI session or editor open in the worktree is the user's to close.
      if (AGENTS_AND_EDITORS.test(basename(leader))) continue;
      const group = groups.get(pgid) ?? { pgid: Number(pgid), ports: [], command: (attempt('ps', ['-o', 'command=', '-p', pgid]) || attempt('ps', ['-o', 'command=', '-p', pid]) || '?').slice(0, 100) };
      group.ports.push(...ports.get(pid));
      groups.set(pgid, group);
    }
    return [...groups.values()];
  },
  async stop({ pgid }) {
    process.kill(-pgid, 'SIGTERM');
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 250));
      try { process.kill(-pgid, 0); } catch { return; }
    }
    throw new Error(`process group ${pgid} is still running 10 s after SIGTERM`);
  },
};
// lsof exits 1 when it finds nothing, or when one pid of many is gone: its output still counts.
function lsof(args) { try { return run('lsof', args); } catch (e) { return String(e.stdout ?? '').trim(); } }

function inspect(repo, sys) {
  const git = (...a) => run('git', ['-C', repo.main, ...a]);
  const plan = { ...repo, blocked: [], notes: [], servers: [], docker: [], caches: [], reports: [], lost: [], gone: false };
  const block = (msg) => { plan.blocked.push(msg); return plan; };

  let trees;
  try { trees = lines(git('worktree', 'list', '--porcelain')).filter((l) => l.startsWith('worktree ')).map((l) => l.slice(9)); }
  catch (e) { return block(`cannot read the repo: ${reason(e)}`); }
  if (!same(trees[0], repo.main)) return block(`${repo.main} is not the main checkout (that is ${trees[0]})`);
  if (same(trees[0], repo.worktree)) return block('the worktree given is the main checkout');
  plan.worktree = real(repo.worktree);
  plan.registered = trees.slice(1).some((t) => same(t, repo.worktree));
  plan.gone = !existsSync(plan.worktree);
  if (!plan.gone && !plan.registered) return block('the folder is not a worktree of this repo');

  if (!repo.merged) block('the MR is not merged');
  const tip = attempt('git', ['-C', repo.main, 'rev-parse', '--verify', '-q', `refs/heads/${repo.branch}`]);
  plan.tip = tip;
  if (!tip) plan.notes.push(`branch ${repo.branch} is already gone`);
  if (!plan.gone) {
    const at = attempt('git', ['-C', plan.worktree, 'symbolic-ref', '--short', '-q', 'HEAD']);
    if (at !== repo.branch) block(`the worktree is on ${at ?? 'no branch'}, not ${repo.branch}`);
    const status = lines(run('git', ['-c', 'core.quotePath=false', '-C', plan.worktree, 'status', '--porcelain', '--untracked-files=all']));
    const dirty = status.filter((l) => l.slice(3) !== DISPOSABLE);
    if (dirty.length) block(`${dirty.length} uncommitted or untracked: ${dirty.slice(0, 10).map((l) => l.slice(3)).join(', ')}${dirty.length > 10 ? ', …' : ''}`);
    // `matching` names each ignored path; plain `--ignored` can show only a parent folder and hide what is in it.
    const ignored = lines(run('git', ['-c', 'core.quotePath=false', '-C', plan.worktree, 'status', '--porcelain', '--ignored=matching', '--untracked-files=all']))
      .filter((l) => l.startsWith('!! ')).map((l) => l.slice(3).replace(/\/$/, ''));
    Object.assign(plan, groupLost(ignored));
  }
  if (repo.merged && tip && tip !== repo.merged) {
    const has = () => attempt('git', ['-C', repo.main, 'cat-file', '-e', `${repo.merged}^{commit}`]) !== undefined;
    if (!has()) attempt('git', ['-C', repo.main, 'fetch', '-q', 'origin', repo.merged]);
    if (!has()) block(`the MR's last commit ${repo.merged.slice(0, 9)} is not in this repo, so the local commits cannot be checked`);
    else if (attempt('git', ['-C', repo.main, 'merge-base', '--is-ancestor', tip, repo.merged]) === undefined)
      block(`local commits are not in the merged MR: ${lines(git('log', '--format=%h %s', '-10', `${repo.merged}..${tip}`)).join('; ')}`);
  }

  const others = trees.filter((t) => !same(t, repo.worktree));
  try {
    const inventory = sys.inventory();
    if (!inventory) plan.notes.push('docker is not installed');
    else plan.docker = pickDocker(inventory, plan.worktree, others).map((d) => ({ ...d, images: d.kept.length ? [] : sys.images(d.project) }));
    plan.dockerEmpty = !!inventory && !plan.docker.length;
  } catch (e) {
    const uses = attempt('git', ['-C', repo.main, 'ls-files', '*compose*.yml', '*compose*.yaml']);
    if (uses) block(`docker is not running, so its containers and volumes cannot be checked: ${reason(e)}`);
    else plan.notes.push('docker is not running; the repo has no compose file, so it was not checked');
  }
  if (!plan.gone) {
    const servers = sys.servers(plan.worktree);
    if (servers) plan.servers = servers;
    else plan.notes.push('lsof is missing: dev servers were not checked');
  }
  return plan;
}

function show(p) {
  const out = [`${basename(p.main)}  ${p.worktree}`];
  const add = (label, text) => out.push(`  ${label.padEnd(12)}${text}`);
  for (const b of p.blocked) add('BLOCKED', b);
  if (!p.blocked.length) {
    for (const s of p.servers) add('server', `ports ${[...new Set(s.ports)].join(', ')}: ${s.command}`);
    for (const d of p.docker) {
      if (d.containers.length) add('containers', `${d.containers.length} of ${d.project}`);
      for (const v of d.volumes) add('volume', v);
      for (const n of d.networks) add('network', n);
      for (const i of d.images) add('image', i);
      if (d.kept.length) add('KEPT', `${d.kept.join(', ')} (project ${d.project} is not only this worktree's)`);
    }
    if (p.dockerEmpty) add('docker', 'nothing found for this worktree');
    if (p.gone) add('worktree', 'already gone');
    else {
      add('worktree', p.worktree + (p.caches.length ? ` (with ${p.caches.join(', ')})` : ''));
      for (const r of p.reports) add('report', `${r} (saved first)`);
      if (p.lost.length) add('LOST', `git-ignored, no copy: ${p.lost.join(', ')}`);
    }
    if (p.tip) add('branch', `${p.branch} (${p.tip.slice(0, 9)}, local only)`);
  }
  for (const n of p.notes) add('note', n);
  return out.join('\n');
}

// Stops at the first failed step of a repo, so its worktree is never removed while something still uses it.
async function clean(p, sys) {
  const git = (...a) => run('git', ['-C', p.main, ...a]);
  for (const s of p.servers) await sys.stop(s);
  for (const d of p.docker) {
    if (d.containers.length) sys.docker(['rm', '-f', '-v', ...d.containers.map((c) => c.id)]);
    if (d.networks.length) sys.docker(['network', 'rm', ...d.networks]);
    if (d.volumes.length) sys.docker(['volume', 'rm', ...d.volumes]);
    if (d.images.length) sys.docker(['image', 'rm', ...d.images]);
  }
  if (!p.gone) {
    if (attempt('git', ['-C', p.worktree, 'ls-files', '--error-unmatch', DISPOSABLE]) !== undefined) run('git', ['-C', p.worktree, 'checkout', 'HEAD', '--', DISPOSABLE]);
    else rmSync(join(p.worktree, DISPOSABLE), { force: true });
  }
  // No --force: git refuses by itself when a file changed since the check.
  if (p.registered) git('worktree', 'remove', p.worktree);
  if (p.tip) git('branch', '-D', p.branch);
}

// Reason to keep the file, or undefined when every folder in it belongs to this task and is a removed worktree or the task folder.
export function keepWorkspace(file, task, worktrees) {
  let folders;
  try { ({ folders } = JSON.parse(readFileSync(file, 'utf8'))); } catch { return 'it is not plain JSON'; }
  if (!file.endsWith('.code-workspace') || !Array.isArray(folders)) return 'it is not a workspace file';
  const other = folders.filter((f) => {
    const path = resolve(dirname(real(file)), f.path ?? '');
    return !(task && same(path, task)) && !worktrees.some((w) => same(path, w));
  });
  return other.length ? `it also has ${other.map((f) => f.name ?? f.path).join(', ')}` : undefined;
}

export async function main(input, apply, sys = system, log = console.log) {
  const plans = input.repos.map((r) => inspect(r, sys));
  let failed = false;
  for (const p of plans) {
    log(show(p));
    if (!apply) continue;
    if (p.blocked.length) { failed = true; log('  → left alone'); continue; }
    try { await clean(p, sys); p.done = true; log('  → removed'); }
    catch (e) { failed = true; log(`  → FAILED, the steps after this one did not run: ${reason(e)}`); }
  }
  if (input.workspace && existsSync(input.workspace)) {
    const ready = plans.filter((p) => (apply ? p.done : !p.blocked.length));
    const keep = ready.length < plans.length ? 'a repo of the task is not cleaned' : keepWorkspace(input.workspace, input.task, plans.map((p) => p.worktree));
    if (!keep && apply) rmSync(input.workspace);
    log(`workspace file  ${input.workspace}${keep ? `\n  KEPT        ${keep}` : apply ? '\n  → removed' : ''}`);
  }
  if (!apply) log('Nothing was removed. Run again with --apply to remove what is listed.');
  return !failed;
}

export function check(input) {
  const errors = [];
  if (!Array.isArray(input?.repos) || !input.repos.length) return ['"repos" must be a list with at least one repo'];
  for (const [i, r] of input.repos.entries()) {
    for (const k of ['main', 'worktree']) if (typeof r[k] !== 'string' || !isAbsolute(r[k])) errors.push(`repos[${i}].${k} must be an absolute path`);
    if (typeof r.branch !== 'string' || !r.branch) errors.push(`repos[${i}].branch is missing`);
    if (r.merged !== null && !/^[0-9a-f]{40}$/.test(r.merged ?? '')) errors.push(`repos[${i}].merged must be a full commit sha, or null when the MR is not merged`);
  }
  for (const k of ['task', 'workspace']) if (input[k] != null && !isAbsolute(input[k])) errors.push(`${k} must be an absolute path`);
  return errors;
}

async function selfTest() {
  assert(ownsProject('app-043-csv', '/w/app-043-csv') && ownsProject('app-043-csv-b9338cb8c3', '/w/app-043-csv') && ownsProject('app-043-csv-b9338cb8c3-2ddab4a0fd', '/w/App-043-csv'));
  assert(!ownsProject('app', '/w/app-043-csv') && !ownsProject('app-043-csv-two', '/w/app-043-csv') && !ownsProject('app-043-csvx', '/w/app-043-csv'));

  const w = '/w/app-043-csv';
  const inv = {
    containers: [{ id: '1', project: 'app-043-csv-abcdef12', dir: w }, { id: '2', project: 'app-test', dir: `${w}/tests` }, { id: '3', project: 'app', dir: '/w/app' }, { id: '4', project: 'app-043-csv2', dir: '/w/app-043-csv2' }],
    volumes: [{ name: 'own', project: 'app-043-csv-abcdef12' }, { name: 'orphan', project: 'app-043-csv' }, { name: 'shared', project: 'app-test' }, { name: 'main', project: 'app' }, { name: 'anon', project: '' }],
    networks: [{ name: 'net', project: 'app-043-csv-abcdef12' }],
  };
  const picked = pickDocker(inv, w, ['/w/app']);
  assert.deepEqual(picked.flatMap((d) => d.containers.map((c) => c.id)), ['1', '2']);
  assert.deepEqual(picked.flatMap((d) => d.volumes), ['own', 'orphan']);
  assert.deepEqual(picked.flatMap((d) => d.kept), ['shared']);
  assert.deepEqual(pickDocker(inv, w, ['/other/app-043-csv']).flatMap((d) => d.volumes), []); // two folders, one project name
  assert.deepEqual(pickDocker({ ...inv, containers: [{ id: '9', project: 'app-043-csv', dir: '/x/app-043-csv' }] }, w, []).flatMap((d) => d.volumes), ['own']);
  assert.deepEqual(groupLost(['a/node_modules', '.env', 'a/r.json', 'b/r.json', 'c/r.json', 'd/r.json', '.nx/workspace-data']), { caches: ['node_modules', '.nx'], reports: [], lost: ['.env', 'r.json (4 places)'] });
  assert.equal(check({ repos: [{ main: 'x', worktree: '/w', branch: '', merged: 'abc' }] }).length, 3);

  const t = realpathSync(mkdtempSync(join(tmpdir(), 'cleanup-')));
  const g = (dir, ...a) => run('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a]);
  try {
    const app = join(t, 'app'), task = join(t, 'tasks', '043-csv');
    mkdirSync(app); mkdirSync(task, { recursive: true });
    g(app, 'init', '-q', '-b', 'main');
    writeFileSync(join(app, '.gitignore'), 'node_modules\n.env\ne2e-results/\n*.local\n'); g(app, 'add', '-A'); g(app, 'commit', '-qm', 'base');
    const make = (n) => {
      const worktree = join(t, `app-${n}`);
      g(app, 'worktree', 'add', '-q', '-b', `feature/${n}`, worktree);
      g(worktree, 'commit', '-q', '--allow-empty', '-m', n);
      return { main: app, worktree, branch: `feature/${n}`, merged: g(worktree, 'rev-parse', 'HEAD') };
    };
    const calls = [];
    const fake = { inventory: () => ({ containers: [], volumes: [], networks: [] }), images: () => [], docker: (a) => calls.push(a), servers: () => [], stop: async () => {} };
    let text = '';
    const go = async (input, apply, sys = fake) => { text = ''; return main(input, apply, sys, (l) => { text += l + '\n'; }); };

    const ok = make('ok'), ahead = make('ahead'), dirty = make('dirty'), open = { ...make('open'), merged: null };
    g(ahead.worktree, 'commit', '-q', '--allow-empty', '-m', 'late work');
    writeFileSync(join(dirty.worktree, 'new.txt'), 'x'); writeFileSync(join(ok.worktree, '.env'), 'x');
    mkdirSync(join(ok.worktree, '.specify')); writeFileSync(join(ok.worktree, DISPOSABLE), '{}');
    mkdirSync(join(ok.worktree, 'tests', 'e2e-results'), { recursive: true });
    for (const f of ['e2e-results/r.html', 'mine.local']) writeFileSync(join(ok.worktree, 'tests', f), 'x');
    const workspace = join(t, '043-csv.code-workspace');
    writeFileSync(workspace, JSON.stringify({ folders: [{ path: 'app-ok' }, { path: 'app-dirty' }, { path: 'tasks/043-csv' }] }));

    await go({ task, workspace, repos: [ok] }, false);
    assert.match(text, /LOST .*\.env/); assert.match(text, /LOST .*tests\/mine\.local/); assert.match(text, /report +tests\/e2e-results /); assert(existsSync(ok.worktree)); // a dry run removes nothing
    assert.equal(await go({ task, workspace, repos: [ok, ahead, dirty, open] }, true), false);
    assert.match(text, /not in the merged MR: \w+ late work/); assert.match(text, /1 uncommitted or untracked: new\.txt/); assert.match(text, /the MR is not merged/);
    assert(!existsSync(ok.worktree) && existsSync(ahead.worktree) && existsSync(dirty.worktree) && existsSync(open.worktree) && existsSync(workspace));
    assert.equal(attempt('git', ['-C', app, 'rev-parse', '-q', '--verify', 'refs/heads/feature/ok']), undefined);
    assert.equal(await go({ repos: [{ ...ok, worktree: app, branch: 'main' }] }, true), false); assert(existsSync(app));

    // The second run, after the user fixed the dirty one and deleted a folder by hand.
    rmSync(join(dirty.worktree, 'new.txt')); rmSync(dirty.worktree, { recursive: true });
    assert.equal(await go({ task, workspace, repos: [ok, dirty] }, true), true, text);
    assert(!existsSync(workspace) && existsSync(task));
    assert.equal(attempt('git', ['-C', app, 'rev-parse', '-q', '--verify', 'refs/heads/feature/dirty']), undefined);

    // A failed docker step keeps the worktree.
    const last = make('last');
    const stuck = { ...fake, inventory: () => ({ containers: [], volumes: [{ name: 'v', project: 'app-last' }], networks: [] }), docker: () => { throw new Error('volume is in use'); } };
    assert.equal(await go({ repos: [last] }, true, stuck), false); assert.match(text, /volume is in use/); assert(existsSync(last.worktree));

    // A real server in the worktree, in its own process group.
    if (attempt('lsof', ['-v']) !== undefined) {
      const child = spawn(process.execPath, ['-e', 'require("http").createServer().listen(0,()=>console.log("up"))'], { cwd: last.worktree, detached: true, stdio: ['ignore', 'pipe', 'ignore'] });
      await new Promise((r) => child.stdout.once('data', r));
      assert.equal(await go({ repos: [last] }, true, { ...fake, servers: system.servers, stop: system.stop }), true, text);
      assert.match(text, /server +ports \d+/); assert(!existsSync(last.worktree));
    }
  } finally { rmSync(t, { recursive: true, force: true }); }
  console.log('self-test ok');
}

const [arg, flag] = process.argv.slice(2);
if (arg === '--self-test') await selfTest();
else {
  let input;
  try { input = JSON.parse(arg); } catch { console.error('Give the task as one JSON object. See the top of this file.'); process.exit(1); }
  const errors = check(input);
  if (flag !== undefined && flag !== '--apply') errors.push(`unknown option: ${flag}`);
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  process.chdir(input.repos[0].main);
  if (!(await main(input, flag === '--apply'))) process.exitCode = 2;
}
