import { useEffect, useRef } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { getGuide, listGuides } from "@/lib/guides.functions";
import {
  guideListPathForLang,
  guidePathForLang,
  parseGuideSlug,
  selectLocalizedGuides,
  type GuideLang,
} from "@/lib/guide-i18n";
import { GuideBody } from "@/components/GuideBody";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export const guidesListQuery = queryOptions({
  queryKey: ["guides"],
  queryFn: () => listGuides(),
});

export function guideDetailQuery(slug: string, lang?: GuideLang) {
  const { baseSlug } = parseGuideSlug(slug);
  return queryOptions({
    queryKey: ["guide", baseSlug, lang ?? "ko"],
    queryFn: () => getGuide({ data: { slug: baseSlug, ...(lang ? { lang } : {}) } }),
  });
}

function extractOgImage(body: string): string {
  const match = body.match(/!\[[^\]]*\]\(((?:https:\/\/|\/api\/public\/guide-image\/)[^)\s]+)\)/);
  if (!match?.[1]) return "https://teacuptarot.com/og-image.jpg";
  return match[1].startsWith("/") ? `https://teacuptarot.com${match[1]}` : match[1];
}

export function buildGuideHead(
  loaderData: { title: string; description: string | null; body: string } | undefined,
  slug: string,
  lang: GuideLang,
) {
  if (!loaderData) {
    return {
      meta: [
        { title: "찾을 수 없는 글 — 찻잔 타로" },
        { name: "robots", content: "noindex" },
      ],
    };
  }
  const { baseSlug } = parseGuideSlug(slug);
  const title = `${loaderData.title} — 찻잔 타로`;
  const desc = loaderData.description || loaderData.body.slice(0, 120);
  const canonicalUrl = `https://teacuptarot.com${guidePathForLang(baseSlug, lang)}`;
  const ogImage = extractOgImage(loaderData.body);

  return {
    meta: [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "article" },
      { property: "og:url", content: canonicalUrl },
      { property: "og:image", content: ogImage },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: ogImage },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl },
      { rel: "alternate", hrefLang: "ko", href: `https://teacuptarot.com${guidePathForLang(baseSlug, "ko")}` },
      { rel: "alternate", hrefLang: "en", href: `https://teacuptarot.com${guidePathForLang(baseSlug, "en")}` },
      { rel: "alternate", hrefLang: "ja", href: `https://teacuptarot.com${guidePathForLang(baseSlug, "ja")}` },
      { rel: "alternate", hrefLang: "zh-Hant", href: `https://teacuptarot.com${guidePathForLang(baseSlug, "zh-TW")}` },
      { rel: "alternate", hrefLang: "x-default", href: `https://teacuptarot.com${guidePathForLang(baseSlug, "ko")}` },
    ],
  };
}

export function LocalizedGuideListPage({ fixedLang }: { fixedLang?: GuideLang }) {
  const { data } = useSuspenseQuery(guidesListQuery);
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const prevLangRef = useRef(lang);

  useEffect(() => {
    if (fixedLang && lang !== fixedLang) {
      setLang(fixedLang);
      prevLangRef.current = fixedLang;
    }
  }, [fixedLang]);

  useEffect(() => {
    if (fixedLang && prevLangRef.current !== lang) {
      prevLangRef.current = lang;
      if (lang !== fixedLang) {
        void navigate({ to: guideListPathForLang(lang) });
      }
    }
  }, [lang, fixedLang, navigate]);

  const activeLang = fixedLang ?? lang;
  const localized = selectLocalizedGuides(data, activeLang);
  const locale =
    activeLang === "ja"
      ? "ja-JP"
      : activeLang === "zh-TW"
        ? "zh-TW"
        : activeLang === "en"
          ? "en-US"
          : "ko-KR";

  return (
    <main className="mx-auto max-w-[840px] px-5 py-10">
      <h1 className="font-serif text-3xl font-bold">{t("guidesTitle")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("guideListDesc")}</p>
      <ul className="mt-8 space-y-3">
        {localized.length === 0 && <li className="text-sm text-muted-foreground">{t("guideEmpty")}</li>}
        {localized.map((g) => (
          <li key={g.slug}>
            <Link
              to={guidePathForLang(g.slug, activeLang)}
              className="block rounded-2xl border bg-card p-5 shadow-warm hover:border-primary"
            >
              <h2 className="font-serif text-lg font-bold">{g.title}</h2>
              {g.description && <p className="mt-1 text-sm text-muted-foreground">{g.description}</p>}
              <p className="mt-2 text-xs text-muted-foreground">{new Date(g.created_at).toLocaleDateString(locale)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export function LocalizedGuideDetailPage({ slug, fixedLang }: { slug: string; fixedLang?: GuideLang }) {
  const { lang, setLang } = useI18n();
  const navigate = useNavigate();
  const { baseSlug } = parseGuideSlug(slug);
  const prevLangRef = useRef(lang);

  useEffect(() => {
    if (fixedLang && lang !== fixedLang) {
      setLang(fixedLang);
      prevLangRef.current = fixedLang;
    }
  }, [fixedLang]);

  useEffect(() => {
    if (prevLangRef.current !== lang) {
      prevLangRef.current = lang;
      const targetPath = guidePathForLang(baseSlug, lang);
      const currentPath = guidePathForLang(baseSlug, fixedLang ?? "ko");
      if (targetPath !== currentPath) {
        void navigate({ to: targetPath });
      }
    }
  }, [lang, fixedLang, baseSlug, navigate]);

  const activeLang = fixedLang ?? lang;
  const { data: initialGuide } = useSuspenseQuery(guideDetailQuery(baseSlug, fixedLang ?? "ko"));
  const { data: localizedGuide } = useQuery({
    queryKey: ["guide", baseSlug, activeLang],
    queryFn: () => getGuide({ data: { slug: baseSlug, lang: activeLang } }),
    initialData: initialGuide,
  });
  const g = localizedGuide ?? initialGuide;
  const locale =
    activeLang === "ja"
      ? "ja-JP"
      : activeLang === "zh-TW"
        ? "zh-TW"
        : activeLang === "en"
          ? "en-US"
          : "ko-KR";

  return (
    <main className="mx-auto max-w-[840px] px-5 py-10">
      <article>
        <h1 className="font-serif text-3xl font-bold leading-snug">{g.title}</h1>
        <p className="mt-2 text-xs text-muted-foreground">{new Date(g.created_at).toLocaleDateString(locale)}</p>
        <div className="mt-8 rounded-3xl border bg-card p-6 shadow-warm">
          <GuideBody body={g.body} />
        </div>
      </article>
      <section className="mt-8 rounded-3xl border border-primary/30 bg-accent/40 p-6 text-center">
        <p className="font-serif text-lg font-bold">혼자 마음 정리하기 힘들다면</p>
        <p className="mt-1 text-sm text-muted-foreground">지금 이 고민, 옆집 언니와 타로 3장으로 풀어봐요.</p>
        <Button asChild className="mt-4">
          <Link to="/">무료 타로 보러 가기</Link>
        </Button>
      </section>
    </main>
  );
}
