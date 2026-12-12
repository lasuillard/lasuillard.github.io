// @vitest-environment happy-dom
import { createBrowserStorage } from "#lib/client/storage.js";
import { beforeEach, describe, expect, it, vi } from "vitest";

describe("createBrowserStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("reads, writes, and removes items from localStorage", () => {
    const storage = createBrowserStorage();

    expect(storage.getItem("theme")).toBeNull();
    storage.setItem("theme", '"black"');
    expect(storage.getItem("theme")).toBe('"black"');
    expect(localStorage.getItem("theme")).toBe('"black"');

    storage.removeItem("theme");
    expect(storage.getItem("theme")).toBeNull();
  });

  it("handles storage method errors safely without throwing", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const brokenStorage = {
      getItem: vi.fn(() => {
        throw new Error("read blocked");
      }),
      setItem: vi.fn(() => {
        throw new Error("quota exceeded");
      }),
      removeItem: vi.fn(() => {
        throw new Error("remove blocked");
      }),
    } as unknown as Storage;

    const storage = createBrowserStorage(() => brokenStorage);

    expect(storage.getItem("k")).toBeNull();
    expect(() => storage.setItem("k", "v")).not.toThrow();
    expect(() => storage.removeItem("k")).not.toThrow();
    expect(warnSpy).toHaveBeenCalledTimes(3);
  });

  it("handles storage getter throwing SecurityError safely", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const storage = createBrowserStorage(() => {
      throw new DOMException("Access denied", "SecurityError");
    });

    expect(storage.getItem("theme")).toBeNull();
    expect(() => storage.setItem("theme", "black")).not.toThrow();
    expect(() => storage.removeItem("theme")).not.toThrow();
    expect(warnSpy).toHaveBeenCalledTimes(3);
  });
});
