<script lang="ts">
  import CodeBlock from "#components/content/CodeBlock.svelte";
  import FootnotePreview from "#components/content/FootnotePreview.svelte";
  import MermaidViewer from "#components/content/MermaidViewer.svelte";
  import { mount, onMount, tick, unmount } from "svelte";

  let {
    // Parsed front matter and content
    frontMatter = $bindable(undefined),
    content = $bindable(""),
    // Whether the content is ready to be displayed
    ready = $bindable(false),
    // Child elements to render if no content is provided
    children,
  } = $props();

  // Binding wrapper used to obtain input slot contents
  let wrapper: HTMLElement | undefined = $state();
  // Scoped container for rendered markdown HTML
  let container: HTMLElement | undefined = $state();
  // Footnote reference anchors discovered inside the rendered markdown
  let footnoteRefs: HTMLAnchorElement[] = $state([]);

  onMount(async () => {
    if (content) {
      ready = true;
      return;
    }
    ({ content } = await import("#lib/markdown.js").then(({ render }) =>
      render(wrapper?.textContent || ""),
    ));

    console.debug("Content is ready to be displayed.");
    ready = true;
  });

  // Hydrate Mermaid diagrams, code blocks, and footnote references scoped to this container
  $effect(() => {
    if (!content || !ready || !container) return;

    const root = container;
    let cancelled = false;
    const mountedComponents: Record<string, any>[] = [];

    tick().then(() => {
      if (cancelled) return;

      // Mount MermaidViewer for mermaid diagrams
      const mermaids = root.querySelectorAll("pre.mermaid");
      mermaids.forEach((pre) => {
        const code = pre.textContent || "";
        const target = document.createElement("div");
        target.style.display = "contents";
        pre.replaceWith(target);
        mountedComponents.push(
          mount(MermaidViewer, {
            target,
            props: { code },
          }),
        );
      });

      // Mount CodeBlock for non-mermaid code blocks
      const pres = root.querySelectorAll("pre:not(.mermaid)");
      pres.forEach((pre) => {
        if (pre.closest(".code-block-wrapper")) {
          return;
        }

        const codeEl = pre.querySelector("code");
        if (!codeEl) return;

        let lang = "";
        const langClass = Array.from(codeEl.classList).find((cls) =>
          cls.startsWith("language-"),
        );
        if (langClass) {
          lang = langClass.replace("language-", "");
        }

        const lines = codeEl.querySelectorAll(".code-line");
        const rawCode =
          lines.length > 0
            ? Array.from(lines)
                .map((l) => (l as HTMLElement).innerText || l.textContent || "")
                .join("\n")
            : (codeEl as HTMLElement).innerText || codeEl.textContent || "";

        const html = pre.outerHTML;
        const target = document.createElement("div");
        target.style.display = "contents";
        pre.replaceWith(target);
        mountedComponents.push(
          mount(CodeBlock, {
            target,
            props: { html, code: rawCode, lang },
          }),
        );
      });

      // Collect footnote references for declarative FootnotePreview
      footnoteRefs = Array.from(
        root.querySelectorAll<HTMLAnchorElement>("a[data-footnote-ref]"),
      );
    });

    return () => {
      cancelled = true;
      footnoteRefs = [];
      mountedComponents.forEach((component) => {
        unmount(component);
      });
    };
  });
</script>

{#if content}
  {#key content}
    <div bind:this={container} class="contents">
      <!-- eslint-disable-next-line svelte/no-at-html-tags -->
      {@html content}
    </div>
  {/key}
  {#if footnoteRefs.length > 0}
    <FootnotePreview refs={footnoteRefs} />
  {/if}
{:else}
  <div bind:this={wrapper} class="hidden">
    {@render children?.()}
  </div>
{/if}
