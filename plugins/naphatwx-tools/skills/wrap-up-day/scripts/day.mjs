#!/usr/bin/env node
// One local day of work: Claude Code sessions (~/.claude/projects/*/*.jsonl) and the user's git commits,
// grouped by workspace (the main repo of each session's folder; worktrees fold into their repo).
// --repo adds a repo that has no session that day, so its commits still count.
// Usage: node day.mjs [--date YYYY-MM-DD] [--repo <path> ...]   (default today)   |   node day.mjs --self-test
import { readdirSync, readFileSync, statSync, existsSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { join, basename, dirname, resolve } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const IDLE_MIN = 15; // a longer wait before a human prompt is a break, not work
const TOOL_MAX_MIN = 60; // a longer wait for a tool result is likely a forgotten permission prompt
const SKIP_COMMANDS = ['/clear', '/model', '/plugin', '/reload-plugins', '/resume', '/exit'];
const NOT_HUMAN = /^(Another Claude session sent a message|Base directory for this skill|This session is being continued|\[Request interrupted)/;
const round = (n) => Math.round(n * 10) / 10;
const hhmm = (t) => new Date(t).toTimeString().slice(0, 5); // local time
const arg = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : undefined);

export function promptText(e) {
  if (e.isMeta) return undefined;
  const c = e.message?.content;
  const text = typeof c === 'string' ? c : Array.isArray(c) ? c.find((p) => p.type === 'text')?.text : undefined;
  if (!text) return undefined;
  const cmd = text.match(/<command-name>([^<]+)<\/command-name>[\s\S]*?<command-args>([^<]*)/);
  if (cmd) return SKIP_COMMANDS.includes(cmd[1]) ? undefined : `${cmd[1]} ${cmd[2]}`.trim();
  if (text.startsWith('<') || NOT_HUMAN.test(text)) return undefined;
  return text.replace(/\s+/g, ' ').slice(0, 300);
}

// Entries inside [from, to), each uuid once (a resumed session copies its history into a new file).
export function entries(lines, from, to, seen = new Set()) {
  const out = [];
  for (const line of lines) {
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    if ((e.type !== 'user' && e.type !== 'assistant') || !e.timestamp || e.isSidechain) continue;
    const t = new Date(e.timestamp);
    if (t < from || t >= to) continue;
    if (e.uuid && seen.has(e.uuid)) continue;
    if (e.uuid) seen.add(e.uuid);
    out.push(e);
  }
  return out.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

export function parseSession(list) {
  const s = { id: list[0].sessionId, cwd: list[0].cwd, branches: new Set(), start: hhmm(list[0].timestamp), end: hhmm(list.at(-1).timestamp), sortKey: list[0].timestamp, activeMin: 0, prompts: [], skills: [], toolErrors: 0, interrupts: 0, intervals: [] };
  let last;
  let current;
  for (const e of list) {
    const t = new Date(e.timestamp);
    if (e.gitBranch && e.gitBranch !== 'HEAD') s.branches.add(e.gitBranch);
    const text = e.type === 'user' ? promptText(e) : undefined;
    if (last) {
      const gap = (t - last) / 60000;
      if (gap > 0 && gap <= (text ? IDLE_MIN : TOOL_MAX_MIN)) {
        s.activeMin += gap;
        s.intervals.push([last.getTime(), t.getTime()]);
        if (current) current.min += gap;
      }
    }
    last = t;
    const content = Array.isArray(e.message?.content) ? e.message.content : [];
    if (e.type === 'user') {
      if (text) s.prompts.push((current = { t: hhmm(t), text, min: 0 }));
      for (const p of content) if (p.type === 'tool_result' && p.is_error) s.toolErrors++;
      if (JSON.stringify(e.message?.content ?? '').includes('[Request interrupted')) s.interrupts++;
    } else {
      for (const p of content) if (p.type === 'tool_use' && p.name === 'Skill') s.skills.push(p.input?.skill);
    }
  }
  s.activeMin = round(s.activeMin);
  for (const p of s.prompts) p.min = round(p.min);
  return { ...s, branches: [...s.branches] };
}

// Parallel sessions share wall time: merge their intervals so each minute counts once.
export function unionMin(intervals) {
  const merged = [];
  for (const [a, b] of [...intervals].sort((x, y) => x[0] - y[0])) {
    const top = merged.at(-1);
    if (top && a <= top[1]) top[1] = Math.max(top[1], b);
    else merged.push([a, b]);
  }
  return round(merged.reduce((sum, [a, b]) => sum + (b - a) / 60000, 0));
}

const git = (cwd, ...a) => execFileSync('git', ['-C', cwd, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

// The main repo of a folder; a worktree resolves to the repo it belongs to. Not a repo → the folder itself.
// A deleted worktree resolves through its nearest folder that still exists (`<repo>.worktrees/x` → `<repo>`).
function workspaceOf(cwd) {
  let dir = cwd;
  while (!existsSync(dir) && dirname(dir) !== dir) dir = dirname(dir);
  for (const d of dir === cwd ? [dir] : [dir, dir.replace(/\.worktrees$/, '')]) {
    try {
      const common = git(d, 'rev-parse', '--path-format=absolute', '--git-common-dir');
      return { root: basename(common) === '.git' ? dirname(common) : common, repo: true };
    } catch { /* try the next */ }
  }
  return { root: cwd, repo: false };
}

function main() {
  const today = new Date().toLocaleDateString('sv');
  const date = arg('date') ?? today;
  const from = new Date(`${date}T00:00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(from)) throw new Error(`--date must be YYYY-MM-DD, got ${date}`);
  const to = new Date(from.getTime() + 864e5);
  const root = join(homedir(), '.claude', 'projects');
  const seen = new Set();
  const sessions = [];
  for (const dir of existsSync(root) ? readdirSync(root) : []) {
    for (const file of readdirSync(join(root, dir)).filter((f) => f.endsWith('.jsonl'))) {
      const path = join(root, dir, file);
      if (statSync(path).mtime < from) continue; // untouched since before the day
      const list = entries(readFileSync(path, 'utf8').split('\n'), from, to, seen);
      if (list.length) sessions.push(parseSession(list));
    }
  }

  // `git status` shows only now, so a past day gets no count.
  const uncommitted = (cwd) => (date === today ? git(cwd, 'status', '--porcelain').split('\n').filter(Boolean).length : undefined);
  const spaces = {};
  const cache = {};
  for (const s of sessions.sort((a, b) => a.sortKey.localeCompare(b.sortKey))) {
    const ws = (cache[s.cwd] ??= s.cwd ? workspaceOf(s.cwd) : { root: s.cwd, repo: false });
    (spaces[ws.root] ??= { workspace: basename(ws.root), root: ws.root, repo: ws.repo, sessions: [] }).sessions.push(s);
  }
  for (const path of process.argv.flatMap((a, i) => (a === '--repo' ? [process.argv[i + 1]] : []))) {
    const ws = workspaceOf(resolve(path));
    if (!ws.repo) throw new Error(`--repo is not a git repo: ${path}`);
    if (!spaces[ws.root]) spaces[ws.root] = { workspace: basename(ws.root), root: ws.root, repo: true, sessions: [], uncommitted: uncommitted(resolve(path)) };
  }
  for (const w of Object.values(spaces)) {
    w.activeMin = unionMin(w.sessions.flatMap((s) => s.intervals));
    w.commits = [];
    if (!w.repo) continue;
    try {
      const email = git(w.root, 'config', 'user.email');
      const out = git(w.root, 'log', '--all', `--author=${email}`, `--since=${from.toISOString()}`, `--until=${to.toISOString()}`,
        '--date=format-local:%H:%M', '--pretty=%h|%ad|%D|%s', '--shortstat');
      for (const block of out.split(/\n(?=[0-9a-f]{7,}\|)/).filter(Boolean)) {
        const [head, stat = ''] = block.split('\n').filter(Boolean);
        const [hash, time, refs, ...subject] = head.split('|');
        w.commits.push({ hash, time, refs, subject: subject.join('|'), stat: stat.trim() });
      }
      w.commits.reverse();
    } catch { /* no commits or no git user */ }
  }
  const all = sessions.flatMap((s) => s.intervals);
  const dirty = {};
  for (const s of sessions) {
    delete s.intervals;
    delete s.sortKey;
    // Per checkout: a worktree has its own.
    try { s.uncommitted = dirty[s.cwd] ??= uncommitted(s.cwd); } catch { /* not a repo */ }
  }
  const workspaces = Object.values(spaces).sort((a, b) => b.activeMin - a.activeMin);
  process.stdout.write(JSON.stringify({ date, activeMin: unionMin(all), sessionCount: sessions.length, workspaces }, null, 1) + '\n');
}

function selfTest() {
  const at = (m) => new Date(Date.UTC(2026, 0, 1, 9, m)).toISOString();
  const row = (type, m, content, uuid) => ({ type, timestamp: at(m), cwd: '/r', gitBranch: 'feat', sessionId: 's1', uuid, message: { content } });
  const list = [
    row('user', 0, 'add csv export', 'a'),
    row('assistant', 5, [{ type: 'tool_use', name: 'Skill', input: { skill: 'x:grilling' } }], 'b'),
    row('user', 10, [{ type: 'tool_result', is_error: true }], 'c'),
    row('user', 50, 'implement', 'd'), // 40 min before a human prompt: a break
    row('user', 55, '<command-name>/clear</command-name><command-args></command-args>', 'e'),
  ].map((e) => JSON.stringify(e));
  const day = [new Date(Date.UTC(2026, 0, 1)), new Date(Date.UTC(2026, 0, 2))];
  const seen = new Set();
  const s = parseSession(entries(list, ...day, seen));
  assert.equal(s.activeMin, 15);
  assert.deepEqual(s.prompts.map((p) => [p.text, p.min]), [['add csv export', 10], ['implement', 5]]);
  assert.deepEqual(s.skills, ['x:grilling']);
  assert.equal(s.toolErrors, 1);
  assert.equal(entries(list, ...day, seen).length, 0); // a resumed copy is read once
  assert.equal(entries(list, new Date(Date.UTC(2026, 0, 2)), new Date(Date.UTC(2026, 0, 3))).length, 0);
  assert.equal(unionMin([[0, 6e5], [3e5, 6e5]]), 10);
  const tmp = mkdtempSync(join(tmpdir(), 'day-'));
  try {
    const repo = join(tmp, 'r');
    mkdirSync(join(repo, '.claude'), { recursive: true });
    mkdirSync(join(tmp, 'r.worktrees'));
    execFileSync('git', ['init', '-q', repo]);
    const real = workspaceOf(repo).root;
    assert.equal(workspaceOf(join(repo, '.claude', 'worktrees', 'gone')).root, real);
    assert.equal(workspaceOf(join(tmp, 'r.worktrees', 'gone')).root, real);
    assert.equal(workspaceOf(join(tmp, 'other', 'gone')).repo, false);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  process.stdout.write('self-test ok\n');
}

if (process.argv.includes('--self-test')) selfTest();
else main();
