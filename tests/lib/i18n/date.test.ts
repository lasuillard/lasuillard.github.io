import {
  formatDate,
  formatPublishedDate,
  formatRelativeDate,
} from "#lib/i18n/date.js";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("formatDate", () => {
  const sampleDate = new Date("2026-03-15T12:00:00+09:00");

  it("formats dates in long Korean style by default", () => {
    expect(formatDate(sampleDate)).toBe("2026년 3월 15일");
    expect(formatDate(sampleDate, "long", "ko")).toBe("2026년 3월 15일");
  });

  it("formats dates in ISO yyyy-MM-dd style", () => {
    expect(formatDate(sampleDate, "iso")).toBe("2026-03-15");
    expect(formatDate(sampleDate, "iso", "ko")).toBe("2026-03-15");
  });
});

describe("formatRelativeDate", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns "오늘" when dates are on the same day', () => {
    const now = new Date("2026-03-20T15:00:00Z");
    const target = new Date("2026-03-20T09:00:00Z");
    expect(formatRelativeDate(target, now)).toBe("오늘");
  });

  it("returns relative date string in Korean for past dates", () => {
    const now = new Date("2026-03-20T12:00:00Z");
    const target = new Date("2026-03-15T12:00:00Z");
    expect(formatRelativeDate(target, now)).toBe("5일 전");
    expect(formatRelativeDate(target, now, "ko")).toBe("5일 전");
  });

  it("uses current time when baseDate is omitted", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-20T12:00:00+09:00"));

    expect(formatRelativeDate(new Date("2026-03-20T09:00:00+09:00"))).toBe(
      "오늘",
    );
    expect(formatRelativeDate(new Date("2026-03-18T12:00:00+09:00"))).toBe(
      "2일 전",
    );
  });
});

describe("formatPublishedDate", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("combines relative and long absolute date formats", () => {
    const base = new Date("2026-03-20T12:00:00+09:00");
    const published = new Date("2026-03-15T12:00:00+09:00");
    expect(formatPublishedDate(published, base)).toBe(
      "5일 전 (2026년 3월 15일)",
    );
  });

  it('combines "오늘" with the long absolute date when published on the same day', () => {
    const base = new Date("2026-03-20T18:00:00+09:00");
    const published = new Date("2026-03-20T09:00:00+09:00");
    expect(formatPublishedDate(published, base, "ko")).toBe(
      "오늘 (2026년 3월 20일)",
    );
  });

  it("defaults baseDate to the current system time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-20T12:00:00+09:00"));

    expect(formatPublishedDate(new Date("2026-03-10T12:00:00+09:00"))).toBe(
      "10일 전 (2026년 3월 10일)",
    );
  });
});
