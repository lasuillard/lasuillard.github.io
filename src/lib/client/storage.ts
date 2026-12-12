import { browser } from "$app/env";

/**
 * Minimal synchronous key-value storage interface for dependency injection and safe browser access.
 */
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Create a safe browser storage adapter wrapping `window.localStorage` (or a custom `Storage` getter).
 * Guards against non-browser environments and storage exceptions (e.g. private browsing or quota errors).
 * @param getStorage Optional getter returning a Web Storage instance. Defaults to `() => window.localStorage`.
 * @returns Safe {@link StorageAdapter}.
 */
export function createBrowserStorage(
  getStorage: () => Storage | undefined = () =>
    typeof window !== "undefined" ? window.localStorage : undefined,
): StorageAdapter {
  return {
    getItem(key: string): string | null {
      if (!browser) return null;
      try {
        return getStorage()?.getItem(key) ?? null;
      } catch (error) {
        console.warn(`Failed to read key "${key}" from storage:`, error);
        return null;
      }
    },
    setItem(key: string, value: string): void {
      if (!browser) return;
      try {
        getStorage()?.setItem(key, value);
      } catch (error) {
        console.warn(`Failed to write key "${key}" to storage:`, error);
      }
    },
    removeItem(key: string): void {
      if (!browser) return;
      try {
        getStorage()?.removeItem(key);
      } catch (error) {
        console.warn(`Failed to remove key "${key}" from storage:`, error);
      }
    },
  };
}
