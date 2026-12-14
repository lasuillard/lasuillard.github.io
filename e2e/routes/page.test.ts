import { expect, test } from "#e2e/fixtures";
import { stubUtterances } from "#e2e/helpers";

test.describe("visual regression", () => {
  test("about me page", async ({ page }) => {
    // Fix clock time to prevent relative date shifts over time
    await page.clock.setFixedTime(new Date("2026-09-16T12:00:00Z"));
    await page.goto("/");
    await expect(page).toHaveScreenshot({ fullPage: true });
  });

  test("search modal with query results", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "검색" }).click();
    const modal = page.getByTestId("search-modal");
    await expect(modal).toBeVisible();

    const input = page.getByTestId("search-input");
    await input.fill("Playwright");
    await expect(page.getByTestId("search-results")).toBeVisible();

    await expect(modal).toHaveScreenshot("search-modal-results.png");
  });
});

test("has a title and meta tags for SEO", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/.+ • lasuillard's Blog/);
  expect(
    await page.locator('meta[name="description"]').getAttribute("content"),
  ).toBeTruthy();
});

test.describe("search modal", () => {
  test("opens via Ctrl+K, queries prebuilt search index, and navigates to selected post", async ({
    page,
  }) => {
    await stubUtterances(page);
    await page.goto("/");

    const searchTrigger = page.getByRole("button", { name: "검색" });
    const modal = page.getByTestId("search-modal");
    const input = page.getByTestId("search-input");
    const results = page.getByTestId("search-results");

    await expect(searchTrigger).toBeVisible();
    await page.keyboard.press("Control+k");
    await expect(modal).toBeVisible();
    await expect(input).toBeFocused();

    await input.fill("Playwright");
    await expect(results).toBeVisible();
    const firstOption = results.getByRole("option").first();
    await expect(firstOption).toBeVisible();

    await input.press("ArrowDown");
    await expect(firstOption).toHaveAttribute("aria-selected", "true");
    await input.press("Enter");

    await expect(modal).toBeHidden();
    await expect(page).toHaveURL(/\/blog\/\d+-/);
  });
});

test("toggles theme, switches highlight.js stylesheet, and persists across reload and SPA navigation", async ({
  page,
}) => {
  await page.goto("/");
  const html = page.locator("html");
  const hljsStylesheet = page.locator(
    'head link[rel="stylesheet"][href*="atom-one-"]',
  );

  const initialTheme = await html.getAttribute("data-theme");
  const isInitiallyDark = initialTheme === "black";
  const expectedNextTheme = isInitiallyDark ? "corporate" : "black";
  const expectedInitialSheet = isInitiallyDark
    ? /atom-one-dark/
    : /atom-one-light/;
  const expectedNextSheet = isInitiallyDark
    ? /atom-one-light/
    : /atom-one-dark/;

  await expect(hljsStylesheet).toHaveAttribute("href", expectedInitialSheet);

  const themeToggle = page.getByLabel("테마 전환");
  await expect(themeToggle).toBeVisible();
  await themeToggle.click();

  await expect(html).toHaveAttribute("data-theme", expectedNextTheme);
  await expect(hljsStylesheet).toHaveAttribute("href", expectedNextSheet);

  // Persists across full page reload
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", expectedNextTheme);
  await expect(hljsStylesheet).toHaveAttribute("href", expectedNextSheet);

  // Persists across client-side SPA navigation
  await page.getByRole("link", { name: "전체보기 →" }).click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(page.getByTestId("posts")).toBeVisible();
  await expect(html).toHaveAttribute("data-theme", expectedNextTheme);
  await expect(hljsStylesheet).toHaveAttribute("href", expectedNextSheet);
});

test.describe("header mobile navigation", () => {
  test("mobile navigation dropdown interaction", async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name !== "Mobile L",
      "Test only runs on Mobile L",
    );
    await page.goto("/");

    const menuButton = page.getByTestId("drawer-toggle");
    await expect(menuButton).toBeVisible();

    // Open menu
    await menuButton.click();
    const drawerInput = page.locator("#header-drawer");
    await expect(drawerInput).toBeChecked();

    // Follow a link
    const blogLink = page
      .locator(".drawer-side ul.menu a")
      .filter({ hasText: "Blog" });
    await blogLink.click();

    // Verify navigation happened and menu is dismissed
    await expect(page).toHaveURL(/\/blog/);
    await expect(drawerInput).not.toBeChecked();
  });
});

test.describe("header desktop features", () => {
  test("opens QR dropdown on desktop, copies current URL, and closes on outside click", async ({
    page,
    context,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "Desktop", "Test only runs on Desktop");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");

    const qrDropdown = page.getByTestId("qr-dropdown");
    await expect(qrDropdown).toBeVisible();
    await qrDropdown.locator("summary").click();
    await expect(qrDropdown).toHaveAttribute("open", "");
    await expect(qrDropdown.locator("canvas")).toBeVisible();

    const copyButton = qrDropdown.getByRole("button", { name: "URL 복사" });
    await expect(copyButton).toBeVisible();
    await expect(copyButton).toHaveAttribute("data-copied", "false");

    await copyButton.click();
    await expect(copyButton).toHaveAttribute("data-copied", "true");

    const clipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(clipboardText).toBe(page.url());

    // Clicking outside the dropdown closes it
    await page.getByTestId("main").click({ position: { x: 10, y: 10 } });
    await expect(qrDropdown).not.toHaveAttribute("open", "");
  });
});

test.describe("error page", () => {
  test("renders 404 error page for nonexistent blog post and unknown routes", async ({
    page,
  }) => {
    const missingPostResponse = await page.goto("/blog/9999-nonexistent");
    expect(missingPostResponse?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("404");
    await expect(page.getByTestId("main")).toContainText("Not Found");
    await expect(page.getByTestId("header")).toBeVisible();

    const unknownRouteResponse = await page.goto("/nonexistent-route");
    expect(unknownRouteResponse?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("404");
    await expect(page.getByTestId("main")).toContainText("Not Found");
    await expect(page).toHaveScreenshot("error-404.png", { fullPage: true });
  });
});
