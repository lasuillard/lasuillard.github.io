import type { SearchDocument } from "#lib/search.js";
import type MiniSearch from "minisearch";

export type SearchStatus = "idle" | "loading" | "ready" | "error";

/**
 * Ephemeral reactive store interface for client search engine state.
 */
export interface SearchStore {
  readonly engine: MiniSearch<SearchDocument> | undefined;
  readonly status: SearchStatus;
  readonly error: unknown;
  setLoading(): void;
  setEngine(engine: MiniSearch<SearchDocument>): void;
  setError(error: unknown, fallbackEngine?: MiniSearch<SearchDocument>): void;
  reset(): void;
}

/**
 * Create an isolated reactive search store.
 * @returns Reactive {@link SearchStore} instance.
 */
export function createSearchStore(): SearchStore {
  let engine = $state.raw<MiniSearch<SearchDocument> | undefined>(undefined);
  let status = $state<SearchStatus>("idle");
  let error = $state.raw<unknown>(undefined);

  return {
    get engine() {
      return engine;
    },
    get status() {
      return status;
    },
    get error() {
      return error;
    },
    setLoading() {
      status = "loading";
      error = undefined;
    },
    setEngine(nextEngine: MiniSearch<SearchDocument>) {
      engine = nextEngine;
      status = "ready";
      error = undefined;
    },
    setError(nextError: unknown, fallbackEngine?: MiniSearch<SearchDocument>) {
      if (fallbackEngine !== undefined) {
        engine = fallbackEngine;
      }
      status = "error";
      error = nextError;
    },
    reset() {
      engine = undefined;
      status = "idle";
      error = undefined;
    },
  };
}

/**
 * Application-wide ephemeral reactive search store.
 */
export const searchStore = createSearchStore();
