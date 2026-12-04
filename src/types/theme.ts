export type DashboardTheme = 'obsidian-luxe' | 'classic' | 'agama' | 'volt';

export const THEME_STORAGE_KEY = 'qashqai_ui_theme';

export function loadStoredTheme(): DashboardTheme {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'classic' || raw === 'obsidian-luxe' || raw === 'agama' || raw === 'volt') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'obsidian-luxe';
}
