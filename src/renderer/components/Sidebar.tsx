import type { AppState } from '../../shared/types';

export type View = 'catalog' | 'installed' | 'settings';

interface Props {
  view: View;
  onChange: (view: View) => void;
  state: AppState;
}

const navigation: Array<{ id: View; icon: string; label: string }> = [
  { id: 'catalog', icon: '🎮', label: 'Каталог' },
  { id: 'installed', icon: '📦', label: 'Установлено' },
  { id: 'settings', icon: '⚙️', label: 'Настройки' },
];

export default function Sidebar({ view, onChange, state }: Props) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">TF2</div>
        <div>
          <div className="brand-name">Mod Manager</div>
          <div className="brand-sub">каталог модов</div>
        </div>
      </div>

      <nav className="nav">
        {navigation.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${view === item.id ? 'active' : ''}`}
            onClick={() => onChange(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
            {item.id === 'installed' && state.installed.length > 0 && (
              <span className="nav-count">{state.installed.length}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className={`status-dot ${state.exists ? 'ok' : 'bad'}`} />
        <div className="status-text">
          <strong>{state.exists ? 'Папка TF2 найдена' : 'Папка TF2 не найдена'}</strong>
          <span title={state.settings.customPath || state.detectedPath}>
            {state.settings.customPath || state.detectedPath || 'Укажи путь в настройках'}
          </span>
        </div>
      </div>
    </aside>
  );
}
