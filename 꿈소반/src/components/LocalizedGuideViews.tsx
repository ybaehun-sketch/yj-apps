import { Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { getGuide, listGuides } from "@/lib/guides.functions";
import {
  guideListPathForLang,
  guidePathForLang,
  parseGuideSlug,
  selectLocalizedGuides,
  selectRelatedGuides,
  type GuideLang,
} from "@/lib/guide-i18n";
import { GuideBody } from "@/components/GuideBody";
import { Button } from "@/components/ui/button";

export const guidesListQuery = queryOptions({
  queryKey: ["guides"],
  queryFn: () => listGuides(),
});

export function guideDetailQuery(slug: string, lang: GuideLang = "ko") {
  const { baseSlug } = parseGuideSlug(slug);
  return queryOptions({
    queryKey: ["guide", baseSlug, lang],
    queryFn: () => getGuide({ data: { slug: baseSlug, lang } }),
  });
}

const COPY: Record<
  GuideLang,
  {
    backHome: string;
    heading: string;
    desc: string;
    empty: string;
    backList: string;
    ctaTitle: string;
    ctaDesc: string;
    ctaBtn: string;
    relatedTitle: string;
    viewAll: string;
    locale: string;
  }
> = {
  ko: {
    backHome: "← 내 꿈 풀러 가기",
    heading: "🌙 꿈해몽 사전",
    desc: "이가 빠지는 꿈, 돼지꿈, 뱀꿈… 간밤의 꿈이 마음에 걸린다면 전통 해몽과 심리학으로 풀어낸 꿈풀이 글을 읽어보세요.",
    empty: "아직 등록된 칼럼이 없어요.",
    backList: "← 꿈해몽 사전",
    ctaTitle: "내 꿈은 어떤 의미일까?",
    ctaDesc: "꿈 내용을 적으면 AI가 전통 해몽과 심리학으로 풀어드려요.",
    ctaBtn: "🌙 내 꿈 직접 풀기",
    relatedTitle: "비슷한 관심사 추천 글",
    viewAll: "전체 글 보기",
    locale: "ko-KR",
  },
  en: {
    backHome: "← Interpret my dream",
    heading: "🌙 Dream Dictionary",
    desc: "Explore gentle dream interpretations blending Eastern symbolism and modern psychology.",
    empty: "No stories yet.",
    backList: "← Dream Dictionary",
    ctaTitle: "Wondering what your dream meant?",
    ctaDesc: "Share your dream on DreamSoban for a thoughtful AI interpretation.",
    ctaBtn: "🌙 Interpret My Dream",
    relatedTitle: "Related Dream Guides",
    viewAll: "All Guides",
    locale: "en-US",
  },
  ja: {
    backHome: "← 夢を診断する",
    heading: "🌙 夢占い事典",
    desc: "伝統的な夢判断と心理学の視点から、昨夜の夢の意味をやさしく紐解きます。",
    empty: "まだ記事がありません。",
    backList: "← 夢占い事典",
    ctaTitle: "あなたの夢が伝えるメッセージは？",
    ctaDesc: "夢の内容を入力すると、AIが丁寧に夢の意味を読み解きます。",
    ctaBtn: "🌙 夢を無料で診断する",
    relatedTitle: "あわせて読みたい記事",
    viewAll: "記事一覧へ",
    locale: "ja-JP",
  },
  "zh-TW": {
    backHome: "← 去解夢首頁",
    heading: "🌙 解夢百科",
    desc: "結合傳統解夢象徵與現代心理學，溫柔解析昨晚夢境帶來的訊息。",
    empty: "目前還沒有文章。",
    backList: "← 解夢百科",
    ctaTitle: "想知道你的夢代表什麼嗎？",
    ctaDesc: "寫下夢境內容，讓 AI 為你進行溫柔又清晰的解夢分析。",
    ctaBtn: "🌙 立即免費解夢",
    relatedTitle: "相關推薦閱讀",
    viewAll: "查看全部文章",
    locale: "zh-TW",
  },
};

const LANG_BUTTONS: Array<{ lang: GuideLang; label: string }> = [
  { lang: "ko", label: "🇰🇷 한국어" },
  { lang: "en", label: "🇺🇸 English" },
  { lang: "ja", label: "🇯🇵 日本語" },
  { lang: "zh-TW", label: "🇹🇼 繁體中文" },
];

function extractOgImage(body: string): string | null {
  const match = body.match(/!\[[^\]]*\]\(((?:https:\/\/|\/api\/public\/guide-image\/)[^)\s]+)\)/);
  if (!match?.[1]) return null;
  return match[1].startsWith("/") ? `https://dreamsoban.app${match[1]}` : match[1];
}

export function buildGuideHead(
  loaderData: { title: string; description: string | null; body: string } | undefined,
  slug: string,
  lang: GuideLang,
) {
  if (!loaderData) {
    return {
      meta: [
        { title: "찾을 수 없는 글 — 꿈소반" },
        { name: "robots", content: "noindex" },
      ],
    };
  }
  const { baseSlug } = parseGuideSlug(slug);
  const title = `${loaderData.title} — 꿈소반`;
  const desc = loaderData.description || loaderData.body.slice(0, 120);
  const canonicalUrl = `https://dreamsoban.app${guidePathForLang(baseSlug, lang)}`;
  const ogImage = extractOgImage(loaderData.body);

  return {
    meta: [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "article" },
      { property: "og:url", content: canonicalUrl },
      ...(ogImage
        ? [
            { property: "og:image", content: ogImage },
            { name: "twitter:card", content: "summary_large_image" },
            { name: "twitter:image", content: ogImage },
          ]
        : [{ name: "twitter:card", content: "summary" }]),
    ],
    links: [
      { rel: "canonical", href: canonicalUrl },
      { rel: "alternate", hrefLang: "ko", href: `https://dreamsoban.app${guidePathForLang(baseSlug, "ko")}` },
      { rel: "alternate", hrefLang: "en", href: `https://dreamsoban.app${guidePathForLang(baseSlug, "en")}` },
      { rel: "alternate", hrefLang: "ja", href: `https://dreamsoban.app${guidePathForLang(baseSlug, "ja")}` },
      { rel: "alternate", hrefLang: "zh-Hant", href: `https://dreamsoban.app${guidePathForLang(baseSlug, "zh-TW")}` },
      { rel: "alternate", hrefLang: "x-default", href: `https://dreamsoban.app${guidePathForLang(baseSlug, "ko")}` },
    ],
  };
}

function LanguageNav({ activeLang, baseSlug }: { activeLang: GuideLang; baseSlug?: string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {LANG_BUTTONS.map((btn) => {
        const to = baseSlug ? guidePathForLang(baseSlug, btn.lang) : guideListPathForLang(btn.lang);
        const active = btn.lang === activeLang;
        return (
          <Link
            key={btn.lang}
            to={to}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {btn.label}
          </Link>
        );
      })}
    </div>
  );
}

export function LocalizedGuideListPage({ lang }: { lang: GuideLang }) {
  const { data } = useSuspenseQuery(guidesListQuery);
  const localized = selectLocalizedGuides(data, lang);
  const c = COPY[lang];

  return (
    <main className="mx-auto max-w-[840px] px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
          {c.backHome}
        </Link>
        <LanguageNav activeLang={lang} />
      </div>
      <h1 className="mt-4 font-serif text-3xl font-bold">{c.heading}</h1>
      <p className="mt-2 text-base text-muted-foreground">{c.desc}</p>
      <ul className="mt-8 space-y-3">
        {localized.length === 0 && (
          <li className="glass rounded-2xl p-6 text-sm text-muted-foreground">{c.empty}</li>
        )}
        {localized.map((g) => (
          <li key={g.slug}>
            <Link
              to={guidePathForLang(g.slug, lang)}
              className="glass block rounded-2xl p-5 transition hover:border-primary"
            >
              <h2 className="font-serif text-lg font-bold">{g.title}</h2>
              {g.description && <p className="mt-1 text-sm text-muted-foreground">{g.description}</p>}
              <p className="mt-2 text-xs text-muted-foreground">
                {new Date(g.created_at).toLocaleDateString(c.locale)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export function LocalizedGuideDetailPage({ slug, lang }: { slug: string; lang: GuideLang }) {
  const { baseSlug } = parseGuideSlug(slug);
  const { data: g } = useSuspenseQuery(guideDetailQuery(baseSlug, lang));
  const { data: allGuides = [] } = useQuery(guidesListQuery);
  const c = COPY[lang];
  const relatedGuides = selectRelatedGuides(
    allGuides,
    { slug: baseSlug, title: g.title, description: g.description ?? null },
    lang,
    4,
  );

  return (
    <main className="mx-auto max-w-[840px] px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={guideListPathForLang(lang)} className="text-sm text-muted-foreground hover:text-foreground">
          {c.backList}
        </Link>
        <LanguageNav activeLang={lang} baseSlug={baseSlug} />
      </div>
      <article className="mt-4">
        <h1 className="font-serif text-3xl font-bold leading-snug">{g.title}</h1>
        <p className="mt-2 text-xs text-muted-foreground">
          {new Date(g.created_at).toLocaleDateString(c.locale)}
        </p>
        <div className="glass mt-8 rounded-3xl p-6">
          <GuideBody body={g.body} />
        </div>
      </article>
      <section className="glass mt-8 rounded-3xl p-6 text-center">
        <p className="font-serif text-lg font-bold">{c.ctaTitle}</p>
        <p className="mt-1 text-base text-muted-foreground">{c.ctaDesc}</p>
        <Button asChild className="mt-4">
          <Link to="/">{c.ctaBtn}</Link>
        </Button>
      </section>
      {relatedGuides.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-bold">{c.relatedTitle}</h2>
            <Link
              to={guideListPathForLang(lang)}
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {c.viewAll}
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {relatedGuides.map((item) => (
              <Link
                key={item.slug}
                to={guidePathForLang(item.slug, lang)}
                className="glass flex flex-col justify-between rounded-2xl p-4 transition hover:border-primary"
              >
                <div>
                  <h3 className="font-serif text-base font-bold leading-snug line-clamp-2">{item.title}</h3>
                  {item.description && (
                    <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">{item.description}</p>
                  )}
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  {new Date(item.created_at).toLocaleDateString(c.locale)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
