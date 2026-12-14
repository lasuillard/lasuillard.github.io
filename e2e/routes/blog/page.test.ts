import { expect, test } from "#e2e/fixtures";

test.describe("visual regression", () => {
  // Captures the full blog index page.
  // Uses a fixed clock time to prevent test flakiness from relative publication dates changing over time.
  test("full blog index page", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-09-16T12:00:00Z"));

    // Use tag-filtered view to list only posts with the Pulumi tag, which does not change often
    await page.goto("/blog?tag=Pulumi");

    const postsSection = page.getByTestId("posts");
    await expect(postsSection).toBeVisible();

    // Ensure the post cards have rendered with images
    await expect(postsSection.locator("img").first()).toBeVisible();

    // Wait for Svelte fade/flip transitions to settle
    await page.waitForTimeout(350);

    await expect(page).toHaveScreenshot("blog-index-full.png", {
      fullPage: true,
    });
  });

  test("blog index page in large window", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "Desktop", "Test only runs on Desktop");

    await page.clock.setFixedTime(new Date("2026-09-16T12:00:00Z"));
    await page.setViewportSize({ width: 2_429, height: 1_209 });
    await page.goto("/blog?tag=Pulumi");

    const postsSection = page.getByTestId("posts");
    await expect(postsSection).toBeVisible();
    await expect(postsSection.locator("img").first()).toBeVisible();
    await page.waitForTimeout(350);

    await expect(page).toHaveScreenshot("blog-index-large.png", {
      fullPage: true,
    });
  });

  test("blog index page with unknown tag", async ({ page }) => {
    await page.goto("/blog?tag=nonexistent-tag");

    const postsSection = page.getByTestId("posts");
    await expect(postsSection).toContainText(
      '"nonexistent-tag"에 관한 글이 없습니다.',
    );

    await expect(page).toHaveScreenshot("blog-index-empty-tag.png", {
      fullPage: true,
    });
  });
});

test.describe("blog pagination", () => {
  test("navigates between pages and clamps out-of-range page query", async ({
    page,
  }) => {
    await page.goto("/blog");

    const pagination = page.getByTestId("pagination").first();
    await pagination.locator('a:has-text("2")').click();
    await expect(page).toHaveURL(/\/blog\?page=2/);
    await expect(
      page.getByTestId("posts").locator("article").first(),
    ).toBeVisible();

    await pagination.locator('[aria-label="이전 페이지"]').click();
    await expect(page).toHaveURL(/\/blog$/);

    await page.goto("/blog?page=999");
    await expect(page).not.toHaveURL(/page=999/);
    await expect(
      pagination.getByRole("button", { name: "다음 페이지" }),
    ).toBeDisabled();
    await expect(
      page.getByTestId("posts").locator("article").first(),
    ).toBeVisible();
  });
});

test.describe("blog tag filtering", () => {
  test("filters posts via tag menu and PostCard badge and clears filter", async ({
    page,
  }) => {
    await page.goto("/blog");
    await expect(page).toHaveTitle(/Blog • lasuillard's Blog/);

    // Filter via aside/dropdown tag menu and clear with "전체보기"
    const details = page.locator("details.collapse");
    if (await details.isVisible()) {
      await details.locator("summary").click();
      await expect(details).toHaveAttribute("open", "");
    }

    const svelteTag = page
      .locator("aside")
      .locator("a:visible")
      .filter({ hasText: "Svelte" })
      .first();
    await svelteTag.click();

    await expect(page).toHaveURL(/\/blog\?tag=Svelte/);
    await expect(
      page.getByTestId("posts").locator("article").first(),
    ).toBeVisible();

    if (await details.isVisible()) {
      await details.locator("summary").click();
      await expect(details).toHaveAttribute("open", "");
    }
    await page
      .locator("aside")
      .locator("a:visible")
      .filter({ hasText: "전체보기" })
      .first()
      .click();
    await expect(page).toHaveURL(/\/blog$/);

    // Filter via PostCard TagBadge and clear on second click
    const postsSection = page.getByTestId("posts");
    const tagBadge = postsSection
      .locator('article a[href^="/blog?tag="]')
      .first();
    const tagName = (await tagBadge.textContent())?.trim() ?? "";
    expect(tagName).toBeTruthy();

    await tagBadge.click();
    await expect
      .poll(() => new URL(page.url()).searchParams.get("tag"))
      .toBe(tagName);

    const activeBadge = postsSection
      .locator('article a[href="/blog"]')
      .filter({ hasText: tagName })
      .first();
    await activeBadge.click();
    await expect(page).toHaveURL(/\/blog$/);
  });
});
