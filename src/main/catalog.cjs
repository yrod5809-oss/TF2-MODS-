const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const FEED_CONCURRENCY = 5;
const PAGE_ATTEMPTS = 3;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let cheerioModule;
async function getCheerio() {
  if (!cheerioModule) cheerioModule = import('cheerio');
  return cheerioModule;
}

function resolveUrl(value, base) {
  if (!value) return undefined;
  try {
    return new URL(value, base).href;
  } catch {
    return undefined;
  }
}

function hash(value) {
  return crypto.createHash('sha1').update(value || 'mod').digest('hex').slice(0, 12);
}

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en-US,en;q=0.9' },
      signal: controller.signal,
    });
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

function findAttr($, element, selector, attributes) {
  const candidates = selector ? element.find(selector) : element;
  const nodes = candidates.length ? candidates : element.is(selector) ? element : $();
  for (const node of nodes.toArray()) {
    for (const attribute of attributes) {
      const value = $(node).attr(attribute);
      if (value) {
        if (attribute === 'srcset') return value.split(/[\s,]+/)[0];
        return value;
      }
    }
  }
  return undefined;
}

function findText($, element, selector) {
  const candidates = selector ? element.find(selector) : element;
  const node = candidates.length ? candidates.first() : element.is(selector) ? element : null;
  if (!node) return undefined;
  const text = $(node).text().replace(/\s+/g, ' ').trim();
  return text || undefined;
}

function normalizeHtmlItem($, element, source, limit) {
  const selectors = source.selectors || {};
  const title = findText($, element, selectors.title) || findAttr($, element, selectors.image, ['alt']);
  if (!title) return null;

  const link = findAttr($, element, selectors.link, ['href']);
  const pageUrl = resolveUrl(link, source.baseUrl) || source.baseUrl;
  const image = resolveUrl(findAttr($, element, selectors.image, ['src', 'data-src', 'data-original', 'srcset']), source.baseUrl);
  const downloadUrl = resolveUrl(
    findAttr($, element, selectors.download, ['href', 'data-url']),
    source.baseUrl,
  );
  const description = findText($, element, selectors.description)?.slice(0, 240);

  return {
    id: hash(`${source.id}:${pageUrl}:${title}`),
    title: title.slice(0, 120),
    author: undefined,
    description,
    image,
    pageUrl,
    downloadUrl,
    source: source.id,
    sourceName: source.name,
    _limit: limit,
  };
}

function pickArray(json) {
  if (Array.isArray(json)) return json;
  if (!json || typeof json !== 'object') return [];
  for (const key of ['_aRecords', 'data', 'items', 'mods', 'results', 'records']) {
    if (Array.isArray(json[key])) return json[key];
  }
  return Object.values(json).find(Array.isArray) || [];
}

function field(item, keys) {
  for (const key of keys) {
    const value = item?.[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number') return String(value);
  }
  return undefined;
}

function gamebananaImage(item) {
  const images = item?._aPreviewMedia?._aImages;
  if (!Array.isArray(images) || !images.length) return undefined;
  const first = images[0];
  if (first?._sBaseUrl && (first._sFile530 || first._sFile)) {
    return `${first._sBaseUrl}/${first._sFile530 || first._sFile}`;
  }
  return first?._sUrl || first?.url;
}

function normalizeJsonItem(item, source) {
  if (!item || typeof item !== 'object') return null;
  const title = field(item, ['title', 'name', '_sName', 'itemname', 'mod_name']);
  if (!title) return null;
  const id = field(item, ['id', '_id', '_idRow', 'itemid', 'ItemID', 'uid']);
  const pageUrl =
    resolveUrl(field(item, ['url', '_sUrl', '_sProfileUrl', 'link', 'pageUrl']), source.baseUrl) ||
    (id && source.id === 'gamebanana' ? `https://gamebanana.com/mods/${id}` : source.baseUrl);
  const image =
    resolveUrl(field(item, ['image', 'thumbnail', '_sImage', 'preview', 'icon']), source.baseUrl) ||
    gamebananaImage(item);
  const files = Array.isArray(item?._aFiles) ? item._aFiles : [];
  const bestFile = files.find((file) => /\.zip$/i.test(file?._sFile || '')) || files[0];
  const downloadUrl =
    resolveUrl(field(item, ['download', 'downloadUrl', '_sDownloadUrl', 'file']), source.baseUrl) ||
    resolveUrl(bestFile?._sDownloadUrl, source.baseUrl);
  const category = item?._aRootCategory?._sName || undefined;
  const subcategory = item?._aSubCategory?._sName || undefined;
  const categoryLine = [category, subcategory].filter(Boolean).join(' · ');
  const description =
    field(item, ['description', 'text', '_sDescription', '_sText']) || categoryLine || undefined;

  return {
    id: hash(`${source.id}:${id || pageUrl}:${title}`),
    title: title.slice(0, 120),
    author: field(item, ['author', 'authorName', '_sAuthor', 'submitter']) || item?._aSubmitter?._sName,
    description: description?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240) || undefined,
    category,
    subcategory,
    image,
    pageUrl,
    downloadUrl,
    source: source.id,
    sourceName: source.name,
  };
}

function parseHtml(raw, source) {
  return (async () => {
    const { load } = await getCheerio();
    const $ = load(raw);
    return $(source.selectors?.list || 'article')
      .toArray()
      .map((node) => normalizeHtmlItem($, $(node), source, 60))
      .filter(Boolean)
      .slice(0, 60);
  })();
}

function withPage(apiUrl, page) {
  if (/_nPage=\d+/.test(apiUrl)) return apiUrl.replace(/_nPage=\d+/, `_nPage=${page}`);
  return `${apiUrl}${apiUrl.includes('?') ? '&' : '?'}_nPage=${page}`;
}

async function fetchJsonPage(url, source) {
  let lastError;
  for (let attempt = 0; attempt < PAGE_ATTEMPTS; attempt += 1) {
    try {
      const raw = await fetchText(url);
      const json = JSON.parse(raw);
      return pickArray(json)
        .map((item) => normalizeJsonItem(item, source))
        .filter(Boolean);
    } catch (error) {
      lastError = error;
      if (attempt < PAGE_ATTEMPTS - 1) {
        const wait = error?.status === 429 ? 1500 * (attempt + 1) : 350 * (attempt + 1);
        await sleep(wait);
      }
    }
  }
  throw lastError;
}

/** Выполняет worker не более чем с `limit` одновременными запусками. */
async function mapLimit(values, limit, worker) {
  const results = new Array(values.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, values.length) }, async () => {
    while (cursor < values.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(values[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

async function fetchJsonFeed(apiUrl, pages, source, tracker) {
  const total = Math.max(1, Math.min(1000, Number(pages) || 1));
  const urls = Array.from({ length: total }, (_, index) => withPage(apiUrl, index + 1));
  let received = 0;
  await mapLimit(urls, FEED_CONCURRENCY, async (url) => {
    let list = [];
    try {
      list = await fetchJsonPage(url, source);
    } catch {
      tracker.failed += 1;
    }
    received += list.length;
    tracker.consume(list);
    tracker.done += 1;
    tracker.report();
  });
  return received;
}

async function fetchSource(source, tracker) {
  if (source.type === 'json' && source.apiUrl) {
    const extraFeeds = Array.isArray(source.extraFeeds) ? source.extraFeeds : [];
    const feeds = [
      { apiUrl: source.apiUrl, pages: source.pages },
      ...extraFeeds.filter((feed) => feed && feed.apiUrl),
    ];
    let received = 0;
    await Promise.all(
      feeds.map(async (feed) => {
        received += await fetchJsonFeed(feed.apiUrl, feed.pages, source, tracker);
      }),
    );
    if (received > 0) return true;
    tracker.consume(await parseHtml(await fetchText(source.baseUrl), source));
    return true;
  }

  tracker.consume(await parseHtml(await fetchText(source.baseUrl), source));
  return true;
}

function countFeedPages(source) {
  if (source.type !== 'json' || !source.apiUrl) return 1;
  const feeds = [
    { pages: source.pages },
    ...(Array.isArray(source.extraFeeds) ? source.extraFeeds.filter((feed) => feed && feed.apiUrl) : []),
  ];
  return feeds.reduce((sum, feed) => sum + Math.max(1, Math.min(1000, Number(feed.pages) || 1)), 0);
}

function readCache(cacheFile) {
  try {
    const raw = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    if (raw && Array.isArray(raw.items) && typeof raw.savedAt === 'number') return raw;
  } catch {
    /* кэша нет или он битый */
  }
  return null;
}

function writeCache(cacheFile, payload) {
  try {
    fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
    const tmp = `${cacheFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload), 'utf8');
    fs.renameSync(tmp, cacheFile);
  } catch {
    /* кэш — не критично */
  }
}

async function fetchCatalog(sources, options = {}) {
  const {
    force = false,
    cacheFile,
    cacheTtlMs = CACHE_TTL_MS,
    onProgress,
    onPartial,
  } = options || {};

  const enabled = (sources || []).filter((source) => source.enabled !== false);
  const signature = JSON.stringify(enabled);
  const cached = cacheFile ? readCache(cacheFile) : null;
  const cacheUsable = cached && cached.signature === signature;

  if (cacheUsable && !force && Date.now() - cached.savedAt < cacheTtlMs) {
    return { items: cached.items, errors: [], cached: true, savedAt: cached.savedAt };
  }

  const totalPages = Math.max(1, enabled.reduce((sum, source) => sum + countFeedPages(source), 0));
  const seen = new Set();
  const items = [];
  let buffer = [];
  let lastSent = 0;

  const flush = (immediate = false) => {
    const now = Date.now();
    if (!immediate && buffer.length === 0) return;
    if (!immediate && buffer.length < 120 && now - lastSent < 400 && tracker.done < tracker.total) return;
    const batch = buffer;
    buffer = [];
    lastSent = now;
    onProgress?.({ done: tracker.done, total: tracker.total, items: items.length });
    onPartial?.({ items: batch, done: tracker.done, total: tracker.total, itemsTotal: items.length });
  };

  const tracker = {
    done: 0,
    failed: 0,
    total: totalPages,
    consume(list) {
      for (const raw of list) {
        if (!raw) continue;
        const key = `${raw.source}:${raw.pageUrl}:${raw.title}`;
        if (seen.has(key)) continue;
        seen.add(key);
        delete raw._limit;
        items.push(raw);
        buffer.push(raw);
      }
    },
    report() {
      flush(false);
    },
  };

  const results = await Promise.all(
    enabled.map(async (source) => {
      const before = tracker.failed;
      try {
        await fetchSource(source, tracker);
        if (tracker.failed > before && items.length === 0) {
          return { source: source.name, message: 'Не удалось загрузить страницы каталога' };
        }
        return null;
      } catch (error) {
        return { source: source.name, message: error?.message || String(error) };
      }
    }),
  );

  const errors = results.filter(Boolean);
  if (tracker.failed > 0) {
    errors.push({
      source: 'Сеть',
      message: `Не загрузилось страниц: ${tracker.failed} из ${tracker.total} — попробуй «Обновить» позже`,
    });
  }
  flush(true);

  if (!items.length && cacheUsable) {
    return { items: cached.items, errors, cached: true, savedAt: cached.savedAt };
  }

  const savedAt = Date.now();
  if (cacheFile && items.length) {
    writeCache(cacheFile, { savedAt, signature, items });
  }

  return { items, errors, cached: false, savedAt };
}

module.exports = { fetchCatalog };
