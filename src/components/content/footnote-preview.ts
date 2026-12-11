export const FOOTNOTE_POPOVER_DEFAULTS = {
  maxWidth: 384,
  maxHeight: 192,
  offset: 8,
  viewportPadding: 16,
} as const;

export interface FootnoteAnchorRect {
  top: number;
  bottom: number;
  left: number;
}

export interface FootnoteViewport {
  width: number;
  height: number;
}

export interface FootnotePositionOptions {
  maxWidth?: number;
  maxHeight?: number;
  offset?: number;
  viewportPadding?: number;
}

export interface FootnotePosition {
  top: number;
  left: number;
  maxHeight: number;
  placeAbove: boolean;
}

/**
 * Calculates clamped fixed viewport coordinates and maximum height for a footnote preview popover.
 * @param anchor Bounding rect coordinates of the footnote reference element.
 * @param viewport Current viewport dimensions.
 * @param options Optional popover sizing and spacing overrides.
 * @returns Computed popover placement, coordinates, and clamped maximum height.
 */
export function calculateFootnotePosition(
  anchor: FootnoteAnchorRect,
  viewport: FootnoteViewport,
  options: FootnotePositionOptions = {},
): FootnotePosition {
  const maxWidth = options.maxWidth ?? FOOTNOTE_POPOVER_DEFAULTS.maxWidth;
  const maxPopoverHeight =
    options.maxHeight ?? FOOTNOTE_POPOVER_DEFAULTS.maxHeight;
  const offset = options.offset ?? FOOTNOTE_POPOVER_DEFAULTS.offset;
  const viewportPadding =
    options.viewportPadding ?? FOOTNOTE_POPOVER_DEFAULTS.viewportPadding;

  const spaceAbove = anchor.top - viewportPadding - offset;
  const spaceBelow = viewport.height - anchor.bottom - viewportPadding - offset;

  const placeAbove = spaceAbove >= maxPopoverHeight || spaceAbove >= spaceBelow;
  const top = placeAbove ? anchor.top - offset : anchor.bottom + offset;
  const maxHeight = Math.max(
    0,
    Math.min(maxPopoverHeight, placeAbove ? spaceAbove : spaceBelow),
  );

  const maxLeft = Math.max(
    viewportPadding,
    viewport.width - maxWidth - viewportPadding,
  );
  const left = Math.min(Math.max(viewportPadding, anchor.left), maxLeft);

  return { top, left, maxHeight, placeAbove };
}
