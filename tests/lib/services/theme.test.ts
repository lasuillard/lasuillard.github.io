import type { StorageAdapter } from "#lib/client/storage.js";
import { THEME_STORAGE_KEY } from "#lib/client/theme.js";
import { createThemeService } from "#lib/services/theme.js";
import { createThemeStore } from "#lib/stores/theme.svelte.js";
import { Theme } from "#lib/theme.js";
import { describe, expect, it, vi } from "vitest";

/**
 * Create an in-memory StorageAdapter test double.
 * @param initial Initial key-value entries.
 * @returns Mocked storage adapter with backing map.
 */
function createMemoryStorage(
  initial: Record<string, string> = {},
): StorageAdapter & { data: Map<string, string> } {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      data.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      data.delete(key);
    }),
  };
}

describe("createThemeService", () => {
  it("loads a valid JSON-quoted theme from storage on init", () => {
    const store = createThemeStore();
    const storage = createMemoryStorage({
      [THEME_STORAGE_KEY]: JSON.stringify(Theme.Dark),
    });
    const applyThemeToDocument = vi.fn();
    const service = createThemeService({
      store,
      storage,
      getPreferredColorScheme: () => Theme.Light,
      applyThemeToDocument,
      watchThemeStorage: () => () => {},
    });

    const resolved = service.init();

    expect(resolved).toBe(Theme.Dark);
    expect(store.current).toBe(Theme.Dark);
    expect(applyThemeToDocument).toHaveBeenCalledWith(Theme.Dark);
  });

  it("loads a valid plain string theme from storage on init", () => {
    const store = createThemeStore();
    const storage = createMemoryStorage({
      [THEME_STORAGE_KEY]: Theme.Dark,
    });
    const applyThemeToDocument = vi.fn();
    const service = createThemeService({
      store,
      storage,
      getPreferredColorScheme: () => Theme.Light,
      applyThemeToDocument,
      watchThemeStorage: () => () => {},
    });

    const resolved = service.init();

    expect(resolved).toBe(Theme.Dark);
    expect(store.current).toBe(Theme.Dark);
    expect(applyThemeToDocument).toHaveBeenCalledWith(Theme.Dark);
  });

  it("falls back to OS color scheme when storage is empty or invalid", () => {
    for (const preferred of [Theme.Dark, Theme.Light]) {
      for (const raw of [undefined, '"cheddar-cheese"', "invalid-theme"]) {
        const store = createThemeStore();
        const storage = createMemoryStorage(
          raw !== undefined ? { [THEME_STORAGE_KEY]: raw } : {},
        );
        const applyThemeToDocument = vi.fn();
        const service = createThemeService({
          store,
          storage,
          getPreferredColorScheme: () => preferred,
          applyThemeToDocument,
          watchThemeStorage: () => () => {},
        });

        const resolved = service.init();

        expect(resolved).toBe(preferred);
        expect(store.current).toBe(preferred);
        expect(applyThemeToDocument).toHaveBeenCalledWith(preferred);
      }
    }
  });

  it("cleans up prior storage subscription when init is called repeatedly", () => {
    const unsubscribeFirst = vi.fn();
    const unsubscribeSecond = vi.fn();
    const watchThemeStorage = vi
      .fn<() => () => void>()
      .mockReturnValueOnce(unsubscribeFirst)
      .mockReturnValueOnce(unsubscribeSecond);

    const service = createThemeService({
      store: createThemeStore(),
      storage: createMemoryStorage(),
      getPreferredColorScheme: () => Theme.Light,
      applyThemeToDocument: vi.fn(),
      watchThemeStorage,
    });

    service.init();
    expect(unsubscribeFirst).not.toHaveBeenCalled();

    service.init();
    expect(unsubscribeFirst).toHaveBeenCalledTimes(1);

    service.destroy();
    expect(unsubscribeSecond).toHaveBeenCalledTimes(1);
  });

  it("syncs store and document on cross-tab storage updates without rewriting storage", () => {
    let storageCallback: ((theme: Theme) => void) | undefined;
    const store = createThemeStore();
    const storage = createMemoryStorage();
    const applyThemeToDocument = vi.fn();

    const service = createThemeService({
      store,
      storage,
      getPreferredColorScheme: () => Theme.Light,
      applyThemeToDocument,
      watchThemeStorage: (cb) => {
        storageCallback = cb;
        return () => {};
      },
    });

    service.init();
    storageCallback?.(Theme.Dark);

    expect(store.current).toBe(Theme.Dark);
    expect(applyThemeToDocument).toHaveBeenLastCalledWith(Theme.Dark);
    expect(storage.setItem).not.toHaveBeenCalled();

    // Invalid theme updates from external listeners must be ignored
    const callCountBeforeInvalid = applyThemeToDocument.mock.calls.length;
    storageCallback?.("invalid-theme" as Theme);
    expect(store.current).toBe(Theme.Dark);
    expect(applyThemeToDocument).toHaveBeenCalledTimes(callCountBeforeInvalid);
  });

  it("setTheme updates store, applies to document, and persists JSON-serialized theme", () => {
    const store = createThemeStore();
    const storage = createMemoryStorage();
    const applyThemeToDocument = vi.fn();
    const service = createThemeService({
      store,
      storage,
      getPreferredColorScheme: () => Theme.Light,
      applyThemeToDocument,
      watchThemeStorage: () => () => {},
    });

    service.setTheme(Theme.Dark);

    expect(store.current).toBe(Theme.Dark);
    expect(applyThemeToDocument).toHaveBeenCalledWith(Theme.Dark);
    expect(storage.setItem).toHaveBeenCalledWith(
      THEME_STORAGE_KEY,
      JSON.stringify(Theme.Dark),
    );
  });

  it("setTheme throws on invalid theme without mutating state or storage", () => {
    const store = createThemeStore(Theme.Light);
    const storage = createMemoryStorage();
    const applyThemeToDocument = vi.fn();
    const service = createThemeService({
      store,
      storage,
      getPreferredColorScheme: () => Theme.Light,
      applyThemeToDocument,
      watchThemeStorage: () => () => {},
    });

    expect(() => service.setTheme("cheesy-pizza" as Theme)).toThrowError(
      /^Invalid theme: (.+)$/,
    );
    expect(store.current).toBe(Theme.Light);
    expect(applyThemeToDocument).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("toggleTheme flips between Light and Dark and persists each change", () => {
    const store = createThemeStore(Theme.Light);
    const storage = createMemoryStorage();
    const applyThemeToDocument = vi.fn();
    const service = createThemeService({
      store,
      storage,
      getPreferredColorScheme: () => Theme.Light,
      applyThemeToDocument,
      watchThemeStorage: () => () => {},
    });

    expect(service.toggleTheme()).toBe(Theme.Dark);
    expect(store.current).toBe(Theme.Dark);
    expect(storage.data.get(THEME_STORAGE_KEY)).toBe(
      JSON.stringify(Theme.Dark),
    );

    expect(service.toggleTheme()).toBe(Theme.Light);
    expect(store.current).toBe(Theme.Light);
    expect(storage.data.get(THEME_STORAGE_KEY)).toBe(
      JSON.stringify(Theme.Light),
    );
  });
});
