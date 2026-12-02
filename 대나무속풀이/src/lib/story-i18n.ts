export type StoryLang = "ko" | "en" | "ja" | "zh-TW";

const SUFFIX_TO_LANG: Record<string, StoryLang> = {
  "--en": "en",
  "--ja": "ja",
  "--zh-tw": "zh-TW",
};

const LANG_TO_SUFFIX: Record<StoryLang, string> = {
  ko: "",
  en: "--en",
  ja: "--ja",
  "zh-TW": "--zh-tw",
};

const LANG_TO_PREFIX: Record<StoryLang, string> = {
  ko: "",
  en: "/en",
  ja: "/ja",
  "zh-TW": "/zh-tw",
};

export function parseStorySlug(slug: string): { baseSlug: string; postLang: StoryLang } {
  const lower = slug.toLowerCase();
  for (const [suffix, lang] of Object.entries(SUFFIX_TO_LANG)) {
    if (lower.endsWith(suffix)) {
      return {
        baseSlug: slug.slice(0, slug.length - suffix.length),
        postLang: lang,
      };
    }
  }
  return { baseSlug: slug, postLang: "ko" };
}

export function resolveStorySlugForLang(slug: string, lang: StoryLang): string {
  const { baseSlug } = parseStorySlug(slug);
  return `${baseSlug}${LANG_TO_SUFFIX[lang]}`;
}

export function storyListPathForLang(lang: StoryLang): string {
  return `${LANG_TO_PREFIX[lang]}/story`;
}

export function storyPathForLang(slug: string, lang: StoryLang): string {
  const { baseSlug } = parseStorySlug(slug);
  return `${LANG_TO_PREFIX[lang]}/story/${baseSlug}`;
}

export function selectLocalizedStories<T extends { slug: string; created_at?: string }>(
  stories: T[],
  lang: StoryLang,
): T[] {
  const groups = new Map<string, Partial<Record<StoryLang, T>>>();
  const order: string[] = [];

  for (const s of stories) {
    const { baseSlug, postLang } = parseStorySlug(s.slug);
    let bucket = groups.get(baseSlug);
    if (!bucket) {
      bucket = {};
      groups.set(baseSlug, bucket);
      order.push(baseSlug);
    }
    bucket[postLang] = s;
  }

  const result: T[] = [];
  for (const baseSlug of order) {
    const bucket = groups.get(baseSlug);
    if (!bucket) continue;
    const picked = bucket[lang] ?? bucket.ko;
    if (picked) result.push({ ...picked, slug: baseSlug });
  }
  return result;
}

const RELATED_STOP_WORDS = new Set([
  "대나무숲", "속풀이", "칼럼", "이야기", "방법", "이유", "마음", "정리", "대처법",
  "bamboo", "forest", "column", "columns", "story", "stories", "how", "what", "why", "the", "and", "for", "with", "your", "that", "this", "from",
]);

function tokenizeForRelated(text: string): Set<string> {
  const tokens = new Set<string>();
  const cleaned = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ");
  for (const raw of cleaned.split(/\s+/)) {
    const t = raw.trim();
    if (t.length < 2 || RELATED_STOP_WORDS.has(t)) continue;
    tokens.add(t);
  }
  return tokens;
}

export function selectRelatedStories<
  T extends { slug: string; title: string; description: string | null; created_at: string },
>(
  stories: T[],
  current: { slug: string; title: string; description: string | null },
  lang: StoryLang,
  limit = 4,
): T[] {
  const { baseSlug } = parseStorySlug(current.slug);
  const localized = selectLocalizedStories(stories, lang).filter((s) => s.slug !== baseSlug);
  if (localized.length === 0) return [];

  const titleTokens = tokenizeForRelated(current.title);
  const descTokens = tokenizeForRelated(current.description ?? "");

  return localized
    .map((item) => {
      const itemTitleTokens = tokenizeForRelated(item.title);
      const itemDescTokens = tokenizeForRelated(item.description ?? "");
      let score = 0;
      for (const tok of titleTokens) {
        if (itemTitleTokens.has(tok)) score += 3;
        else if (itemDescTokens.has(tok)) score += 1;
      }
      for (const tok of descTokens) {
        if (itemTitleTokens.has(tok)) score += 2;
        else if (itemDescTokens.has(tok)) score += 1;
      }
      return { item, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.item.created_at.localeCompare(a.item.created_at);
    })
    .slice(0, limit)
    .map((x) => x.item);
}
