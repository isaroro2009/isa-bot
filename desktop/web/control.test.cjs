const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateAction } = require('./control.cjs');
test('PC actions reject arbitrary commands and invalid keys', () => {
  assert.throws(() => validateAction({ type: 'shell', command: 'anything' }, 100, 100));
  assert.throws(() => validateAction({ type: 'key', key: 'Super' }, 100, 100));
});
test('clicks must remain inside the screen', () => {
  assert.throws(() => validateAction({ type: 'click', x: 100, y: 0 }, 100, 100));
  assert.throws(() => validateAction({ type: 'click', x: -1, y: 0 }, 100, 100));
  assert.deepEqual(validateAction({ type: 'click', x: 99, y: 0 }, 100, 100), { type: 'click', x: 99, y: 0 });
});