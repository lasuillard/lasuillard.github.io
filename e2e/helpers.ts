import { expect, type Locator, type Page } from "@playwright/test";

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Calculates an enclosing bounding box that encompasses one or more locators.
 *
 * Each element is scrolled into view, aligned to the viewport if negative offset occurs,
 * and its coordinates are aggregated to form a minimal bounding box covering all elements.
 * @param locators - Single locator or array of locators to enclose.
 * @returns The bounding box spanning all provided locators.
 * @throws {Error} if locators array is empty or any locator bounding box is unavailable.
 */
export async function getUnionBoundingBox(
  locators: Locator | Locator[],
): Promise<BoundingBox> {
  const locList = Array.isArray(locators) ? locators : [locators];
  if (locList.length === 0) {
    throw new Error("getUnionBoundingBox requires at least one Locator.");
  }

  // Gather document-space coordinates for all locators to find the topmost element
  const docPositions = await Promise.all(
    locList.map(async (loc) => {
      return await loc.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return {
          docY: rect.top + window.scrollY,
          docX: rect.left + window.scrollX,
        };
      });
    }),
  );

  // Align page scroll so the topmost element starts at the top of the viewport
  const minDocY = Math.min(...docPositions.map((p) => p.docY));
  const topmostIndex = docPositions.findIndex((p) => p.docY === minDocY);
  await locList[topmostIndex].evaluate((el) => {
    el.scrollIntoView({ block: "start", behavior: "instant" });
  });

  // Read viewport bounding boxes for all locators at the identical, synchronized scroll position
  const boxes: BoundingBox[] = [];
  for (const loc of locList) {
    const box = await loc.boundingBox();
    if (!box) {
      throw new Error("Unable to determine bounding box for locator.");
    }
    boxes.push(box);
  }

  // Aggregate coordinates to find the smallest bounding rectangle containing all boxes
  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.width));
  const maxY = Math.max(...boxes.map((b) => b.y + b.height));

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

/**
 * Calculates the expanded clip rectangle around a bounding box, applying surrounding padding
 * while keeping boundaries clamped to the current viewport dimensions.
 * @param box - The base bounding box coordinates.
 * @param viewport - The current viewport dimensions, if available.
 * @param padding - Padding in pixels around the element.
 * @returns The clipped rectangle dimensions clamped to the viewport.
 */
export function calculateClipRegion(
  box: BoundingBox,
  viewport: { width: number; height: number } | null,
  padding = 0,
): BoundingBox {
  // Clamp origin to non-negative coordinates
  const x = Math.floor(Math.max(0, box.x - padding));
  const y = Math.floor(Math.max(0, box.y - padding));

  // Expand width and height with padding, clamping to viewport boundaries if available
  const width = Math.ceil(
    viewport
      ? Math.min(viewport.width - x, box.width + (box.x - x) + padding)
      : box.width + padding * 2,
  );
  const height = Math.ceil(
    viewport
      ? Math.min(viewport.height - y, box.height + (box.y - y) + padding)
      : box.height + padding * 2,
  );

  return { x, y, width, height };
}

/**
 * Temporarily hides a list of locators (setting `visibility: hidden`) for the duration
 * of an asynchronous action, guaranteeing that visibility is restored afterwards.
 * @param locators - Elements to temporarily hide.
 * @param action - Asynchronous callback to execute while elements are hidden.
 * @returns The result of the action callback.
 */
export async function withHiddenElements<T>(
  locators: Locator[] | undefined,
  action: () => Promise<T>,
): Promise<T> {
  if (!locators || locators.length === 0) {
    return await action();
  }

  for (const loc of locators) {
    await loc
      .evaluate((el) => {
        el.style.visibility = "hidden";
      })
      .catch(() => {});
  }

  try {
    return await action();
  } finally {
    for (const loc of locators) {
      await loc
        .evaluate((el) => {
          el.style.visibility = "";
        })
        .catch(() => {});
    }
  }
}

/**
 * Temporarily expands the page viewport height if the required height exceeds current viewport size,
 * ensuring the original viewport dimensions are restored afterwards.
 * @param page - Playwright Page instance.
 * @param requiredHeight - Minimum viewport height needed for snapshot.
 * @param action - Asynchronous callback to execute with the expanded viewport.
 * @returns The result of the action callback.
 */
export async function withExpandedViewport<T>(
  page: Page,
  requiredHeight: number,
  action: () => Promise<T>,
): Promise<T> {
  const origViewport = page.viewportSize();

  if (origViewport && requiredHeight > origViewport.height) {
    await page.setViewportSize({
      width: origViewport.width,
      height: requiredHeight,
    });

    // Wait for any CSS transitions (like max-h with vh units) triggered by resize to settle
    await page.waitForTimeout(500);

    try {
      return await action();
    } finally {
      await page.setViewportSize(origViewport);
    }
  }

  return await action();
}

/**
 * Helper to capture a screenshot of one or more locators with optional surrounding padding and hidden elements.
 *
 * Locator screenshots in Playwright crop tightly to element bounding boxes. This helper
 * expands the capture region with padding (e.g. for drop shadows and rounded corners), supports
 * multi-element bounding boxes, and temporarily hides interfering elements or expands viewport
 * height when needed.
 * @param page - The Playwright Page instance.
 * @param locator - The element locator or array of locators to capture.
 * @param name - Snapshot filename.
 * @param options - Optional configuration including padding, hidden elements, and Playwright screenshot options.
 * @param options.padding - Optional padding around the captured region.
 * @param options.hide - Array of locators to temporarily hide during the screenshot.
 * @param options.minViewportHeight - Minimum viewport height to ensure before taking the screenshot.
 * @param options.screenshotOptions - Options forwarded to Playwright's toHaveScreenshot.
 */
export async function expectToHaveScreenshot(
  page: Page,
  locator: Locator | Locator[],
  name: string,
  options?: {
    padding?: number;
    hide?: Locator[];
    minViewportHeight?: number;
    screenshotOptions?: {
      [key: string]: any; // Allow additional Playwright screenshot options
    };
  },
): Promise<void> {
  const {
    padding = 0,
    hide,
    minViewportHeight = 0,
    screenshotOptions = {},
  } = options ?? {};

  await withHiddenElements(hide, async () => {
    // Calculate the initial bounding box encompassing all target locators
    const box = await getUnionBoundingBox(locator);

    // Determine required viewport height to avoid vertical truncation from padding
    // If minViewportHeight is provided, ensure we at least expand to that height
    const origViewport = page.viewportSize();
    let requiredHeight = origViewport
      ? Math.ceil(box.y + box.height + padding + 10)
      : 0;
    requiredHeight = Math.max(requiredHeight, minViewportHeight);

    // Temporarily expand the viewport height if the target bounding box extends beyond it
    await withExpandedViewport(page, requiredHeight, async () => {
      // Recalculate bounding box in case viewport expansion shifted layout
      const updatedBox = await getUnionBoundingBox(locator);
      const clip = calculateClipRegion(
        updatedBox,
        page.viewportSize(),
        padding,
      );

      // Perform visual regression screenshot assertion with clipped boundaries
      await expect(page).toHaveScreenshot(name, {
        clip,
        ...screenshotOptions,
      });
    });
  });
}

/**
 * Builds deterministic HTML markup for the stubbed Utterances comments iframe.
 * @param theme Utterances theme name (`"github-light"` or `"github-dark"`).
 * @returns Self-contained HTML document containing `<main class="timeline">`.
 */
function buildUtterancesFrameHtml(
  theme: "github-light" | "github-dark",
): string {
  const isDark = theme === "github-dark";
  const palette = isDark
    ? {
        bg: "transparent",
        cardBg: "#0d1117",
        headerBg: "#161b22",
        inputBg: "#0d1117",
        border: "#30363d",
        text: "#c9d1d9",
        muted: "#8b949e",
        buttonBg: "#238636",
        buttonBorder: "#2ea043",
      }
    : {
        bg: "transparent",
        cardBg: "#ffffff",
        headerBg: "#f6f8fa",
        inputBg: "#f6f8fa",
        border: "#d0d7de",
        text: "#24292f",
        muted: "#57606a",
        buttonBg: "#2da44e",
        buttonBorder: "#2c974b",
      };

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      *, *::before, *::after { box-sizing: border-box; }
      html, body {
        margin: 0;
        padding: 0;
        background: ${palette.bg};
        color: ${palette.text};
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
        font-size: 14px;
        line-height: 1.5;
      }
      main.timeline {
        padding: 4px 0 8px;
      }
      .timeline-header {
        margin: 0 0 12px;
        font-size: 14px;
        color: ${palette.muted};
      }
      .timeline-header strong {
        color: ${palette.text};
        font-weight: 600;
      }
      .comment-box {
        background: ${palette.cardBg};
        border: 1px solid ${palette.border};
        border-radius: 6px;
        overflow: hidden;
      }
      .tabnav {
        display: flex;
        align-items: flex-end;
        gap: 4px;
        padding: 8px 8px 0;
        background: ${palette.headerBg};
        border-bottom: 1px solid ${palette.border};
      }
      .tab {
        padding: 8px 16px;
        font-size: 14px;
        color: ${palette.muted};
        border: 1px solid transparent;
        border-bottom: 0;
        border-radius: 6px 6px 0 0;
      }
      .tab.active {
        background: ${palette.cardBg};
        color: ${palette.text};
        border-color: ${palette.border};
        margin-bottom: -1px;
        padding-bottom: 9px;
      }
      .comment-body {
        padding: 8px;
      }
      .comment-placeholder {
        min-height: 92px;
        padding: 10px 12px;
        background: ${palette.inputBg};
        border: 1px solid ${palette.border};
        border-radius: 6px;
        color: ${palette.muted};
      }
      .comment-footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 0 8px 8px;
      }
      .markdown-hint {
        font-size: 12px;
        color: ${palette.muted};
      }
      .signin-btn {
        display: inline-flex;
        align-items: center;
        padding: 6px 16px;
        font-size: 14px;
        font-weight: 500;
        color: #ffffff;
        background: ${palette.buttonBg};
        border: 1px solid ${palette.buttonBorder};
        border-radius: 6px;
      }
    </style>
  </head>
  <body>
    <main class="timeline" data-theme="${theme}">
      <h1 class="timeline-header">
        <strong>0 Comments</strong> - <em>powered by utteranc.es</em>
      </h1>
      <div class="comment-box">
        <div class="tabnav">
          <span class="tab active">Write</span>
          <span class="tab">Preview</span>
        </div>
        <div class="comment-body">
          <div class="comment-placeholder">Sign in to comment</div>
        </div>
        <div class="comment-footer">
          <span class="markdown-hint">Styling with Markdown is supported</span>
          <span class="signin-btn">Sign in with GitHub</span>
        </div>
      </div>
    </main>
    <script>
      const notifyHeight = () => {
        const height = Math.ceil(document.body.offsetHeight);
        if (height > 0) {
          window.parent.postMessage({ type: "resize", height }, "*");
        }
      };
      notifyHeight();
      window.addEventListener("load", notifyHeight);
      window.addEventListener("resize", notifyHeight);
    </script>
  </body>
</html>`;
}

const UTTERANCES_CLIENT_STUB_JS = `(() => {
  const script =
    document.currentScript ||
    document.querySelector('script[src*="utteranc.es/client.js"]');
  if (!script || !script.parentElement) return;

  const theme = script.getAttribute("theme") || "github-light";
  const container = document.createElement("div");
  container.className = "utterances";
  container.style.position = "relative";
  container.style.boxSizing = "border-box";
  container.style.width = "100%";
  container.style.maxWidth = "760px";
  container.style.height = "230px";
  container.style.marginLeft = "auto";
  container.style.marginRight = "auto";

  const iframe = document.createElement("iframe");
  iframe.className = "utterances-frame";
  iframe.title = "Comments";
  iframe.scrolling = "no";
  iframe.src =
    "https://utteranc.es/utterances.html?theme=" + encodeURIComponent(theme);
  iframe.style.position = "absolute";
  iframe.style.left = "0";
  iframe.style.right = "0";
  iframe.style.width = "1px";
  iframe.style.minWidth = "100%";
  iframe.style.maxWidth = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "0";

  const onMessage = (event) => {
    if (!container.isConnected) {
      window.removeEventListener("message", onMessage);
      return;
    }
    if (
      event.origin === "https://utteranc.es" &&
      event.source === iframe.contentWindow &&
      event.data &&
      event.data.type === "resize" &&
      typeof event.data.height === "number"
    ) {
      container.style.height = event.data.height + "px";
    }
  };
  window.addEventListener("message", onMessage);

  container.appendChild(iframe);
  script.replaceWith(container);
})();`;

/**
 * Intercepts all requests to `utteranc.es` and serves a deterministic local stub
 * (`client.js` + themed `utterances.html` iframe) so blog post tests run offline
 * without external network flakiness.
 * @param page - Playwright Page instance.
 */
export async function stubUtterances(page: Page): Promise<void> {
  await page.route("**/utteranc.es/**", async (route) => {
    const url = new URL(route.request().url());

    if (url.pathname.endsWith("/client.js")) {
      await route.fulfill({
        status: 200,
        contentType: "application/javascript; charset=utf-8",
        headers: { "access-control-allow-origin": "*" },
        body: UTTERANCES_CLIENT_STUB_JS,
      });
      return;
    }

    if (url.pathname.endsWith("/utterances.html")) {
      const theme =
        url.searchParams.get("theme") === "github-dark"
          ? "github-dark"
          : "github-light";
      await route.fulfill({
        status: 200,
        contentType: "text/html; charset=utf-8",
        headers: { "access-control-allow-origin": "*" },
        body: buildUtterancesFrameHtml(theme),
      });
      return;
    }

    await route.abort();
  });
}

interface CachedRouteResponse {
  status: number;
  contentType?: string;
  body: Buffer;
}

const fontAssetCache = new Map<string, CachedRouteResponse>();

/**
 * Caches external webfont assets from `hangeul.pstatic.net` in memory per Playwright
 * worker so isolated browser contexts reuse the real font without repeating
 * multi-megabyte CDN downloads or hitting transient timeouts.
 * @param page - Playwright Page instance.
 */
export async function cacheExternalFonts(page: Page): Promise<void> {
  await page.route("**/hangeul.pstatic.net/**", async (route) => {
    const url = route.request().url();
    const cached = fontAssetCache.get(url);
    if (cached) {
      await route.fulfill({
        status: cached.status,
        contentType: cached.contentType,
        headers: { "access-control-allow-origin": "*" },
        body: cached.body,
      });
      return;
    }

    try {
      const response = await route.fetch({ timeout: 10_000 });
      const body = await response.body();
      const contentType = response.headers()["content-type"];
      if (response.ok()) {
        fontAssetCache.set(url, {
          status: response.status(),
          contentType,
          body,
        });
      }
      await route.fulfill({
        status: response.status(),
        contentType,
        headers: { "access-control-allow-origin": "*" },
        body,
      });
    } catch {
      await route.abort();
    }
  });
}
