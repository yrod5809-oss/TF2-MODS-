import type { CatalogMod } from '../shared/types';

export type CategoryKey = 'all' | 'mods' | 'skins' | 'hud' | 'maps' | 'sounds' | 'effects' | 'other';

export const CATEGORY_ORDER: CategoryKey[] = ['all', 'mods', 'skins', 'hud', 'maps', 'sounds', 'effects', 'other'];

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  all: 'Все',
  mods: 'Моды',
  skins: 'Скины',
  hud: 'Худы',
  maps: 'Карты',
  sounds: 'Звуки',
  effects: 'Эффекты',
  other: 'Другое',
};

/** Раскладывает категории GameBanana по понятным вкладкам. */
export function categoryKey(mod: CatalogMod): CategoryKey {
  const category = `${mod.category || ''} ${mod.subcategory || ''}`.toLowerCase();
  if (!category.trim()) return 'mods';
  if (/gui|hud|interface|menu/.test(category)) return 'hud';
  if (/serverside|game files|prefab|effects?/.test(category)) {
    return /effects?/.test(category) ? 'effects' : 'mods';
  }
  if (/skin|texture|model|festive|viewmodel|weapon|cosmetic|hat|anime|paint|material|decal/.test(category)) return 'skins';
  if (/map|level|arena|payload|koth|ctf|mvm|mannpower/.test(category)) return 'maps';
  if (/sound|music|voice|killsound|audio|round|announcer/.test(category)) return 'sounds';
  if (/announcement|discussion|castaway|funny|general|other\/misc/.test(category)) return 'other';
  return 'mods';
}
