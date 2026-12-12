import {
  calculateFootnotePosition,
  FOOTNOTE_POPOVER_DEFAULTS,
} from "#components/content/footnote-preview.js";
import { describe, expect, it } from "vitest";

describe("calculateFootnotePosition", () => {
  const viewport = { width: 1_024, height: 768 };

  it("places popover above anchor with full maxHeight when enough space exists above", () => {
    const pos = calculateFootnotePosition(
      { top: 300, bottom: 320, left: 200 },
      viewport,
    );

    expect(pos).toEqual({
      placeAbove: true,
      top: 300 - FOOTNOTE_POPOVER_DEFAULTS.offset,
      left: 200,
      maxHeight: FOOTNOTE_POPOVER_DEFAULTS.maxHeight,
    });
  });

  it("places popover below anchor when space above is insufficient and more space exists below", () => {
    const pos = calculateFootnotePosition(
      { top: 80, bottom: 100, left: 150 },
      viewport,
    );

    expect(pos).toEqual({
      placeAbove: false,
      top: 100 + FOOTNOTE_POPOVER_DEFAULTS.offset,
      left: 150,
      maxHeight: FOOTNOTE_POPOVER_DEFAULTS.maxHeight,
    });
  });

  it("prefers above and clamps maxHeight when neither side fits maxHeight but spaceAbove >= spaceBelow", () => {
    const smallViewport = { width: 1_024, height: 220 };
    // spaceAbove = 120 - 16 - 8 = 96; spaceBelow = 220 - 140 - 16 - 8 = 56
    const pos = calculateFootnotePosition(
      { top: 120, bottom: 140, left: 100 },
      smallViewport,
    );

    expect(pos).toEqual({
      placeAbove: true,
      top: 112,
      left: 100,
      maxHeight: 96,
    });
  });

  it("clamps maxHeight to 0 when viewport leaves negative available height", () => {
    const tinyViewport = { width: 400, height: 30 };
    const pos = calculateFootnotePosition(
      { top: 10, bottom: 20, left: 50 },
      tinyViewport,
    );

    expect(pos.maxHeight).toBe(0);
  });

  it("clamps left coordinate to viewport padding on left and right edges", () => {
    const nearLeft = calculateFootnotePosition(
      { top: 300, bottom: 320, left: -20 },
      viewport,
    );
    expect(nearLeft.left).toBe(FOOTNOTE_POPOVER_DEFAULTS.viewportPadding);

    const nearRight = calculateFootnotePosition(
      { top: 300, bottom: 320, left: 950 },
      viewport,
    );
    expect(nearRight.left).toBe(
      viewport.width -
        FOOTNOTE_POPOVER_DEFAULTS.maxWidth -
        FOOTNOTE_POPOVER_DEFAULTS.viewportPadding,
    );
  });

  it("clamps left to viewportPadding when viewport is narrower than popover maxWidth", () => {
    const mobileViewport = { width: 320, height: 640 };
    const pos = calculateFootnotePosition(
      { top: 300, bottom: 320, left: 250 },
      mobileViewport,
    );

    expect(pos.left).toBe(FOOTNOTE_POPOVER_DEFAULTS.viewportPadding);
  });

  it("respects custom sizing and spacing options", () => {
    const pos = calculateFootnotePosition(
      { top: 150, bottom: 170, left: 400 },
      { width: 500, height: 400 },
      { maxWidth: 200, maxHeight: 100, offset: 12, viewportPadding: 20 },
    );

    // spaceAbove = 150 - 20 - 12 = 118 >= 100 -> placeAbove
    // maxLeft = 500 - 200 - 20 = 280 -> left clamped to 280
    expect(pos).toEqual({
      placeAbove: true,
      top: 138,
      left: 280,
      maxHeight: 100,
    });
  });
});
