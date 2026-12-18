import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppSettings,
  AppState,
  CatalogMod,
  CatalogProgress,
  CatalogResult,
  ImportResult,
  InstalledMod,
  ProgressEvent,
} from '../shared/types';
import Sidebar, { type View } from './components/Sidebar';
import CatalogView from './components/CatalogView';
import InstalledView from './components/InstalledView';
import SettingsView from './components/SettingsView';

interface Toast {
  id: number;
  text: string;
  kind: 'ok' | 'error';
}

const emptyCatalog: CatalogResult = { items: [], errors: [] };

function mergeInstalled(current: InstalledMod[], added: InstalledMod[]): InstalledMod[] {
  const byId = new Map(current.map((mod) => [mod.id, mod]));
  for (const mod of added) {
    if (!byId.has(mod.id)) byId.set(mod.id, mod);
  }
  return [...byId.values()];
}

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [view, setView] = useState<View>('catalog');
  const [catalog, setCatalog] = useState<CatalogResult>(emptyCatalog);
  const [loading, setLoading] = useState(false);
  const [catalogProgress, setCatalogProgress] = useState<CatalogProgress | null>(null);
  /** Первая порция новой загрузки заменяет старый список, последующие — дописываются. */
  const replaceOnNextBatch = useRef(true);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyLocal, setBusyLocal] = useState(false);
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const dragDepth = useRef(0);

  const notify = useCallback((text: string, kind: 'ok' | 'error' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, text, kind }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 5000);
  }, []);

  const loadCatalog = useCallback(async (force = false) => {
    setLoading(true);
    setCatalogProgress(null);
    replaceOnNextBatch.current = true;
    try {
      const result = await window.api.fetchCatalog(force);
      replaceOnNextBatch.current = true;
      setCatalog(result);
      if (force) notify(`Каталог обновлён: ${result.items.length} модов`);
      if (result.errors.length) notify(`Некоторые источники не ответили: ${result.errors.map((e) => e.source).join(', ')}`, 'error');
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      replaceOnNextBatch.current = true;
      setLoading(false);
      setCatalogProgress(null);
    }
  }, [notify]);

  useEffect(() => {
    window.api.getState().then(setState).catch((error) => notify(String(error), 'error'));
    const unsubscribeProgress = window.api.onProgress(setProgress);
    const unsubscribeCatalog = window.api.onCatalogProgress(setCatalogProgress);
    const unsubscribePartial = window.api.onCatalogPartial((batch) => {
      setCatalogProgress({ done: batch.done, total: batch.total, items: batch.itemsTotal });
      if (!batch.items.length) return;
      setCatalog((current) => {
        const items = replaceOnNextBatch.current ? batch.items : [...current.items, ...batch.items];
        replaceOnNextBatch.current = false;
        return { items, errors: [] };
      });
    });
    loadCatalog(false);
    return () => {
      unsubscribeProgress();
      unsubscribeCatalog();
      unsubscribePartial();
    };
  }, [loadCatalog, notify]);

  async function install(mod: CatalogMod) {
    setBusyId(mod.id);
    setProgress(null);
    try {
      const installed = await window.api.installMod(mod);
      setState((current) => current && { ...current, installed: [...current.installed.filter((m) => m.id !== installed.id), installed] });
      notify(`«${installed.name}» установлен`);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      setBusyId(null);
      setProgress(null);
    }
  }

  async function installLocal() {
    setBusyLocal(true);
    setProgress(null);
    try {
      const installed = await window.api.installLocal();
      if (installed) {
        setState((current) => current && { ...current, installed: [...current.installed, installed] });
        notify(`«${installed.name}» добавлен`);
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      setBusyLocal(false);
      setProgress(null);
    }
  }

  const importDroppedFiles = useCallback(async (paths: string[]) => {
    setBusyLocal(true);
    setProgress(null);
    try {
      const result: ImportResult = await window.api.importFiles(paths);
      setState((current) => current && { ...current, installed: mergeInstalled(current.installed, result.added) });
      if (result.added.length) notify(`Моды добавлены: ${result.added.map((mod) => mod.name).join(', ')}`);
      if (result.errors.length) notify(result.errors.join('; '), 'error');
      if (result.skipped.length) notify(`Пропущено: ${result.skipped.join(', ')}`);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      setBusyLocal(false);
      setProgress(null);
    }
  }, [notify]);

  useEffect(() => {
    const hasFiles = (event: DragEvent) => {
      const dt = event.dataTransfer;
      return !!(dt && dt.types && Array.from(dt.types).includes('Files'));
    };
    const onDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current++;
      setDragActive(dragDepth.current > 0);
    };
    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    };
    const onDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setDragActive(false);
    };
    const onDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current = 0;
      setDragActive(false);
      const files = Array.from((event.dataTransfer && event.dataTransfer.files) || []);
      const paths: string[] = [];
      const seen = new Set<string>();
      for (const file of files) {
        let p = '';
        try {
          p = window.api.getPathForFile(file);
        } catch {
          p = '';
        }
        if (!p) continue;
        const key = p.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        paths.push(p);
      }
      if (!paths.length) {
        notify('Поддерживаются только файлы-мод (архивы .zip, .7z, .rar)', 'error');
        return;
      }
      void importDroppedFiles(paths);
    };
    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [importDroppedFiles, notify]);

  async function toggle(mod: InstalledMod, enabled: boolean) {
    try {
      const installed = await window.api.toggleMod(mod.id, enabled);
      setState((current) => current && { ...current, installed });
      notify(`«${mod.name}» ${enabled ? 'включён' : 'выключен'}`);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    }
  }

  async function uninstall(mod: InstalledMod) {
    if (!window.confirm(`Удалить мод «${mod.name}» из tf/custom?`)) return;
    try {
      const installed = await window.api.uninstallMod(mod.id);
      setState((current) => current && { ...current, installed });
      notify(`«${mod.name}» удалён`);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    }
  }

  async function saveSettings(settings: AppSettings) {
    try {
      const next = await window.api.saveSettings(settings);
      setState(next);
      notify('Настройки сохранены');
      loadCatalog(false);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error');
    }
  }

  const filteredCount = useMemo(() => catalog.items.length, [catalog.items.length]);

  if (!state) {
    return <div className="boot"><div className="spinner" /> Запускаем TF2 Mod Manager…</div>;
  }

  return (
    <div className="app">
      <Sidebar view={view} onChange={setView} state={state} />
      <main className="content">
        {view === 'catalog' && (
          <CatalogView
            result={catalog}
            loading={loading}
            search={search}
            onSearch={setSearch}
            sourceFilter={sourceFilter}
            onSourceFilter={setSourceFilter}
            busyId={busyId}
            progress={progress}
            loadProgress={catalogProgress}
            onRefresh={() => loadCatalog(true)}
            onInstall={install}
            onOpen={(url) => window.api.openExternal(url)}
            onLocal={installLocal}
          />
        )}
        {view === 'installed' && (
          <InstalledView
            mods={state.installed}
            customPath={state.settings.customPath || state.detectedPath}
            onToggle={toggle}
            onUninstall={uninstall}
            onOpenFolder={() => window.api.openFolder()}
            onOpenMod={(id) => window.api.openModFolder(id)}
            onLocal={installLocal}
          />
        )}
        {view === 'settings' && (
          <SettingsView
            settings={state.settings}
            detectedPath={state.detectedPath}
            onSave={saveSettings}
          />
        )}
      </main>

      {(busyId || busyLocal) && (
        <div className="progress-overlay">
          <div className="progress-card">
            <div className="spinner" />
            <strong>{progress?.phase || 'Устанавливаем мод…'}</strong>
            {progress?.detail && <span>{progress.detail}</span>}
            {progress?.percent !== undefined && (
              <div className="progress-track"><div style={{ width: `${progress.percent}%` }} /></div>
            )}
          </div>
        </div>
      )}

      {dragActive && (
        <div className="drop-overlay">Отпусти файлы модов — добавим их в библиотеку</div>
      )}

      <div className="toasts">
        {toasts.map((toast) => (
          <div className={`toast ${toast.kind}`} key={toast.id}>
            <span>{toast.kind === 'ok' ? '✓' : '!'}</span>
            {toast.text}
          </div>
        ))}
      </div>

      <div className="sr-only" aria-live="polite">{filteredCount} модов в каталоге</div>
    </div>
  );
}
