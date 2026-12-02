import { Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { getStory } from "@/lib/stories.functions";
import { storiesQuery } from "@/lib/stories-query";
import {
  parseStorySlug,
  selectLocalizedStories,
  selectRelatedStories,
  storyListPathForLang,
  storyPathForLang,
  type StoryLang,
} from "@/lib/story-i18n";
import { StoryBody } from "@/components/story-body";
import { Button } from "@/components/ui/button";

export function storyDetailQuery(slug: string, lang: StoryLang = "ko") {
  const { baseSlug } = parseStorySlug(slug);
  return queryOptions({
    queryKey: ["story", baseSlug, lang],
    queryFn: () => getStory({ data: { slug: baseSlug, lang } }),
  });
}

const COPY: Record<
  StoryLang,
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
    backHome: "← 대나무숲에 외치러 가기",
    heading: "🎋 속풀이 칼럼",
    desc: "얄미운 상사, 서운한 친구, 답답한 가족… 속 터지는 상황별 대처법과 내 마음 지키는 법을 읽어보세요.",
    empty: "아직 등록된 칼럼이 없어요.",
    backList: "← 속풀이 칼럼",
    ctaTitle: "아직 속이 답답하신가요?",
    ctaDesc: "아무에게도 말 못 할 이야기, 대나무숲에 외치고 흔적 없이 태우세요.",
    ctaBtn: "🔥 대나무숲에 외치러 가기",
    relatedTitle: "비슷한 관심사 추천 글",
    viewAll: "전체 글 보기",
    locale: "ko-KR",
  },
  en: {
    backHome: "← Vent in Bamboo Forest",
    heading: "🎋 Bamboo Forest Columns",
    desc: "Warm, practical reads on setting boundaries, handling tough relationships, and protecting your peace.",
    empty: "No stories yet.",
    backList: "← Bamboo Forest Columns",
    ctaTitle: "Still carrying something heavy?",
    ctaDesc: "Let it out in Bamboo Forest and burn the worry away without leaving a trace.",
    ctaBtn: "🔥 Go Vent Safely",
    relatedTitle: "Related Reads",
    viewAll: "All Columns",
    locale: "en-US",
  },
  ja: {
    backHome: "← 竹林に吐き出しに行く",
    heading: "🎋 竹林のほっとコラム",
    desc: "人間関係のモヤモヤや心の境界線の守り方を、やさしく実践的にお届けします。",
    empty: "まだ記事がありません。",
    backList: "← 竹林のほっとコラム",
    ctaTitle: "まだ胸につかえていることがありますか？",
    ctaDesc: "誰にも言えない本音を竹林に吐き出して、跡形もなく燃やしてしまいましょう。",
    ctaBtn: "🔥 竹林で吐き出す",
    relatedTitle: "あわせて読みたい記事",
    viewAll: "記事一覧へ",
    locale: "ja-JP",
  },
  "zh-TW": {
    backHome: "← 去竹林傾訴",
    heading: "🎋 竹林暖心專欄",
    desc: "陪伴你面對職場與人際壓力，溫柔學會設立界線、照顧自己的內心。",
    empty: "目前還沒有文章。",
    backList: "← 竹林暖心專欄",
    ctaTitle: "心裡還是覺得悶悶的嗎？",
    ctaDesc: "把說不出口的煩惱留在竹林裡，讓它不留痕跡地化作輕煙。",
    ctaBtn: "🔥 去竹林抒發心情",
    relatedTitle: "相關推薦閱讀",
    viewAll: "查看全部文章",
    locale: "zh-TW",
  },
};

const LANG_BUTTONS: Array<{ lang: StoryLang; label: string }> = [
  { lang: "ko", label: "🇰🇷 한국어" },
  { lang: "en", label: "🇺🇸 English" },
  { lang: "ja", label: "🇯🇵 日本語" },
  { lang: "zh-TW", label: "🇹🇼 繁體中文" },
];

function extractOgImage(body: string): string | null {
  const match = body.match(/!\[[^\]]*\]\(((?:https:\/\/|\/api\/public\/story-image\/)[^)\s]+)\)/);
  if (!match?.[1]) return null;
  return match[1].startsWith("/") ? `https://bambooforest.app${match[1]}` : match[1];
}

export function buildStoryHead(
  loaderData: { title: string; description: string | null; body: string } | undefined,
  slug: string,
  lang: StoryLang,
) {
  if (!loaderData) {
    return {
      meta: [
        { title: "찾을 수 없는 글 — 대나무숲 속풀이" },
        { name: "robots", content: "noindex" },
      ],
    };
  }
  const { baseSlug } = parseStorySlug(slug);
  const title = `${loaderData.title} — 대나무숲 속풀이`;
  const desc = loaderData.description || loaderData.body.slice(0, 120);
  const canonicalUrl = `https://bambooforest.app${storyPathForLang(baseSlug, lang)}`;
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
      { rel: "alternate", hrefLang: "ko", href: `https://bambooforest.app${storyPathForLang(baseSlug, "ko")}` },
      { rel: "alternate", hrefLang: "en", href: `https://bambooforest.app${storyPathForLang(baseSlug, "en")}` },
      { rel: "alternate", hrefLang: "ja", href: `https://bambooforest.app${storyPathForLang(baseSlug, "ja")}` },
      { rel: "alternate", hrefLang: "zh-Hant", href: `https://bambooforest.app${storyPathForLang(baseSlug, "zh-TW")}` },
      { rel: "alternate", hrefLang: "x-default", href: `https://bambooforest.app${storyPathForLang(baseSlug, "ko")}` },
    ],
  };
}

function LanguageNav({ activeLang, baseSlug }: { activeLang: StoryLang; baseSlug?: string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {LANG_BUTTONS.map((btn) => {
        const to = baseSlug ? storyPathForLang(baseSlug, btn.lang) : storyListPathForLang(btn.lang);
        const active = btn.lang === activeLang;
        return (
          <Link
            key={btn.lang}
            to={to}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            {btn.label}
          </Link>
        );
      })}
    </div>
  );
}

export function LocalizedStoryListPage({ lang }: { lang: StoryLang }) {
  const { data } = useSuspenseQuery(storiesQuery);
  const localized = selectLocalizedStories(data, lang);
  const c = COPY[lang];

  return (
    <main className="mx-auto max-w-[840px] px-5 py-10 pb-12">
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
          <li className="rounded-2xl border border-border bg-card/70 p-6 text-sm text-muted-foreground">
            {c.empty}
          </li>
        )}
        {localized.map((g) => (
          <li key={g.slug}>
            <Link
              to={storyPathForLang(g.slug, lang)}
              className="block rounded-2xl border border-border bg-card/70 p-5 transition hover:border-primary"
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

export function LocalizedStoryDetailPage({ slug, lang }: { slug: string; lang: StoryLang }) {
  const { baseSlug } = parseStorySlug(slug);
  const { data: g } = useSuspenseQuery(storyDetailQuery(baseSlug, lang));
  const { data: allStories = [] } = useQuery(storiesQuery);
  const c = COPY[lang];
  const relatedStories = selectRelatedStories(
    allStories,
    { slug: baseSlug, title: g.title, description: g.description ?? null },
    lang,
    4,
  );

  return (
    <main className="mx-auto max-w-[840px] px-5 py-10 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={storyListPathForLang(lang)} className="text-sm text-muted-foreground hover:text-foreground">
          {c.backList}
        </Link>
        <LanguageNav activeLang={lang} baseSlug={baseSlug} />
      </div>
      <article className="mt-4">
        <h1 className="font-serif text-3xl font-bold leading-snug">{g.title}</h1>
        <p className="mt-2 text-xs text-muted-foreground">
          {new Date(g.created_at).toLocaleDateString(c.locale)}
        </p>
        <div className="mt-8 rounded-3xl border border-border bg-card/70 p-6">
          <StoryBody body={g.body} />
        </div>
      </article>
      <section className="mt-8 rounded-3xl border border-primary/40 bg-card/70 p-6 text-center">
        <p className="font-serif text-lg font-bold">{c.ctaTitle}</p>
        <p className="mt-1 text-base text-muted-foreground">{c.ctaDesc}</p>
        <Button asChild className="mt-4">
          <Link to="/">{c.ctaBtn}</Link>
        </Button>
      </section>
      {relatedStories.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-bold">{c.relatedTitle}</h2>
            <Link
              to={storyListPathForLang(lang)}
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {c.viewAll}
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {relatedStories.map((item) => (
              <Link
                key={item.slug}
                to={storyPathForLang(item.slug, lang)}
                className="flex flex-col justify-between rounded-2xl border border-border bg-card/70 p-4 transition hover:border-primary"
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
