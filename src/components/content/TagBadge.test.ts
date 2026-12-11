// @vitest-environment happy-dom
import TagBadge from "#components/content/TagBadge.svelte";
import { render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

describe("TagBadge", () => {
  it("links unselected tags to the filtered blog query with encoded values", () => {
    const { getByRole, queryByText } = render(TagBadge, {
      tag: "C++ & Svelte",
      count: 4,
    });

    const link = getByRole("link", { name: "C++ & Svelte" });
    expect(link.getAttribute("href")).toBe("/blog?tag=C%2B%2B+%26+Svelte");
    expect(link.getAttribute("aria-label")).toBeNull();
    expect(link.querySelector("svg")).toBeNull();
    expect(queryByText("4")).toBeNull();
  });

  it("switches href to /blog and renders clear icon when selected toggles", async () => {
    const { getByRole, rerender } = render(TagBadge, {
      tag: "svelte",
      selected: false,
    });

    const link = getByRole("link");
    expect(link.getAttribute("href")).toBe("/blog?tag=svelte");
    expect(link.querySelector("svg")).toBeNull();

    await rerender({ tag: "svelte", selected: true });
    expect(link.getAttribute("href")).toBe("/blog");
    expect(link.querySelector("svg")).toBeTruthy();

    await rerender({ tag: "svelte", selected: false });
    expect(link.getAttribute("href")).toBe("/blog?tag=svelte");
    expect(link.querySelector("svg")).toBeNull();
  });

  it('links the "..." overflow badge to /blog with an accessible label', () => {
    const { getByRole } = render(TagBadge, {
      tag: "...",
    });

    const link = getByRole("link", { name: "전체 태그 보기" });
    expect(link.getAttribute("href")).toBe("/blog");
    expect(link.textContent?.trim()).toBe("...");
  });

  it("displays count only when showCount is true and count is defined", async () => {
    const { getByText, queryByText, rerender } = render(TagBadge, {
      tag: "python",
      count: 0,
      showCount: true,
    });

    expect(getByText("0")).toBeTruthy();

    await rerender({ tag: "python", count: 7, showCount: true });
    expect(getByText("7")).toBeTruthy();

    await rerender({ tag: "python", count: 7, showCount: false });
    expect(queryByText("7")).toBeNull();

    await rerender({ tag: "python", count: undefined, showCount: true });
    expect(queryByText("7")).toBeNull();
  });
});
