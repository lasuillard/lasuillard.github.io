// @vitest-environment happy-dom
import Pagination from "#routes/blog/Pagination.svelte";
import { render } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

let mockPageUrl = new URL("http://localhost/blog");

vi.mock("$app/state", () => ({
  page: {
    get url() {
      return mockPageUrl;
    },
  },
}));

/**
 * Extracts ordered visible page labels (numbers and ellipses) inside the pagination component.
 * @param root Pagination root element.
 * @returns Sequence of rendered page numbers and "..." ellipsis strings.
 */
function getVisiblePageTokens(root: HTMLElement): string[] {
  const numberContainer = root.children[1];
  return Array.from(numberContainer.children).map(
    (el) => el.textContent?.trim() ?? "",
  );
}

describe("Pagination", () => {
  beforeEach(() => {
    mockPageUrl = new URL("http://localhost/blog");
  });

  it("renders all page numbers without ellipsis when totalPages <= 7 and marks current page", () => {
    const { getByTestId, getByRole } = render(Pagination, {
      currentPage: 3,
      totalPages: 5,
    });

    expect(getVisiblePageTokens(getByTestId("pagination"))).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
    ]);
    expect(getByRole("link", { name: "3" }).getAttribute("aria-current")).toBe(
      "page",
    );
    expect(
      getByRole("link", { name: "2" }).getAttribute("aria-current"),
    ).toBeNull();
  });

  it("renders ellipsis near start, middle, and end when totalPages > 7", () => {
    const start = render(Pagination, { currentPage: 2, totalPages: 10 });
    expect(getVisiblePageTokens(start.getByTestId("pagination"))).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "...",
      "10",
    ]);
    start.unmount();

    const middle = render(Pagination, { currentPage: 5, totalPages: 10 });
    expect(getVisiblePageTokens(middle.getByTestId("pagination"))).toEqual([
      "1",
      "...",
      "4",
      "5",
      "6",
      "...",
      "10",
    ]);
    middle.unmount();

    const end = render(Pagination, { currentPage: 8, totalPages: 10 });
    expect(getVisiblePageTokens(end.getByTestId("pagination"))).toEqual([
      "1",
      "...",
      "6",
      "7",
      "8",
      "9",
      "10",
    ]);
  });

  it("disables both previous and next buttons when totalPages === 1", () => {
    const { getByLabelText, getByRole } = render(Pagination, {
      currentPage: 1,
      totalPages: 1,
    });

    const prevBtn = getByLabelText("이전 페이지") as HTMLButtonElement;
    const nextBtn = getByLabelText("다음 페이지") as HTMLButtonElement;

    expect(prevBtn.tagName).toBe("BUTTON");
    expect(prevBtn.disabled).toBe(true);
    expect(nextBtn.tagName).toBe("BUTTON");
    expect(nextBtn.disabled).toBe(true);
    expect(getByRole("link", { name: "1" }).getAttribute("aria-current")).toBe(
      "page",
    );
  });

  it("omits page query param for page 1 and uses ?page=N for subsequent pages", () => {
    const { getByRole, getByLabelText } = render(Pagination, {
      currentPage: 2,
      totalPages: 5,
    });

    expect(getByRole("link", { name: "1" }).getAttribute("href")).toBe("/blog");
    expect(getByLabelText("이전 페이지").getAttribute("href")).toBe("/blog");
    expect(getByRole("link", { name: "2" }).getAttribute("href")).toBe(
      "/blog?page=2",
    );
    expect(getByLabelText("다음 페이지").getAttribute("href")).toBe(
      "/blog?page=3",
    );
  });

  it("preserves ?tag= query parameter across page links and omits page=1", () => {
    mockPageUrl = new URL("http://localhost/blog?tag=Svelte+Kit&page=2");

    const { getByRole, getByLabelText } = render(Pagination, {
      currentPage: 2,
      totalPages: 4,
    });

    expect(getByRole("link", { name: "1" }).getAttribute("href")).toBe(
      "/blog?tag=Svelte+Kit",
    );
    expect(getByLabelText("이전 페이지").getAttribute("href")).toBe(
      "/blog?tag=Svelte+Kit",
    );
    expect(getByRole("link", { name: "2" }).getAttribute("href")).toBe(
      "/blog?tag=Svelte+Kit&page=2",
    );
    expect(getByLabelText("다음 페이지").getAttribute("href")).toBe(
      "/blog?tag=Svelte+Kit&page=3",
    );
  });

  it("disables previous on first page and disables next on last page", () => {
    const first = render(Pagination, { currentPage: 1, totalPages: 5 });
    expect(
      (first.getByLabelText("이전 페이지") as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(first.getByLabelText("다음 페이지").tagName).toBe("A");
    first.unmount();

    const last = render(Pagination, { currentPage: 5, totalPages: 5 });
    expect(last.getByLabelText("이전 페이지").tagName).toBe("A");
    expect(
      (last.getByLabelText("다음 페이지") as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});
