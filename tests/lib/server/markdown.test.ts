import { parse } from "#lib/server/markdown.js";
import { describe, expect, it } from "vitest";

describe(parse, () => {
  it("parses given markdown text with front matter", async () => {
    const result = await parse(
      `---
message: "Hello, World!"
preview: ./preview.png
---

# Lorem Ipsum

Lorem Ipsum is simply dummy text of the printing and typesetting industry.`,
      { filepath: "/posts/my-post/index.md" },
    );
    expect(result.frontMatter).toEqual({
      message: "Hello, World!",
      preview: "/posts/my-post/preview.png",
    });
    expect(result.content).toMatchInlineSnapshot(`
			"# Lorem Ipsum

			Lorem Ipsum is simply dummy text of the printing and typesetting industry.
			"
		`);
  });

  it("strips __PROJECT_ROOT__ and leading /static prefix when resolving relative asset URLs", async () => {
    const result = await parse(
      `---
preview: ./thumb.png
---

![Shot](./shot.png)
<img src="./diagram.png" alt="Diagram" />`,
      { filepath: `${__PROJECT_ROOT__}/static/posts/42/index.md` },
    );

    expect(result.frontMatter.preview).toBe("/posts/42/thumb.png");
    expect(result.content).toContain("![Shot](/posts/42/shot.png)");
    expect(result.content).toContain('<img src="/posts/42/diagram.png"');
  });

  it("should work with no problem if there is no front matter", async () => {
    const result = await parse(
      `# Lorem Ipsum

Lorem Ipsum is simply dummy text of the printing and typesetting industry.`,
      { filepath: "" },
    );
    expect(result.frontMatter).toEqual({});
    expect(result.content).toMatchInlineSnapshot(`
			"# Lorem Ipsum

			Lorem Ipsum is simply dummy text of the printing and typesetting industry.
			"
		`);
  });

  it("rewrite relative paths in markdown images", async () => {
    const result = await parse("![Preview](./preview.png)", {
      filepath: "/posts/my-post/index.md",
    });

    expect(result.frontMatter).toEqual({});
    expect(result.content).toMatchInlineSnapshot(`
			"![Preview](/posts/my-post/preview.png)
			"
		`);
  });

  it("rewrite /static paths in HTML img elements", async () => {
    const result = await parse(
      '<img src="./diagram.png" alt="Diagram" width="50%" />',
      { filepath: "/posts/my-post/index.md" },
    );

    expect(result.frontMatter).toEqual({});
    expect(result.content).toMatchInlineSnapshot(
      `
			"<img src="/posts/my-post/diagram.png" alt="Diagram" width="50%" />
			"
		`,
    );
  });

  it("handles multiple frontmatter blocks", async () => {
    const result = await parse(
      `---
message: "First"
---
---
message: "Second"
---

# Content`,
      { filepath: "/posts/test/index.md" },
    );

    expect(result.frontMatter).toEqual({ message: "First" });
    expect(result.content).toContain("# Content");
  });

  it("handles HTML img without src attribute", async () => {
    const result = await parse('<img alt="No source" />', {
      filepath: "/posts/test/index.md",
    });

    expect(result.content).toContain('<img alt="No source" />');
  });

  it("handles remote URLs in frontmatter and content", async () => {
    const result = await parse(
      `---
preview: https://example.com/preview.png
---

![Remote](https://example.com/image.png)`,
      { filepath: "/posts/test/index.md" },
    );

    expect(result.frontMatter.preview).toBe("https://example.com/preview.png");
    expect(result.content).toContain("https://example.com/image.png");
  });
});
