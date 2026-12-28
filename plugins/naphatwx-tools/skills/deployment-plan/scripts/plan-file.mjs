#!/usr/bin/env node
// Reads and writes the data inside a plan page, so its base64 images never pass through the chat.
//   node plan-file.mjs read <plan.html>       print the plan JSON (image keys on stderr)
//   node plan-file.mjs write <plan.html> <plan.json> [<key>=<image file> ...]
//       fill the newest template; images already in <plan.html> stay while a step uses them
//   node plan-file.mjs images <plan.html> <folder>   save the plan's images as files, to look at them
//   node plan-file.mjs --self-test
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TEMPLATE = join(dirname(fileURLToPath(import.meta.url)), '../assets/deploy-plan-template.html');
const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

// Each value runs up to the next top-level const. JSON has no raw line break inside a string, so none can match early.
function value(html, name) {
  const found = html.match(new RegExp(`^const ${name} = (?:/\\*\\w+\\*/)?([\\s\\S]*?);\\s*^(?://.*\\s*^)*const `, 'm'));
  return found ? JSON.parse(found[1]) : undefined;
}

export function read(html) {
  const plan = value(html, 'DATA');
  if (!plan) throw new Error('no plan data in this file');
  return { plan, images: value(html, 'IMAGES') ?? {} };
}

export function write(template, plan, images) {
  if (!plan?.id || !Array.isArray(plan.phases)) throw new Error('the plan needs "id" and "phases"');
  const steps = plan.phases.flatMap((phase) => phase.steps);
  const both = steps.filter((step) => step.done && step.open);
  if (both.length) throw new Error('"done" and "open" on the same step: ' + both.map((step) => step.text).join('; '));
  const evidence = steps.flatMap((step) => step.evidence ?? []);
  if (evidence.some((item) => !item.image || !item.caption)) throw new Error('every evidence item needs "image" and "caption"');
  const used = [...new Set(evidence.map((item) => item.image))];
  const missing = used.filter((key) => !Object.hasOwn(images, key));
  if (missing.length) throw new Error('no image for: ' + missing.join(', '));
  const kept = Object.fromEntries(used.map((key) => [key, images[key]]));
  const fill = (html, marker, data) => {
    if (!html.includes(marker)) throw new Error(`marker ${marker} not found in the template`);
    return html.replace(marker, () => JSON.stringify(data).replace(/</g, '\\u003c'));
  };
  return {
    html: fill(fill(template, '/*__PLAN_DATA__*/null', plan), '/*__PLAN_IMAGES__*/{}', kept),
    used,
    dropped: Object.keys(images).filter((key) => !used.includes(key)),
  };
}

function selfTest() {
  const template = readFileSync(TEMPLATE, 'utf8');
  const step = (extra) => ({ text: 'Do </script> $& it;\nconst x', ...extra });
  const plan = { id: 'x', phases: [{ key: 'pre', title: 'Pre', steps: [step({ done: true, evidence: [{ image: 'a', caption: 'A' }] }), step({ evidence: [{ image: 'a', caption: 'A' }] })] }] };
  const first = write(template, plan, { a: 'data:image/png;base64,AA==', b: 'data:,' });
  assert.deepEqual(first.dropped, ['b']);
  assert.deepEqual(read(first.html), { plan, images: { a: 'data:image/png;base64,AA==' } });
  // A page from before images existed, with hand-indented JSON
  const old = `<script>\nconst DATA = ${JSON.stringify(plan, null, 2)};\n\nconst createElement = 1;\n</script>`;
  assert.deepEqual(read(old), { plan, images: {} });
  assert.throws(() => write(template, plan, {}), /no image for: a/);
  assert.throws(() => write(template, { id: 'x', phases: [{ steps: [{ text: 't', done: true, open: 'o' }] }] }, {}), /same step/);
  assert.throws(() => read(template), /no plan data/);
  const dir = mkdtempSync(join(tmpdir(), 'plan-file-'));
  try {
    writeFileSync(join(dir, 'plan.json'), JSON.stringify(plan));
    writeFileSync(join(dir, 'a.png'), 'x');
    main(['write', join(dir, 'new/plan.html'), join(dir, 'plan.json'), `a=${join(dir, 'a.png')}`]);
    main(['write', join(dir, 'new/plan.html'), join(dir, 'plan.json')]);
    assert.equal(read(readFileSync(join(dir, 'new/plan.html'), 'utf8')).images.a, 'data:image/png;base64,eA==');
  } finally { rmSync(dir, { recursive: true }); }
  console.log('ok');
}

function main([command, file, target, ...added]) {
  if (command === '--self-test') return selfTest();
  if (command === 'read' && file) {
    const { plan, images } = read(readFileSync(file, 'utf8'));
    console.log(JSON.stringify(plan, null, 2));
    console.error('images: ' + (Object.keys(images).join(', ') || 'none'));
  } else if (command === 'images' && target) {
    mkdirSync(target, { recursive: true });
    for (const [key, uri] of Object.entries(read(readFileSync(file, 'utf8')).images)) {
      const [, type, data] = uri.match(/^data:(image\/\w+);base64,(.*)$/s);
      const path = join(target, key.replace(/[^\w-]/g, '_') + Object.keys(TYPES).find((ext) => TYPES[ext] === type));
      writeFileSync(path, Buffer.from(data, 'base64'));
      console.log(path);
    }
  } else if (command === 'write' && target) {
    const images = existsSync(file) ? read(readFileSync(file, 'utf8')).images : {};
    for (const pair of added) {
      const at = pair.indexOf('=');
      const [key, path] = [pair.slice(0, at), pair.slice(at + 1)];
      const type = TYPES[extname(path).toLowerCase()];
      if (at < 1 || !type) throw new Error(`expected <key>=<png, jpg or webp file>, got: ${pair}`);
      images[key] = `data:${type};base64,` + readFileSync(path).toString('base64');
    }
    const result = write(readFileSync(TEMPLATE, 'utf8'), JSON.parse(readFileSync(target, 'utf8')), images);
    mkdirSync(dirname(file), { recursive: true });
    // Write beside it, then swap: a failed write never costs the user the old plan
    writeFileSync(file + '.tmp', result.html);
    renameSync(file + '.tmp', file);
    console.log(`wrote ${file} (images: ${result.used.join(', ') || 'none'}${result.dropped.length ? '; dropped unused: ' + result.dropped.join(', ') : ''})`);
  } else throw new Error('usage: plan-file.mjs read <plan.html> | write <plan.html> <plan.json> [<key>=<image file> ...] | images <plan.html> <folder>');
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try { main(process.argv.slice(2)); } catch (error) { console.error(error.message); process.exit(1); }
}
