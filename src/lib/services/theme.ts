import { BrowserStorage, type StorageAdapter } from "#lib/client/storage.js";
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

/**
 * Theme service orchestrating reactive store state, document theme sync,
 * storage persistence, and cross-tab updates.
 */
export class ThemeService {
  #store: ThemeStore;
  #storage: StorageAdapter;
  #getPreferred: () => Theme;
  #applyToDocument: (theme: Theme) => void;
  #watchStorage: (onThemeChange: (theme: Theme) => void) => () => void;
  #unsubscribeStorage: (() => void) | undefined;

  /**
   * Create a theme service.
   * @param deps Optional dependency overrides for testing.
   */
  constructor(deps: Partial<ThemeServiceDeps> = {}) {
    this.#store = deps.store ?? themeStore;
    this.#storage = deps.storage ?? new BrowserStorage();
    this.#getPreferred =
      deps.getPreferredColorScheme ?? getPreferredColorScheme;
    this.#applyToDocument = deps.applyThemeToDocument ?? applyThemeToDocument;
    this.#watchStorage = deps.watchThemeStorage ?? watchThemeStorage;
  }

  /**
   * Synchronize both the reactive store and root DOM attribute to a validated theme.
   * @param theme Valid theme to apply.
   */
  #applyResolvedTheme(theme: Theme): void {
    this.#store.set(theme);
    this.#applyToDocument(theme);
  }

  /**
   * Unsubscribe any active cross-tab storage listener.
   */
  destroy(): void {
    this.#unsubscribeStorage?.();
    this.#unsubscribeStorage = undefined;
  }

  /**
   * Initialize the theme from storage or OS preference and subscribe to cross-tab updates.
   * @returns Resolved initial {@link Theme}.
   */
  init(): Theme {
    this.destroy();

    const stored = parseStoredTheme(this.#storage.getItem(THEME_STORAGE_KEY));
    const resolved = stored ?? this.#getPreferred();
    console.debug(`Initialized theme: "${resolved}"`);

    this.#applyResolvedTheme(resolved);

    this.#unsubscribeStorage = this.#watchStorage((nextTheme) => {
      if (isTheme(nextTheme)) {
        this.#applyResolvedTheme(nextTheme);
      }
    });

    return resolved;
  }

  /**
   * Validate, apply, and persist the specified theme.
   * @param theme Theme to activate.
   */
  setTheme(theme: Theme): void {
    if (!isTheme(theme)) {
      throw new Error(`Invalid theme: ${String(theme)}`);
    }
    this.#applyResolvedTheme(theme);
    this.#storage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme));
    console.debug(`Theme changed to "${theme}"`);
  }

  /**
   * Toggle between {@link Theme.Dark} and {@link Theme.Light}, updating DOM and persistence.
   * @returns Newly activated {@link Theme}.
   */
  toggleTheme(): Theme {
    const nextTheme =
      this.#store.current === Theme.Dark ? Theme.Light : Theme.Dark;
    this.setTheme(nextTheme);
    return nextTheme;
  }
}

/**
 * Default application-wide theme service singleton.
 */
export const themeService = new ThemeService();
