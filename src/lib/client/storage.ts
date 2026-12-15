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
 * Safe browser storage adapter wrapping `window.localStorage` (or a custom `Storage` getter).
 * Guards against non-browser environments and storage exceptions (e.g. private browsing or quota errors).
 */
export class BrowserStorage implements StorageAdapter {
  #getStorage: () => Storage | undefined;

  /**
   * Create a safe browser storage adapter.
   * @param getStorage Optional getter returning a Web Storage instance. Defaults to `() => window.localStorage`.
   */
  constructor(
    getStorage: () => Storage | undefined = () =>
      typeof window !== "undefined" ? window.localStorage : undefined,
  ) {
    this.#getStorage = getStorage;
  }

  /**
   * Safely read a value from browser storage.
   * @param key Storage key.
   * @returns Stored value, or `null` if unavailable or unreadable.
   */
  getItem(key: string): string | null {
    if (!browser) return null;
    try {
      return this.#getStorage()?.getItem(key) ?? null;
    } catch (error) {
      console.warn(`Failed to read key "${key}" from storage:`, error);
      return null;
    }
  }

  /**
   * Safely write a value to browser storage.
   * @param key Storage key.
   * @param value String value to store.
   */
  setItem(key: string, value: string): void {
    if (!browser) return;
    try {
      this.#getStorage()?.setItem(key, value);
    } catch (error) {
      console.warn(`Failed to write key "${key}" to storage:`, error);
    }
  }

  /**
   * Safely remove a key from browser storage.
   * @param key Storage key.
   */
  removeItem(key: string): void {
    if (!browser) return;
    try {
      this.#getStorage()?.removeItem(key);
    } catch (error) {
      console.warn(`Failed to remove key "${key}" from storage:`, error);
    }
  }
}
