import { PostSchema, type Post } from "#lib/post.js";
import { SEARCH_INDEX_OPTIONS, type SearchDocument } from "#lib/search.js";
import { postRepository } from "#lib/server/post.js";
import { GET, prerender } from "#routes/api/search-index/+server.js";
import MiniSearch, { type AsPlainObject } from "minisearch";
import { afterEach, describe, expect, it, vi } from "vitest";

const samplePosts: Post[] = [
  PostSchema.parse({
    metadata: {
      id: "1",
      slug: "svelte-guide",
      title: "Svelte 5 가이드",
      publicationDate: "2025-02-01",
      summary: "Svelte 5 runes overview",
      tags: ["svelte", "frontend"],
    },
    content: "# Svelte 5\nRunes make `reactivity` explicit.",
  }),
  PostSchema.parse({
    metadata: {
      id: "2",
      slug: "python-tips",
      title: "Python Async Tips",
      publicationDate: "2025-03-10",
      summary: "Asyncio patterns",
      tags: ["python"],
    },
    content: "Use `asyncio.TaskGroup` for structured concurrency.",
  }),
];

describe("GET /api/search-index", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("is configured for prerendering", () => {
    expect(prerender).toBe(true);
  });

  it("returns a serialized MiniSearch v2 index loadable with SEARCH_INDEX_OPTIONS", async () => {
    vi.spyOn(postRepository, "getAllPosts").mockResolvedValue(samplePosts);

    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");

    const serialized = (await response.json()) as AsPlainObject;
    expect(serialized.serializationVersion).toBe(2);

    const loaded = MiniSearch.loadJS<SearchDocument>(
      serialized,
      SEARCH_INDEX_OPTIONS,
    );
    expect(loaded.documentCount).toBe(2);

    const svelteHits = loaded.search("reactivity");
    expect(svelteHits).toHaveLength(1);
    expect(svelteHits[0].id).toBe("1");
    expect(svelteHits[0]["metadata.title"]).toBe("Svelte 5 가이드");
    expect(svelteHits[0]["metadata.slug"]).toBe("svelte-guide");
    expect(svelteHits[0].rawContent).toContain("`reactivity`");

    const pythonHits = loaded.search("TaskGroup");
    expect(pythonHits).toHaveLength(1);
    expect(pythonHits[0].id).toBe("2");
  });

  it("returns a valid empty MiniSearch index when no posts exist", async () => {
    vi.spyOn(postRepository, "getAllPosts").mockResolvedValue([]);

    const response = await GET();
    expect(response.status).toBe(200);

    const serialized = (await response.json()) as AsPlainObject;
    const loaded = MiniSearch.loadJS<SearchDocument>(
      serialized,
      SEARCH_INDEX_OPTIONS,
    );
    expect(loaded.documentCount).toBe(0);
  });
});
