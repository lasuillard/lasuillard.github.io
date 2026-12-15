// @vitest-environment happy-dom
import { copyToClipboard } from "#lib/client/clipboard.js";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("copyToClipboard", () => {
  const originalClipboard = navigator.clipboard;

  afterEach(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: originalClipboard,
      configurable: true,
      writable: true,
    });
  });

  it("writes text to clipboard and returns true on success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const result = await copyToClipboard("hello world");

    expect(result).toBe(true);
    expect(writeText).toHaveBeenCalledWith("hello world");
  });

  it("returns false and logs error when clipboard write rejects", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const writeText = vi.fn().mockRejectedValue(new Error("permission denied"));
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const result = await copyToClipboard("secret");

    expect(result).toBe(false);
    expect(errorSpy).toHaveBeenCalled();
  });

  it("returns false when navigator.clipboard is unavailable", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });

    const result = await copyToClipboard("text");
    expect(result).toBe(false);
  });
});
