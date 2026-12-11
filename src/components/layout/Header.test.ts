// @vitest-environment happy-dom
import Header from "#components/layout/Header.svelte";
import { fireEvent, render, waitFor } from "@testing-library/svelte";
import { describe, expect, vi } from "vitest";
import { it } from "../../../tests/_helpers/vitest";

vi.mock("qrcode", () => ({
  default: {
    toCanvas: vi.fn((_canvas, _text, _options, callback) => {
      callback?.(null);
    }),
  },
}));

describe("Header", () => {
  it("toggles mobile drawer aria-expanded state when menu button is clicked", async ({
    user,
  }) => {
    const { getByTestId, container } = render(Header);
    const toggleButton = getByTestId("drawer-toggle");
    const drawerCheckbox = container.querySelector(
      "#header-drawer",
    ) as HTMLInputElement;

    expect(toggleButton.getAttribute("aria-expanded")).toBe("false");
    expect(drawerCheckbox.checked).toBe(false);

    await user.click(toggleButton);
    expect(toggleButton.getAttribute("aria-expanded")).toBe("true");
    expect(drawerCheckbox.checked).toBe(true);

    await user.click(toggleButton);
    expect(toggleButton.getAttribute("aria-expanded")).toBe("false");
    expect(drawerCheckbox.checked).toBe(false);
  });

  it("closes mobile drawer when a mobile navigation link is clicked", async ({
    user,
  }) => {
    const { getByTestId, getAllByRole } = render(Header, { drawerOpen: true });
    const toggleButton = getByTestId("drawer-toggle");
    expect(toggleButton.getAttribute("aria-expanded")).toBe("true");

    const blogLinks = getAllByRole("link", { name: "Blog" });
    expect(blogLinks).toHaveLength(2);
    // Prevent happy-dom navigation side effects while exercising the click handler
    blogLinks[1].addEventListener("click", (event) => event.preventDefault());

    await user.click(blogLinks[1]);
    expect(toggleButton.getAttribute("aria-expanded")).toBe("false");
  });

  it("closes QR code dropdown on outside click while staying open on inside click", async () => {
    const { getByTestId } = render(Header);
    const details = getByTestId("qr-dropdown") as HTMLDetailsElement;
    const summary = details.querySelector("summary") as HTMLElement;

    expect(details.open).toBe(false);

    await fireEvent.click(summary);
    if (!details.open) {
      details.open = true;
      await fireEvent(details, new Event("toggle"));
    }
    expect(details.open).toBe(true);

    // Clicking inside the dropdown keeps it open
    const qrCanvas = details.querySelector(
      '[data-testid="qrcode"]',
    ) as HTMLElement;
    await fireEvent.click(qrCanvas);
    expect(details.open).toBe(true);

    // Clicking outside closes it
    await fireEvent.click(document.body);
    await waitFor(() => {
      expect(details.open).toBe(false);
    });
  });

  it('marks active navigation links with aria-current="page" based on currentPath', async () => {
    const { getAllByRole, rerender } = render(Header, { currentPath: "/" });

    const aboutLinks = getAllByRole("link", { name: "About Me" });
    const blogLinks = getAllByRole("link", { name: "Blog" });

    aboutLinks.forEach((link) => {
      expect(link.getAttribute("aria-current")).toBe("page");
    });
    blogLinks.forEach((link) => {
      expect(link.getAttribute("aria-current")).toBeNull();
    });

    await rerender({ currentPath: "/blog" });

    aboutLinks.forEach((link) => {
      expect(link.getAttribute("aria-current")).toBeNull();
    });
    blogLinks.forEach((link) => {
      expect(link.getAttribute("aria-current")).toBe("page");
    });

    await rerender({ currentPath: "/blog/1-post" });

    aboutLinks.forEach((link) => {
      expect(link.getAttribute("aria-current")).toBeNull();
    });
    blogLinks.forEach((link) => {
      expect(link.getAttribute("aria-current")).toBeNull();
    });
  });
});
