import {
  createBrowserStorage,
  type StorageAdapter,
} from "#lib/client/storage.js";
import {
  applyThemeToDocument,
  getPreferredColorScheme,
  parseStoredTheme,
  THEME_STORAGE_KEY,
  watchThemeStorage,
} from "#lib/client/theme.js";
import { themeStore, type ThemeStore } from "#lib/stores/theme.svelte.js";
import { isTheme, Theme } from "#lib/theme.js";

export interface ThemeServiceDeps {
  store: ThemeStore;
  storage: StorageAdapter;
  getPreferredColorScheme: () => Theme;
  applyThemeToDocument: (theme: Theme) => void;
  watchThemeStorage: (onThemeChange: (theme: Theme) => void) => () => void;
}

export interface ThemeService {
  init(): Theme;
  setTheme(theme: Theme): void;
  toggleTheme(): Theme;
  destroy(): void;
}

/**
 * Create a theme service orchestrating reactive store state, document theme sync,
 * storage persistence, and cross-tab updates.
 * @param deps Optional dependency overrides for testing.
 * @returns Configured {@link ThemeService}.
 */
export function createThemeService(
  deps: Partial<ThemeServiceDeps> = {},
): ThemeService {
  const store = deps.store ?? themeStore;
  const storage = deps.storage ?? createBrowserStorage();
  const getPreferred = deps.getPreferredColorScheme ?? getPreferredColorScheme;
  const applyToDocument = deps.applyThemeToDocument ?? applyThemeToDocument;
  const watchStorage = deps.watchThemeStorage ?? watchThemeStorage;

  let unsubscribeStorage: (() => void) | undefined;

  /**
   * Synchronize both the reactive store and root DOM attribute to a validated theme.
   * @param theme Valid theme to apply.
   */
  function applyResolvedTheme(theme: Theme) {
    store.set(theme);
    applyToDocument(theme);
  }

  /**
   * Unsubscribe any active cross-tab storage listener.
   */
  function destroy() {
    unsubscribeStorage?.();
    unsubscribeStorage = undefined;
  }

  /**
   * Initialize the theme from storage or OS preference and subscribe to cross-tab updates.
   * @returns Resolved initial {@link Theme}.
   */
  function init(): Theme {
    destroy();

    const stored = parseStoredTheme(storage.getItem(THEME_STORAGE_KEY));
    const resolved = stored ?? getPreferred();
    console.debug(`Initialized theme: "${resolved}"`);

    applyResolvedTheme(resolved);

    unsubscribeStorage = watchStorage((nextTheme) => {
      if (isTheme(nextTheme)) {
        applyResolvedTheme(nextTheme);
      }
    });

    return resolved;
  }

  /**
   * Validate, apply, and persist the specified theme.
   * @param theme Theme to activate.
   */
  function setTheme(theme: Theme) {
    if (!isTheme(theme)) {
      throw new Error(`Invalid theme: ${String(theme)}`);
    }
    applyResolvedTheme(theme);
    storage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme));
    console.debug(`Theme changed to "${theme}"`);
  }

  /**
   * Toggle between {@link Theme.Dark} and {@link Theme.Light}, updating DOM and persistence.
   * @returns Newly activated {@link Theme}.
   */
  function toggleTheme(): Theme {
    const nextTheme = store.current === Theme.Dark ? Theme.Light : Theme.Dark;
    setTheme(nextTheme);
    return nextTheme;
  }

  return {
    init,
    setTheme,
    toggleTheme,
    destroy,
  };
}

/**
 * Default application-wide theme service singleton.
 */
export const themeService = createThemeService();
