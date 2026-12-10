// @vitest-environment happy-dom
import { ScrollTracker } from "#lib/client/scroll-tracker.svelte.js";
import { replaceState } from "$app/navigation";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("$app/navigation", () => ({
  replaceState: vi.fn(),
}));

describe("ScrollTracker", () => {
  let observerCallback: IntersectionObserverCallback | undefined;
  let observeSpy: ReturnType<typeof vi.fn>;
  let disconnectSpy: ReturnType<typeof vi.fn>;
  let container: HTMLDivElement;

  beforeEach(() => {
    vi.useFakeTimers();
    observerCallback = undefined;
    observeSpy = vi.fn();
    disconnectSpy = vi.fn();

    class MockIntersectionObserver {
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }
      observe = observeSpy;
      disconnect = disconnectSpy;
      unobserve = vi.fn();
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = "";
      thresholds = [];
    }

    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

    container = document.createElement("div");
    container.innerHTML = `
      <h1 id="intro">Intro</h1>
      <h2 id="details">Details</h2>
      <a href="#details" id="link-details">Go to details</a>
      <a href="/blog" id="link-external">External</a>
      <a href="#%E0%A4%A" id="link-malformed">Bad encoding</a>
      <a href="#missing" id="link-missing">Missing</a>
    `;
    document.body.appendChild(container);
    window.history.replaceState({}, "", "/blog/test");
  });

  afterEach(() => {
    vi.useRealTimers();
    container.remove();
    window.history.replaceState({}, "", "/");
  });

  it("observes headings and updates activeId when intersecting", () => {
    const tracker = new ScrollTracker();
    tracker.init(container);

    expect(tracker.initialScrollDone).toBe(true);
    expect(observeSpy).toHaveBeenCalledTimes(2);

    const heading = container.querySelector("#details") as HTMLElement;
    observerCallback?.(
      [
        {
          isIntersecting: true,
          target: heading,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );

    expect(tracker.activeId).toBe("#details");
    expect(replaceState).toHaveBeenCalledWith("#details", {});

    tracker.destroy();
    expect(disconnectSpy).toHaveBeenCalledTimes(1);
  });

  it("handles anchor clicks, scrolls smoothly, and suppresses observer during click scroll", () => {
    const tracker = new ScrollTracker();
    tracker.init(container);

    const targetHeading = container.querySelector("#details") as HTMLElement;
    const scrollIntoView = vi.fn();
    targetHeading.scrollIntoView = scrollIntoView;

    const anchor = container.querySelector(
      "#link-details",
    ) as HTMLAnchorElement;
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "target", { value: anchor });

    tracker.handleAnchorClick(event);

    expect(event.defaultPrevented).toBe(true);
    expect(tracker.activeId).toBe("#details");
    expect(tracker.isClickScrolling).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });
    expect(replaceState).toHaveBeenCalledWith("#details", {});

    // Observer updates ignored while click-scrolling
    const introHeading = container.querySelector("#intro") as HTMLElement;
    observerCallback?.(
      [
        {
          isIntersecting: true,
          target: introHeading,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );
    expect(tracker.activeId).toBe("#details");

    vi.advanceTimersByTime(1000);
    expect(tracker.isClickScrolling).toBe(false);

    tracker.destroy();
  });

  it("ignores non-hash, malformed, or missing target anchor clicks", () => {
    const tracker = new ScrollTracker();
    tracker.init(container);

    for (const id of ["link-external", "link-malformed", "link-missing"]) {
      const anchor = container.querySelector(`#${id}`) as HTMLElement;
      const event = new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(event, "target", { value: anchor });
      tracker.handleAnchorClick(event);
    }

    expect(tracker.activeId).toBe("");
    expect(replaceState).not.toHaveBeenCalled();

    tracker.destroy();
  });

  it("scrolls to initial URL hash after mount", async () => {
    window.history.replaceState({}, "", "/blog/test#details");
    const targetHeading = container.querySelector("#details") as HTMLElement;
    const scrollIntoView = vi.fn();
    targetHeading.scrollIntoView = scrollIntoView;

    const tracker = new ScrollTracker();
    tracker.init(container);

    expect(tracker.initialScrollDone).toBe(false);

    await tick();
    await Promise.resolve();
    await Promise.resolve();

    expect(tracker.activeId).toBe("#details");
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });

    vi.advanceTimersByTime(1500);
    expect(tracker.initialScrollDone).toBe(true);

    tracker.destroy();
  });

  it("cancels initial hash scroll if user interrupts with wheel event", async () => {
    window.history.replaceState({}, "", "/blog/test#details");
    const img = document.createElement("img");
    Object.defineProperty(img, "complete", { value: false });
    container.appendChild(img);

    const targetHeading = container.querySelector("#details") as HTMLElement;
    const scrollIntoView = vi.fn();
    targetHeading.scrollIntoView = scrollIntoView;

    const tracker = new ScrollTracker();
    tracker.init(container);

    await tick();
    window.dispatchEvent(new Event("wheel"));
    expect(tracker.initialScrollDone).toBe(true);

    vi.advanceTimersByTime(2000);
    await Promise.resolve();

    expect(scrollIntoView).not.toHaveBeenCalled();
    tracker.destroy();
  });
});
