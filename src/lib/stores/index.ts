import { SearchStore } from "./search.svelte.js";
import { ThemeStore } from "./theme.svelte.js";

export { SearchStore, type SearchStatus } from "./search.svelte.js";
export { ThemeStore } from "./theme.svelte.js";

/**
 * Application-wide ephemeral reactive theme store.
 */
export const themeStore = new ThemeStore();

/**
 * Application-wide ephemeral reactive search store.
 */
export const searchStore = new SearchStore();
