import { getLocaleConfig } from "#lib/i18n/index.js";
import { searchService } from "#lib/services/search.js";
import { themeService } from "#lib/services/theme.js";
import { PUBLIC_ENVIRONMENT, PUBLIC_SENTRY_DSN } from "$app/env/public";
import * as Sentry from "@sentry/sveltekit";
import type { ClientInit } from "@sveltejs/kit/hooks";
import { setDefaultOptions } from "date-fns";

const currentEnv = PUBLIC_ENVIRONMENT || "unknown";
const sentryDsn = PUBLIC_SENTRY_DSN || "";

console.info("Current environment is:", currentEnv);
if (sentryDsn) {
  console.info("Non-empty Sentry DSN detected.");
} else {
  console.warn("Sentry DSN is not provided.");
}

// Sentry
Sentry.init({
  dsn: sentryDsn,
  tracesSampleRate: 0.05,
  replaysSessionSampleRate: 0.05,
  replaysOnErrorSampleRate: 1,
  integrations: [
    Sentry.replayIntegration({
      maskAllText: false,
      maskAllInputs: false,
      blockAllMedia: false,
    }),
    Sentry.consoleLoggingIntegration({
      levels: ["warn", "error"],
    }),
  ],
  environment: currentEnv,
  _experiments: {
    enableLogs: true,
  },
});

export const handleError = Sentry.handleErrorWithSentry(({ error, event }) => {
  console.error("An error occurred on the client side:", error, event);
});

export const init: ClientInit = () => {
  // Locale
  setDefaultOptions({ locale: getLocaleConfig().dateFnsLocale });

  // Theme
  themeService.init();

  // Search Engine
  void searchService.init();
};
