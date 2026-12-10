// @vitest-environment happy-dom
import { SEARCH_INDEX_OPTIONS, type SearchDocument } from "#lib/search.js";
import { createSearchStore, searchStore } from "#lib/stores/search.svelte.js";
import MiniSearch from "minisearch";
import { afterEach, describe, expect, it } from "vitest";

describe("createSearchStore", () => {
  afterEach(() => {
    searchStore.reset();
  });

  it("initializes in idle state with no engine or error", () => {
    const store = createSearchStore();
    expect(store.status).toBe("idle");
    expect(store.engine).toBeUndefined();
    expect(store.error).toBeUndefined();
  });

  it("transitions through loading, ready, error, and reset states", () => {
    const store = createSearchStore();
    const engine = new MiniSearch<SearchDocument>(SEARCH_INDEX_OPTIONS);
    const fallback = new MiniSearch<SearchDocument>(SEARCH_INDEX_OPTIONS);
    const failure = new Error("network error");

    store.setLoading();
    expect(store.status).toBe("loading");
    expect(store.error).toBeUndefined();

    store.setEngine(engine);
    expect(store.status).toBe("ready");
    expect(store.engine).toBe(engine);
    expect(store.error).toBeUndefined();

    store.setError(failure, fallback);
    expect(store.status).toBe("error");
    expect(store.error).toBe(failure);
    expect(store.engine).toBe(fallback);

    store.reset();
    expect(store.status).toBe("idle");
    expect(store.engine).toBeUndefined();
    expect(store.error).toBeUndefined();
  });

  it("keeps separate instances isolated and exposes singleton searchStore", () => {
    const first = createSearchStore();
    const second = createSearchStore();
    const engine = new MiniSearch<SearchDocument>(SEARCH_INDEX_OPTIONS);

    first.setEngine(engine);
    expect(first.status).toBe("ready");
    expect(second.status).toBe("idle");

    searchStore.setEngine(engine);
    expect(searchStore.engine).toBe(engine);
    expect(searchStore.status).toBe("ready");
  });
});
