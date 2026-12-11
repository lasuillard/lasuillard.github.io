import { expect, test } from "@playwright/test";
import { cacheExternalFonts } from "../../helpers";

test.beforeEach(async ({ page }) => {
  await cacheExternalFonts(page);
});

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
});

test.describe("blog pagination", () => {
  test("should display pagination widget at top and bottom", async ({
    page,
  }) => {
    await page.goto("/blog");

    // Check that two pagination widgets exist (top and bottom)
    const paginationWidgets = page.getByTestId("pagination");
    await expect(paginationWidgets).toHaveCount(2);
  });

  test("should show exactly 10 posts on the first page", async ({ page }) => {
    await page.goto("/blog");

    // The list of posts container is inside [data-testid="posts"]
    const posts = page.getByTestId("posts").locator("article");
    await expect(posts).toHaveCount(10);
  });

  test("should navigate to the second page and show valid number of posts", async ({
    page,
  }) => {
    await page.goto("/blog");

    // Click the link to page 2 on the pagination widget
    const page2Links = page
      .getByTestId("pagination")
      .locator('a:has-text("2")');
    // There are two pagination widgets, click the first one
    await page2Links.first().click();

    // Check URL changed to include page=2
    await expect(page).toHaveURL(/\/blog\?page=2/);

    // Check that the second page has a valid number of posts
    const posts = page.getByTestId("posts").locator("article");
    await expect(posts.first()).toBeVisible();
    await expect(async () => {
      expect(await posts.count()).toBeLessThanOrEqual(10);
    }).toPass();
  });

  test("should handle previous and next navigation", async ({ page }) => {
    await page.goto("/blog?page=2");

    // Go back to page 1 using the previous button
    const prevButtons = page
      .getByTestId("pagination")
      .locator('[aria-label="이전 페이지"]');
    await prevButtons.first().click();

    await expect(page).toHaveURL(/\/blog$/);
    const posts = page.getByTestId("posts").locator("article");
    await expect(posts).toHaveCount(10);

    // Go to page 2 using the next button
    const nextButtons = page
      .getByTestId("pagination")
      .locator('[aria-label="다음 페이지"]');
    await nextButtons.first().click();

    await expect(page).toHaveURL(/\/blog\?page=2/);
    await expect(posts.first()).toBeVisible();
  });

  test("clamps out-of-range page query to the last valid page", async ({
    page,
  }) => {
    await page.goto("/blog?page=999");

    await expect(page).not.toHaveURL(/page=999/);

    const firstPagination = page.getByTestId("pagination").first();
    const activePageLink = firstPagination.locator('a[aria-current="page"]');
    const lastPageLink = firstPagination.locator("div > a").last();
    await expect(activePageLink).toBeVisible();
    await expect(activePageLink).toHaveText(
      (await lastPageLink.textContent())!.trim(),
    );
    await expect(
      firstPagination.getByRole("button", { name: "다음 페이지" }),
    ).toBeDisabled();
    await expect(
      page.getByTestId("posts").locator("article").first(),
    ).toBeVisible();

    // Single-page tag view clamps back to page 1 (omitting the page query param)
    await page.goto("/blog?tag=Pulumi&page=999");
    await expect(page).toHaveURL(/\/blog\?tag=Pulumi$/);
    await expect(
      page.getByTestId("posts").locator("article").first(),
    ).toBeVisible();
  });
});

test.describe("blog tag filtering", () => {
  test("visit blog page and filter by tag", async ({ page }) => {
    await page.goto("/blog");

    // Expect title to be the default "Blog" title
    await expect(page).toHaveTitle(/Blog • lasuillard's Blog/);

    // If on mobile/tablet, the tags are inside a <details> dropdown that needs to be opened
    const details = page.locator("details.collapse");
    if (await details.isVisible()) {
      await details.locator("summary").click();
      await expect(details).toHaveAttribute("open", "");
    }

    // Get the tag link directly by filtering on text content (must be the visible one)
    const tag = page
      .locator("aside")
      .locator("a:visible")
      .filter({ hasText: "Svelte" })
      .first();
    await expect(tag).toBeVisible();

    // Click the tag to filter
    await tag.click();

    // Expect the URL to change to include the query parameter and show filtered posts
    await expect(page).toHaveURL(/\/blog\?tag=Svelte/);
    await expect(
      page.getByTestId("posts").locator("article").first(),
    ).toBeVisible();

    // Click "전체보기" to clear the filter
    if (await details.isVisible()) {
      await details.locator("summary").click();
      await expect(details).toHaveAttribute("open", "");
    }
    const allTags = page
      .locator("aside")
      .locator("a:visible")
      .filter({ hasText: "전체보기" })
      .first();
    await expect(allTags).toBeVisible();
    await allTags.click();

    // Expect the URL to go back to /blog without query parameter and restore full page
    await expect(page).toHaveURL(/\/blog$/);
    await expect(page.getByTestId("posts").locator("article")).toHaveCount(10);
  });

  test("should preserve tag filter when navigating pages", async ({ page }) => {
    await page.goto("/blog?tag=Svelte");

    // The pagination widget should be present
    const paginationWidgets = page.getByTestId("pagination");
    await expect(paginationWidgets).toHaveCount(2);

    // Check that the link to page 1 preserves the tag
    const page1Links = page
      .getByTestId("pagination")
      .locator('a:has-text("1")');

    // Ensure the href contains tag=Svelte
    const href = await page1Links.first().getAttribute("href");
    expect(href).toMatch(/tag=Svelte/);
  });

  test("displays empty message for unknown tag", async ({ page }) => {
    await page.goto("/blog?tag=nonexistent-tag");

    const postsSection = page.getByTestId("posts");
    await expect(postsSection).toContainText(
      '"nonexistent-tag"에 관한 글이 없습니다.',
    );
    await expect(postsSection.locator("article")).toHaveCount(0);
  });

  test("filters by clicking a TagBadge inside a PostCard and clears on second click", async ({
    page,
  }) => {
    await page.goto("/blog");

    const postsSection = page.getByTestId("posts");
    const firstCard = postsSection.locator("article").first();
    const tagBadge = firstCard.locator('a[href^="/blog?tag="]').first();
    await expect(tagBadge).toBeVisible();

    const tagName = (await tagBadge.textContent())?.trim() ?? "";
    expect(tagName).toBeTruthy();

    // Clicking the badge filters by that tag
    await tagBadge.click();
    await expect
      .poll(() => new URL(page.url()).searchParams.get("tag"))
      .toBe(tagName);

    // Clicking the now-active badge (which links back to /blog) clears the filter
    const activeBadge = postsSection
      .locator('article a[href="/blog"]')
      .filter({ hasText: tagName })
      .first();
    await expect(activeBadge).toBeVisible();
    await activeBadge.click();

    await expect(page).toHaveURL(/\/blog$/);
    await expect(postsSection.locator("article")).toHaveCount(10);
  });
});
