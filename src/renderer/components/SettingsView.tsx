import { useEffect, useState } from 'react';
import type { AppSettings } from '../../shared/types';

interface Props {
  settings: AppSettings;
  detectedPath: string;
  onSave: (settings: AppSettings) => void;
}

export default function SettingsView({ settings, detectedPath, onSave }: Props) {
  const [customPath, setCustomPath] = useState(settings.customPath);
  const [sourcesText, setSourcesText] = useState(JSON.stringify(settings.sources, null, 2));
  const [error, setError] = useState('');

  useEffect(() => {
    setCustomPath(settings.customPath);
    setSourcesText(JSON.stringify(settings.sources, null, 2));
  }, [settings]);

  async function browse() {
    const picked = await window.api.chooseFolder();
    if (picked) setCustomPath(picked);
  }

  function save() {
    try {
      const sources = JSON.parse(sourcesText);
      if (!Array.isArray(sources)) throw new Error('sources должен быть массивом');
      setError('');
      onSave({ customPath, sources });
    } catch (cause) {
      setError(`Ошибка в JSON источников: ${cause instanceof Error ? cause.message : String(cause)}`);
    }
  }

  return (
    <section className="view">
      <header className="view-header">
        <div>
          <h1>Настройки</h1>
          <p>Путь к игре и источники каталога</p>
        </div>
      </header>

      <div className="settings-card">
        <h2>Папка TF2</h2>
        <p className="settings-hint">
          Оставь пустым, чтобы путь определялся автоматически. Найденный путь: <code>{detectedPath || 'не найден'}</code>
        </p>
        <div className="path-row">
          <input
            value={customPath}
            onChange={(event) => setCustomPath(event.target.value)}
            placeholder="C:\Program Files (x86)\Steam\steamapps\common\Team Fortress 2\tf\custom"
          />
          <button className="btn btn-ghost" onClick={browse}>Обзор…</button>
        </div>
      </div>

      <div className="settings-card">
        <h2>Источники каталога</h2>
        <p className="settings-hint">
          Каждый источник либо парсит HTML по CSS-селекторам, либо берёт моды из JSON API.
          Если сайт изменит разметку — поправь селекторы здесь и нажми «Сохранить».
          Сейчас tf2mods.com продан (редирект на HugeDomains), поэтому источник TF2Mods отключён;
          GameBanana работает через API игры 297.
        </p>
        <textarea
          className="sources-editor"
          value={sourcesText}
          spellCheck={false}
          onChange={(event) => setSourcesText(event.target.value)}
        />
        {error && <div className="inline-error">{error}</div>}
        <div className="settings-actions">
          <button className="btn btn-primary" onClick={save}>Сохранить</button>
        </div>
      </div>
    </section>
  );
}
