// @vitest-environment happy-dom
import { render } from "#lib/markdown.js";
import { describe, expect, it } from "vitest";

describe(render, () => {
  it("renders markdown into HTML", async () => {
    const result = await render(`# Lorem Ipsum

Lorem Ipsum is simply dummy text of the printing and typesetting industry.`);
    expect(result.content).toMatchInlineSnapshot(`
			"<h1 id="lorem-ipsum"><a href="#lorem-ipsum">Lorem Ipsum</a></h1>
			<p>Lorem Ipsum is simply dummy text of the printing and typesetting industry.</p>"
		`);
  });

  it("renders footnotes with configured footnoteLabel and footnoteBackLabel", async () => {
    const result = await render(`Hello world[^1]

[^1]: Footnote content`);
    expect(result.content).toContain('id="footnote-label"');
    expect(result.content).toContain("🔗 각주");
    expect(result.content).toContain('aria-label="본문으로 돌아가기"');
  });
});
