// @vitest-environment happy-dom
import type { Post } from "#lib/post.js";
import SeriesWidget from "#routes/blog/[slug]/SeriesWidget.svelte";
import { fireEvent, render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

describe("SeriesWidget", () => {
  const mockPosts: Post[] = [
    {
      metadata: {
        id: "1",
        slug: "first-post",
        title: "첫 번째 글",
        publicationDate: new Date("2024-01-01T12:00:00+09:00"),
        preview: "/no-image.svg",
        summary: "첫 번째 글 요약",
        tags: [],
      },
      content: "내용 1",
    },
    {
      metadata: {
        id: "2",
        slug: "second-post",
        title: "두 번째 글",
        publicationDate: new Date("2024-06-01T12:00:00+09:00"),
        preview: "/no-image.svg",
        summary: "두 번째 글 요약",
        tags: [],
      },
      content: "내용 2",
    },
    {
      metadata: {
        id: "3",
        slug: "third-post",
        title: "세 번째 글",
        publicationDate: new Date("2024-03-01T12:00:00+09:00"),
        preview: "/no-image.svg",
        summary: "세 번째 글 요약",
        tags: [],
      },
      content: "내용 3",
    },
  ];

  it("renders series posts sorted descending with current post non-linked and others linked", () => {
    const { getByTestId, getAllByTestId } = render(SeriesWidget, {
      seriesName: "테스트 시리즈",
      seriesPosts: mockPosts,
      currentPostId: "2",
    });

    const widget = getByTestId("series-widget") as HTMLDetailsElement;
    expect(widget.open).toBe(true);
    expect(getByTestId("series-title").textContent?.trim()).toBe(
      "테스트 시리즈",
    );
    expect(getByTestId("series-count").textContent?.trim()).toBe("3개의 글");

    const items = getAllByTestId("series-item");
    expect(items).toHaveLength(3);
    expect(
      getAllByTestId("series-item-date").map((d) => d.textContent?.trim()),
    ).toEqual(["2024-06-01", "2024-03-01", "2024-01-01"]);

    // Current post (id: 2) renders badge and no link
    expect(items[0].textContent).toContain("두 번째 글");
    expect(getByTestId("series-current-badge").textContent?.trim()).toBe(
      "현재",
    );
    expect(items[0].querySelector("a")).toBeNull();

    // Other posts link to their respective blog routes
    expect(items[1].querySelector("a")?.getAttribute("href")).toBe(
      "/blog/3-third-post",
    );
    expect(items[2].querySelector("a")?.getAttribute("href")).toBe(
      "/blog/1-first-post",
    );
  });

  it("collapses and expands details when clicking summary", async () => {
    const { getByTestId } = render(SeriesWidget, {
      seriesName: "테스트 시리즈",
      seriesPosts: mockPosts,
      currentPostId: "2",
    });

    const widget = getByTestId("series-widget") as HTMLDetailsElement;
    const summary = getByTestId("series-header");

    expect(widget.open).toBe(true);

    await fireEvent.click(summary);
    expect(widget.open).toBe(false);

    await fireEvent.click(summary);
    expect(widget.open).toBe(true);
  });

  it("updates current badge and anchor links reactively when currentPostId changes", async () => {
    const { getAllByTestId, rerender } = render(SeriesWidget, {
      seriesName: "테스트 시리즈",
      seriesPosts: mockPosts,
      currentPostId: "2",
    });

    let items = getAllByTestId("series-item");
    expect(items[0].querySelector("a")).toBeNull();
    expect(
      items[0].querySelector('[data-testid="series-current-badge"]'),
    ).toBeTruthy();
    expect(items[2].querySelector("a")?.getAttribute("href")).toBe(
      "/blog/1-first-post",
    );

    await rerender({
      seriesName: "테스트 시리즈",
      seriesPosts: mockPosts,
      currentPostId: "1",
    });

    items = getAllByTestId("series-item");
    expect(items[0].querySelector("a")?.getAttribute("href")).toBe(
      "/blog/2-second-post",
    );
    expect(
      items[0].querySelector('[data-testid="series-current-badge"]'),
    ).toBeNull();
    expect(items[2].querySelector("a")).toBeNull();
    expect(
      items[2].querySelector('[data-testid="series-current-badge"]'),
    ).toBeTruthy();
  });
});
