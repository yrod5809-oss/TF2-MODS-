import type { InstalledMod } from '../../shared/types';

interface Props {
  mods: InstalledMod[];
  customPath: string;
  onToggle: (mod: InstalledMod, enabled: boolean) => void;
  onUninstall: (mod: InstalledMod) => void;
  onOpenFolder: () => void;
  onOpenMod: (id: string) => void;
  onLocal: () => void;
}

export default function InstalledView({
  mods,
  customPath,
  onToggle,
  onUninstall,
  onOpenFolder,
  onOpenMod,
  onLocal,
}: Props) {
  const active = mods.filter((mod) => mod.enabled).length;

  return (
    <section className="view">
      <header className="view-header">
        <div>
          <h1>Установленные моды</h1>
          <p>{active} включено из {mods.length} · переключатель отключает мод без удаления</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-ghost" onClick={onLocal}>📁 Добавить локально</button>
          <button className="btn btn-ghost" onClick={onOpenFolder}>📂 Открыть tf/custom</button>
        </div>
      </header>

      <div className="path-note">Папка модов: <code>{customPath}</code></div>

      {mods.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <h2>Папка модов пуста</h2>
          <p>Зайди в каталог и установи что-нибудь или добавь мод из локальной папки/архива.</p>
        </div>
      ) : (
        <div className="mod-list">
          {mods.map((mod) => (
            <div className={`mod-row ${mod.enabled ? '' : 'disabled'}`} key={mod.id}>
              <div className="row-image">
                {mod.image ? (
                  <img src={mod.image} alt="" loading="lazy" referrerPolicy="no-referrer" />
                ) : (
                  <span>🧢</span>
                )}
              </div>
              <div className="row-info">
                <strong>{mod.name}</strong>
                <span title={mod.dirName}>{mod.dirName}</span>
                {mod.sourceName && <small>источник: {mod.sourceName}</small>}
              </div>
              <div className="row-actions">
                <label className="switch" title={mod.enabled ? 'Выключить' : 'Включить'}>
                  <input
                    type="checkbox"
                    checked={mod.enabled}
                    onChange={(event) => onToggle(mod, event.target.checked)}
                  />
                  <span className="slider" />
                </label>
                <button className="icon-btn" title="Открыть папку мода" onClick={() => onOpenMod(mod.id)}>📂</button>
                {mod.pageUrl && (
                  <button className="icon-btn" title="Страница мода" onClick={() => window.api.openExternal(mod.pageUrl!)}>↗</button>
                )}
                <button className="icon-btn danger" title="Удалить мод" onClick={() => onUninstall(mod)}>🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
