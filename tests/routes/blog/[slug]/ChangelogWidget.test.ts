// @vitest-environment happy-dom
import ChangelogWidget from "#routes/blog/[slug]/ChangelogWidget.svelte";
import { fireEvent, render } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("ChangelogWidget", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-20T12:00:00+09:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders changelog entries in descending chronological order and badges only the latest", () => {
    const changelogs = [
      { date: new Date("2025-01-10T12:00:00+09:00"), message: "첫 번째 변경" },
      { date: new Date("2026-03-15T12:00:00+09:00"), message: "세 번째 변경" },
      { date: new Date("2025-06-20T12:00:00+09:00"), message: "두 번째 변경" },
    ];

    const { getByTestId, getAllByTestId } = render(ChangelogWidget, {
      changelogs,
    });

    const widget = getByTestId("changelog-widget") as HTMLDetailsElement;
    expect(widget.open).toBe(false);

    expect(getByTestId("changelog-title").textContent?.trim()).toBe(
      "변경 이력",
    );
    expect(getByTestId("changelog-latest-date").textContent?.trim()).toBe(
      "5일 전",
    );

    const items = getAllByTestId("changelog-item");
    expect(items).toHaveLength(3);

    expect(
      getAllByTestId("changelog-item-date").map((d) => d.textContent?.trim()),
    ).toEqual(["2026-03-15", "2025-06-20", "2025-01-10"]);

    expect(
      getAllByTestId("changelog-message").map((m) => m.textContent?.trim()),
    ).toEqual(["세 번째 변경", "두 번째 변경", "첫 번째 변경"]);

    const latestBadge = getByTestId("changelog-latest-badge");
    expect(latestBadge.textContent?.trim()).toBe("최신");
    expect(items[0].contains(latestBadge)).toBe(true);
    expect(
      items[1].querySelector('[data-testid="changelog-latest-badge"]'),
    ).toBeNull();
    expect(
      items[2].querySelector('[data-testid="changelog-latest-badge"]'),
    ).toBeNull();
  });

  it("toggles details open and closed when clicking summary", async () => {
    const changelogs = [
      { date: new Date("2026-03-18T12:00:00+09:00"), message: "단일 업데이트" },
    ];

    const { getByTestId } = render(ChangelogWidget, { changelogs });
    const widget = getByTestId("changelog-widget") as HTMLDetailsElement;
    const summary = getByTestId("changelog-header");

    expect(widget.open).toBe(false);

    await fireEvent.click(summary);
    expect(widget.open).toBe(true);

    await fireEvent.click(summary);
    expect(widget.open).toBe(false);
  });

  it('displays "오늘" when the latest changelog was posted today', () => {
    const changelogs = [
      { date: new Date("2026-03-20T12:00:00+09:00"), message: "오늘 업데이트" },
    ];

    const { getByTestId } = render(ChangelogWidget, { changelogs });
    expect(getByTestId("changelog-latest-date").textContent?.trim()).toBe(
      "오늘",
    );
  });

  it("handles an empty changelog list without rendering a latest date badge or items", () => {
    const { getByTestId, queryByTestId, queryAllByTestId } = render(
      ChangelogWidget,
      { changelogs: [] },
    );

    expect(getByTestId("changelog-title").textContent?.trim()).toBe(
      "변경 이력",
    );
    expect(queryByTestId("changelog-latest-date")).toBeNull();
    expect(queryAllByTestId("changelog-item")).toHaveLength(0);
  });
});
