const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { resolveSafe, readText, writeText, listFiles } = require('./files.cjs');
async function fixture(fn) {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'isa-files-'));
  const root = path.join(base, 'project'); await fs.mkdir(root);
  try { await fn(root, base); } finally { await fs.rm(base, { recursive: true, force: true }); }
}
test('files stay inside the chosen project folder', () => fixture(async root => {
  await assert.rejects(resolveSafe(root, '../outside.txt', true));
  await assert.rejects(resolveSafe(root, '/tmp/outside.txt', true));
}));
test('symlinks cannot escape the chosen folder', () => fixture(async (root, base) => {
  await fs.symlink(base, path.join(root, 'escape'));
  await assert.rejects(resolveSafe(root, 'escape/secret.txt', true));
}));
test('credentials are excluded from reading and listing', () => fixture(async root => {
  await fs.writeFile(path.join(root, '.env'), 'secret');
  await assert.rejects(readText(root, '.env'));
  assert.deepEqual(await listFiles(root), []);
}));
test('editing keeps the original and rejects stale content', () => fixture(async root => {
  await writeText(root, 'book.txt', 'original', null);
  await writeText(root, 'book.txt', 'edited', 'original');
  assert.equal(await readText(root, 'book.txt'), 'edited');
  const backup = (await fs.readdir(root)).find(name => name.includes('.isabot-backup-'));
  assert.ok(backup); assert.equal(await fs.readFile(path.join(root, backup), 'utf8'), 'original');
  await assert.rejects(writeText(root, 'book.txt', 'lost', 'original'));
}));
test('new files never silently overwrite existing files', () => fixture(async root => {
  await writeText(root, 'story.txt', 'first', null);
  await assert.rejects(writeText(root, 'story.txt', 'second', null));
}));