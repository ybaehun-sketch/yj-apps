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
