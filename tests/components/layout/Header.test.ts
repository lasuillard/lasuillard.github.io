// @vitest-environment happy-dom
import Header from "#components/layout/Header.svelte";
import { fireEvent, render, waitFor } from "@testing-library/svelte";
import { expect } from "vitest";
import { it } from "../../_helpers/vitest";

it("has a valid locator", () => {
  const { getByTestId } = render(Header);
  expect(getByTestId("header")).toBeTruthy();
});

it("has a link to about me", () => {
  const { getAllByText } = render(Header);
  getAllByText("About Me").forEach((elem) => {
    expect(elem.getAttribute("href")).toEqual("/");
  });
});

it("has a link to blog", () => {
  const { getAllByText } = render(Header);
  getAllByText("Blog").forEach((elem) => {
    expect(elem.getAttribute("href")).toEqual("/blog");
  });
});

it("contains theme selector", () => {
  const { getByTestId } = render(Header);
  expect(getByTestId("theme-select")).toBeTruthy();
});

it("contains QR code dropdown", () => {
  const { getByTestId } = render(Header);
  expect(getByTestId("qr-dropdown")).toBeTruthy();
});

it("closes QR code dropdown when clicking outside", async () => {
  const { getByTestId } = render(Header);
  const details = getByTestId("qr-dropdown") as HTMLDetailsElement;
  const summary = details.querySelector("summary") as HTMLElement;

  expect(details.open).toBe(false);

  await fireEvent.click(summary);
  // happy-dom may not toggle details.open automatically on summary click, so fire toggle if needed
  if (!details.open) {
    details.open = true;
    await fireEvent(details, new Event("toggle"));
  }
  expect(details.open).toBe(true);

  await fireEvent.click(document.body);
  await waitFor(() => {
    expect(details.open).toBe(false);
  });
});
