import type { HandleClientError } from "@sveltejs/kit/hooks";
import { ko } from "date-fns/locale";
import { setDefaultOptions } from "date-fns";
import { describe, expect, it, vi } from "vitest";
import { searchService } from "#lib/services/search.js";
import { themeService } from "#lib/services/theme.js";

vi.mock("$app/env/public", () => ({
  PUBLIC_ENVIRONMENT: "test",
  PUBLIC_SENTRY_DSN: "",
}));

vi.mock("@sentry/sveltekit", () => ({
  init: vi.fn(),
  replayIntegration: vi.fn(() => "replay"),
  consoleLoggingIntegration: vi.fn(() => "logging"),
  handleErrorWithSentry: vi.fn((handler) => handler),
}));

vi.mock("date-fns", async (importOriginal) => {
  const actual = await importOriginal<typeof import("date-fns")>();
  return {
    ...actual,
    setDefaultOptions: vi.fn(),
  };
});

vi.mock("#lib/services/theme.js", () => ({
  themeService: {
    init: vi.fn(),
  },
}));

vi.mock("#lib/services/search.js", () => ({
  searchService: {
    init: vi.fn().mockResolvedValue(undefined),
    reset: vi.fn(),
  },
}));

describe("hooks.client", () => {
  it("initializes date-fns locale, themeService, and searchService on init()", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const { init } = await import("#src/hooks.client.js");
    init();

    expect(setDefaultOptions).toHaveBeenCalledWith({ locale: ko });
    expect(themeService.init).toHaveBeenCalledTimes(1);
    expect(searchService.init).toHaveBeenCalledTimes(1);
  });

  it("logs client errors through handleError", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { handleError } = await import("#src/hooks.client.js");
    const boom = new Error("boom");
    const event = {
      url: new URL("http://localhost/"),
    } as Parameters<HandleClientError>[0]["event"];

    (handleError as HandleClientError)({
      kind: "unknown",
      error: boom,
      event,
    });

    expect(errorSpy).toHaveBeenCalledWith(
      "An error occurred on the client side:",
      boom,
      event,
    );
  });
});
