import type { Locale, LocaleConfig, Messages } from "#lib/i18n/types.js";
import { koLocale } from "./ko.js";

/** Default locale used across the application. */
export const DEFAULT_LOCALE: Locale = "ko";

const LOCALES: Readonly<Record<Locale, LocaleConfig>> = {
  ko: koLocale,
};

/**
 * Returns the full locale configuration for the requested locale.
 * @param locale Locale identifier (defaults to `DEFAULT_LOCALE`).
 * @returns Locale configuration including BCP 47 tag, HTML lang, date-fns locale, and messages.
 */
export function getLocaleConfig(locale: Locale = DEFAULT_LOCALE): LocaleConfig {
  return LOCALES[locale];
}

/**
 * Returns the typed message catalog for the requested locale.
 * @param locale Locale identifier (defaults to `DEFAULT_LOCALE`).
 * @returns Typed message catalog for the locale.
 */
export function getMessages(locale: Locale = DEFAULT_LOCALE): Messages {
  return getLocaleConfig(locale).messages;
}
