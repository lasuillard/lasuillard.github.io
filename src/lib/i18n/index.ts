import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  getMessages,
} from "./locales/index.js";

export { formatDate, formatPublishedDate, formatRelativeDate } from "./date.js";
export { DEFAULT_LOCALE, getLocaleConfig, getMessages };
export type {
  CreditLinkKey,
  CreditSegment,
  DateStyle,
  Locale,
  LocaleConfig,
  Messages,
  TagSummarySegment,
} from "./types.js";

/** Active message catalog for the default locale. */
export const m = getMessages(DEFAULT_LOCALE);
