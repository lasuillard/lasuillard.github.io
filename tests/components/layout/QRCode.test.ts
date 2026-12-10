// @vitest-environment happy-dom
import QRCode from "#components/layout/QRCode.svelte";
import { copyToClipboard } from "#lib/client/clipboard.js";
import { render, waitFor } from "@testing-library/svelte";
import { beforeEach, expect, vi } from "vitest";
import { it } from "../../_helpers/vitest";

vi.mock("#lib/client/clipboard.js", () => ({
  copyToClipboard: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(copyToClipboard).mockResolvedValue(true);
});

it("has a valid locator", () => {
  const { getByTestId } = render(QRCode, { url: "Hello, World!" });
  expect(getByTestId("qrcode")).toBeTruthy();
});

it("has a link in title for generated code", () => {
  const { getByTestId } = render(QRCode, { url: "Hello, World!" });
  expect(getByTestId("qrcode").title).toEqual("Hello, World!");
});

it("sets custom width when provided", () => {
  const { getByTestId } = render(QRCode, { url: "Hello, World!", width: 256 });
  const canvas = getByTestId("qrcode") as HTMLCanvasElement;
  expect(canvas.width).toBe(256);
});

it("uses default width when not provided", () => {
  const { getByTestId } = render(QRCode, { url: "Hello, World!" });
  const canvas = getByTestId("qrcode") as HTMLCanvasElement;
  expect(canvas.width).toBe(213);
});

it("copies url via copyToClipboard helper when copy button is clicked", async ({
  user,
}) => {
  const { getByRole } = render(QRCode, { url: "https://example.com/post" });
  const copyButton = getByRole("button", { name: "Copy URL" });

  await user.click(copyButton);

  await waitFor(() => {
    expect(copyToClipboard).toHaveBeenCalledWith("https://example.com/post");
  });
});
