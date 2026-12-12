import { PostSchema } from "#lib/post.js";
import {
  SEARCH_INDEX_OPTIONS,
  toSearchDocument,
  type SearchDocument,
} from "#lib/search.js";
import { createSearchService } from "#lib/services/search.js";
import { createSearchStore } from "#lib/stores/search.svelte.js";
import MiniSearch from "minisearch";
import { describe, expect, it, vi } from "vitest";

/**
 * Create a validated test post fixture.
 * @param id Post identifier.
 * @param content Raw markdown content.
 * @returns Parsed test post.
 */
function createTestPost(id = "1", content = "Contains unique-search-word.") {
  return PostSchema.parse({
    metadata: {
      id,
      slug: `test-post-${id}`,
      title: `Test Post ${id}`,
      publicationDate: new Date("2025-01-01T00:00:00Z"),
      preview: "/preview.png",
      summary: "summary",
      tags: ["test"],
    },
    content,
  });
}

/**
 * Serialize a MiniSearch index populated with the given posts.
 * @param posts Posts to include in the serialized index.
 * @returns Plain JSON index object.
 */
function createSerializedIndex(posts = [createTestPost()]) {
  const miniSearch = new MiniSearch<SearchDocument>(SEARCH_INDEX_OPTIONS);
  miniSearch.addAll(posts.map(toSearchDocument));
  return miniSearch.toJSON();
}

describe("createSearchService", () => {
  it("fetches and deserializes a valid prebuilt search index (serializationVersion: 2)", async () => {
    const serialized = createSerializedIndex();
    expect(serialized.serializationVersion).toBe(2);

    const store = createSearchStore();
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json: async () => serialized,
    } as Response);

    const service = createSearchService({ store, fetch: mockFetch });
    const engine = await service.init();

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith("/api/search-index");
    expect(store.status).toBe("ready");
    expect(store.engine).toBe(engine);
    expect(store.error).toBeUndefined();
    expect(engine.documentCount).toBe(1);

    const results = engine.search("unique-search-word");
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe("1");
  });

  it("deduplicates concurrent in-flight init calls and reuses ready engine", async () => {
    const serialized = createSerializedIndex();
    let resolveFetch: ((res: Response) => void) | undefined;
    const mockFetch = vi.fn<typeof fetch>(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const store = createSearchStore();
    const service = createSearchService({ store, fetch: mockFetch });

    const firstPromise = service.init();
    const secondPromise = service.init();
    expect(store.status).toBe("loading");
    expect(firstPromise).toBe(secondPromise);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    resolveFetch?.({
      ok: true,
      json: async () => serialized,
    } as Response);

    const [firstEngine, secondEngine] = await Promise.all([
      firstPromise,
      secondPromise,
    ]);
    expect(firstEngine).toBe(secondEngine);

    const cachedEngine = await service.init();
    expect(cachedEngine).toBe(firstEngine);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("falls back to empty engine and sets error state on HTTP failure, then allows retry", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const serialized = createSerializedIndex();
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => serialized,
      } as Response);

    const store = createSearchStore();
    const service = createSearchService({ store, fetch: mockFetch });

    const fallback = await service.init();
    expect(fallback.documentCount).toBe(0);
    expect(store.status).toBe("error");
    expect(store.engine).toBe(fallback);
    expect(store.error).toBeInstanceOf(Error);
    expect(errorSpy).toHaveBeenCalled();

    const recovered = await service.init();
    expect(store.status).toBe("ready");
    expect(store.error).toBeUndefined();
    expect(recovered.documentCount).toBe(1);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("falls back to empty engine when deserialization fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json: async () => ({ invalid: true }),
    } as Response);

    const store = createSearchStore();
    const service = createSearchService({ store, fetch: mockFetch });

    const engine = await service.init();
    expect(engine.documentCount).toBe(0);
    expect(store.status).toBe("error");
    expect(store.error).toBeDefined();
  });

  it("indexes posts on the fly with loadFromPosts", async () => {
    const store = createSearchStore();
    const service = createSearchService({ store });
    const post = createTestPost("42", "Dynamic indexing test content.");

    const engine = await service.loadFromPosts([post]);
    expect(store.status).toBe("ready");
    expect(store.engine).toBe(engine);
    expect(engine.search("Dynamic")).toHaveLength(1);
  });

  it("resets store and ignores stale in-flight init completion after reset", async () => {
    const serialized = createSerializedIndex();
    let resolveFetch: ((res: Response) => void) | undefined;
    const mockFetch = vi.fn<typeof fetch>(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const store = createSearchStore();
    const service = createSearchService({ store, fetch: mockFetch });

    const pending = service.init();
    expect(store.status).toBe("loading");

    service.reset();
    expect(store.status).toBe("idle");
    expect(store.engine).toBeUndefined();

    resolveFetch?.({
      ok: true,
      json: async () => serialized,
    } as Response);
    await pending;

    expect(store.status).toBe("idle");
    expect(store.engine).toBeUndefined();
  });

  it("ignores stale in-flight init completion when loadFromPosts supersedes it", async () => {
    const prebuilt = createSerializedIndex([
      createTestPost("1", "Prebuilt legacy content."),
    ]);
    const dynamicPost = createTestPost("99", "Fresh dynamic content.");

    let resolveFetch: ((res: Response) => void) | undefined;
    const mockFetch = vi.fn<typeof fetch>(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const store = createSearchStore();
    const service = createSearchService({ store, fetch: mockFetch });

    const pendingInit = service.init();
    expect(store.status).toBe("loading");

    const dynamicEngine = await service.loadFromPosts([dynamicPost]);
    expect(store.status).toBe("ready");
    expect(store.engine).toBe(dynamicEngine);

    resolveFetch?.({
      ok: true,
      json: async () => prebuilt,
    } as Response);
    await pendingInit;

    expect(store.status).toBe("ready");
    expect(store.engine).toBe(dynamicEngine);
    expect(store.engine?.search("Fresh")).toHaveLength(1);
    expect(store.engine?.search("Prebuilt")).toHaveLength(0);
  });

  it("handles fetch network rejection and shares fallback engine across concurrent callers", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let rejectFetch: ((reason?: unknown) => void) | undefined;
    const mockFetch = vi.fn<typeof fetch>(
      () =>
        new Promise((_, reject) => {
          rejectFetch = reject;
        }),
    );

    const store = createSearchStore();
    const service = createSearchService({ store, fetch: mockFetch });

    const first = service.init();
    const second = service.init();
    expect(first).toBe(second);

    rejectFetch?.(new TypeError("Failed to fetch"));
    const [firstFallback, secondFallback] = await Promise.all([first, second]);

    expect(firstFallback).toBe(secondFallback);
    expect(firstFallback.documentCount).toBe(0);
    expect(store.status).toBe("error");
    expect(store.error).toBeInstanceOf(TypeError);
  });
});
