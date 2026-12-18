const fs = require('node:fs');
const path = require('node:path');
const { app } = require('electron');

/** Лента GameBanana по корневой категории: 50 модов на страницу (максимум API). */
function gbCategory(categoryId, pages) {
  return {
    apiUrl: `https://gamebanana.com/apiv11/Mod/Index?_nPage=1&_aFilters%5BGeneric_Category%5D=${categoryId}&_nPerpage=50`,
    pages,
  };
}

function defaultSources() {
  return [
    {
      id: 'tf2mods',
      name: 'TF2Mods',
      baseUrl: 'https://tf2mods.com/',
      enabled: false,
      type: 'html',
      selectors: {
        list: '.mods-grid .mod, .mod-item, .mod-card, article.mod, .mods-list li',
        title: 'h2, h3, .mod-title, .title',
        image: 'img',
        link: 'a[href]',
        description: '.description, .desc, p',
        download: 'a[href$=".zip"], a[href*="download"], a[href*="dl"]',
      },
    },
    {
      id: 'gamebanana',
      name: 'GameBanana',
      baseUrl: 'https://gamebanana.com/games/297',
      enabled: true,
      type: 'json',
      apiUrl: 'https://gamebanana.com/apiv11/Game/297/Subfeed?_nPage=1&_sSort=default',
      pages: 8,
      // Все корневые категории TF2 на GameBanana (~32 800 модов).
      extraFeeds: [
        gbCategory(7951, 404), // Skins — 20 181
        gbCategory(5371, 137), // Maps — 6 818
        gbCategory(1644, 55), // GUIs (HUDs, Icons) — 2 736
        gbCategory(1090, 28), // Effects — 1 372
        gbCategory(2774, 13), // Game Files — 633
        gbCategory(163, 12), // Castaways — 575
        gbCategory(587, 6), // Textures — 295
        gbCategory(396, 4), // Prefabs — 184
        gbCategory(17411, 1), // Decal Tool — 18
        gbCategory(39068, 1), // Serverside Weapons — 6
      ],
      selectors: {
        list: '.FileRow, .items__item, .Preview, .mod-item, article',
        title: '.FileRow_Title a, .items__title a, h3 a, a.title',
        image: 'img',
        link: 'a[href*="/mods/"], a[href]',
        description: '.FileRow_Desc, .items__description, p',
        download: 'a[href$=".zip"], a[href*="download"]',
      },
    },
  ];
}

function stateFile() {
  return path.join(app.getPath('userData'), 'state.json');
}

function defaultState() {
  return {
    settings: { customPath: '', sources: defaultSources() },
    installed: [],
  };
}

function migrateSources(sources) {
  const defaults = defaultSources();
  return sources.map((source) => {
    if (source.id === 'gamebanana' && /gamebanana\.com\/mods\/games\/233|Core\/List\/New/.test(`${source.baseUrl} ${source.apiUrl || ''}`)) {
      return defaults.find((item) => item.id === 'gamebanana');
    }
    if (source.id === 'gamebanana') {
      const defaultGb = defaults.find((item) => item.id === 'gamebanana');
      const feeds = Array.isArray(source.extraFeeds) ? source.extraFeeds : [];
      const isOldPartialSet = feeds.length === 0 || feeds.some((feed) => !/_nPerpage=/.test(feed?.apiUrl || ''));
      return {
        ...source,
        pages: source.pages || defaultGb.pages,
        extraFeeds: isOldPartialSet ? defaultGb.extraFeeds : feeds,
      };
    }
    if (source.id === 'tf2mods' && source.baseUrl && /tf2mods\.com/i.test(source.baseUrl)) {
      return { ...source, enabled: false };
    }
    return source;
  });
}

function loadState() {
  try {
    const raw = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    const base = defaultState();
    return {
      settings: {
        customPath: typeof raw.settings?.customPath === 'string' ? raw.settings.customPath : '',
        sources: Array.isArray(raw.settings?.sources) ? migrateSources(raw.settings.sources) : base.settings.sources,
      },
      installed: Array.isArray(raw.installed) ? raw.installed : [],
    };
  } catch {
    return defaultState();
  }
}

function saveState(state) {
  fs.mkdirSync(path.dirname(stateFile()), { recursive: true });
  fs.writeFileSync(stateFile(), JSON.stringify(state, null, 2), 'utf8');
}

function getSettings() {
  return loadState().settings;
}

function updateSettings(patch) {
  const state = loadState();
  state.settings = {
    customPath: typeof patch?.customPath === 'string' ? patch.customPath : state.settings.customPath,
    sources: Array.isArray(patch?.sources) ? patch.sources : state.settings.sources,
  };
  saveState(state);
  return state.settings;
}

function getInstalled() {
  return loadState().installed;
}

function setInstalled(installed) {
  const state = loadState();
  state.installed = installed;
  saveState(state);
}

module.exports = { defaultSources, loadState, saveState, getSettings, updateSettings, getInstalled, setInstalled };
