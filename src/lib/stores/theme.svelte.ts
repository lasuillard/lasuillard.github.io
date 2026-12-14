import { isTheme, Theme } from "#lib/theme.js";

/**
 * Ephemeral reactive store for the active UI theme.
 */
export class ThemeStore {
  #current = $state<Theme>(Theme.Light);

  /**
   * Create an isolated reactive theme store defaulting to {@link Theme.Light}.
   * @param initial Initial theme value. Defaults to {@link Theme.Light}.
   */
  constructor(initial: Theme = Theme.Light) {
    this.#current = isTheme(initial) ? initial : Theme.Light;
  }

  get current(): Theme {
    return this.#current;
  }

  /**
   * Validate and update the active theme.
   * @param theme Theme to activate.
   */
  set(theme: Theme): void {
    if (!isTheme(theme)) {
      throw new Error(`Invalid theme: ${String(theme)}`);
    }
    this.#current = theme;
  }

  /**
   * Reset the active theme back to {@link Theme.Light}.
   */
  reset(): void {
    this.#current = Theme.Light;
  }
}

/**
 * Application-wide ephemeral reactive theme store.
 */
export const themeStore = new ThemeStore();
