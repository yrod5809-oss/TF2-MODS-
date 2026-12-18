import { memo, useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { CatalogMod, CatalogProgress, CatalogResult, ProgressEvent } from '../../shared/types';
import { CATEGORY_LABELS, CATEGORY_ORDER, categoryKey, type CategoryKey } from '../categories';
import { CLASS_META, CLASS_ORDER, skinClasses, type ClassKey } from '../classes';

interface Props {
  result: CatalogResult;
  loading: boolean;
  search: string;
  onSearch: (value: string) => void;
  sourceFilter: string;
  onSourceFilter: (value: string) => void;
  busyId: string | null;
  progress: ProgressEvent | null;
  loadProgress: CatalogProgress | null;
  onRefresh: () => void;
  onInstall: (mod: CatalogMod) => void;
  onOpen: (url: string) => void;
  onLocal: () => void;
}

interface IndexedMod {
  mod: CatalogMod;
  category: CategoryKey;
  /** Классы для вкладки «Скины»; пустой массив — общий мод. */
  classes: ClassKey[];
  haystack: string;
}

type ClassFilter = 'all' | 'generic' | ClassKey;

interface ClassCounts extends Record<ClassKey, number> {
  all: number;
  generic: number;
}

const EMPTY_CLASS_COUNTS: ClassCounts = {
  all: 0,
  generic: 0,
  scout: 0,
  soldier: 0,
  pyro: 0,
  demoman: 0,
  heavy: 0,
  engineer: 0,
  medic: 0,
  sniper: 0,
  spy: 0,
};

const EMPTY_COUNTS: Record<CategoryKey, number> = {
  all: 0,
  mods: 0,
  skins: 0,
  hud: 0,
  maps: 0,
  sounds: 0,
  effects: 0,
  other: 0,
};

const fmt = (value: number) => value.toLocaleString('ru-RU');

const ModCard = memo(function ModCard({
  mod,
  busy,
  progress,
  onInstall,
  onOpen,
}: {
  mod: CatalogMod;
  busy: boolean;
  progress: ProgressEvent | null;
  onInstall: (mod: CatalogMod) => void;
  onOpen: (url: string) => void;
}) {
  return (
    <article className="mod-card">
      <div className="mod-image">
        {mod.image ? (
          <img src={mod.image} alt="" loading="lazy" referrerPolicy="no-referrer" />
        ) : (
          <div className="image-placeholder">🧢</div>
        )}
        <span className="source-badge">{mod.sourceName}</span>
      </div>
      <div className="mod-body">
        <h3 title={mod.title}>{mod.title}</h3>
        {mod.author && <div className="mod-author">от {mod.author}</div>}
        <p className="mod-description">{mod.description || 'Описание не нашлось — загляни на страницу мода.'}</p>
        <div className="card-actions">
          <button className="btn btn-primary" disabled={busy} onClick={() => onInstall(mod)}>
            {busy ? (progress?.phase || 'Работаем…') : 'Установить'}
          </button>
          <button className="btn btn-ghost" onClick={() => onOpen(mod.pageUrl)}>
            Страница ↗
          </button>
        </div>
        {!mod.downloadUrl && !/gamebanana/i.test(mod.sourceName) && (
          <div className="card-hint">Прямой ссылки нет — добавь архив вручную</div>
        )}
      </div>
    </article>
  );
});

export default function CatalogView({
  result,
  loading,
  search,
  onSearch,
  sourceFilter,
  onSourceFilter,
  busyId,
  progress,
  loadProgress,
  onRefresh,
  onInstall,
  onOpen,
  onLocal,
}: Props) {
  const [visibleCount, setVisibleCount] = useState(48);
  const [categoryFilter, setCategoryFilter] = useState<CategoryKey>('all');
  const [classFilter, setClassFilter] = useState<ClassFilter>('all');

  useEffect(() => {
    setVisibleCount(48);
  }, [search, sourceFilter, categoryFilter, classFilter, result.items.length]);

  // Тяжёлые вычисления по 30+ тысячам модов — один раз на загрузку каталога,
  // а не на каждый рендер/нажатие клавиши.
  const { indexed, sources, categoryCounts, classCounts } = useMemo(() => {
    const counts: Record<CategoryKey, number> = { ...EMPTY_COUNTS, all: result.items.length };
    const byClass: ClassCounts = { ...EMPTY_CLASS_COUNTS };
    const sourceMap = new Map<string, string>();
    const list: IndexedMod[] = result.items.map((mod) => {
      const category = categoryKey(mod);
      counts[category] += 1;
      sourceMap.set(mod.source, mod.sourceName);
      const classes = category === 'skins' ? skinClasses(mod) : [];
      if (category === 'skins') {
        byClass.all += 1;
        if (classes.length === 0) byClass.generic += 1;
        for (const key of classes) byClass[key] += 1;
      }
      const haystack = `${mod.title} ${mod.description || ''} ${mod.author || ''}`.toLowerCase();
      return { mod, category, classes, haystack };
    });
    return {
      indexed: list,
      sources: [...sourceMap].map(([id, name]) => ({ id, name })),
      categoryCounts: counts,
      classCounts: byClass,
    };
  }, [result.items]);

  const categoryTabs = CATEGORY_ORDER.filter((key) => key === 'all' || categoryCounts[key] > 0);

  function selectCategory(key: CategoryKey) {
    setCategoryFilter(key);
    setClassFilter('all');
  }

  const query = search.trim().toLowerCase();
  const isSkins = categoryFilter === 'skins';
  const items = useMemo(
    () =>
      indexed
        .filter(({ mod, category, classes, haystack }) => {
          if (sourceFilter !== 'all' && mod.source !== sourceFilter) return false;
          if (categoryFilter !== 'all' && category !== categoryFilter) return false;
          if (categoryFilter === 'skins' && classFilter !== 'all') {
            if (classFilter === 'generic') {
              if (classes.length > 0) return false;
            } else if (!classes.includes(classFilter)) {
              return false;
            }
          }
          return !query || haystack.includes(query);
        })
        .map(({ mod }) => mod),
    [indexed, sourceFilter, categoryFilter, classFilter, query],
  );

  const progressLabel = loadProgress
    ? `${loadProgress.done} / ${loadProgress.total} стр.`
    : null;

  return (
    <section className="view">
      <header className="view-header">
        <div>
          <h1>Каталог модов</h1>
          <p>
            GameBanana · все категории Team Fortress 2
            {result.cached && result.savedAt
              ? ` · кэш от ${new Date(result.savedAt).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
              : ''}
          </p>
        </div>
        <div className="header-actions">
          <button className="btn btn-ghost" onClick={onLocal}>📁 Добавить локально</button>
          <button className="btn btn-primary" onClick={onRefresh} disabled={loading}>
            {loading ? (progressLabel ? `Загружаем… ${progressLabel}` : 'Загружаем…') : '🔄 Обновить'}
          </button>
        </div>
      </header>

      {loading && loadProgress && (
        <div className="catalog-progress" title={`Загружено ${loadProgress.done} из ${loadProgress.total} страниц`}>
          <div
            className="catalog-progress-fill"
            style={{ width: `${Math.min(100, Math.round((loadProgress.done / Math.max(1, loadProgress.total)) * 100))}%` }}
          />
        </div>
      )}

      {result.errors.length > 0 && (
        <div className="error-banner">
          <strong>Некоторые источники недоступны:</strong>
          {result.errors.map((error) => (
            <div key={error.source}>• {error.source}: {error.message}</div>
          ))}
        </div>
      )}

      <div className="category-tabs">
        {categoryTabs.map((key) => (
          <button
            key={key}
            className={`category-tab ${categoryFilter === key ? 'active' : ''}`}
            onClick={() => selectCategory(key)}
          >
            {CATEGORY_LABELS[key]}
            <span className="tab-count">{fmt(categoryCounts[key])}</span>
          </button>
        ))}
      </div>

      {isSkins && (
        <div className="class-chips" role="group" aria-label="Фильтр скинов по классам">
          <button
            className={`class-chip ${classFilter === 'all' ? 'active' : ''}`}
            onClick={() => setClassFilter('all')}
          >
            🎨 Все классы
            <span className="tab-count">{fmt(classCounts.all)}</span>
          </button>
          {CLASS_ORDER.filter((key) => classCounts[key] > 0).map((key) => {
            const meta = CLASS_META[key];
            return (
              <button
                key={key}
                className={`class-chip ${classFilter === key ? 'active' : ''}`}
                style={{ '--class-color': meta.color } as CSSProperties}
                onClick={() => setClassFilter(key)}
              >
                <span className="class-dot" />
                {meta.icon} {meta.label}
                <span className="tab-count">{fmt(classCounts[key])}</span>
              </button>
            );
          })}
          <button
            className={`class-chip ${classFilter === 'generic' ? 'active' : ''}`}
            onClick={() => setClassFilter('generic')}
            title="Подходят всем классам или не привязаны к конкретному классу"
          >
            👥 Общие
            <span className="tab-count">{fmt(classCounts.generic)}</span>
          </button>
        </div>
      )}

      <div className="toolbar">
        <div className="search-box">
          <span>🔍</span>
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Поиск по названию"
          />
        </div>
        <div className="chips">
          <button
            className={`chip ${sourceFilter === 'all' ? 'active' : ''}`}
            onClick={() => onSourceFilter('all')}
          >
            Все источники
          </button>
          {sources.map((source) => (
            <button
              key={source.id}
              className={`chip ${sourceFilter === source.id ? 'active' : ''}`}
              onClick={() => onSourceFilter(source.id)}
            >
              {source.name}
            </button>
          ))}
        </div>
        <div className="result-count">{fmt(items.length)} модов</div>
      </div>

      {loading && items.length === 0 ? (
        <div className="loading-state">
          <div className="spinner" />
          <div>
            <strong>Качаем весь каталог GameBanana…</strong>
            {progressLabel && (
              <div className="loading-detail">
                {progressLabel}
                {loadProgress ? ` · уже ${fmt(loadProgress.items)} модов` : ''}
              </div>
            )}
            <div className="loading-hint">Первый раз занимает около минуты — дальше каталог берётся из кэша мгновенно.</div>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔎</div>
          <h2>Пока ничего не нашли</h2>
          <p>Попробуй обновить каталог или изменить запрос. Если сайт поменял разметку — поправь селекторы в настройках.</p>
          <button className="btn btn-primary" onClick={onRefresh}>Обновить каталог</button>
        </div>
      ) : (
        <>
        <div className="mod-grid">
          {items.slice(0, visibleCount).map((mod) => (
            <ModCard
              key={mod.id}
              mod={mod}
              busy={busyId === mod.id}
              progress={busyId === mod.id ? progress : null}
              onInstall={onInstall}
              onOpen={onOpen}
            />
          ))}
        </div>
        {items.length > visibleCount && (
          <div className="load-more">
            <button className="btn btn-ghost" onClick={() => setVisibleCount((count) => count + 48)}>
              Показать ещё · осталось {fmt(items.length - visibleCount)}
            </button>
          </div>
        )}
        </>
      )}
    </section>
  );
}
