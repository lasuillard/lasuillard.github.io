import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  getMessages,
  m,
} from "#lib/i18n/index.js";
import { ko } from "date-fns/locale";
import { describe, expect, it } from "vitest";

describe("i18n locale config and message catalog", () => {
  it("uses Korean as the default locale with matching metadata", () => {
    expect(DEFAULT_LOCALE).toBe("ko");

    const config = getLocaleConfig();
    expect(config).toBe(getLocaleConfig("ko"));
    expect(config.bcp47).toBe("ko-KR");
    expect(config.htmlLang).toBe("ko");
    expect(config.dateFnsLocale).toBe(ko);
  });

  it("exposes the same active message catalog via m and getMessages()", () => {
    expect(m).toBe(getMessages());
    expect(m).toBe(getMessages("ko"));
    expect(m).toBe(getLocaleConfig().messages);
  });

  it("preserves exact visible English metadata and navigation copy", () => {
    expect(m.site.title).toBe("lasuillard's Blog");
    expect(m.site.description).toBe("lasuillard's blog.");
    expect(m.site.rssDescription).toBe("lasuillard's personal tech blog.");

    expect(m.meta.untitled).toBe("Untitled");
    expect(m.meta.homeTitle).toBe("About Me");
    expect(m.meta.homeDescription).toBe(m.site.description);
    expect(m.meta.blogTitle).toBe("Blog");
    expect(m.meta.blogDescription).toBe(
      "My writing about almost everything but primarily on S/W development.",
    );
    expect(m.meta.titleWithSuffix("Blog")).toBe(`Blog • ${m.site.title}`);

    expect(m.nav.aboutMe).toBe("About Me");
    expect(m.nav.blog).toBe("Blog");
  });

  it("provides structured rich-text segments for footer credit and selected tag summary", () => {
    expect(m.footer.copyright).toBe("© 2023 Yuchan Lee. All rights reserved.");
    expect(m.footer.credit).toEqual([
      { type: "text", value: "Made with " },
      { type: "link", key: "sveltekit", label: "SvelteKit" },
      { type: "text", value: ", hosted on " },
      { type: "link", key: "githubPages", label: "GitHub Pages" },
      { type: "text", value: "." },
    ]);

    expect(m.blog.selectedTagSummary("Svelte", 4)).toEqual([
      { type: "tag", value: '"Svelte"' },
      { type: "text", value: " (4)" },
    ]);
  });

  it("formats parameterized message helpers accurately", () => {
    expect(m.search.matchCount(3)).toBe("3개 일치");
    expect(m.blog.allPostsCount(12)).toBe("전체보기 (12)");
    expect(m.blog.emptyByTag("Rust")).toBe('"Rust"에 관한 글이 없습니다.');
    expect(m.series.postCount(5)).toBe("5개의 글");
    expect(m.date.relativeWithAbsolute("5일 전", "2026년 3월 15일")).toBe(
      "5일 전 (2026년 3월 15일)",
    );
  });

  it("keeps home bio paragraphs and distinct empty-post messages", () => {
    expect(m.home.bioParagraphs).toHaveLength(3);
    expect(m.home.bioParagraphs[0]).toContain("Python과 Django");
    expect(m.home.bioParagraphs[2]).toContain("클라이밍🧗");
    expect(m.home.emptyPosts).toBe("아직 글을 쓰지 않았습니다.");
    expect(m.blog.emptyPosts).toBe("아직 쓴 글이 없습니다.");
  });

  it("provides Koreanized accessibility labels and fallback error copy", () => {
    expect(m.common.close).toBe("닫기");
    expect(m.header.qrCodeLabel).toBe("QR 코드");
    expect(m.header.copyUrlLabel).toBe("URL 복사");
    expect(m.header.themeToggleLabel).toBe("테마 전환");
    expect(m.footer.githubLabel).toBe("GitHub 프로필 방문");
    expect(m.footer.linkedinLabel).toBe("LinkedIn 프로필 방문");
    expect(m.footer.emailLabel).toBe("이메일 보내기");
    expect(m.footer.rssLabel).toBe("RSS 피드");
    expect(m.markdown.footnoteLabel).toBe("🔗 각주");
    expect(m.markdown.footnoteBackLabel).toBe("본문으로 돌아가기");
    expect(m.markdown.copyCodeLabel).toBe("코드 복사");
    expect(m.error.unknown).toBe("알 수 없는 오류가 발생했습니다.");
    expect(m.error.postNotFound).toBe("글을 찾을 수 없습니다.");
  });
});
