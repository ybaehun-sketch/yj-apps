import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { storiesQuery } from "@/lib/stories-query";
import { selectLocalizedStories, storyListPathForLang, storyPathForLang } from "@/lib/story-i18n";
import { useStoryLang } from "@/lib/story-lang-context";

export function LatestStories() {
  const { lang } = useStoryLang();
  const { data = [] } = useQuery(storiesQuery);
  const items = selectLocalizedStories(data, lang).slice(0, 8);
  const locale = lang === "ja" ? "ja-JP" : lang === "zh-TW" ? "zh-TW" : lang === "en" ? "en-US" : "ko-KR";
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="latest-stories" className="flex flex-col gap-4">
      <div className="flex items-end justify-between">
        <h2 id="latest-stories" className="font-display text-2xl font-bold">속이 뻥 뚫리는 속풀이 칼럼</h2>
        <Link to={storyListPathForLang(lang)} className="text-sm text-primary hover:underline">전체 보기 →</Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((g) => (
          <li key={g.slug}>
            <Link to={storyPathForLang(g.slug, lang)} className="flex h-full flex-col rounded-2xl border border-border bg-card/70 p-5 transition hover:border-primary">
              <h3 className="font-serif text-lg font-bold leading-snug">{g.title}</h3>
              {g.description && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{g.description}</p>}
              <p className="mt-auto pt-3 text-xs text-muted-foreground">{new Date(g.created_at).toLocaleDateString(locale, { timeZone: "Asia/Seoul" })}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
