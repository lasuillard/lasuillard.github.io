import { ko } from "date-fns/locale";
import type { LocaleConfig } from "#lib/i18n/types.js";

const SITE_TITLE = "lasuillard's Blog";
const SITE_DESCRIPTION = "lasuillard's blog.";

/** Korean locale configuration and complete user-facing message catalog. */
export const koLocale = {
  bcp47: "ko-KR",
  htmlLang: "ko",
  dateFnsLocale: ko,
  messages: {
    site: {
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      rssDescription: "lasuillard's personal tech blog.",
    },
    meta: {
      untitled: "Untitled",
      titleWithSuffix: (title) => `${title} • ${SITE_TITLE}`,
      homeTitle: "About Me",
      homeDescription: SITE_DESCRIPTION,
      blogTitle: "Blog",
      blogDescription:
        "My writing about almost everything but primarily on S/W development.",
    },
    nav: {
      aboutMe: "About Me",
      blog: "Blog",
    },
    common: {
      close: "닫기",
      ellipsis: "...",
    },
    header: {
      menuLabel: "메뉴",
      closeMenuLabel: "메뉴 닫기",
      qrCodeLabel: "QR 코드",
      copyUrlLabel: "URL 복사",
      themeToggleLabel: "테마 전환",
    },
    footer: {
      copyright: "© 2023 Yuchan Lee. All rights reserved.",
      credit: [
        { type: "text", value: "Made with " },
        { type: "link", key: "sveltekit", label: "SvelteKit" },
        { type: "text", value: ", hosted on " },
        { type: "link", key: "githubPages", label: "GitHub Pages" },
        { type: "text", value: "." },
      ],
      githubLabel: "GitHub 프로필 방문",
      linkedinLabel: "LinkedIn 프로필 방문",
      emailLabel: "이메일 보내기",
      rssLabel: "RSS 피드",
    },
    search: {
      triggerLabel: "검색",
      modalLabel: "블로그 검색",
      inputPlaceholder: "검색어를 입력하세요...",
      matchCount: (count) => `${count}개 일치`,
      suggestionsPrompt: "아니면...",
      emptyPrompt: "검색어를 입력하여 게시글을 찾아보세요.",
    },
    home: {
      profileImageAlt: "이유찬 프로필",
      greeting: "게으른 개발자, 이유찬입니다.",
      bioDivider: "…",
      bioParagraphs: [
        "흔한 백엔드 엔지니어입니다. 주로 Python과 Django, Amazon Web Services (AWS)를 활용하여 웹 서비스를 구축하고 운영해왔습니다.",
        "사이드 프로젝트를 통해 평소 쌓아뒀던 아이디어를 구현 및 검증하는 것을 즐기는 편입니다. 재사용을 위한 라이브러리 패키지, 개발 편의성을 증대시키는 CLI 도구, Prometheus Exporter, GitHub App 그리고 크롬 브라우저 확장 프로그램 등 언어와 프레임워크를 막론하고 다양한 것들을 만듭니다.",
        "그 외 취미로는 클라이밍🧗을 조금 하고 있습니다.",
      ],
      recentPostsTitle: "최근 쓴 글",
      viewAllPosts: "전체보기 →",
      emptyPosts: "아직 글을 쓰지 않았습니다.",
    },
    blog: {
      allPosts: "전체보기",
      allPostsCount: (count) => `전체보기 (${count})`,
      selectedTagSummary: (tag, count) => [
        { type: "tag", value: `"${tag}"` },
        { type: "text", value: ` (${count})` },
      ],
      tagCategoriesTitle: "태그 분류",
      emptyTags: "아직 태그가 없습니다.",
      emptyByTag: (tag) => `"${tag}"에 관한 글이 없습니다.`,
      emptyPosts: "아직 쓴 글이 없습니다.",
      viewAllTagsLabel: "전체 태그 보기",
    },
    pagination: {
      previousPageLabel: "이전 페이지",
      nextPageLabel: "다음 페이지",
      ellipsisLabel: "생략",
    },
    changelog: {
      title: "변경 이력",
      latestBadge: "최신",
    },
    series: {
      postCount: (count) => `${count}개의 글`,
      currentBadge: "현재",
    },
    toc: {
      label: "목차",
      openLabel: "목차 열기",
      linksLabel: "목차 링크",
    },
    markdown: {
      footnoteLabel: "🔗 각주",
      footnoteBackLabel: "본문으로 돌아가기",
      copyCodeLabel: "코드 복사",
    },
    mermaid: {
      viewerLabel: "다이어그램 뷰어",
      expand: "크게 보기",
      panUp: "위로 이동",
      zoomIn: "확대",
      panLeft: "왼쪽으로 이동",
      reset: "초기화",
      panRight: "오른쪽으로 이동",
      panDown: "아래로 이동",
      zoomOut: "축소",
      modalLabel: "Mermaid 다이어그램 보기",
      modalBackdropCloseLabel: "모달 배경 닫기",
    },
    error: {
      unknown: "알 수 없는 오류가 발생했습니다.",
      postNotFound: "글을 찾을 수 없습니다.",
    },
    date: {
      today: "오늘",
      formats: {
        long: "yyyy년 M월 d일",
        iso: "yyyy-MM-dd",
      },
      relativeWithAbsolute: (relative, absolute) => `${relative} (${absolute})`,
    },
  },
} satisfies LocaleConfig;
