import test from 'node:test';
import assert from 'node:assert/strict';

import {
  correctLookAlikes,
  formatPlate,
  isPlateShaped,
  normalizeDisplay,
  normalizeInput,
  normalizeKey,
  pickCandidate,
} from '../src/utils/plate.ts';

test('normalizeDisplay uppercases, separates, and collapses', () => {
  assert.equal(normalizeDisplay('  ag   2119-kc '), 'AG 2119 KC');
  assert.equal(normalizeDisplay('AG2119KC'), 'AG2119KC');
  assert.equal(normalizeDisplay('b 1234\txyz'), 'B 1234 XYZ');
});

test('normalizeInput keeps a trailing space while typing', () => {
  assert.equal(normalizeInput('ag 2'), 'AG 2');
  assert.equal(normalizeInput('ag '), 'AG ');
});

test('normalizeKey keeps alphanumerics only', () => {
  assert.equal(normalizeKey('ag-2119 kc'), 'AG2119KC');
  assert.equal(normalizeKey('  '), '');
});

test('isPlateShaped follows 1-2 letters, 1-4 digits, 0-3 letters', () => {
  assert.equal(isPlateShaped('AG2119KC'), true);
  assert.equal(isPlateShaped('B 9101 QAA'), true);
  assert.equal(isPlateShaped('AB123'), true);
  assert.equal(isPlateShaped('AB12345C'), false);
  assert.equal(isPlateShaped('ABC123'), false);
  assert.equal(isPlateShaped('AG2119KCXZ'), false);
  assert.equal(isPlateShaped(''), false);
});

test('formatPlate spaces a valid key and leaves invalid input readable', () => {
  assert.equal(formatPlate('AG2119KC'), 'AG 2119 KC');
  assert.equal(formatPlate('B9101QAA'), 'B 9101 QAA');
  assert.equal(formatPlate('AB123'), 'AB 123');
  assert.equal(formatPlate('ABC123'), 'ABC123');
});

test('correctLookAlikes fixes O and I only inside the digit group', () => {
  assert.equal(correctLookAlikes('AG 2II9 KC'), 'AG 2119 KC');
  assert.equal(correctLookAlikes('AG O119 KC'), 'AG 0119 KC');
  assert.equal(correctLookAlikes('AG 2119 KC'), 'AG 2119 KC');
  // Letters in the prefix/suffix must not be rewritten.
  assert.equal(correctLookAlikes('OI 2119 KC'), 'OI 2119 KC');
});

const ocr = (...lines) => ({
  text: lines.map((line) => line.text).join('\n'),
  blocks: [{ lines }],
});

test('pickCandidate ignores street and date lines', () => {
  const result = ocr(
    { text: 'Jl. Melati No. 12' },
    { text: 'AG 2119 KC' },
    { text: '01-19' },
  );
  assert.equal(pickCandidate(result), 'AG 2119 KC');
});

test('pickCandidate prefers the plate closest to the crop center', () => {
  const result = ocr(
    { text: 'AB 1111 CD', frame: { top: 0, left: 0, width: 100, height: 20 } },
    { text: 'AG 2119 KC', frame: { top: 90, left: 150, width: 100, height: 20 } },
  );
  assert.equal(pickCandidate(result, { width: 400, height: 200 }), 'AG 2119 KC');
});

test('pickCandidate returns null when OCR has no plate', () => {
  assert.equal(pickCandidate(ocr({ text: 'Jl. Melati' }, { text: '2026' })), null);
});

test('pickCandidate falls back to result.text when blocks have no lines', () => {
  const result = { text: 'AG 2119 KC', blocks: [] };
  assert.equal(pickCandidate(result), 'AG 2119 KC');
});
