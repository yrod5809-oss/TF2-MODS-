export type SourceType = 'html' | 'json';

export interface SourceSelectors {
  list: string;
  title: string;
  image: string;
  link: string;
  description: string;
  download: string;
}

export interface CatalogFeed {
  apiUrl: string;
  pages: number;
}

export interface CatalogSource {
  id: string;
  name: string;
  baseUrl: string;
  enabled: boolean;
  type: SourceType;
  selectors: SourceSelectors;
  /** Необязательный JSON API-эндпоинт (используется вместо HTML, если задан). */
  apiUrl?: string;
  /** Сколько страниц выдачи загружать (для API с параметром _nPage). */
  pages?: number;
  /** Дополнительные ленты того же источника (например, отдельные категории). */
  extraFeeds?: CatalogFeed[];
}

export interface CatalogMod {
  id: string;
  title: string;
  author?: string;
  description?: string;
  category?: string;
  subcategory?: string;
  image?: string;
  pageUrl: string;
  downloadUrl?: string;
  source: string;
  sourceName: string;
}

export interface CatalogResult {
  items: CatalogMod[];
  errors: Array<{ source: string; message: string }>;
  /** true, если каталог взят из локального кэша. */
  cached?: boolean;
  savedAt?: number;
}

export interface CatalogProgress {
  /** Сколько страниц уже обработано. */
  done: number;
  /** Всего страниц к загрузке. */
  total: number;
  /** Сколько модов получено на текущий момент. */
  items: number;
}

/** Порция модов, пришедшая во время загрузки каталога (для показа «на лету»). */
export interface CatalogPartial {
  items: CatalogMod[];
  done: number;
  total: number;
  /** Сколько всего модов уже получено. */
  itemsTotal: number;
}

export interface InstalledMod {
  id: string;
  name: string;
  dirName: string;
  enabled: boolean;
  source?: string;
  sourceName?: string;
  pageUrl?: string;
  image?: string;
  description?: string;
  installedAt: string;
}

export interface AppSettings {
  customPath: string;
  sources: CatalogSource[];
}

export interface AppState {
  settings: AppSettings;
  installed: InstalledMod[];
  detectedPath: string;
  exists: boolean;
}

export interface ProgressEvent {
  phase: string;
  detail?: string;
  percent?: number;
}

export interface ImportResult {
  added: InstalledMod[];
  errors: string[];
  skipped: string[];
}

export interface AppApi {
  getState(): Promise<AppState>;
  saveSettings(settings: AppSettings): Promise<AppState>;
  detectPath(): Promise<{ path: string; exists: boolean }>;
  chooseFolder(): Promise<string | null>;
  fetchCatalog(force?: boolean): Promise<CatalogResult>;
  onCatalogProgress(callback: (event: CatalogProgress) => void): () => void;
  onCatalogPartial(callback: (event: CatalogPartial) => void): () => void;
  installMod(mod: CatalogMod): Promise<InstalledMod>;
  installLocal(): Promise<InstalledMod | null>;
  importFiles(paths: string[]): Promise<ImportResult>;
  getPathForFile(file: File): string;
  toggleMod(id: string, enabled: boolean): Promise<InstalledMod[]>;
  uninstallMod(id: string): Promise<InstalledMod[]>;
  openFolder(): Promise<void>;
  openModFolder(id: string): Promise<void>;
  openExternal(url: string): Promise<void>;
  onProgress(callback: (event: ProgressEvent) => void): () => void;
}
