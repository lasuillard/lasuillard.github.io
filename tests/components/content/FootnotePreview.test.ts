// @vitest-environment happy-dom
import FootnotePreview from "#components/content/FootnotePreview.svelte";
import { fireEvent, render, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("FootnotePreview", () => {
  let host: HTMLElement;
  let refLink: HTMLAnchorElement;

  beforeEach(() => {
    vi.useFakeTimers();
    host = document.createElement("div");
    host.innerHTML = `
      <p>Hello<sup><a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref>1</a></sup></p>
      <section class="footnotes">
        <ol>
          <li id="user-content-fn-1">
            <p>Detailed footnote explanation <a href="#user-content-fnref-1" data-footnote-backref>↩</a></p>
          </li>
        </ol>
      </section>
    `;
    document.body.appendChild(host);
    refLink = host.querySelector("a[data-footnote-ref]") as HTMLAnchorElement;
  });

  afterEach(() => {
    host.remove();
  });

  it("shows tooltip without backref on hover, keeps open while hovering tooltip, and hides after grace delay", async () => {
    const { queryByRole, getByRole } = render(FootnotePreview, {
      refs: [refLink],
    });

    expect(queryByRole("tooltip")).toBeNull();

    await fireEvent.mouseEnter(refLink);

    const tooltip = getByRole("tooltip");
    expect(tooltip.textContent).toContain("Detailed footnote explanation");
    expect(tooltip.textContent).not.toContain("↩");

    // Hovering into the tooltip cancels the hide timer
    await fireEvent.mouseLeave(refLink);
    await fireEvent.mouseEnter(tooltip);
    vi.advanceTimersByTime(200);
    await tick();
    expect(queryByRole("tooltip")).toBeTruthy();

    // Leaving the tooltip hides it after the 150ms grace delay
    await fireEvent.mouseLeave(tooltip);
    vi.advanceTimersByTime(149);
    await tick();
    expect(queryByRole("tooltip")).toBeTruthy();

    vi.advanceTimersByTime(1);
    await waitFor(() => {
      expect(queryByRole("tooltip")).toBeNull();
    });
  });

  it("shows on focus and hides after grace delay on blur", async () => {
    const { queryByRole } = render(FootnotePreview, {
      refs: [refLink],
    });

    await fireEvent.focus(refLink);
    expect(queryByRole("tooltip")).toBeTruthy();

    await fireEvent.blur(refLink);
    vi.advanceTimersByTime(149);
    await tick();
    expect(queryByRole("tooltip")).toBeTruthy();

    vi.advanceTimersByTime(1);
    await waitFor(() => {
      expect(queryByRole("tooltip")).toBeNull();
    });
  });

  it("immediately hides an open tooltip on window scroll", async () => {
    const { queryByRole } = render(FootnotePreview, {
      refs: [refLink],
    });

    await fireEvent.focus(refLink);
    expect(queryByRole("tooltip")).toBeTruthy();

    await fireEvent.scroll(window);
    await waitFor(() => {
      expect(queryByRole("tooltip")).toBeNull();
    });
  });

  it("ignores refs with missing, non-hash, unresolved, or malformed href values", async () => {
    const noHref = document.createElement("a");
    const externalHref = document.createElement("a");
    externalHref.setAttribute("href", "/blog");
    const missingTarget = document.createElement("a");
    missingTarget.setAttribute("href", "#nonexistent-footnote");
    const malformedHref = document.createElement("a");
    malformedHref.setAttribute("href", "#%E0%A4%A");

    const invalidRefs = [noHref, externalHref, missingTarget, malformedHref];
    invalidRefs.forEach((link) => host.appendChild(link));

    const { queryByRole } = render(FootnotePreview, {
      refs: invalidRefs,
    });

    for (const link of invalidRefs) {
      await fireEvent.mouseEnter(link);
      await fireEvent.focus(link);
      expect(queryByRole("tooltip")).toBeNull();
    }
  });

  it("cleans up timers, portaled tooltip, and event listeners on unmount", async () => {
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");
    const { queryByRole, unmount } = render(FootnotePreview, {
      refs: [refLink],
    });

    await fireEvent.mouseEnter(refLink);
    expect(queryByRole("tooltip")).toBeTruthy();

    // Schedule a pending hide timer before unmounting
    setTimeoutSpy.mockClear();
    clearTimeoutSpy.mockClear();
    await fireEvent.mouseLeave(refLink);
    const hideTimerIdx = setTimeoutSpy.mock.calls.findIndex(
      ([, delay]) => delay === 150,
    );
    expect(hideTimerIdx).toBeGreaterThanOrEqual(0);
    const hideTimerId = setTimeoutSpy.mock.results[hideTimerIdx].value;

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalledWith(hideTimerId);
    expect(document.querySelector('[role="tooltip"]')).toBeNull();

    vi.advanceTimersByTime(200);
    await tick();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();

    // Listeners were removed so subsequent events do not re-open the tooltip
    await fireEvent.mouseEnter(refLink);
    await fireEvent.focus(refLink);
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });
});
