// @vitest-environment happy-dom
import QRCode from "#components/layout/QRCode.svelte";
import { copyToClipboard } from "#lib/client/clipboard.js";
import { fireEvent, render } from "@testing-library/svelte";
import QRCodeLibrary from "qrcode";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("qrcode", () => ({
  default: {
    toCanvas: vi.fn((_canvas, _text, _options, callback) => {
      callback?.(null);
    }),
  },
}));

vi.mock("#lib/client/clipboard.js", () => ({
  copyToClipboard: vi.fn(),
}));

/** Flushes pending microtasks and Svelte DOM updates. */
async function flushAsync() {
  await Promise.resolve();
  await tick();
}

describe("QRCode", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(copyToClipboard).mockResolvedValue(true);
    vi.mocked(QRCodeLibrary.toCanvas).mockImplementation(
      (_canvas: any, _text: any, _options: any, callback: any) => {
        callback?.(null);
      },
    );
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("transitions data-copied to true on copy click and resets after 2 seconds", async () => {
    const { getByRole } = render(QRCode, {
      url: "https://example.com/post",
    });

    const copyButton = getByRole("button", { name: "URL 복사" });
    expect(copyButton.getAttribute("data-copied")).toBe("false");

    await fireEvent.click(copyButton);
    await flushAsync();

    expect(copyToClipboard).toHaveBeenCalledWith("https://example.com/post");
    expect(copyButton.getAttribute("data-copied")).toBe("true");

    vi.advanceTimersByTime(1_999);
    await tick();
    expect(copyButton.getAttribute("data-copied")).toBe("true");

    vi.advanceTimersByTime(1);
    await tick();
    expect(copyButton.getAttribute("data-copied")).toBe("false");
  });

  it("restarts the 2-second reset timer on repeated copy clicks", async () => {
    const { getByRole } = render(QRCode, {
      url: "https://example.com/post",
    });
    const copyButton = getByRole("button", { name: "URL 복사" });

    await fireEvent.click(copyButton);
    await flushAsync();
    expect(copyButton.getAttribute("data-copied")).toBe("true");

    vi.advanceTimersByTime(1_500);
    await fireEvent.click(copyButton);
    await flushAsync();

    vi.advanceTimersByTime(1_500);
    await tick();
    expect(copyButton.getAttribute("data-copied")).toBe("true");

    vi.advanceTimersByTime(500);
    await tick();
    expect(copyButton.getAttribute("data-copied")).toBe("false");
  });

  it("keeps data-copied false when copyToClipboard fails", async () => {
    vi.mocked(copyToClipboard).mockResolvedValue(false);
    const { getByRole } = render(QRCode, {
      url: "https://example.com/post",
    });

    const copyButton = getByRole("button", { name: "URL 복사" });
    await fireEvent.click(copyButton);
    await flushAsync();

    expect(copyButton.getAttribute("data-copied")).toBe("false");
  });

  it("clears pending copy reset timer on unmount", async () => {
    const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");
    const { getByRole, unmount } = render(QRCode, {
      url: "https://example.com/post",
    });

    const copyButton = getByRole("button", { name: "URL 복사" });
    await fireEvent.click(copyButton);
    await flushAsync();
    expect(copyButton.getAttribute("data-copied")).toBe("true");

    clearTimeoutSpy.mockClear();
    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
  });

  it("omits copy button and skips canvas rendering when url is empty", () => {
    const { queryByRole, queryByTestId } = render(QRCode, { url: "" });

    expect(queryByRole("button", { name: "URL 복사" })).toBeNull();
    expect(queryByTestId("qrcode")).toBeNull();
    expect(QRCodeLibrary.toCanvas).not.toHaveBeenCalled();
  });

  it("reactively re-draws QR canvas when url or width prop changes", async () => {
    const { getByTestId, rerender } = render(QRCode, {
      url: "https://example.com/first",
      width: 213,
    });

    const canvas = getByTestId("qrcode");
    expect(QRCodeLibrary.toCanvas).toHaveBeenCalledTimes(1);
    expect(QRCodeLibrary.toCanvas).toHaveBeenLastCalledWith(
      canvas,
      "https://example.com/first",
      { width: 213 },
      expect.any(Function),
    );

    await rerender({
      url: "https://example.com/second",
      width: 256,
    });
    await tick();

    expect(QRCodeLibrary.toCanvas).toHaveBeenCalledTimes(2);
    expect(QRCodeLibrary.toCanvas).toHaveBeenLastCalledWith(
      canvas,
      "https://example.com/second",
      { width: 256 },
      expect.any(Function),
    );
  });
});
