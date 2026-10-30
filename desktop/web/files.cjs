const fs = require('node:fs/promises');
const path = require('node:path');

const MAX_BYTES = 200 * 1024;
const BLOCKED_DIRS = new Set(['.git', 'node_modules', '.ssh', '.aws', '.cache', 'dist', 'build']);
function validateRelative(value) {
  if (typeof value !== 'string' || !value || value.includes('\\') || value.includes('\0') || path.isAbsolute(value)) throw new Error('Ruta no válida');
  const parts = value.split('/');
  if (parts.some(p => !p || p === '.' || p === '..' || BLOCKED_DIRS.has(p) || p.startsWith('.env') || /\.(pem|key|p12|pfx)$/i.test(p) || /^(credentials|id_rsa|id_ed25519)$/i.test(p))) throw new Error('Ruta restringida');
  return parts;
}
async function resolveSafe(root, relative, allowMissing = false) {
  const parts = validateRelative(relative);
  const canonical = await fs.realpath(root);
  let current = canonical;
  for (let i = 0; i < parts.length; i++) {
    current = path.join(current, parts[i]);
    try {
      const stat = await fs.lstat(current);
      if (stat.isSymbolicLink()) throw new Error('No se permiten enlaces simbólicos');
      if (i < parts.length - 1 && !stat.isDirectory()) throw new Error('La carpeta no existe');
    } catch (e) {
      if (!(allowMissing && i === parts.length - 1 && e.code === 'ENOENT')) throw e;
    }
  }
  const inside = path.relative(canonical, current);
  if (!inside || inside.startsWith('..') || path.isAbsolute(inside)) throw new Error('Fuera de la carpeta autorizada');
  return current;
}
async function listFiles(root, relative = '') {
  const base = relative ? await resolveSafe(root, relative) : await fs.realpath(root);
  const entries = await fs.readdir(base, { withFileTypes: true });
  return entries.filter(e => {
    try { validateRelative(e.name); return !e.isSymbolicLink() && (e.isDirectory() || e.isFile()); } catch { return false; }
  }).sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name)).slice(0, 300).map(e => ({ name: e.name, path: relative ? `${relative}/${e.name}` : e.name, directory: e.isDirectory() }));
}
async function readText(root, relative) {
  const file = await resolveSafe(root, relative);
  const handle = await fs.open(file, 'r');
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error('Solo archivos de texto de hasta 200 KB');
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    if (bytesRead > MAX_BYTES || buffer.subarray(0, bytesRead).includes(0)) throw new Error('Archivo binario o demasiado grande');
    return buffer.subarray(0, bytesRead).toString('utf8');
  } finally { await handle.close(); }
}
async function writeText(root, relative, text, expected) {
  if (typeof text !== 'string' || Buffer.byteLength(text) > MAX_BYTES) throw new Error('El archivo supera 200 KB');
  const target = await resolveSafe(root, relative, true);
  if (expected === null) {
    await fs.writeFile(target, text, { encoding: 'utf8', flag: 'wx' });
  } else {
    if (await readText(root, relative) !== expected) throw new Error('El archivo cambió: vuelve a abrirlo antes de guardar');
    const backup = `${target}.isabot-backup-${Date.now()}`;
    await fs.copyFile(target, backup, require('node:fs').constants.COPYFILE_EXCL);
    await fs.writeFile(target, text, 'utf8');
  }
}
module.exports = { validateRelative, resolveSafe, listFiles, readText, writeText, MAX_BYTES };