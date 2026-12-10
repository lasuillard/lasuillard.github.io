import { m } from "#lib/i18n/index.js";

/**
 * Return new title with suffix.
 * @param title Title of page to add suffix.
 * @returns New title with suffix. If title is `undefined`, returns `"Untitled"`.
 */
export function titleWithSuffix(title: string | undefined): string {
  if (!title) {
    return m.meta.untitled;
  }

  return m.meta.titleWithSuffix(title);
}
