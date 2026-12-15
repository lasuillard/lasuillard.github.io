import { test as base } from "@playwright/test";
import { cacheExternalFonts } from "./helpers";

export { expect } from "@playwright/test";

/**
 * Extended Playwright `test` instance that automatically intercepts and caches
 * external webfont requests per worker before each test.
 */
export const test = base.extend<{ autoCacheFonts: void }>({
  autoCacheFonts: [
    async ({ page }, use) => {
      await cacheExternalFonts(page);
      await use();
    },
    { auto: true },
  ],
});
