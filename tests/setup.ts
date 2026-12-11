import { searchService } from "#lib/services/search.js";
import { themeStore } from "#lib/stores/theme.svelte.js";
import { cleanup } from "@testing-library/svelte";
import { afterEach, beforeEach, vi } from "vitest";

beforeEach(() => {
  // Stub default color scheme preference to dark
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => {
      return { matches: query === "(prefers-color-scheme: dark)" };
    }),
  );
});

afterEach(() => {
  if (vi.isFakeTimers()) {
    vi.clearAllTimers();
    vi.useRealTimers();
  }
  themeStore.reset();
  searchService.reset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  cleanup();
});
