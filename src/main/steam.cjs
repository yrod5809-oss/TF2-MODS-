const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const RELATIVE = path.join('steamapps', 'common', 'Team Fortress 2', 'tf', 'custom');

function readRegistry(key) {
  try {
    const output = execFileSync('reg', ['query', key, '/v', 'SteamPath'], {
      encoding: 'utf8',
      windowsHide: true,
    });
    const line = output.split(/\r?\n/).find((l) => l.includes('REG_SZ'));
    const value = line?.split(/REG_SZ\s+/)[1]?.trim();
    return value || null;
  } catch {
    return null;
  }
}

function steamRoots() {
  const roots = [];
  for (const key of [
    'HKCU\\Software\\Valve\\Steam',
    'HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam',
    'HKLM\\SOFTWARE\\Valve\\Steam',
  ]) {
    const found = readRegistry(key);
    if (found) roots.push(found);
  }
  roots.push('C:\\Program Files (x86)\\Steam');
  roots.push('C:\\Program Files\\Steam');
  return [...new Set(roots)];
}

function libraryPaths(steamPath) {
  const result = [steamPath];
  const vdf = path.join(steamPath, 'steamapps', 'libraryfolders.vdf');
  try {
    const content = fs.readFileSync(vdf, 'utf8');
    for (const match of content.matchAll(/"path"\s+"([^"]+)"/g)) {
      result.push(match[1].replace(/\\\\/g, '\\'));
    }
  } catch {
    /* нет libraryfolders.vdf — проверяем только основной путь */
  }
  return [...new Set(result)];
}

function detectCustomPath() {
  const candidates = [];
  for (const root of steamRoots()) {
    for (const library of libraryPaths(root)) {
      candidates.push(path.join(library, RELATIVE));
    }
  }
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  return found || path.join(steamRoots()[0], RELATIVE);
}

function withExists(customPath) {
  return { path: customPath, exists: Boolean(customPath) && fs.existsSync(customPath) };
}

module.exports = { detectCustomPath, withExists };
