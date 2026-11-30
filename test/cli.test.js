import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cli = join(root, 'cli', 'tessera.js');
const scratch = join(root, '.tmp', 'cli-tests');
const run = (args, cwd = root) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });

before(() => mkdirSync(scratch, { recursive: true }));
after(() => rmSync(scratch, { recursive: true, force: true }));

test('CLI help, version, list and info are useful', () => {
  const help = run(['--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /tessera render <recipe>/);
  assert.match(help.stdout, /--density/);
  assert.match(run(['--version']).stdout, /^1\.0\.0/);
  const list = run(['list']);
  assert.equal(list.status, 0);
  assert.match(list.stdout, /flux/);
  assert.match(list.stdout, /Palettes/);
  const info = run(['info', 'contours']);
  assert.equal(info.status, 0);
  assert.match(info.stdout, /marching squares/);
  assert.match(info.stdout, /Defaults/);
});

test('CLI render is byte-deterministic and honors output dimensions', () => {
  const output = join(scratch, 'nested', 'repeat.svg');
  const args = ['render', 'mosaic', '--seed', 'cli-repeat', '--width', '320', '--height', '200', '--palette', 'tide', '--output', output];
  const first = run(args);
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /Rendered mosaic/);
  const firstBytes = readFileSync(output, 'utf8');
  const second = run(args);
  assert.equal(second.status, 0, second.stderr);
  assert.equal(readFileSync(output, 'utf8'), firstBytes);
  assert.match(firstBytes, /width="320" height="200"/);
  const variedPath = join(scratch, 'varied.svg');
  assert.equal(run([...args.slice(0, 3), 'other-seed', ...args.slice(4), '--output', variedPath]).status, 0);
  assert.notEqual(readFileSync(variedPath, 'utf8'), firstBytes);
});

test('CLI creates a deterministic default output name', () => {
  const result = run(['render', 'constellation', '--seed', 'hello world', '--width', '120', '--height', '120'], scratch);
  assert.equal(result.status, 0, result.stderr);
  const svg = readFileSync(join(scratch, 'constellation-hello-world.svg'), 'utf8');
  assert.match(svg, /Signal Constellation/);
});

test('CLI rejects invalid recipes, options and numeric arguments', () => {
  const cases = [
    { args: ['render', 'missing'], match: /Unknown recipe/ },
    { args: ['render', 'flux', '--width', 'wide'], match: /Width must be a finite number/ },
    { args: ['render', 'flux', '--height', '12'], match: /Height must be an integer/ },
    { args: ['render', 'flux', '--density', '10'], match: /Density must be between/ },
    { args: ['render', 'flux', '--palette', 'invisible'], match: /Unknown palette/ },
    { args: ['render', 'flux', '--wat'], match: /Unknown option|unknown option/ },
    { args: ['dance'], match: /Unknown command/ },
    { args: ['info'], match: /Usage: tessera info/ },
  ];
  for (const { args, match } of cases) {
    const result = run(args);
    assert.equal(result.status, 1, args.join(' '));
    assert.match(result.stderr, match);
    assert.match(result.stderr, /--help/);
  }
});
