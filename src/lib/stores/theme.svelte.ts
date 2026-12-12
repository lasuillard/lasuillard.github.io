import { isTheme, Theme } from "#lib/theme.js";

/**
 * Ephemeral reactive store interface for the active UI theme.
 */
export interface ThemeStore {
  readonly current: Theme;
  set(theme: Theme): void;
  reset(): void;
}

/**
 * Create an isolated reactive theme store defaulting to {@link Theme.Light}.
 * @param initial Initial theme value. Defaults to {@link Theme.Light}.
 * @returns Reactive {@link ThemeStore} instance.
 */
export function createThemeStore(initial: Theme = Theme.Light): ThemeStore {
  let current = $state<Theme>(isTheme(initial) ? initial : Theme.Light);

  return {
    get current() {
      return current;
    },
    set(theme: Theme) {
      if (!isTheme(theme)) {
        throw new Error(`Invalid theme: ${String(theme)}`);
      }
      current = theme;
    },
    reset() {
      current = Theme.Light;
    },
  };
}

/**
 * Application-wide ephemeral reactive theme store.
 */
export const themeStore = createThemeStore();
