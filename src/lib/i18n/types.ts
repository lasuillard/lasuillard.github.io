import type { Locale as DateFnsLocale } from "date-fns";

/** Supported locale identifiers. */
export type Locale = "ko";

/** Supported absolute date format styles. */
export type DateStyle = "long" | "iso";

/** Link keys used in the structured footer credit line. */
export type CreditLinkKey = "sveltekit" | "githubPages";

/** Structured segment for rendering the footer credit without raw HTML interpolation. */
export type CreditSegment =
  | { readonly type: "text"; readonly value: string }
  | {
      readonly type: "link";
      readonly key: CreditLinkKey;
      readonly label: string;
    };

/** Structured segment for rendering a selected-tag summary without raw HTML interpolation. */
export type TagSummarySegment =
  | { readonly type: "text"; readonly value: string }
  | { readonly type: "tag"; readonly value: string };

/** Typed user-facing message catalog organized by domain namespace. */
export interface Messages {
  readonly site: {
    readonly title: string;
    readonly description: string;
    readonly rssDescription: string;
  };
  readonly meta: {
    readonly untitled: string;
    readonly titleWithSuffix: (title: string) => string;
    readonly homeTitle: string;
    readonly homeDescription: string;
    readonly blogTitle: string;
    readonly blogDescription: string;
  };
  readonly nav: {
    readonly aboutMe: string;
    readonly blog: string;
  };
  readonly common: {
    readonly close: string;
    readonly ellipsis: string;
  };
  readonly header: {
    readonly menuLabel: string;
    readonly closeMenuLabel: string;
    readonly qrCodeLabel: string;
    readonly copyUrlLabel: string;
    readonly themeToggleLabel: string;
  };
  readonly footer: {
    readonly copyright: string;
    readonly credit: readonly CreditSegment[];
    readonly githubLabel: string;
    readonly linkedinLabel: string;
    readonly emailLabel: string;
    readonly rssLabel: string;
  };
  readonly search: {
    readonly triggerLabel: string;
    readonly modalLabel: string;
    readonly inputPlaceholder: string;
    readonly matchCount: (count: number) => string;
    readonly suggestionsPrompt: string;
    readonly emptyPrompt: string;
  };
  readonly home: {
    readonly profileImageAlt: string;
    readonly greeting: string;
    readonly bioDivider: string;
    readonly bioParagraphs: readonly string[];
    readonly recentPostsTitle: string;
    readonly viewAllPosts: string;
    readonly emptyPosts: string;
  };
  readonly blog: {
    readonly allPosts: string;
    readonly allPostsCount: (count: number) => string;
    readonly selectedTagSummary: (
      tag: string,
      count: number,
    ) => readonly TagSummarySegment[];
    readonly tagCategoriesTitle: string;
    readonly emptyTags: string;
    readonly emptyByTag: (tag: string) => string;
    readonly emptyPosts: string;
    readonly viewAllTagsLabel: string;
  };
  readonly pagination: {
    readonly previousPageLabel: string;
    readonly nextPageLabel: string;
    readonly ellipsisLabel: string;
  };
  readonly changelog: {
    readonly title: string;
    readonly latestBadge: string;
  };
  readonly series: {
    readonly postCount: (count: number) => string;
    readonly currentBadge: string;
  };
  readonly toc: {
    readonly label: string;
    readonly openLabel: string;
    readonly linksLabel: string;
  };
  readonly markdown: {
    readonly footnoteLabel: string;
    readonly footnoteBackLabel: string;
    readonly copyCodeLabel: string;
  };
  readonly mermaid: {
    readonly viewerLabel: string;
    readonly expand: string;
    readonly panUp: string;
    readonly zoomIn: string;
    readonly panLeft: string;
    readonly reset: string;
    readonly panRight: string;
    readonly panDown: string;
    readonly zoomOut: string;
    readonly modalLabel: string;
    readonly modalBackdropCloseLabel: string;
  };
  readonly error: {
    readonly unknown: string;
    readonly postNotFound: string;
  };
  readonly date: {
    readonly today: string;
    readonly formats: Readonly<Record<DateStyle, string>>;
    readonly relativeWithAbsolute: (
      relative: string,
      absolute: string,
    ) => string;
  };
}

/** Locale configuration bundling language metadata, date-fns locale, and messages. */
export interface LocaleConfig {
  readonly bcp47: string;
  readonly htmlLang: string;
  readonly dateFnsLocale: DateFnsLocale;
  readonly messages: Messages;
}
