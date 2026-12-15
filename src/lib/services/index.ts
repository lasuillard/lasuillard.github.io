import { BrowserStorage } from "#lib/client/storage.js";
import {
  applyThemeToDocument,
  getPreferredColorScheme,
  watchThemeStorage,
} from "#lib/client/theme.js";
import { searchStore, themeStore } from "#lib/stores/index.js";
import { SearchService } from "./search.js";
import { ThemeService } from "./theme.js";

export {
  DEFAULT_SEARCH_INDEX_URL,
  SearchService,
  type SearchServiceDeps,
} from "./search.js";
export { ThemeService, type ThemeServiceDeps } from "./theme.js";

/**
 * Application-wide theme service singleton.
 */
export const themeService = new ThemeService({
  store: themeStore,
  storage: new BrowserStorage(),
  getPreferredColorScheme,
  applyThemeToDocument,
  watchThemeStorage,
});

/**
 * Application-wide search service singleton.
 */
export const searchService = new SearchService({
  store: searchStore,
});
