import { format, formatDistanceStrict, isSameDay } from "date-fns";
import { DEFAULT_LOCALE, getLocaleConfig } from "./locales/index.js";
import type { DateStyle, Locale } from "./types.js";

/**
 * Formats a date using a locale-aware named style (`"long"` or `"iso"`).
 * @param date Target date to format.
 * @param style Named date style (`"long"` -> `"yyyy년 M월 d일"`, `"iso"` -> `"yyyy-MM-dd"`).
 * @param locale Locale identifier (defaults to `DEFAULT_LOCALE`).
 * @returns Formatted date string.
 */
export function formatDate(
  date: Date,
  style: DateStyle = "long",
  locale: Locale = DEFAULT_LOCALE,
): string {
  const config = getLocaleConfig(locale);
  return format(date, config.messages.date.formats[style], {
    locale: config.dateFnsLocale,
  });
}

/**
 * Returns a human-friendly relative date string for the given locale (e.g., `'오늘'`, `'3일 전'`, `'2개월 전'`).
 * @param date Target date to compare.
 * @param baseDate Base date to compare against (defaults to current time).
 * @param locale Locale identifier (defaults to `DEFAULT_LOCALE`).
 * @returns Localized relative date string.
 */
export function formatRelativeDate(
  date: Date,
  baseDate: Date = new Date(),
  locale: Locale = DEFAULT_LOCALE,
): string {
  const config = getLocaleConfig(locale);
  if (isSameDay(date, baseDate)) {
    return config.messages.date.today;
  }
  return formatDistanceStrict(date, baseDate, {
    addSuffix: true,
    locale: config.dateFnsLocale,
  });
}

/**
 * Formats a publication date combining relative and long absolute forms (e.g., `'5일 전 (2026년 3월 15일)'`).
 * @param date Publication date to format.
 * @param baseDate Base date for the relative comparison (defaults to current time).
 * @param locale Locale identifier (defaults to `DEFAULT_LOCALE`).
 * @returns Combined localized publication date string.
 */
export function formatPublishedDate(
  date: Date,
  baseDate: Date = new Date(),
  locale: Locale = DEFAULT_LOCALE,
): string {
  const config = getLocaleConfig(locale);
  const relative = formatRelativeDate(date, baseDate, locale);
  const absolute = formatDate(date, "long", locale);
  return config.messages.date.relativeWithAbsolute(relative, absolute);
}
