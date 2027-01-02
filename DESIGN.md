# Design guide

Read this before changing how the site looks. Values such as colors and radii live in the theme and the components, not here. See [CONTRIBUTING.md](./CONTRIBUTING.md#key-directory-structure-and-architecture) for where code belongs.

## Character

This is a personal tech blog, written in Korean and read mostly as long articles with code. Keep the page plain and let the text, the preview images, and the code carry it. Check every change in a narrow and a wide window, in both the light and the dark theme.

## Who decides what

| Part                                                    | Decided by                                                                       |
| ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Colors, and the corners of controls and labels          | The daisyUI themes `corporate` (light) and `black` (dark)                        |
| Spacing and type inside an article                      | Tailwind Typography, with the changes in [app.css](./src/app.css)                |
| Fonts, article links, images, and callouts              | [app.css](./src/app.css)                                                         |
| Layout, cards, tags, and the floating table of contents | This project's own [components](./src/components/) and [routes](./src/routes/)   |
| Code colors, diagrams, and comments                     | highlight.js, Mermaid, and utterances. Only their light or dark variant is ours. |

The two themes differ in shape as well as color. `corporate` gives controls small corners and `black` gives them none.

## Color

Use theme colors, which switch with the theme. A fixed color such as `text-gray-400` needs a check in both.

| Role                                                                         | Use                                                  |
| ---------------------------------------------------------------------------- | ---------------------------------------------------- |
| Page, cards, and dialogs                                                     | `bg-base-100`                                        |
| Footer, count labels, and a tag under the pointer                            | `bg-base-200`                                        |
| Outline of a `PostCard`, a tag, or the table of contents, and dividing lines | `border-base-200`                                    |
| Outline of a dialog, a box in an article, or a footnote popup                | `border-base-300`                                    |
| Titles and main text                                                         | `text-base-content`                                  |
| Summaries and supporting text                                                | `text-base-content/70`                               |
| Dates                                                                        | `text-base-content/60`                               |
| Selected tag and current page number                                         | `bg-primary` or `btn-primary`                        |
| Current menu item                                                            | The theme's neutral color, applied by `aria-current` |
| Match in the search results                                                  | `search-highlight`                                   |

`text-primary` marks a selected or current word in the light theme. It is too dark to read in the dark theme, as listed under [Known differences](#known-differences), so do not add new uses of it.

## Layout

| Page                                             | Content width  | Narrow window                                 | Wide window                                  |
| ------------------------------------------------ | -------------- | --------------------------------------------- | -------------------------------------------- |
| [Home](./src/routes/+page.svelte)                | `xl:max-w-200` | One column of recent posts                    | Three columns from `md`                      |
| [Post list](./src/routes/blog/+page.svelte)      | `max-w-7xl`    | Tags fold into one box above a single list    | Two columns from `md`, tag list from `xl`    |
| [Article](./src/routes/blog/[slug]/+page.svelte) | `lg:max-w-200` | Smaller title and text                        | Larger title from `md` and text from `lg`    |
| [Error](./src/routes/+error.svelte)              | None           | Status and message, centered below the header | Same                                         |
| [Header](./src/components/layout/Header.svelte)  | `max-w-7xl`    | Menu button, which also holds the QR code     | Links from `md`, and the QR button from `sm` |

[+layout.svelte](./src/routes/+layout.svelte) owns the outer margins. A page does not add its own.

## Components

Reuse what exists before adding a component.

| Need                         | Use                                                                                                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A post in a list             | [PostCard](./src/components/content/PostCard.svelte). The home page passes three tags at most and a "..." tag.                                                                  |
| A tag                        | [TagBadge](./src/components/content/TagBadge.svelte)                                                                                                                            |
| A foldable box on an article | The pattern of [SeriesWidget](./src/routes/blog/[slug]/SeriesWidget.svelte), which starts open. The [changelog](./src/routes/blog/[slug]/ChangelogWidget.svelte) starts closed. |
| A dialog                     | `<dialog>` with the daisyUI `modal`, for its focus and `Esc` behavior                                                                                                           |
| Icons                        | Heroicons outline, `h-4` beside the date in a `PostCard`, mostly `h-5` in buttons                                                                                               |
| Any text the user reads      | The [message catalog](./src/lib/i18n/locales/ko.ts)                                                                                                                             |

## Article content

- Start headings at `##`. The title above the article is the only first-level heading.
- Images are centered with a shadow. A caption goes in a `figure`.
- A quote is used as a callout, so it has no quotation marks and no slanted text.
- External links get a 🔗 in front. Do not add one by hand.
- A wide table scrolls sideways. Long code wraps.

## Shared states

- **Empty.** Center one line of supporting text where the list would be.
- **Shown on hover.** Anything that appears under the pointer, such as the copy button on code, also appears on keyboard focus.
- **Copied.** The copy icon turns into a check mark for two seconds.
- **Current.** Mark the current item with `aria-current`, not with color alone. daisyUI menus and buttons take their look from it.
- **Moving between pages.** The page fades in and out. Posts in the list slide into place when the tag or page number changes.

## Known differences

These are not rules. Leave them alone unless the task is about them, and do not add another variant.

- In the dark theme `text-primary` has a contrast of about 1.9:1 with the page. It colors the selected tag in the narrow post list, the current section in the table of contents, a `PostCard` title under the pointer, search suggestions, and the icon and "현재" and "최신" labels in the article boxes. In the light theme it is about 4.1:1.
- The tag list marks the selected tag with an `active` class, which the current daisyUI does not style. The header looks right because it also sets `aria-current`.
- Cards, the article preview, and the table of contents keep large fixed corners in both themes, while buttons and labels follow the theme and turn square in the dark one.
- The search and diagram dialogs differ in corners, in the size of the close button, and in how the page behind them is dimmed.
- Code, key hints, and the dates in the article boxes use the browser's monospace font. Everything else uses the site font.
- The frame, language label, and copy button of a code block keep dark colors in the light theme.
- The home page leaves less space around its empty message than the post list does.
- The home page and the post list have no first-level heading.
- In a narrow window the folded table of contents lies over the right edge of the article text.

## Mockups

**Design tool: Penpot.** Show and discuss mockups there. Comments on the mockup are the feedback.

- A new page or dialog, or a change of layout, gets a mockup before code. Anything smaller goes straight to code, with the page before and after. Writing or editing a post needs neither.
- The file `lasuillard.github.io UI` holds the current pages, drawn from the code, with a light and a dark theme. Switching the theme recolors the whole file. It is shared as a library, and each page in it is a component. Change it only when a page ships. Its tokens carry the theme's names, such as `base-200`.
- Each piece of work gets its own file in the same project, named after its issue or topic, such as `#49 Search`. Connect it to `lasuillard.github.io UI`, take its tokens from there, place the closest page, and detach that copy before editing. The parts inside stay linked. Pull requests for one feature share a file. Use Penpot pages for alternatives within that work.
- When two files change the same page, the one that ships first updates `lasuillard.github.io UI`. Redraw the other from it before continuing.
- Draw each page once and check it in both themes. Draw a second version only when the layout differs between light and dark.
- The code is the source of truth. Never change code to match an outdated drawing. The [end-to-end snapshots](./e2e/routes/) show the built light pages at three widths.
- Each page carries the commit it was drawn from beside its name. Before copying one, list what has changed since:

  ```sh
  git log --oneline <commit>..HEAD -- src/app.css src/components src/routes e2e/routes
  ```

  Redraw only the page you are about to use. After a mockup ships, replace the current page with the built one. In both cases, write the new commit beside that page and leave the others as they are.
