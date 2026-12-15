// @vitest-environment happy-dom
import { m } from "#lib/i18n/index.js";
import { render } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ErrorPage from "#routes/+error.svelte";

let mockPageState: {
  status: number;
  error: { message: string } | null;
} = {
  status: 404,
  error: { message: "Not Found" },
};

vi.mock("$app/state", () => ({
  page: {
    get status() {
      return mockPageState.status;
    },
    get error() {
      return mockPageState.error;
    },
  },
}));

describe("routes/+error.svelte", () => {
  beforeEach(() => {
    mockPageState = {
      status: 404,
      error: { message: "Not Found" },
    };
  });

  it("renders status code and error message from $app/state", () => {
    const { getByRole, getByText } = render(ErrorPage);

    expect(getByRole("heading", { level: 1 }).textContent?.trim()).toBe("404");
    expect(getByText("Not Found")).toBeTruthy();
  });

  it("falls back to localized unknown error message when page.error is missing or empty", () => {
    mockPageState = {
      status: 500,
      error: null,
    };

    const { getByRole, getByText } = render(ErrorPage);

    expect(getByRole("heading", { level: 1 }).textContent?.trim()).toBe("500");
    expect(getByText(m.error.unknown)).toBeTruthy();
  });
});
