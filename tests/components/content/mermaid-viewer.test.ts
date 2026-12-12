import { MermaidViewportController } from "#components/content/mermaid-viewer.svelte.js";
import { describe, expect, it, vi } from "vitest";

/**
 * Builds a minimal PointerEvent-like stub for pure controller tests.
 * @param overrides Partial pointer event properties.
 * @returns PointerEvent-compatible test double.
 */
function makePointerEvent(
  overrides: Partial<{
    button: number;
    pointerId: number;
    clientX: number;
    clientY: number;
    currentTarget: {
      setPointerCapture: ReturnType<typeof vi.fn>;
      hasPointerCapture: ReturnType<typeof vi.fn>;
      releasePointerCapture: ReturnType<typeof vi.fn>;
    } | null;
  }> = {},
): PointerEvent {
  return {
    button: 0,
    pointerId: 1,
    clientX: 0,
    clientY: 0,
    currentTarget: null,
    ...overrides,
  } as unknown as PointerEvent;
}

/**
 * Builds a minimal WheelEvent-like stub for pure controller tests.
 * @param deltaY Vertical wheel delta.
 * @param activeModifier Optional modifier key currently pressed.
 * @returns WheelEvent-compatible test double with preventDefault spy.
 */
function makeWheelEvent(deltaY: number, activeModifier?: string) {
  const preventDefault = vi.fn();
  const event = {
    deltaY,
    preventDefault,
    getModifierState: vi.fn((key: string) => key === activeModifier),
  } as unknown as WheelEvent;
  return { event, preventDefault };
}

describe("MermaidViewportController", () => {
  it("initializes with default options and neutral transform", () => {
    const controller = new MermaidViewportController();

    expect(controller.minScale).toBe(0.5);
    expect(controller.maxScale).toBe(4);
    expect(controller.zoomStep).toBe(0.25);
    expect(controller.panStep).toBe(50);
    expect(controller.wheelModifier).toBeNull();
    expect(controller.scale).toBe(1);
    expect(controller.translateX).toBe(0);
    expect(controller.translateY).toBe(0);
    expect(controller.isDragging).toBe(false);
    expect(controller.transform).toBe("translate(0px, 0px) scale(1)");
  });

  it("zooms in and out with clamping between minScale (0.5) and maxScale (4)", () => {
    const controller = new MermaidViewportController();

    controller.zoomIn();
    expect(controller.scale).toBe(1.25);
    expect(controller.transform).toBe("translate(0px, 0px) scale(1.25)");

    // Clamp at maxScale = 4
    for (let i = 0; i < 20; i++) {
      controller.zoomIn();
    }
    expect(controller.scale).toBe(4);

    // Clamp at minScale = 0.5
    for (let i = 0; i < 30; i++) {
      controller.zoomOut();
    }
    expect(controller.scale).toBe(0.5);
  });

  it("supports custom zoom/pan options without floating-point drift", () => {
    const controller = new MermaidViewportController({
      minScale: 0.7,
      maxScale: 1.3,
      zoomStep: 0.1,
      panStep: 25,
      wheelModifier: "Control",
    });

    controller.zoomIn();
    controller.zoomIn();
    expect(controller.scale).toBe(1.2);
    controller.zoomIn();
    controller.zoomIn();
    expect(controller.scale).toBe(1.3);

    controller.panUp();
    controller.panLeft();
    expect(controller.translateX).toBe(25);
    expect(controller.translateY).toBe(25);
  });

  it("pans in all four directions and resets back to origin", () => {
    const controller = new MermaidViewportController();

    controller.panUp();
    expect(controller.translateY).toBe(50);

    controller.panLeft();
    expect(controller.translateX).toBe(50);

    controller.panDown();
    expect(controller.translateY).toBe(0);

    controller.panRight();
    expect(controller.translateX).toBe(0);

    controller.pan(120, -80);
    controller.zoomIn();
    expect(controller.transform).toBe("translate(120px, -80px) scale(1.25)");

    controller.reset();
    expect(controller.scale).toBe(1);
    expect(controller.translateX).toBe(0);
    expect(controller.translateY).toBe(0);
    expect(controller.transform).toBe("translate(0px, 0px) scale(1)");
  });

  it("tracks pointer dragging, ignores non-primary buttons, and manages pointer capture", () => {
    const controller = new MermaidViewportController();
    const target = {
      setPointerCapture: vi.fn(),
      hasPointerCapture: vi.fn(() => true),
      releasePointerCapture: vi.fn(),
    };

    // Secondary button does not initiate drag
    controller.handlePointerDown(
      makePointerEvent({
        button: 2,
        clientX: 50,
        clientY: 50,
        currentTarget: target,
      }),
    );
    expect(controller.isDragging).toBe(false);
    expect(target.setPointerCapture).not.toHaveBeenCalled();

    // Moving while not dragging is a no-op
    controller.handlePointerMove(
      makePointerEvent({ clientX: 90, clientY: 90 }),
    );
    expect(controller.translateX).toBe(0);
    expect(controller.translateY).toBe(0);

    // Primary button drag updates translation
    controller.handlePointerDown(
      makePointerEvent({
        button: 0,
        pointerId: 7,
        clientX: 100,
        clientY: 100,
        currentTarget: target,
      }),
    );
    expect(controller.isDragging).toBe(true);
    expect(target.setPointerCapture).toHaveBeenCalledWith(7);

    controller.handlePointerMove(
      makePointerEvent({ pointerId: 7, clientX: 140, clientY: 160 }),
    );
    expect(controller.translateX).toBe(40);
    expect(controller.translateY).toBe(60);

    controller.handlePointerUp(
      makePointerEvent({ pointerId: 7, currentTarget: target }),
    );
    expect(controller.isDragging).toBe(false);
    expect(target.releasePointerCapture).toHaveBeenCalledWith(7);

    // Subsequent drag accumulates onto previous translation
    target.hasPointerCapture.mockReturnValue(false);
    controller.handlePointerDown(
      makePointerEvent({ button: 0, pointerId: 8, clientX: 200, clientY: 200 }),
    );
    controller.handlePointerMove(
      makePointerEvent({ pointerId: 8, clientX: 190, clientY: 180 }),
    );
    controller.handlePointerUp(
      makePointerEvent({ pointerId: 8, currentTarget: target }),
    );
    expect(controller.translateX).toBe(30);
    expect(controller.translateY).toBe(40);
    expect(target.releasePointerCapture).toHaveBeenCalledTimes(1);
  });

  it("handles wheel zoom with and without wheelModifier requirement", () => {
    // Without modifier (e.g. fullscreen modal)
    const freeController = new MermaidViewportController({
      wheelModifier: null,
    });

    const up = makeWheelEvent(-100);
    freeController.handleWheel(up.event);
    expect(up.preventDefault).toHaveBeenCalledTimes(1);
    expect(freeController.scale).toBe(1.25);

    const down = makeWheelEvent(100);
    freeController.handleWheel(down.event);
    expect(down.preventDefault).toHaveBeenCalledTimes(1);
    expect(freeController.scale).toBe(1);

    const neutral = makeWheelEvent(0);
    freeController.handleWheel(neutral.event);
    expect(neutral.preventDefault).toHaveBeenCalledTimes(1);
    expect(freeController.scale).toBe(1);

    // With Control modifier required (inline viewer)
    const guardedController = new MermaidViewportController({
      wheelModifier: "Control",
    });

    const unmodified = makeWheelEvent(-100);
    guardedController.handleWheel(unmodified.event);
    expect(unmodified.preventDefault).not.toHaveBeenCalled();
    expect(guardedController.scale).toBe(1);

    const modified = makeWheelEvent(-100, "Control");
    guardedController.handleWheel(modified.event);
    expect(modified.preventDefault).toHaveBeenCalledTimes(1);
    expect(guardedController.scale).toBe(1.25);
  });
});
