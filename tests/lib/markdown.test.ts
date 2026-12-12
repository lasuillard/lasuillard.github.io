import { render } from "#lib/markdown.js";
import { describe, expect, it } from "vitest";

describe(render, () => {
  it("renders markdown into HTML with heading slug and autolink anchor", async () => {
    const result = await render(`# Lorem Ipsum

Lorem Ipsum is simply dummy text of the printing and typesetting industry.`);
    expect(result.content).toMatchInlineSnapshot(`
			"<h1 id="lorem-ipsum"><a href="#lorem-ipsum">Lorem Ipsum</a></h1>
			<p>Lorem Ipsum is simply dummy text of the printing and typesetting industry.</p>"
		`);
  });

  it("generates deduplicated heading slugs and preserves Korean slugs via rehypeSlug", async () => {
    const result = await render(`# 시작하기

## 섹션

## 섹션`);
    expect(result.content).toContain('<h1 id="시작하기"><a href="#시작하기">');
    expect(result.content).toContain('<h2 id="섹션"><a href="#섹션">');
    expect(result.content).toContain('<h2 id="섹션-1"><a href="#섹션-1">');
  });

  it("renders footnotes with configured footnoteLabel and footnoteBackLabel", async () => {
    const result = await render(`Hello world[^1]

[^1]: Footnote content`);
    expect(result.content).toContain('id="footnote-label"');
    expect(result.content).toContain("🔗 각주");
    expect(result.content).toContain('aria-label="본문으로 돌아가기"');
  });

  it("wraps GFM tables in an overflow-x-auto container via rehypeTableScroll", async () => {
    const result = await render(`# Comparison

| Name | Value |
| --- | --- |
| A | 1 |`);
    expect(result.content).toContain('<div class="overflow-x-auto"><table>');
    expect(result.content).toContain("</table></div>");
  });

  it("emits pre.mermaid blocks for client-side rendering via rehypeMermaid", async () => {
    const result = await render("```mermaid\ngraph LR\n  A --> B\n```");
    expect(result.content).toContain('<pre class="mermaid">');
    expect(result.content).toContain("graph LR");
  });

  it.each([
    ["svelte", "<script>let count = $state(0);</script><p>{count}</p>"],
    ["tf", 'resource "aws_s3_bucket" "example" {\n  bucket = "demo"\n}'],
    ["powershell", 'Get-ChildItem -Path "./src" | Select-Object Name'],
  ])(
    "syntax-highlights %s code blocks via rehypeHighlight",
    async (lang, code) => {
      const result = await render(`\`\`\`${lang}\n${code}\n\`\`\``);
      expect(result.content).toContain(`language-${lang}`);
      expect(result.content).toContain("hljs");
    },
  );

  it("annotates code lines with line numbers via rehypeHighlightCodeLines", async () => {
    const result = await render("```ts {2}\nconst a = 1;\nconst b = 2;\n```");
    expect(result.content).toContain(
      'class="code-line numbered-code-line" data-line-number="1"',
    );
    expect(result.content).toContain(
      'class="code-line numbered-code-line highlighted-code-line" data-line-number="2"',
    );
  });
});
