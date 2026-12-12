// @vitest-environment happy-dom
import {
  applyThemeToDocument,
  getPreferredColorScheme,
  parseStoredTheme,
  readThemeFromDocument,
  THEME_STORAGE_KEY,
  watchThemeStorage,
} from "#lib/client/theme.js";
import { Theme } from "#lib/theme.js";
import { beforeEach, describe, expect, it, vi } from "vitest";

describe("parseStoredTheme", () => {
  it("parses JSON-quoted theme strings", () => {
    expect(parseStoredTheme(JSON.stringify(Theme.Dark))).toBe(Theme.Dark);
    expect(parseStoredTheme(JSON.stringify(Theme.Light))).toBe(Theme.Light);
  });

  it("parses plain unquoted theme strings", () => {
    expect(parseStoredTheme(Theme.Dark)).toBe(Theme.Dark);
    expect(parseStoredTheme(Theme.Light)).toBe(Theme.Light);
  });

  it("returns null for empty, null, invalid, or non-string JSON values", () => {
    expect(parseStoredTheme(null)).toBeNull();
    expect(parseStoredTheme("")).toBeNull();
    expect(parseStoredTheme("cheddar-cheese")).toBeNull();
    expect(parseStoredTheme('"invalid-theme"')).toBeNull();
    expect(parseStoredTheme("123")).toBeNull();
    expect(parseStoredTheme("{}")).toBeNull();
    expect(parseStoredTheme("null")).toBeNull();
  });
});

describe("getPreferredColorScheme", () => {
  it("returns Theme.Dark when dark color scheme matches", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query === "(prefers-color-scheme: dark)",
      })),
    );
    expect(getPreferredColorScheme()).toBe(Theme.Dark);
  });

  it("returns Theme.Light when dark color scheme does not match", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false })),
    );
    expect(getPreferredColorScheme()).toBe(Theme.Light);
  });

  it("falls back to Theme.Light when matchMedia throws", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => {
        throw new Error("matchMedia unavailable");
      }),
    );
    expect(getPreferredColorScheme()).toBe(Theme.Light);
  });
});

describe("applyThemeToDocument & readThemeFromDocument", () => {
  beforeEach(() => {
    document.documentElement.removeAttribute("data-theme");
  });

  it("sets and reads data-theme attribute on document root", () => {
    applyThemeToDocument(Theme.Dark);
    expect(document.documentElement.getAttribute("data-theme")).toBe(
      Theme.Dark,
    );
    expect(readThemeFromDocument()).toBe(Theme.Dark);

    applyThemeToDocument(Theme.Light);
    expect(readThemeFromDocument()).toBe(Theme.Light);
  });

  it("throws when applying an invalid theme", () => {
    expect(() => applyThemeToDocument("cheesy-pizza" as Theme)).toThrowError(
      /^Invalid theme: (.+)$/,
    );
  });

  it("defaults to Theme.Light when data-theme is missing or invalid", () => {
    expect(readThemeFromDocument()).toBe(Theme.Light);

    document.documentElement.setAttribute("data-theme", "invalid-theme");
    expect(readThemeFromDocument()).toBe(Theme.Light);
  });
});

describe("watchThemeStorage", () => {
  it("invokes callback on valid JSON-quoted or plain theme storage events", () => {
    const onChange = vi.fn();
    const unsubscribe = watchThemeStorage(onChange);

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: THEME_STORAGE_KEY,
        newValue: JSON.stringify(Theme.Dark),
      }),
    );
    expect(onChange).toHaveBeenLastCalledWith(Theme.Dark);

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: THEME_STORAGE_KEY,
        newValue: Theme.Light,
      }),
    );
    expect(onChange).toHaveBeenLastCalledWith(Theme.Light);
    expect(onChange).toHaveBeenCalledTimes(2);

    unsubscribe();
  });

  it("ignores unrelated keys and invalid theme values", () => {
    const onChange = vi.fn();
    const unsubscribe = watchThemeStorage(onChange);

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "other-key",
        newValue: Theme.Dark,
      }),
    );
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: THEME_STORAGE_KEY,
        newValue: '"invalid-theme"',
      }),
    );
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: THEME_STORAGE_KEY,
        newValue: null,
      }),
    );

    expect(onChange).not.toHaveBeenCalled();
    unsubscribe();
  });

  it("stops notifying after unsubscribe is called", () => {
    const onChange = vi.fn();
    const unsubscribe = watchThemeStorage(onChange);

    unsubscribe();

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: THEME_STORAGE_KEY,
        newValue: JSON.stringify(Theme.Dark),
      }),
    );

    expect(onChange).not.toHaveBeenCalled();
  });
});
