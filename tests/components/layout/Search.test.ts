// @vitest-environment happy-dom
import { goto } from "$app/navigation";
import Search from "#components/layout/Search.svelte";
import { PostSchema, type Post } from "#lib/post.js";
import { searchService } from "#lib/services/search.js";
import { fireEvent, render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

interface TestPostInput {
  id: string;
  slug: string;
  title: string;
  content: string;
  tags?: string[];
  publicationDate?: Date;
}

/**
 * Create a validated test post fixture for Search tests.
 * @param overrides Field overrides for the fixture.
 * @returns Parsed Post fixture.
 */
function makePost(overrides: TestPostInput): Post {
  return PostSchema.parse({
    metadata: {
      id: overrides.id,
      slug: overrides.slug,
      title: overrides.title,
      publicationDate: overrides.publicationDate ?? new Date("2025-01-01"),
      preview: "/posts/preview.png",
      summary: "A test summary",
      tags: overrides.tags ?? [],
    },
    content: overrides.content,
  });
}

/**
 * Sets search input value and advances fake timers past the 150ms debounce.
 * @param input Search input element.
 * @param value Query value to enter.
 */
async function typeAndDebounce(input: HTMLInputElement, value: string) {
  await fireEvent.input(input, { target: { value } });
  vi.advanceTimersByTime(150);
  await tick();
}

describe("Search", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "debug").mockImplementation(() => {});
    HTMLElement.prototype.scrollIntoView = vi.fn();
    HTMLDialogElement.prototype.showModal = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.removeAttribute("open");
    });
  });

  afterEach(() => {
    searchService.reset();
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("opens modal via trigger button and displays empty state prompt initially", async () => {
    const { getByRole, getByTestId, getByText } = render(Search);
    const dialog = getByTestId("search-modal") as HTMLDialogElement;
    expect(dialog.open).toBe(false);

    await fireEvent.click(getByRole("button", { name: "검색" }));
    await tick();

    expect(dialog.open).toBe(true);
    expect(getByText("검색어를 입력하여 게시글을 찾아보세요.")).toBeTruthy();
  });

  it("opens modal on Ctrl+K and Cmd+K globally, but ignores shortcuts inside inputs and textareas", async () => {
    const { getByTestId } = render(Search);
    const dialog = getByTestId("search-modal") as HTMLDialogElement;

    const externalInput = document.createElement("input");
    const externalTextarea = document.createElement("textarea");
    document.body.append(externalInput, externalTextarea);

    try {
      await fireEvent.keyDown(externalInput, { key: "k", ctrlKey: true });
      expect(dialog.open).toBe(false);

      await fireEvent.keyDown(externalTextarea, { key: "k", metaKey: true });
      expect(dialog.open).toBe(false);

      await fireEvent.keyDown(window, { key: "k", ctrlKey: true });
      await tick();
      expect(dialog.open).toBe(true);

      await fireEvent.click(dialog.querySelector('[aria-label="닫기"]')!);
      await tick();
      expect(dialog.open).toBe(false);

      await fireEvent.keyDown(window, { key: "k", metaKey: true });
      await tick();
      expect(dialog.open).toBe(true);
    } finally {
      externalInput.remove();
      externalTextarea.remove();
    }
  });

  it("debounces search input and cancels prior timer on rapid updates", async () => {
    await searchService.loadFromPosts([
      makePost({
        id: "1",
        slug: "apple-post",
        title: "Apple Orchard",
        tags: ["apple"],
        content: "Content containing apple fruit",
      }),
      makePost({
        id: "2",
        slug: "banana-post",
        title: "Banana Plantation",
        tags: ["banana"],
        content: "Content containing banana fruit",
      }),
    ]);

    const { getByRole, getByTestId, queryByTestId, queryByText, getByText } =
      render(Search);
    await fireEvent.click(getByRole("button", { name: "검색" }));

    const input = getByTestId("search-input") as HTMLInputElement;
    await fireEvent.input(input, { target: { value: "apple" } });

    // Before debounce elapses, no results are rendered
    vi.advanceTimersByTime(100);
    await tick();
    expect(queryByTestId("search-results")).toBeNull();

    // Replacing query resets the 150ms debounce timer
    await fireEvent.input(input, { target: { value: "banana" } });
    vi.advanceTimersByTime(100);
    await tick();
    expect(queryByTestId("search-results")).toBeNull();

    vi.advanceTimersByTime(50);
    await tick();
    expect(getByTestId("search-results")).toBeTruthy();
    expect(getByText("Banana Plantation")).toBeTruthy();
    expect(queryByText("Apple Orchard")).toBeNull();
  });

  it("reactively displays results when search engine finishes loading after mount", async () => {
    const { getByRole, getByTestId, getByText } = render(Search);
    await fireEvent.click(getByRole("button", { name: "검색" }));

    const input = getByTestId("search-input") as HTMLInputElement;
    await typeAndDebounce(input, "Reactive");

    await searchService.loadFromPosts([
      makePost({
        id: "1",
        slug: "reactive-post",
        title: "Reactive Search Post",
        content: "Reactive search engine initialization test.",
      }),
    ]);

    vi.advanceTimersByTime(150);
    await tick();

    expect(getByTestId("search-results")).toBeTruthy();
    expect(getByText("Reactive Search Post")).toBeTruthy();
  });

  it("highlights matched terms in semantic <mark> elements and displays match count badge", async () => {
    await searchService.loadFromPosts([
      makePost({
        id: "1",
        slug: "highlight-post",
        title: "Highlight Post",
        content:
          "First uniquephrase appears here and another uniquephrase appears later.",
      }),
    ]);

    const { getByRole, getByTestId, getByText } = render(Search);
    await fireEvent.click(getByRole("button", { name: "검색" }));

    const input = getByTestId("search-input") as HTMLInputElement;
    await typeAndDebounce(input, "uniquephrase");

    const results = getByTestId("search-results");
    const marks = results.querySelectorAll("mark");
    expect(marks.length).toBeGreaterThanOrEqual(2);
    expect(marks[0].textContent).toBe("uniquephrase");
    expect(getByText("2개 일치")).toBeTruthy();
  });

  it("resets query, closes modal, and cancels pending debounce timer on Escape or close button", async () => {
    await searchService.loadFromPosts([
      makePost({
        id: "1",
        slug: "apple-post",
        title: "Apple Orchard",
        content: "Fresh apple harvest.",
      }),
    ]);

    const { getByRole, getByTestId, queryByTestId } = render(Search);
    const dialog = getByTestId("search-modal") as HTMLDialogElement;
    const input = getByTestId("search-input") as HTMLInputElement;

    // Open and start typing without letting debounce fire, then hit Escape
    await fireEvent.click(getByRole("button", { name: "검색" }));
    await fireEvent.input(input, { target: { value: "apple" } });
    await fireEvent.keyDown(input, { key: "Escape" });
    await tick();

    expect(dialog.open).toBe(false);
    expect(input.value).toBe("");

    // Pending debounce timer was cancelled
    vi.advanceTimersByTime(200);
    await tick();
    expect(queryByTestId("search-results")).toBeNull();

    // Also closes via header close button and clears active results
    await fireEvent.click(getByRole("button", { name: "검색" }));
    await typeAndDebounce(input, "apple");
    expect(getByTestId("search-results")).toBeTruthy();

    await fireEvent.click(dialog.querySelector('[aria-label="닫기"]')!);
    await tick();
    expect(dialog.open).toBe(false);
    expect(input.value).toBe("");
    expect(queryByTestId("search-results")).toBeNull();
  });

  it("navigates results with ArrowDown/ArrowUp via aria-selected and opens selected post on Enter", async () => {
    await searchService.loadFromPosts([
      makePost({
        id: "2",
        slug: "newer-svelte",
        title: "Newer Svelte",
        publicationDate: new Date("2025-02-01"),
        content: "Svelte guide newer",
      }),
      makePost({
        id: "1",
        slug: "older-svelte",
        title: "Older Svelte",
        publicationDate: new Date("2025-01-01"),
        content: "Svelte guide older",
      }),
    ]);

    const { getByRole, getByTestId, getAllByRole } = render(Search);
    const dialog = getByTestId("search-modal") as HTMLDialogElement;
    const input = getByTestId("search-input") as HTMLInputElement;

    await fireEvent.click(getByRole("button", { name: "검색" }));
    await typeAndDebounce(input, "Svelte");

    const options = getAllByRole("option");
    expect(options).toHaveLength(2);
    expect(options[0].getAttribute("aria-selected")).toBe("false");
    expect(options[1].getAttribute("aria-selected")).toBe("false");

    // ArrowDown moves to index 0, then index 1, and clamps at end
    await fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(options[0].getAttribute("aria-selected")).toBe("true");
    expect(options[1].getAttribute("aria-selected")).toBe("false");

    await fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(options[0].getAttribute("aria-selected")).toBe("false");
    expect(options[1].getAttribute("aria-selected")).toBe("true");

    await fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(options[1].getAttribute("aria-selected")).toBe("true");

    // ArrowUp moves back to index 0 and clamps at 0
    await fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(options[0].getAttribute("aria-selected")).toBe("true");
    await fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(options[0].getAttribute("aria-selected")).toBe("true");

    // Enter navigates to active option and closes modal
    await fireEvent.keyDown(input, { key: "Enter" });
    await tick();

    expect(dialog.open).toBe(false);
    expect(goto).toHaveBeenCalledWith("/blog/2-newer-svelte");
  });

  it("navigates and closes modal when clicking a search result", async () => {
    await searchService.loadFromPosts([
      makePost({
        id: "7",
        slug: "clicked-post",
        title: "Clickable Post",
        content: "Click target keyword",
      }),
    ]);

    const { getByRole, getByTestId } = render(Search);
    const dialog = getByTestId("search-modal") as HTMLDialogElement;
    const input = getByTestId("search-input") as HTMLInputElement;

    await fireEvent.click(getByRole("button", { name: "검색" }));
    await typeAndDebounce(input, "keyword");

    const option = getByRole("option");
    await fireEvent.click(option);
    await tick();

    expect(dialog.open).toBe(false);
    expect(goto).toHaveBeenCalledWith("/blog/7-clicked-post");
  });

  it("shows no-suggestions fallback for unmatched queries and repopulates query on suggestion click", async () => {
    await searchService.loadFromPosts([
      makePost({
        id: "1",
        slug: "uno-terra-errat",
        title: "Uno terra errat",
        tags: ["uno", "terra"],
        content: "Lorem ipsum dolor sit amet",
      }),
    ]);

    const { getByRole, getByTestId, queryByTestId, getByText } = render(Search);
    const input = getByTestId("search-input") as HTMLInputElement;
    await fireEvent.click(getByRole("button", { name: "검색" }));

    // Completely unmatched query
    await typeAndDebounce(input, "xyz123");
    expect(queryByTestId("search-results")).toBeNull();
    expect(getByTestId("search-no-suggestions")).toBeTruthy();

    // Prefix/typo query yields suggestion
    await typeAndDebounce(input, "un");
    const suggestionButton = getByRole("button", { name: "uno" });
    expect(queryByTestId("search-results")).toBeNull();

    // Clicking suggestion repopulates input and finds matching post after debounce
    await fireEvent.click(suggestionButton);
    expect(input.value).toBe("uno");

    vi.advanceTimersByTime(150);
    await tick();

    expect(getByTestId("search-results")).toBeTruthy();
    expect(getByText("Uno terra errat")).toBeTruthy();
  });

  it("traps Tab and Shift+Tab focus within focusable elements inside the search modal", async () => {
    await searchService.loadFromPosts([
      makePost({
        id: "1",
        slug: "focus-trap-post",
        title: "Focus Trap Post",
        content: "Focusable keyword",
      }),
    ]);

    const { getByRole, getByTestId } = render(Search);
    const dialog = getByTestId("search-modal") as HTMLDialogElement;
    const input = getByTestId("search-input") as HTMLInputElement;

    await fireEvent.click(getByRole("button", { name: "검색" }));
    await typeAndDebounce(input, "Focusable");

    const lastOption = getByRole("option");

    // Shift+Tab on first focusable element (input) wraps to last focusable element (result option)
    input.focus();
    expect(document.activeElement).toBe(input);
    await fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(lastOption);

    // Tab on last focusable element wraps back to input
    await fireEvent.keyDown(dialog, { key: "Tab" });
    expect(document.activeElement).toBe(input);
  });
});
