import { browser } from "$app/env";
import { isTheme, Theme } from "#lib/theme.js";

export const THEME_STORAGE_KEY = "theme";

/**
 * Parse a raw theme string from storage, accepting both JSON-quoted strings
 * (e.g. `"\"black\""`) and plain strings (e.g. `"black"`).
 * @param raw Raw value read from storage.
 * @returns Validated {@link Theme}, or `null` if missing or invalid.
 */
export function parseStoredTheme(raw: string | null): Theme | null {
  if (!raw) {
    return null;
  }

  let candidate: unknown;
  try {
    candidate = JSON.parse(raw);
  } catch {
    candidate = raw;
  }

  return isTheme(candidate) ? candidate : null;
}

/**
 * Detect the user's preferred color scheme from browser media queries.
 * @returns Preferred {@link Theme} (`Theme.Dark` or `Theme.Light`).
 */
export function getPreferredColorScheme(): Theme {
  if (!browser) return Theme.Light;
  try {
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return Theme.Dark;
    }
  } catch (error) {
    console.warn("Failed to read preferred color scheme:", error);
  }
  return Theme.Light;
}

/**
 * Apply the given theme to the root document element's `data-theme` attribute.
 * @param theme Theme to apply.
 */
export function applyThemeToDocument(theme: Theme): void {
  if (!isTheme(theme)) {
    throw new Error(`Invalid theme: ${String(theme)}`);
  }
  if (!browser) return;
  try {
    document.documentElement.setAttribute("data-theme", theme);
  } catch (error) {
    console.warn("Failed to apply theme to document:", error);
  }
}

/**
 * Read the currently applied theme from the root document element's `data-theme` attribute.
 * @returns Applied {@link Theme}, defaulting to {@link Theme.Light} if missing or invalid.
 */
export function readThemeFromDocument(): Theme {
  if (!browser) return Theme.Light;
  try {
    const current = document.documentElement.getAttribute("data-theme");
    if (isTheme(current)) {
      return current;
    }
  } catch (error) {
    console.warn("Failed to read theme from document:", error);
  }
  return Theme.Light;
}

/**
 * Listen for cross-tab theme updates via the browser `window` `"storage"` event.
 * @param onThemeChange Callback invoked with the parsed valid {@link Theme}.
 * @returns Unsubscribe cleanup function.
 */
export function watchThemeStorage(
  onThemeChange: (theme: Theme) => void,
): () => void {
  if (!browser || typeof window === "undefined") {
    return () => {};
  }

  /**
   * Handle cross-tab storage update events for the theme key.
   * @param event Browser storage event.
   */
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    const parsed = parseStoredTheme(event.newValue);
    if (parsed) {
      onThemeChange(parsed);
    }
  };

  try {
    window.addEventListener("storage", handleStorage);
  } catch (error) {
    console.warn("Failed to subscribe to theme storage events:", error);
    return () => {};
  }

  return () => {
    try {
      window.removeEventListener("storage", handleStorage);
    } catch (error) {
      console.warn("Failed to unsubscribe from theme storage events:", error);
    }
  };
}
