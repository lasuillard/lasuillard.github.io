import {
  formatDate,
  formatPublishedDate,
  formatRelativeDate,
} from "#lib/i18n/date.js";
import { describe, expect, it, vi } from "vitest";

describe("formatDate", () => {
  const sampleDate = new Date(2026, 2, 15, 12, 0);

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
  it('returns "오늘" when dates are on the same day', () => {
    const now = new Date(2026, 2, 20, 15, 0);
    const target = new Date(2026, 2, 20, 9, 0);
    expect(formatRelativeDate(target, now)).toBe("오늘");
  });

  it("returns relative date string in Korean for past dates", () => {
    const now = new Date(2026, 2, 20, 12, 0);
    const target = new Date(2026, 2, 15, 12, 0);
    expect(formatRelativeDate(target, now)).toBe("5일 전");
    expect(formatRelativeDate(target, now, "ko")).toBe("5일 전");
  });

  it("uses current time when baseDate is omitted", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 20, 12, 0));

    expect(formatRelativeDate(new Date(2026, 2, 20, 9, 0))).toBe("오늘");
    expect(formatRelativeDate(new Date(2026, 2, 18, 12, 0))).toBe("2일 전");
  });
});

describe("formatPublishedDate", () => {
  it("combines relative and long absolute date formats", () => {
    const base = new Date(2026, 2, 20, 12, 0);
    const published = new Date(2026, 2, 15, 12, 0);
    expect(formatPublishedDate(published, base)).toBe(
      "5일 전 (2026년 3월 15일)",
    );
  });

  it('combines "오늘" with the long absolute date when published on the same day', () => {
    const base = new Date(2026, 2, 20, 18, 0);
    const published = new Date(2026, 2, 20, 9, 0);
    expect(formatPublishedDate(published, base, "ko")).toBe(
      "오늘 (2026년 3월 20일)",
    );
  });

  it("defaults baseDate to the current system time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 20, 12, 0));

    expect(formatPublishedDate(new Date(2026, 2, 10, 12, 0))).toBe(
      "10일 전 (2026년 3월 10일)",
    );
  });
});
