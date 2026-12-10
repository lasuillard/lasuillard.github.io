// @vitest-environment happy-dom
import Footer from "#components/layout/Footer.svelte";
import { render } from "@testing-library/svelte";
import { expect, it } from "vitest";

it("has a valid locator", () => {
  const { getByTestId } = render(Footer);
  expect(getByTestId("footer")).toBeTruthy();
});

it("includes copyright notice", () => {
  const { container } = render(Footer);
  expect(container.textContent).toMatch(
    new RegExp(`([cC]opyright|©) 2023 Yuchan Lee. All rights reserved.`),
  );
});

it("has a link to my GitHub profile", () => {
  const { getByRole } = render(Footer);
  const github = getByRole("link", { name: "GitHub 프로필 방문" });
  expect(github.getAttribute("href")).toBe("https://github.com/lasuillard");
});

it("has a link to my LinkedIn profile", () => {
  const { getByRole } = render(Footer);
  const linkedIn = getByRole("link", { name: "LinkedIn 프로필 방문" });
  expect(linkedIn.getAttribute("href")).toBe(
    "https://www.linkedin.com/in/%EC%9C%A0%EC%B0%AC-%EC%9D%B4-67751020b/",
  );
});

it("has a link to send an email to me", () => {
  const { getByRole } = render(Footer);
  const mailto = getByRole("link", { name: "이메일 보내기" });
  expect(mailto.getAttribute("href")).toBe("mailto:lasuillard@gmail.com");
});

it("has link to RSS feeds", () => {
  const { getByRole } = render(Footer);
  const rss = getByRole("link", { name: "RSS 피드" });
  expect(rss.getAttribute("href")).toBe("/rss.xml");
});
