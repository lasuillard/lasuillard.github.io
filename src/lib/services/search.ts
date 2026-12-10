import {
  SEARCH_INDEX_OPTIONS,
  toSearchDocument,
  type SearchablePost,
  type SearchDocument,
} from "#lib/search.js";
import { searchStore, type SearchStore } from "#lib/stores/search.svelte.js";
import MiniSearch, { type AsPlainObject } from "minisearch";

export const DEFAULT_SEARCH_INDEX_URL = "/api/search-index";

export interface SearchServiceDeps {
  store: SearchStore;
  fetch: typeof globalThis.fetch;
  indexUrl: string;
}

export interface SearchService {
  init(): Promise<MiniSearch<SearchDocument>>;
  loadFromPosts(posts: SearchablePost[]): Promise<MiniSearch<SearchDocument>>;
  reset(): void;
}

/**
 * Create a search service managing index fetching, deduplication, fallback handling,
 * and synchronization with {@link SearchStore}.
 * @param deps Optional dependency overrides for testing.
 * @returns Configured {@link SearchService}.
 */
export function createSearchService(
  deps: Partial<SearchServiceDeps> = {},
): SearchService {
  const store = deps.store ?? searchStore;
  const indexUrl = deps.indexUrl ?? DEFAULT_SEARCH_INDEX_URL;

  let inFlightInit: Promise<MiniSearch<SearchDocument>> | undefined;
  let generation = 0;

  /**
   * Fetch and deserialize the prebuilt search index, falling back to an empty engine on error.
   * @param currentGeneration Generation token to guard against stale updates after reset/reload.
   * @returns Ready or fallback MiniSearch engine instance.
   */
  async function fetchAndLoadIndex(
    currentGeneration: number,
  ): Promise<MiniSearch<SearchDocument>> {
    store.setLoading();
    console.debug("Loading pre-built search index");

    try {
      const response = deps.fetch
        ? await deps.fetch(indexUrl)
        : await globalThis.fetch(indexUrl);
      if (!response.ok) {
        throw new Error(
          `Failed to fetch search index: ${response.status} ${response.statusText}`,
        );
      }
      const data = (await response.json()) as AsPlainObject;
      const engine = MiniSearch.loadJS<SearchDocument>(
        data,
        SEARCH_INDEX_OPTIONS,
      );

      if (currentGeneration === generation) {
        store.setEngine(engine);
        console.debug(
          `Search engine initialized, there is ${engine.termCount} terms in the index`,
        );
      }

      return engine;
    } catch (error) {
      console.error("Failed to load pre-built search index:", error);
      const fallback = new MiniSearch<SearchDocument>(SEARCH_INDEX_OPTIONS);
      if (currentGeneration === generation) {
        store.setError(error, fallback);
      }
      return fallback;
    } finally {
      if (currentGeneration === generation) {
        inFlightInit = undefined;
      }
    }
  }

  /**
   * Initialize the search index from the prebuilt API endpoint, deduplicating concurrent requests.
   * @returns Promise resolving to the active MiniSearch engine.
   */
  function init(): Promise<MiniSearch<SearchDocument>> {
    if (store.status === "ready" && store.engine) {
      return Promise.resolve(store.engine);
    }
    if (inFlightInit) {
      return inFlightInit;
    }

    const currentGeneration = generation;
    inFlightInit = fetchAndLoadIndex(currentGeneration);
    return inFlightInit;
  }

  /**
   * Build a search index in memory from a list of posts and store it.
   * @param posts Posts to index.
   * @returns Promise resolving to the indexed MiniSearch engine.
   */
  async function loadFromPosts(
    posts: SearchablePost[],
  ): Promise<MiniSearch<SearchDocument>> {
    const currentGeneration = ++generation;
    inFlightInit = undefined;
    store.setLoading();

    console.debug("Indexing documents on the fly");
    const engine = new MiniSearch<SearchDocument>(SEARCH_INDEX_OPTIONS);
    const documents = posts.map(toSearchDocument);
    await engine.addAllAsync(documents);

    if (currentGeneration === generation) {
      store.setEngine(engine);
    }
    return engine;
  }

  /**
   * Clear in-flight initialization tracking and reset the search store to idle.
   */
  function reset(): void {
    generation += 1;
    inFlightInit = undefined;
    store.reset();
  }

  return {
    init,
    loadFromPosts,
    reset,
  };
}

/**
 * Default application-wide search service singleton.
 */
export const searchService = createSearchService();
