// @vitest-environment happy-dom
import CodeBlock from "#components/content/CodeBlock.svelte";
import { copyToClipboard } from "#lib/client/clipboard.js";
import { fireEvent, render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("#lib/client/clipboard.js", () => ({
  copyToClipboard: vi.fn(),
}));

/** Flushes pending microtasks and Svelte DOM updates. */
async function flushAsync() {
  await Promise.resolve();
  await tick();
}

describe("CodeBlock", () => {
  const sampleHtml =
    '<pre><code class="language-typescript">const x = 1;</code></pre>';
  const sampleCode = "const x = 1;";

  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(copyToClipboard).mockReset();
    vi.mocked(copyToClipboard).mockResolvedValue(true);
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it.each([
    ["javascript", "JS"],
    ["TypeScript", "TS"],
    ["powershell", "PowerShell"],
    ["svelte", "Svelte"],
    ["yaml", "YAML"],
  ])("maps language %s to display label %s", (lang, expected) => {
    const { getByText } = render(CodeBlock, {
      html: sampleHtml,
      code: sampleCode,
      lang,
    });

    expect(getByText(expected)).toBeTruthy();
  });

  it("falls back to raw language name when not in LANG_MAP", () => {
    const { getByText } = render(CodeBlock, {
      html: sampleHtml,
      code: sampleCode,
      lang: "rust",
    });

    expect(getByText("rust")).toBeTruthy();
  });

  it("omits language badge when lang is omitted or empty", () => {
    const { container } = render(CodeBlock, {
      html: "<pre><code>plain text</code></pre>",
      code: "plain text",
    });

    expect(container.querySelector(".code-badge")).toBeNull();
  });

  it("transitions data-copied to true on copy click and resets after 2 seconds", async () => {
    const { getByRole } = render(CodeBlock, {
      html: sampleHtml,
      code: sampleCode,
      lang: "typescript",
    });

    const copyButton = getByRole("button", { name: "Copy code to clipboard" });
    expect(copyButton.getAttribute("data-copied")).toBe("false");

    await fireEvent.click(copyButton);
    await flushAsync();

    expect(copyToClipboard).toHaveBeenCalledWith(sampleCode);
    expect(copyButton.getAttribute("data-copied")).toBe("true");

    // Still copied just before the 2s delay expires
    vi.advanceTimersByTime(1_999);
    await tick();
    expect(copyButton.getAttribute("data-copied")).toBe("true");

    // Resets at 2s
    vi.advanceTimersByTime(1);
    await tick();
    expect(copyButton.getAttribute("data-copied")).toBe("false");
  });

  it("restarts the 2-second reset timer on repeated clicks", async () => {
    const { getByRole } = render(CodeBlock, {
      html: sampleHtml,
      code: sampleCode,
      lang: "typescript",
    });

    const copyButton = getByRole("button", { name: "Copy code to clipboard" });

    await fireEvent.click(copyButton);
    await flushAsync();
    expect(copyButton.getAttribute("data-copied")).toBe("true");

    vi.advanceTimersByTime(1_500);
    await fireEvent.click(copyButton);
    await flushAsync();
    expect(copyToClipboard).toHaveBeenCalledTimes(2);

    // 1_500ms after second click: still copied because timer restarted
    vi.advanceTimersByTime(1_500);
    await tick();
    expect(copyButton.getAttribute("data-copied")).toBe("true");

    // 500ms more (2_000ms after second click): resets
    vi.advanceTimersByTime(500);
    await tick();
    expect(copyButton.getAttribute("data-copied")).toBe("false");
  });

  it("keeps data-copied false when copyToClipboard fails", async () => {
    vi.mocked(copyToClipboard).mockResolvedValue(false);
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");

    const { getByRole } = render(CodeBlock, {
      html: sampleHtml,
      code: sampleCode,
      lang: "typescript",
    });

    const copyButton = getByRole("button", { name: "Copy code to clipboard" });
    await fireEvent.click(copyButton);
    await flushAsync();

    expect(copyToClipboard).toHaveBeenCalledWith(sampleCode);
    expect(copyButton.getAttribute("data-copied")).toBe("false");
    const resetTimerCalls = setTimeoutSpy.mock.calls.filter(
      ([, delay]) => delay === 2_000,
    );
    expect(resetTimerCalls).toHaveLength(0);
  });

  it("clears the pending reset timer on unmount", async () => {
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");

    const { getByRole, unmount } = render(CodeBlock, {
      html: sampleHtml,
      code: sampleCode,
      lang: "typescript",
    });

    const copyButton = getByRole("button", { name: "Copy code to clipboard" });
    await fireEvent.click(copyButton);
    await flushAsync();

    expect(copyButton.getAttribute("data-copied")).toBe("true");
    const resetTimerIdx = setTimeoutSpy.mock.calls.findIndex(
      ([, delay]) => delay === 2_000,
    );
    expect(resetTimerIdx).toBeGreaterThanOrEqual(0);
    const resetTimerId = setTimeoutSpy.mock.results[resetTimerIdx].value;

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalledWith(resetTimerId);
  });

  it("does not schedule a timer if unmounted while copyToClipboard is pending", async () => {
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    let resolveCopy!: (value: boolean) => void;
    vi.mocked(copyToClipboard).mockReturnValue(
      new Promise<boolean>((resolve) => {
        resolveCopy = resolve;
      }),
    );

    const { getByRole, unmount } = render(CodeBlock, {
      html: sampleHtml,
      code: sampleCode,
      lang: "typescript",
    });

    const copyButton = getByRole("button", { name: "Copy code to clipboard" });
    await fireEvent.click(copyButton);
    unmount();

    resolveCopy(true);
    await flushAsync();

    const resetTimerCalls = setTimeoutSpy.mock.calls.filter(
      ([, delay]) => delay === 2_000,
    );
    expect(resetTimerCalls).toHaveLength(0);
  });
});
