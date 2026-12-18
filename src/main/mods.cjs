const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { app } = require('electron');

const execFileAsync = promisify(execFile);

const ARCHIVE_EXTENSIONS = ['.zip', '.7z', '.rar'];

const META_FILE = 'tf2-mod-manager.json';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) TF2ModManager/0.1';

let extractZipModule;
async function getExtractZip() {
  if (!extractZipModule) extractZipModule = await import('extract-zip');
  return extractZipModule.default || extractZipModule;
}

function hash(value) {
  return crypto.createHash('sha1').update(value || 'mod').digest('hex').slice(0, 12);
}

function safeName(name) {
  const cleaned = String(name || 'tf2-mod')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || 'tf2-mod';
}

function uniqueDir(customPath, desired) {
  let name = desired;
  let counter = 1;
  while (fs.existsSync(path.join(customPath, name))) {
    name = `${desired}-${counter++}`;
  }
  return name;
}

async function listInstalled(customPath) {
  if (!customPath || !fs.existsSync(customPath)) return [];
  const entries = await fs.promises.readdir(customPath, { withFileTypes: true });
  const result = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const full = path.join(customPath, entry.name);
    let meta = {};
    try {
      meta = JSON.parse(await fs.promises.readFile(path.join(full, META_FILE), 'utf8'));
    } catch {
      /* папка добавлена вручную — метаданных нет */
    }
    const enabled = !entry.name.endsWith('.disabled');
    result.push({
      id: meta.id || hash(entry.name),
      name: meta.name || entry.name.replace(/\.disabled$/, ''),
      dirName: entry.name,
      enabled,
      source: meta.source,
      sourceName: meta.sourceName,
      pageUrl: meta.pageUrl,
      image: meta.image,
      description: meta.description,
      installedAt: meta.installedAt || new Date().toISOString(),
    });
  }
  return result;
}

async function writeMeta(directory, mod) {
  const meta = {
    id: mod.id,
    name: mod.name,
    source: mod.source,
    sourceName: mod.sourceName,
    pageUrl: mod.pageUrl,
    image: mod.image,
    description: mod.description,
    installedAt: mod.installedAt,
  };
  await fs.promises.writeFile(path.join(directory, META_FILE), JSON.stringify(meta, null, 2), 'utf8');
}

function fileExtension(url, fallback) {
  const fromFallback = fallback && path.extname(fallback).toLowerCase();
  let fromUrl = '';
  try {
    fromUrl = path.extname(new URL(url).pathname).toLowerCase();
  } catch {
    fromUrl = path.extname(url).toLowerCase();
  }
  const ext = fromFallback || fromUrl;
  return ['.zip', '.7z', '.rar'].includes(ext) ? ext : '';
}

function fileNameFromDisposition(response) {
  const disposition = response.headers.get('content-disposition');
  if (!disposition) return undefined;
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  return match ? decodeURIComponent(match[1]) : undefined;
}

async function downloadFile(url, destination, onProgress) {
  onProgress?.({ phase: 'Скачивание архива…', percent: 0 });
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(120000),
  });
  if (!response.ok) throw new Error(`Не удалось скачать: HTTP ${response.status}`);
  if (!response.body) throw new Error('Сервер не вернул файл');

  await fs.promises.mkdir(path.dirname(destination), { recursive: true });
  const total = Number(response.headers.get('content-length')) || 0;
  let received = 0;
  const counter = new TransformStream({
    transform(chunk, controller) {
      received += chunk.byteLength;
      onProgress?.({
        phase: 'Скачивание архива…',
        percent: total ? Math.min(99, Math.round((received / total) * 100)) : undefined,
        detail: total ? `${Math.round(received / 1024)} / ${Math.round(total / 1024)} КБ` : undefined,
      });
      controller.enqueue(chunk);
    },
  });

  await pipeline(Readable.fromWeb(response.body), counter, fs.createWriteStream(destination));
  onProgress?.({ phase: 'Скачивание завершено', percent: 100 });
  return fileNameFromDisposition(response);
}

async function unpack(archive, extension, target) {
  if (extension === '.zip') {
    const extract = await getExtractZip();
    await fs.promises.mkdir(target, { recursive: true });
    await extract(archive, { dir: target });
    return;
  }
  if (extension === '.7z' || extension === '.rar') {
    await fs.promises.mkdir(target, { recursive: true });
    await execFileAsync('tar', ['-xf', archive, '-C', target], {
      windowsHide: true,
      maxBuffer: 10 * 1024 * 1024,
    });
    return;
  }
  throw new Error(
    `Формат ${extension || 'неизвестный'} пока не поддерживается. Распакуй архив в папку и добавь её через «Добавить локально».`,
  );
}

async function resolveDownload(mod) {
  if (mod?.downloadUrl) return { url: mod.downloadUrl, fileName: undefined };
  const match = /gamebanana\.com\/mods\/(\d+)/i.exec(mod?.pageUrl || '');
  if (!match) {
    throw new Error('У мода нет прямой ссылки на скачивание. Открой страницу и добавь архив через «Добавить локально».');
  }

  const response = await fetch(`https://gamebanana.com/apiv11/Mod/${match[1]}/ProfilePage`, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`GameBanana не отдал данные мода: HTTP ${response.status}`);
  const data = await response.json();
  const files = Array.isArray(data._aFiles) ? data._aFiles : [];
  const bestFile = files.find((file) => /\.zip$/i.test(file?._sFile || '')) || files[0];
  const direct = bestFile?._sDownloadUrl || data._sDownloadUrl;
  if (!direct) throw new Error('У мода на GameBanana нет файлов для скачивания');
  return { url: resolveUrl(direct) || direct, fileName: bestFile?._sFile || data._sFile };
}

function resolveUrl(value) {
  try {
    return new URL(value, 'https://gamebanana.com').href;
  } catch {
    return undefined;
  }
}

async function installMod(mod, customPath, onProgress) {
  if (!customPath) throw new Error('Не указана папка tf/custom');

  await fs.promises.mkdir(customPath, { recursive: true });
  const temp = path.join(app.getPath('temp'), `tf2mm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  await fs.promises.mkdir(temp, { recursive: true });

  try {
    onProgress?.({ phase: 'Ищем ссылку на скачивание…' });
    const { url: downloadUrl, fileName } = await resolveDownload(mod);
    const suggested = fileName || path.basename(new URL(downloadUrl).pathname) || undefined;
    const downloadedName = await downloadFile(downloadUrl, path.join(temp, 'download'), onProgress);
    const extension = fileExtension(downloadUrl, downloadedName || suggested);
    const directory = path.join(customPath, uniqueDir(customPath, safeName(mod.title)));

    onProgress?.({ phase: 'Распаковка…', percent: 100 });
    await unpack(path.join(temp, 'download'), extension, directory);

    const installed = {
      id: mod.id || hash(mod.pageUrl || mod.title),
      name: mod.title,
      dirName: path.basename(directory),
      enabled: true,
      source: mod.source,
      sourceName: mod.sourceName,
      pageUrl: mod.pageUrl,
      image: mod.image,
      description: mod.description,
      installedAt: new Date().toISOString(),
    };
    await writeMeta(directory, installed);
    return installed;
  } finally {
    await fs.promises.rm(temp, { recursive: true, force: true }).catch(() => {});
  }
}

async function installFromPath(sourcePath, customPath, onProgress) {
  if (!customPath) throw new Error('Не указана папка tf/custom');
  const stat = await fs.promises.stat(sourcePath);
  const directory = path.join(customPath, uniqueDir(customPath, safeName(path.basename(sourcePath))));

  onProgress?.({ phase: 'Копирование…' });
  if (stat.isDirectory()) {
    await fs.promises.cp(sourcePath, directory, { recursive: true });
  } else if (stat.isFile()) {
    const extension = path.extname(sourcePath).toLowerCase();
    await unpack(sourcePath, extension, directory);
  } else {
    throw new Error('Нужен архив или папка с модом');
  }

  const installed = {
    id: hash(`${path.basename(sourcePath)}:${Date.now()}`),
    name: path.basename(sourcePath),
    dirName: path.basename(directory),
    enabled: true,
    installedAt: new Date().toISOString(),
  };
  await writeMeta(directory, installed);
  return installed;
}

async function importFiles(paths, customPath, onProgress) {
  const result = { added: [], errors: [], skipped: [] };
  if (!Array.isArray(paths)) return result;
  for (const raw of paths) {
    if (typeof raw !== 'string' || !raw) {
      result.errors.push('Неверный путь');
      continue;
    }
    let stat;
    try {
      stat = await fs.promises.stat(raw);
    } catch {
      result.errors.push(`${raw}: файл или папка не найдено`);
      continue;
    }
    if (!stat.isFile()) {
      result.errors.push(`${raw}: папка не поддерживается — бери архивы (.zip, .7z, .rar)`);
      continue;
    }
    const ext = path.extname(raw).toLowerCase();
    if (!ARCHIVE_EXTENSIONS.includes(ext)) {
      result.errors.push(`${path.basename(raw)}: формат ${ext || 'неизвестный'} не поддерживается`);
      continue;
    }
    const base = path.basename(raw);
    const dirName = safeName(base);
    if (customPath && fs.existsSync(path.join(customPath, dirName))) {
      result.skipped.push(`${base}: уже есть в библиотеке`);
      continue;
    }
    try {
      const installed = await installFromPath(raw, customPath, onProgress);
      result.added.push(installed);
    } catch (error) {
      result.errors.push(`${base}: ${error.message}`);
    }
  }
  return result;
}

async function toggleMod(customPath, id, enabled) {
  const installed = await listInstalled(customPath);
  const mod = installed.find((item) => item.id === id);
  if (!mod) throw new Error('Мод не найден');

  const current = path.join(customPath, mod.dirName);
  const nextName = enabled
    ? mod.dirName.replace(/\.disabled$/, '')
    : `${mod.dirName.replace(/\.disabled$/, '')}.disabled`;
  const next = path.join(customPath, nextName);

  if (current !== next) {
    if (fs.existsSync(next)) throw new Error('Папка с таким именем уже существует');
    await fs.promises.rename(current, next);
    mod.dirName = nextName;
    mod.enabled = enabled;
    await writeMeta(next, mod);
  }
  return listInstalled(customPath);
}

async function uninstallMod(customPath, id) {
  const installed = await listInstalled(customPath);
  const mod = installed.find((item) => item.id === id);
  if (!mod) throw new Error('Мод не найден');
  await fs.promises.rm(path.join(customPath, mod.dirName), { recursive: true, force: true });
  return listInstalled(customPath);
}

module.exports = { listInstalled, installMod, installFromPath, importFiles, toggleMod, uninstallMod };
