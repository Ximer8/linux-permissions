'use strict';

// Run with: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const P = require('../permissions-core.js');

const ALL_MODES = Array.from({ length: 512 }, (_, mode) => mode);

// Independent of the code under test: bit 8 (0o400) is owner read ... bit 0 (0o001) is other execute.
function checksFromMode(mode) {
  const c = {};
  P.KEYS.forEach((key, i) => { c[key] = Boolean(mode & (0o400 >> i)); });
  return c;
}

// Linux stat (GNU coreutils or uutils) supports -c; BSD/macOS stat does not.
function statSupportsFormat() {
  try {
    return execFileSync('stat', ['-c', '%a', __filename], { encoding: 'utf8' }).trim() !== '';
  } catch {
    return false;
  }
}

test('builder: octal output for every combination of the nine bits', () => {
  for (const mode of ALL_MODES) {
    const { str, oct } = P.fromChecks(checksFromMode(mode));
    assert.equal(oct, mode.toString(8).padStart(3, '0'));
    assert.match(str, /^-[r-][w-][x-][r-][w-][x-][r-][w-][x-]$/);
  }
});

test('builder output matches chmod and stat on a real file', { skip: !statSupportsFormat() && 'stat -c is not available' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'perm-test-'));
  try {
    const expected = new Map();
    for (const mode of ALL_MODES) {
      const { str, oct } = P.fromChecks(checksFromMode(mode));
      const file = path.join(dir, oct);
      fs.writeFileSync(file, '');
      fs.chmodSync(file, parseInt(oct, 8));
      expected.set(file, { str, oct });
    }
    const lines = execFileSync('stat', ['-c', '%n|%A|%a', ...expected.keys()], { encoding: 'utf8' }).trim().split('\n');
    assert.equal(lines.length, 512);
    for (const line of lines) {
      const [file, symbolic, octal] = line.split('|');
      const want = expected.get(file);
      assert.equal(symbolic, want.str, `stat %A for chmod ${want.oct}`);
      assert.equal(parseInt(octal, 8), parseInt(want.oct, 8), `stat %a for chmod ${want.oct}`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('octal converter agrees with the builder for 000-777', () => {
  for (const mode of ALL_MODES) {
    const fromDigits = P.fromDigits(mode >> 6, (mode >> 3) & 7, mode & 7);
    assert.deepEqual(fromDigits, P.fromChecks(checksFromMode(mode)));
  }
});

test('each digit is explained as a sum of 4, 2 and 1', () => {
  for (let d = 0; d <= 7; d++) {
    const parts = P.octalSum(d).split('+').map(Number);
    assert.equal(parts.reduce((a, b) => a + b, 0), d);
    assert.equal(P.octalBits(d), P.bitsToStr(d & 4, d & 2, d & 1));
    assert.equal(P.bitsToOct(d & 4, d & 2, d & 1), d);
  }
});

test('digit input outside 0-7 is clamped', () => {
  const cases = { '0': 0, '5': 5, '7': 7, '07': 7, '8': 7, '9': 7, '42': 7, '-1': 0, '': 0, 'abc': 0, '6.9': 6 };
  for (const [input, want] of Object.entries(cases)) {
    assert.equal(P.clampDigit(input), want, `input ${JSON.stringify(input)}`);
  }
});

test('loading a mode string into the builder round-trips, including the file type', () => {
  for (const mode of ALL_MODES) {
    const c = checksFromMode(mode);
    assert.deepEqual(P.checksFromString(P.fromChecks(c).str), c);
  }
  assert.equal(P.fromChecks(P.checksFromString('drwxr-x---'), 'd').str, 'drwxr-x---');
});

test('every row of the examples table has matching symbolic and octal values', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'permissions.html'), 'utf8');
  const rows = [...html.matchAll(/\{ p:'([-dlcbps][-rwx]{9})', oct:'(\d{3})'/g)];
  assert.ok(rows.length >= 9, `found ${rows.length} rows`);
  for (const [, str, oct] of rows) {
    assert.deepEqual(P.fromChecks(P.checksFromString(str), str[0]), { str, oct }, str);
  }
});
