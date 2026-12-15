import { themeStore } from "#lib/stores/index.js";
import { ThemeStore } from "#lib/stores/theme.svelte.js";
import { Theme } from "#lib/theme.js";
import { describe, expect, it } from "vitest";

describe("ThemeStore", () => {
  it("defaults to Theme.Light", () => {
    const store = new ThemeStore();
    expect(store.current).toBe(Theme.Light);
  });

  it("accepts a valid initial theme and falls back to Theme.Light when invalid", () => {
    const darkStore = new ThemeStore(Theme.Dark);
    expect(darkStore.current).toBe(Theme.Dark);

    const invalidStore = new ThemeStore("invalid" as Theme);
    expect(invalidStore.current).toBe(Theme.Light);
  });

  it("updates current theme via set and resets back to Theme.Light", () => {
    const store = new ThemeStore();
    store.set(Theme.Dark);
    expect(store.current).toBe(Theme.Dark);

    store.reset();
    expect(store.current).toBe(Theme.Light);
  });

  it("throws when setting an invalid theme without mutating state", () => {
    const store = new ThemeStore(Theme.Dark);
    expect(() => store.set("cheesy-pizza" as Theme)).toThrowError(
      /^Invalid theme: (.+)$/,
    );
    expect(store.current).toBe(Theme.Dark);
  });

  it("keeps separate store instances isolated", () => {
    const first = new ThemeStore();
    const second = new ThemeStore();

    first.set(Theme.Dark);
    expect(first.current).toBe(Theme.Dark);
    expect(second.current).toBe(Theme.Light);
  });

  it("exposes an application-wide themeStore singleton", () => {
    expect(themeStore.current).toBe(Theme.Light);
    themeStore.set(Theme.Dark);
    expect(themeStore.current).toBe(Theme.Dark);
  });
});
