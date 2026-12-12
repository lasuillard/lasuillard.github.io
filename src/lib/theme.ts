// https://daisyui.com/docs/themes/
/**
 * Available themes for current website. Don't forget to update app.css file as well
 */
export enum Theme {
  Light = "corporate",
  Dark = "black",
}

/**
 * Assert whether given value is member of enum {@link Theme}.
 * @param value Value to test.
 * @returns Whether value is member or not.
 */
export function isTheme(value: unknown): value is Theme {
  return (
    typeof value === "string" &&
    (Object.values(Theme) as string[]).includes(value)
  );
}
