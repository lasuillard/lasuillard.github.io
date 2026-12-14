import type { SearchDocument } from "#lib/search.js";
import type MiniSearch from "minisearch";

export type SearchStatus = "idle" | "loading" | "ready" | "error";

/**
 * Ephemeral reactive store for client search engine state.
 */
export class SearchStore {
  #engine = $state.raw<MiniSearch<SearchDocument> | undefined>(undefined);
  #status = $state<SearchStatus>("idle");
  #error = $state.raw<unknown>(undefined);

  get engine(): MiniSearch<SearchDocument> | undefined {
    return this.#engine;
  }

  get status(): SearchStatus {
    return this.#status;
  }

  get error(): unknown {
    return this.#error;
  }

  /**
   * Mark the search engine as loading and clear any prior error.
   */
  setLoading(): void {
    this.#status = "loading";
    this.#error = undefined;
  }

  /**
   * Store a ready search engine instance and clear any prior error.
   * @param nextEngine Initialized MiniSearch engine.
   */
  setEngine(nextEngine: MiniSearch<SearchDocument>): void {
    this.#engine = nextEngine;
    this.#status = "ready";
    this.#error = undefined;
  }

  /**
   * Record an indexing/fetch error and optionally install a fallback engine.
   * @param nextError Failure reason.
   * @param fallbackEngine Optional fallback MiniSearch instance.
   */
  setError(
    nextError: unknown,
    fallbackEngine?: MiniSearch<SearchDocument>,
  ): void {
    if (fallbackEngine !== undefined) {
      this.#engine = fallbackEngine;
    }
    this.#status = "error";
    this.#error = nextError;
  }

  /**
   * Reset store back to its initial idle state.
   */
  reset(): void {
    this.#engine = undefined;
    this.#status = "idle";
    this.#error = undefined;
  }
}

/**
 * Application-wide ephemeral reactive search store.
 */
export const searchStore = new SearchStore();
