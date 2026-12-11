import { expect, test } from "../../../fixtures";
import { expectToHaveScreenshot, stubUtterances } from "../../../helpers";

test.beforeEach(async ({ page }) => {
  await stubUtterances(page);
});

test.describe("visual regression", () => {
  test.beforeEach(async ({ page }) => {
    // Fix clock time to prevent relative date shifts over time
    await page.clock.setFixedTime(new Date("2026-09-16T12:00:00Z"));
  });

  // Captures the top hero region of a post with an associated series banner.
  test("article hero with series banner", async ({ page }) => {
    await page.goto("/blog/1-기술-블로그-시작하기");

    const hero = page.getByTestId("article-hero");
    const series = page.getByTestId("series-widget");
    await expect(hero).toBeVisible();
    await expect(series).toBeVisible();

    await expectToHaveScreenshot(
      page,
      [hero, series],
      "article-hero-series.png",
      {
        padding: 24,
        hide: [page.getByTestId("header-wrapper")],
      },
    );
  });

  // Captures the hero region of a post featuring a changelog banner.
  // The changelog widget is expanded prior to snapshotting to visually verify its open state.
  test("article hero with changelog banner", async ({ page }) => {
    await page.goto("/blog/3-남이-만든-open-api-스키마-테스트하기");

    const hero = page.getByTestId("article-hero");
    await expect(hero).toBeVisible();

    // Expand the changelog widget so its full list is captured
    const changelog = page.getByTestId("changelog-widget");
    await expect(changelog).toBeVisible();
    await page.getByTestId("changelog-header").click();
    const changelogList = page.getByTestId("changelog-list");
    await expect(changelogList).toBeVisible();

    await expectToHaveScreenshot(
      page,
      [hero, changelogList],
      "article-hero-changelog.png",
      {
        padding: 24,
        hide: [page.getByTestId("header-wrapper")],
      },
    );
  });

  // Captures an in-depth article section combining images, bulleted lists, subheadings,
  // and syntax-highlighted code blocks.
  test("article content and typography", async ({ page }) => {
    await page.goto("/blog/3-남이-만든-open-api-스키마-테스트하기");

    const heading = page.getByRole("heading", { name: /OpenAPI란\?/ });
    const image = page.locator('article img[alt="Swagger"]');
    const subheading = page.getByRole("heading", { name: /OpenAPI Generator/ });
    const codeBlock = page
      .locator("pre")
      .filter({ hasText: "AuthenticationApi" })
      .first();

    await expect(heading).toBeVisible();
    await expect(image).toBeVisible();
    await expect(subheading).toBeVisible();
    await expect(codeBlock).toBeVisible();

    await expectToHaveScreenshot(
      page,
      [heading, image, subheading, codeBlock],
      "article-prose-viewport.png",
      {
        padding: 24,
        hide: [page.getByTestId("header-wrapper")],
      },
    );
  });

  // Captures the hover state of the floating Table of Contents.
  // Uses padding clipping to ensure its drop shadow and rounded corners are not clipped.
  test("floating table of contents", async ({ page }) => {
    await page.goto("/blog/1-기술-블로그-시작하기");

    const series = page.getByTestId("series-widget");
    await expect(series).toBeVisible();
    const toc = page.getByTestId("toc");
    await expect(toc).toBeVisible();
    await toc.hover();
    await expect(
      toc.getByRole("navigation", { name: "목차 링크" }),
    ).toBeVisible();

    // Wait for hover expansion transition (duration-300) to settle before screenshot
    await page.waitForTimeout(350);
    await expectToHaveScreenshot(page, toc, "toc-hover.png", {
      padding: 24,
      hide: [series],
      minViewportHeight: 1_080,
      screenshotOptions: {
        animations: "disabled",
      },
    });
  });

  // Captures the post footer section containing the footnotes and the stubbed comments widget.
  test("post footer with footnotes and comment", async ({ page }) => {
    await page.goto("/blog/1-기술-블로그-시작하기");

    const footnotes = page.locator("section.footnotes");
    // Disable smooth scroll to ensure instant navigation
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
    });

    // Scroll footnotes into view so the comments section is positioned cleanly
    await footnotes.evaluate((el) => {
      el.scrollIntoView({ block: "start", behavior: "instant" });
    });

    // Wait for stubbed utterances iframe to render
    const utterancesFrame = page.frameLocator("iframe.utterances-frame");
    await expect(utterancesFrame.locator("main.timeline")).toBeVisible();

    const comment = page.getByTestId("utterances");
    await expect(comment).toBeVisible();

    // Wait for all images to finish loading to avoid layout shifts
    await page.evaluate(async () => {
      const images = Array.from(document.querySelectorAll("img"));
      await Promise.all(
        images.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.addEventListener("load", resolve);
            img.addEventListener("error", resolve);
          });
        }),
      );
    });

    try {
      await expectToHaveScreenshot(
        page,
        [footnotes, comment],
        "article-footer-viewport.png",
        {
          padding: 24,
          hide: [page.getByTestId("header-wrapper"), page.getByTestId("toc")],
        },
      );
    } finally {
      await page.evaluate(() => {
        document.documentElement.style.scrollBehavior = "";
      });
    }
  });
});

test("has a title and meta tags for SEO", async ({ page }) => {
  await page.goto("/blog/1-기술-블로그-시작하기");
  await expect(page).toHaveTitle(/.+ • lasuillard's Blog/);
  expect(
    await page.locator('meta[name="description"]').getAttribute("content"),
  ).toBeTruthy();
});

test.describe("footnote preview", () => {
  test("shows footnote peek on hover and focus, stays open over tooltip, and hides on mouseleave or scroll", async ({
    page,
  }) => {
    await page.goto("/blog/1-기술-블로그-시작하기");
    await expect(page.getByTestId("toc")).toBeVisible();

    const footnoteRef = page.locator("article a[data-footnote-ref]").first();
    await expect(footnoteRef).toBeVisible();
    await footnoteRef.evaluate((el) =>
      el.scrollIntoView({
        block: "center",
        inline: "center",
        behavior: "instant",
      }),
    );

    const tooltip = page.getByRole("tooltip");

    // Hovering footnote reference opens tooltip without the back-reference arrow
    await footnoteRef.hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText(
      "미디엄 수익 창출을 위한 파트너 프로그램 등록 불가능(?)",
    );
    await expect(tooltip).not.toContainText("↩");

    // Moving cursor onto the tooltip keeps it open past the 150ms hide grace delay
    await tooltip.hover();
    await page.waitForTimeout(250);
    await expect(tooltip).toBeVisible();

    // Moving mouse away hides the tooltip after the grace delay
    await page.mouse.move(10, 10);
    await expect(tooltip).toBeHidden();

    // Scrolling while tooltip is visible dismisses it
    await footnoteRef.hover();
    await expect(tooltip).toBeVisible();
    await page.evaluate(() =>
      window.scrollBy({ top: 200, behavior: "instant" }),
    );
    await expect(tooltip).toBeHidden();

    // Keyboard focus on the footnote reference shows the tooltip
    await footnoteRef.evaluate((el) =>
      el.scrollIntoView({
        block: "center",
        inline: "center",
        behavior: "instant",
      }),
    );
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    await footnoteRef.focus();
    await expect(tooltip).toBeVisible();
    await footnoteRef.blur();
    await expect(tooltip).toBeHidden();
  });
});

test.describe("code block", () => {
  test("reveals language badge and copies raw code without line numbers", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/blog/3-남이-만든-open-api-스키마-테스트하기");

    // Target the concise Axios client example code block
    const wrapper = page
      .locator(".code-block-wrapper")
      .filter({ hasText: "Create Axios instance" })
      .first();
    await expect(wrapper).toBeVisible();
    await wrapper.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );

    // Hover reveals language badge and copy button
    await wrapper.hover();
    const badge = wrapper.locator(".code-badge");
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText("TS");

    const copyButton = wrapper.getByRole("button", { name: "코드 복사" });
    await expect(copyButton).toBeVisible();
    await expect(copyButton).toHaveAttribute("data-copied", "false");

    // Clicking copy writes raw code (without line numbers) and sets data-copied="true"
    await copyButton.click();
    await expect(copyButton).toHaveAttribute("data-copied", "true");

    const clipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(clipboardText).toContain("// Create Axios instance");
    expect(clipboardText).toContain(
      'client.collection.searchCovers("strawberry")',
    );
    expect(
      clipboardText.trimStart().startsWith("// Create Axios instance"),
    ).toBe(true);
    expect(clipboardText).not.toMatch(/^\d+\s+\/\/ Create Axios instance/m);
  });
});

test.describe("mermaid viewer and modal", () => {
  test("renders SVG, supports zoom/pan/reset, fullscreen modal, and theme re-render", async ({
    page,
  }) => {
    await page.goto("/blog/2-개발을-위한-데이터베이스");

    const viewer = page.getByTestId("mermaid-viewer").first();
    await expect(viewer).toBeVisible();
    await viewer.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );

    const inlineSvg = viewer.locator(
      '> [data-testid="mermaid-canvas"] [data-testid="mermaid-content"] svg',
    );
    await expect(inlineSvg).toBeVisible();

    const initialBox = await inlineSvg.boundingBox();
    expect(initialBox).not.toBeNull();

    // Hover viewer and test zoom in, pan, and reset controls
    await viewer.hover();
    await viewer.getByRole("button", { name: "확대" }).click();
    await expect
      .poll(async () => (await inlineSvg.boundingBox())?.width ?? 0)
      .toBeGreaterThan(initialBox!.width * 1.1);
    const zoomedBox = await inlineSvg.boundingBox();

    await viewer.getByRole("button", { name: "왼쪽으로 이동" }).click();
    await expect
      .poll(async () => (await inlineSvg.boundingBox())?.x ?? 0)
      .toBeGreaterThan(zoomedBox!.x + 20);

    await viewer.getByRole("button", { name: "초기화" }).click();
    await expect
      .poll(async () =>
        Math.abs(
          ((await inlineSvg.boundingBox())?.width ?? 0) - initialBox!.width,
        ),
      )
      .toBeLessThan(2);

    // Open fullscreen modal via "크게 보기" and close via Escape
    await viewer.hover();
    await viewer.getByRole("button", { name: "크게 보기" }).click();
    const modal = viewer.getByTestId("mermaid-modal");
    await expect(modal).toBeVisible();
    await expect(
      modal.getByTestId("mermaid-content").locator("svg"),
    ).toBeVisible();
    await expect(inlineSvg).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(modal).toBeHidden();
    await expect(inlineSvg).toBeVisible();

    // Re-open modal and close via the close button
    await viewer.hover();
    await viewer.getByRole("button", { name: "크게 보기" }).click();
    await expect(modal).toBeVisible();
    await modal.getByRole("button", { name: "닫기", exact: true }).click();
    await expect(modal).toBeHidden();
    await expect(inlineSvg).toBeVisible();

    // Toggling theme re-renders the diagram with a fresh Mermaid SVG id
    const initialSvgId = await inlineSvg.getAttribute("id");
    expect(initialSvgId).toBeTruthy();

    await page.getByLabel("테마 전환").click();
    await expect(inlineSvg).toBeVisible();
    await expect(inlineSvg).not.toHaveAttribute("id", initialSvgId!);
  });
});

test.describe("series widget", () => {
  test("does not render series widget for post without a series", async ({
    page,
  }) => {
    await page.goto("/blog/8-git-hub-actions로-메트릭-수집하기");
    const widget = page.getByTestId("series-widget");
    await expect(widget).not.toBeVisible();
  });

  test("renders series widget for post with a series", async ({ page }) => {
    await page.goto("/blog/11-다시-git-hub-pages로-블로그-배포하기");
    const widget = page.getByTestId("series-widget");
    await expect(widget).toBeVisible();
    await expect(widget.locator("h3")).toContainText("기술 블로그 운영하기");

    // Series list should contain multiple posts sorted by date descending
    const listItems = widget.getByTestId("series-item");
    const count = await listItems.count();
    expect(count).toBeGreaterThanOrEqual(3);

    const dates = (
      await widget.getByTestId("series-item-date").allTextContents()
    ).map((d) => d.trim());
    expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)));

    // Current post renders badge with no link
    const currentItem = listItems.filter({
      hasText: "다시 GitHub Pages로 블로그 배포하기",
    });
    await expect(currentItem).toContainText("현재");
    await expect(currentItem.locator("a")).toHaveCount(0);

    // Other posts in the series remain navigable links
    const post6Item = listItems.filter({
      hasText: "Django로 블로그 다시 만들기",
    });
    await expect(post6Item.locator("a")).toBeVisible();

    const post1Item = listItems.filter({ hasText: "기술 블로그 시작하기" });
    await expect(post1Item.locator("a")).toBeVisible();
  });

  test("starts open and toggles collapse and re-open on header click", async ({
    page,
  }) => {
    await page.goto("/blog/11-다시-git-hub-pages로-블로그-배포하기");
    const widget = page.getByTestId("series-widget");
    const header = page.getByTestId("series-header");
    const list = page.getByTestId("series-list");

    await expect(widget).toHaveAttribute("open", "");
    await expect(list).toBeVisible();

    await header.click();
    await expect(widget).not.toHaveAttribute("open", "");
    await expect(list).toBeHidden();

    await header.click();
    await expect(widget).toHaveAttribute("open", "");
    await expect(list).toBeVisible();
  });

  test("navigates via series widget and updates active state on post 6", async ({
    page,
  }) => {
    await page.goto("/blog/11-다시-git-hub-pages로-블로그-배포하기");
    const widget = page.getByTestId("series-widget");
    const post6Link = widget
      .getByTestId("series-item")
      .locator("a", { hasText: "Django로 블로그 다시 만들기" });

    // Click the link to navigate to Post 6
    await post6Link.click();
    await page.waitForURL("**/blog/6-*");

    // Wait for the old page/widget to detach/disappear completely
    await expect(page.getByTestId("series-widget")).toHaveCount(1);

    // On Post 6, the series widget should reflect the updated active post
    const newWidget = page.getByTestId("series-widget");
    await expect(newWidget).toBeVisible();

    const listItems = newWidget.getByTestId("series-item");
    expect(await listItems.count()).toBeGreaterThanOrEqual(3);

    const post11Item = listItems.filter({
      hasText: "다시 GitHub Pages로 블로그 배포하기",
    });
    await expect(post11Item.locator("a")).toBeVisible();

    const post6Item = listItems.filter({
      hasText: "Django로 블로그 다시 만들기",
    });
    await expect(post6Item).toContainText("현재");
    await expect(post6Item.locator("a")).toHaveCount(0);

    const post1Item = listItems.filter({ hasText: "기술 블로그 시작하기" });
    await expect(post1Item.locator("a")).toBeVisible();
  });
});

test.describe("changelog widget", () => {
  test("does not render changelog widget for post without changelog", async ({
    page,
  }) => {
    await page.goto("/blog/1-기술-블로그-시작하기");
    const widget = page.getByTestId("changelog-widget");
    await expect(widget).not.toBeVisible();
  });

  test("starts closed, opens on click to reveal entries, and closes on second click", async ({
    page,
  }) => {
    await page.goto("/blog/3-남이-만든-open-api-스키마-테스트하기");
    const widget = page.getByTestId("changelog-widget");
    const header = page.getByTestId("changelog-header");
    const list = page.getByTestId("changelog-list");

    await expect(widget).toBeVisible();
    await expect(widget.locator("h3")).toContainText("변경 이력");

    // Starts closed
    await expect(widget).not.toHaveAttribute("open", "");
    await expect(list).toBeHidden();

    // First click opens and reveals changelog items
    await header.click();
    await expect(widget).toHaveAttribute("open", "");
    await expect(list).toBeVisible();

    const listItems = list.getByTestId("changelog-item");
    expect(await listItems.count()).toBeGreaterThanOrEqual(1);

    const firstDate = list.getByTestId("changelog-item-date").first();
    await expect(firstDate).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
    const firstMessage = list.getByTestId("changelog-message").first();
    await expect(firstMessage).not.toBeEmpty();

    // Second click closes it again
    await header.click();
    await expect(widget).not.toHaveAttribute("open", "");
    await expect(list).toBeHidden();
  });
});

test.describe("table of contents and section tracking", () => {
  test("expands via click or hover, navigates to clicked heading, and collapses on Escape", async ({
    page,
  }) => {
    await page.goto("/blog/11-다시-git-hub-pages로-블로그-배포하기");

    const toc = page.getByTestId("toc");
    await expect(toc).toBeVisible();

    const openButton = toc.getByRole("button", { name: "목차 열기" });
    const nav = toc.getByRole("navigation", { name: "목차 링크" });

    // Starts collapsed
    await expect(openButton).toBeVisible();
    await expect(openButton).toHaveAttribute("aria-expanded", "false");
    await expect(nav).toBeHidden();

    // Activating the collapsed toggle button expands <nav>; Escape collapses it
    await openButton.focus();
    await page.keyboard.press("Enter");
    await expect(nav).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(nav).toBeHidden();
    await expect(openButton).toBeVisible();

    // Hovering expands <nav>; clicking a heading scrolls and updates hash + aria-current
    await toc.hover();
    await expect(nav).toBeVisible();

    const targetLink = nav.locator('a[href^="#"]').nth(1);
    const targetHref = await targetLink.getAttribute("href");
    expect(targetHref).toBeTruthy();

    await targetLink.click();

    const encodedId = encodeURIComponent(
      decodeURIComponent(targetHref!.slice(1)),
    );
    await expect(page).toHaveURL(new RegExp(`#${encodedId}$`));
    await expect(targetLink).toHaveAttribute("aria-current", "location");
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);

    // Escape collapses the expanded ToC
    await page.keyboard.press("Escape");
    await expect(nav).toBeHidden();
    await expect(openButton).toBeVisible();
  });

  test("tracks current section in URL and highlights in ToC on scroll", async ({
    page,
  }) => {
    await page.goto("/blog/11-다시-git-hub-pages로-블로그-배포하기");

    // Wait for content and TOC to be ready and visible
    const toc = page.getByTestId("toc").and(page.locator(":visible")).first();
    await expect(toc).toBeVisible();

    // Initially, the hash in URL should be empty
    expect(page.url()).not.toContain("#");

    // Hover to expand the floating ToC so links become visible
    await toc.hover();

    // Dynamically find the first heading link in ToC
    const headingLink = toc.locator('a[href^="#"]').first();
    const href = await headingLink.getAttribute("href");
    expect(href).toBeTruthy();
    const id = href!.slice(1);

    const targetHeading = page.locator(`[id="${id}"]`);
    await expect(targetHeading).toBeVisible();

    // Scroll heading to the top of the viewport
    await targetHeading.evaluate((el) => el.scrollIntoView({ block: "start" }));

    // Wait for URL hash tracking to trigger and match
    const encodedId = encodeURIComponent(decodeURIComponent(id));
    await expect(page).toHaveURL(new RegExp(".*#" + encodedId));

    await expect(headingLink).toHaveAttribute("aria-current", "location");
  });

  test("automatically scrolls to section and highlights in ToC on visit", async ({
    page,
  }) => {
    // First visit without hash to dynamically fetch the first heading's hash
    await page.goto("/blog/11-다시-git-hub-pages로-블로그-배포하기");

    const toc = page.getByTestId("toc").and(page.locator(":visible")).first();
    await expect(toc).toBeVisible();

    // Hover to expand the floating ToC so links become visible
    await toc.hover();

    const headingLink = toc.locator('a[href^="#"]').first();
    const targetHash = await headingLink.getAttribute("href");
    expect(targetHash).toBeTruthy();

    // Now visit the page directly with the anchor hash
    await page.goto(
      `/blog/11-다시-git-hub-pages로-블로그-배포하기${targetHash}`,
    );

    // Hover to expand the floating ToC so links become visible
    const toc2 = page.getByTestId("toc").and(page.locator(":visible")).first();
    await expect(toc2).toBeVisible();
    await toc2.hover();

    // Locate the heading link in ToC
    const activeHeadingLink = page
      .getByTestId("toc")
      .and(page.locator(":visible"))
      .locator(`a[href="${targetHash}"]`)
      .first();
    await expect(activeHeadingLink).toBeVisible();
    await expect(activeHeadingLink).toHaveAttribute("aria-current", "location");

    // Assert we scrolled past the top (window.scrollY > 0)
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
  });
});
