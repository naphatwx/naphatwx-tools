#!/usr/bin/env node
// Reads Claude Code session transcripts (~/.claude/projects/*/*.jsonl) for one feature.
// Prints JSON: each session's prompts with the minutes spent on each, skills, tool counts, errors,
// and, for a ship-task task, the minutes per ship-task phase (from the plan.md status-line edits).
// Usage: node sessions.mjs --repo <abs path> [--repo <worktree>] [--task <NNN-slug>] [--since <ISO>] [--until <ISO>] [--branch <name>]
//        node sessions.mjs --self-test
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import assert from 'node:assert/strict';

const IDLE_MIN = 15; // a longer wait before a human prompt is a break, not work
const TOOL_MAX_MIN = 60; // a longer wait for a tool result is likely a forgotten permission prompt
const SKIP_COMMANDS = ['/clear', '/model', '/plugin', '/reload-plugins', '/resume'];
const PHASES = { 1: 'Plan', 2: 'Code', checkpoint: 'Checkpoint', 3: 'Review', 4: 'Tests', 5: 'Docs', 6: 'Pre-merge', done: 'Done' };
const PHASE_RE = /Phase: (1|2|checkpoint|3|4|5|6|done)\b/g;

const under = (cwd, repos) => repos.some((repo) => cwd === repo || (cwd ?? '').startsWith(repo + '/'));
const round = (n) => Math.round(n * 10) / 10;

function args(name) {
  return process.argv.flatMap((a, i) => (a === `--${name}` ? [process.argv[i + 1]] : []));
}

// Not typed by the user: skill bodies, sub-agent hand-backs, other system-made user turns.
const NOT_HUMAN = /^(Another Claude session sent a message|Base directory for this skill|This session is being continued|\[Request interrupted)/;

function promptText(entry) {
  if (entry.isMeta) return undefined;
  const c = entry.message?.content;
  const text = typeof c === 'string' ? c : Array.isArray(c) ? c.find((p) => p.type === 'text')?.text : undefined;
  if (!text) return undefined;
  const cmd = text.match(/<command-name>([^<]+)<\/command-name>[\s\S]*?<command-args>([^<]*)/);
  if (cmd) return SKIP_COMMANDS.includes(cmd[1]) ? undefined : `${cmd[1]} ${cmd[2]}`.trim();
  if (text.startsWith('<') || NOT_HUMAN.test(text)) return undefined;
  return text.replace(/\s+/g, ' ').slice(0, 200);
}

// A status-line write: Edit new_string, Write content, or a Bash command touching <tasks folder>/<NNN-slug>/plan.md
// (ship-task) or specs/<NNN-slug>/status.md (ship-task-with-speckit, whose plan.md is Spec Kit's).
// The task number can change in Phase 6, so the slug (without NNN) identifies the task.
export function phaseMark(toolUse, slug) {
  const input = toolUse.input ?? {};
  const text = input.new_string ?? input.content ?? input.command ?? '';
  const where = (input.file_path ?? '') + ' ' + (input.command ?? '');
  // The ship-task folder can have any name (set per device), so any parent folder counts.
  const task = where.match(/([^/\s'"]+)\/\d+-([^/\s'"]+)/); // Bash may cd into the folder, then edit plain plan.md
  if (!task || !where.includes(task[1] === 'specs' ? 'status.md' : 'plan.md') || (slug && task[2] !== slug)) return undefined;
  const all = [...text.matchAll(PHASE_RE)];
  return all.length ? { slug: task[2], phase: all.at(-1)[1] } : undefined; // last match: sed 's/Phase: 1/Phase: 2/'
}

// A resumed session copies its history into the new file: `seen` (uuids) keeps each entry once.
// The user's prompt or Claude's tool call names the task. Tool output does not count: a git status
// or ls in an unrelated session also prints the tasks/ folder.
export function namesTask(e, slug) {
  if (e.type === 'user') return (promptText(e) ?? '').includes(slug);
  return (e.message?.content ?? []).some((p) => p.type === 'tool_use' && JSON.stringify(p.input ?? {}).includes(slug));
}

function entries(lines, seen = new Set()) {
  const out = [];
  for (const line of lines) {
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    if ((e.type !== 'user' && e.type !== 'assistant') || !e.timestamp || e.isSidechain) continue;
    if (e.uuid && seen.has(e.uuid)) continue;
    if (e.uuid) seen.add(e.uuid);
    out.push(e);
  }
  return out.sort((a, b) => a.timestamp.localeCompare(b.timestamp)); // resumed sessions append out of order
}

export function collectMarks(sessions, { repos, slug }) {
  const marks = [];
  for (const list of sessions) {
    for (const e of list) {
      if (e.type !== 'assistant' || !under(e.cwd, repos)) continue;
      for (const p of e.message?.content ?? []) {
        const mark = p.type === 'tool_use' && phaseMark(p, slug);
        if (mark) marks.push({ t: e.timestamp, ...mark });
      }
    }
  }
  return marks.sort((a, b) => a.t.localeCompare(b.t));
}

// Phase at time t: the last status-line write before it; before the first write the task is in Plan.
const phaseAt = (marks, t) => PHASES[marks.findLast((m) => m.t <= t)?.phase ?? 1];

// Parallel sessions share wall time: merge their working intervals so each minute counts once,
// then split the merged time at the status-line writes.
export function unionMinutes(intervals, marks = []) {
  const merged = [];
  for (const [a, b] of [...intervals].sort((x, y) => x[0] - y[0])) {
    const top = merged.at(-1);
    if (top && a <= top[1]) top[1] = Math.max(top[1], b);
    else merged.push([a, b]);
  }
  const cuts = marks.map((m) => new Date(m.t).getTime());
  const phaseMin = {};
  const days = {}; // local date → phase (or "Work") → minutes
  let activeMin = 0;
  for (const [a, b] of merged) {
    activeMin += (b - a) / 60000;
    const points = [a, ...cuts.filter((c) => c > a && c < b), b];
    for (let i = 1; i < points.length; i++) {
      const phase = marks.length ? phaseAt(marks, new Date(points[i - 1]).toISOString()) : 'Work';
      const min = (points[i] - points[i - 1]) / 60000;
      const day = (days[new Date(points[i - 1]).toLocaleDateString('sv')] ??= {});
      day[phase] = (day[phase] ?? 0) + min;
      if (marks.length) phaseMin[phase] = (phaseMin[phase] ?? 0) + min;
    }
  }
  for (const k in phaseMin) phaseMin[k] = round(phaseMin[k]);
  for (const d of Object.values(days)) for (const k in d) d[k] = round(d[k]);
  // Deep block: an unbroken stretch of work (no break over the idle cap) of 45+ minutes.
  const blocks = merged.map(([a, b]) => (b - a) / 60000);
  return { activeMin: round(activeMin), phaseMin, days, deepBlocks: blocks.filter((m) => m >= 45).length, longestBlockMin: round(Math.max(0, ...blocks)) };
}

// Keeps the entries in the window; each working minute goes to the prompt (and phase) it was spent on.
export function parseSession(list, { repos, since, until, branch, marks }) {
  const s = { id: undefined, cwd: undefined, branches: new Set(), start: undefined, end: undefined, activeMin: 0, phaseMin: {}, prompts: [], skills: [], tools: {}, toolErrors: 0, interrupts: 0, intervals: [] };
  let last;
  let current;
  for (const e of list) {
    const t = new Date(e.timestamp);
    if (t < since || t > until) continue;
    if (repos && !under(e.cwd, repos)) continue;
    if (branch && e.gitBranch !== branch) continue;
    s.id ??= e.sessionId;
    s.cwd ??= e.cwd;
    if (e.gitBranch) s.branches.add(e.gitBranch);
    s.start ??= e.timestamp;
    s.end = e.timestamp;
    const text = e.type === 'user' ? promptText(e) : undefined;
    if (last) {
      const gap = (t - last.at) / 60000;
      if (gap > 0 && gap <= (text ? IDLE_MIN : TOOL_MAX_MIN)) {
        s.activeMin += gap;
        s.intervals.push([last.at.getTime(), t.getTime()]);
        if (current) current.min += gap;
        if (marks?.length) {
          const phase = phaseAt(marks, last.ts);
          s.phaseMin[phase] = (s.phaseMin[phase] ?? 0) + gap;
        }
      }
    }
    last = { at: t, ts: e.timestamp };
    const content = Array.isArray(e.message?.content) ? e.message.content : [];
    if (e.type === 'user') {
      if (text) s.prompts.push((current = { t: e.timestamp, text, min: 0, ...(marks?.length ? { phase: phaseAt(marks, e.timestamp) } : {}) }));
      for (const p of content) if (p.type === 'tool_result' && p.is_error) s.toolErrors++;
      if (JSON.stringify(e.message?.content ?? '').includes('[Request interrupted')) s.interrupts++;
    } else {
      for (const p of content) {
        if (p.type !== 'tool_use') continue;
        s.tools[p.name] = (s.tools[p.name] ?? 0) + 1;
        if (p.name === 'Skill') s.skills.push({ t: e.timestamp, skill: p.input?.skill });
      }
    }
  }
  if (!s.start) return undefined;
  s.activeMin = round(s.activeMin);
  for (const k in s.phaseMin) s.phaseMin[k] = round(s.phaseMin[k]);
  for (const p of s.prompts) p.min = round(p.min);
  return { ...s, branches: [...s.branches] };
}

function main() {
  const repos = args('repo').map((r) => r.replace(/\/+$/, ''));
  if (!repos.length) throw new Error('--repo is required');
  const slug = args('task')[0]?.replace(/^\d+-/, '');
  const branch = args('branch')[0];
  const root = join(homedir(), '.claude', 'projects');
  const files = [];
  const seen = new Set();
  for (const dir of existsSync(root) ? readdirSync(root) : []) {
    for (const file of readdirSync(join(root, dir)).filter((f) => f.endsWith('.jsonl'))) {
      const list = entries(readFileSync(join(root, dir, file), 'utf8').split('\n'), seen);
      files.push(Object.assign(list, { mentions: !slug || list.some((e) => namesTask(e, slug)) }));
    }
  }

  const marks = slug ? collectMarks(files, { repos, slug }) : [];
  if (slug && !marks.length) throw new Error(`no status-line edits found for task *-${slug} under ${repos.join(', ')}`);
  // ship-task window: from the session that wrote the first status line to "done" (or now).
  let since = args('since')[0] && new Date(args('since')[0]);
  let until = args('until')[0] && new Date(args('until')[0]);
  if (marks.length) {
    const first = files.find((list) => list.some((e) => e.timestamp === marks[0].t));
    since ??= new Date(first?.find((e) => e.type === 'user' && e.timestamp > new Date(new Date(marks[0].t) - 864e5).toISOString())?.timestamp ?? marks[0].t);
    until ??= new Date(marks.findLast((m) => m.phase === 'done')?.t ?? Date.now());
  }
  since ??= new Date(0);
  until ??= new Date();

  const sessions = [];
  const elsewhere = {};
  for (const list of files) {
    // A shared checkout also holds other tasks' sessions: keep only the ones that name this task.
    const here = list.mentions && parseSession(list, { repos, since, until, branch, marks });
    if (here) sessions.push(here);
    // Time in other folders, or on other tasks in a shared checkout, shows context switching.
    const other = parseSession(list, { since, until });
    if (other && (!under(other.cwd, repos) || !list.mentions)) elsewhere[other.cwd] = round((elsewhere[other.cwd] ?? 0) + other.activeMin);
  }
  sessions.sort((a, b) => a.start.localeCompare(b.start));
  const union = unionMinutes(sessions.flatMap((s) => s.intervals), marks);
  for (const s of sessions) delete s.intervals;
  process.stdout.write(JSON.stringify({ repos, task: slug, branch, since, until, idleCapMin: IDLE_MIN, marks, ...union, sessions, elsewhere }, null, 1) + '\n');
}

function selfTest() {
  const at = (m) => new Date(Date.UTC(2026, 0, 1, 9, m)).toISOString();
  const row = (type, m, content) => ({ type, timestamp: at(m), cwd: '/r', gitBranch: 'feat', sessionId: 's1', message: { content } });
  const edit = (m, phase) => row('assistant', m, [{ type: 'tool_use', name: 'Edit', input: { file_path: '/r/tasks/043-csv-export/plan.md', old_string: 'Phase: 1', new_string: `- Phase: ${phase} · Apps: web` } }]);
  const list = [
    row('user', 0, '/naphatwx-tools:ship-task add csv export'),
    row('assistant', 5, [{ type: 'tool_use', name: 'Skill', input: { skill: 'x:grilling' } }]),
    row('user', 10, [{ type: 'tool_result', is_error: true }]),
    edit(12, 1),
    row('user', 50, 'implement'), // 38 min before a human prompt: a break, not counted
    edit(51, 2),
    row('assistant', 60, [{ type: 'tool_use', name: 'Agent' }]),
    row('user', 100, [{ type: 'tool_result' }]), // 40 min sub-agent run: counted
    edit(101, 'checkpoint'),
    row('user', 105, '<command-name>/clear</command-name><command-args></command-args>'),
  ];
  const all = { since: new Date(0), until: new Date(Date.UTC(2027, 0)) };
  const marks = collectMarks([list], { repos: ['/r'], slug: 'csv-export' });
  assert.deepEqual(marks.map((m) => m.phase), ['1', '2', 'checkpoint']);
  assert.equal(phaseMark({ input: { command: "sed -i 's/Phase: 2/Phase: 3/' tasks/009-csv-export/plan.md" } }, 'csv-export').phase, '3');
  assert.equal(phaseMark({ input: { file_path: '/r/tasks/043-other/plan.md', new_string: 'Phase: 2' } }, 'csv-export'), undefined);
  assert.equal(phaseMark({ input: { command: "cd /r/tasks/043-csv-export && sed -i 's/Phase: 4/Phase: 5/' plan.md" } }, 'csv-export').phase, '5');
  assert.equal(phaseMark({ input: { command: "cd /r/tasks/043-csv-export && sed -i 's/Phase: 4/Phase: 5/' log.md" } }, 'csv-export'), undefined);
  assert.equal(phaseMark({ input: { file_path: '/r/specs/043-csv-export/status.md', new_string: 'Phase: 3' } }, 'csv-export').phase, '3');
  assert.equal(phaseMark({ input: { file_path: '/r/specs/043-csv-export/plan.md', new_string: 'Phase: 3' } }, 'csv-export'), undefined);
  assert.equal(phaseMark({ input: { file_path: '/home/u/my-tasks/043-csv-export/plan.md', new_string: 'Phase: 6' } }, 'csv-export').phase, '6');
  const s = parseSession(list, { repos: ['/r'], ...all, marks });
  assert.equal(s.activeMin, 67);
  assert.deepEqual(s.phaseMin, { Plan: 13, Code: 50, Checkpoint: 4 });
  assert.deepEqual(s.prompts.map((p) => [p.text, p.min, p.phase]), [['/naphatwx-tools:ship-task add csv export', 12, 'Plan'], ['implement', 55, 'Plan']]);
  assert.equal(s.skills[0].skill, 'x:grilling');
  assert.equal(s.toolErrors, 1);
  assert.equal(parseSession(list, { repos: ['/'], ...all }), undefined); // '/' is not a prefix match for '/r'
  assert.ok(under('/r/sub', ['/r']) && !under('/rx', ['/r']));
  // two parallel sessions over the same 10 minutes count once; the Plan→Code write at minute 51 splits time
  assert.equal(unionMinutes([[0, 6e5], [3e5, 6e5]]).activeMin, 10);
  const blocks = unionMinutes([[0, 50 * 6e4], [60 * 6e4, 70 * 6e4]]);
  assert.deepEqual([blocks.deepBlocks, blocks.longestBlockMin], [1, 50]);
  const base = new Date(at(0)).getTime();
  assert.deepEqual(unionMinutes([[base + 50 * 6e4, base + 60 * 6e4], [base + 55 * 6e4, base + 58 * 6e4]], marks).phaseMin, { Plan: 1, Code: 9 });
  // a resumed copy of the same entries is read once
  const withIds = list.map((e, i) => JSON.stringify({ ...e, uuid: 'u' + i }));
  const seen = new Set();
  assert.equal(entries(withIds, seen).length, list.length);
  assert.equal(entries(withIds, seen).length, 0);
  assert.equal(promptText({ message: { content: 'Another Claude session sent a message: hi' } }), undefined);
  assert.ok(namesTask(edit(1, 2), 'csv-export'));
  assert.ok(!namesTask(row('user', 1, [{ type: 'tool_result', content: 'tasks/043-csv-export' }]), 'csv-export'));
  assert.equal(promptText({ isMeta: true, message: { content: 'skill text' } }), undefined);
  process.stdout.write('self-test ok\n');
}

if (process.argv.includes('--self-test')) selfTest();
else main();
