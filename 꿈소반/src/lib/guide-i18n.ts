export type GuideLang = "ko" | "en" | "ja" | "zh-TW";

const SUFFIX_TO_LANG: Record<string, GuideLang> = {
  "--en": "en",
  "--ja": "ja",
  "--zh-tw": "zh-TW",
};

const LANG_TO_SUFFIX: Record<GuideLang, string> = {
  ko: "",
  en: "--en",
  ja: "--ja",
  "zh-TW": "--zh-tw",
};

const LANG_TO_PREFIX: Record<GuideLang, string> = {
  ko: "",
  en: "/en",
  ja: "/ja",
  "zh-TW": "/zh-tw",
};

export function parseGuideSlug(slug: string): { baseSlug: string; postLang: GuideLang } {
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

export function resolveGuideSlugForLang(slug: string, lang: GuideLang): string {
  const { baseSlug } = parseGuideSlug(slug);
  return `${baseSlug}${LANG_TO_SUFFIX[lang]}`;
}

export function guideListPathForLang(lang: GuideLang): string {
  return `${LANG_TO_PREFIX[lang]}/guide`;
}

export function guidePathForLang(slug: string, lang: GuideLang): string {
  const { baseSlug } = parseGuideSlug(slug);
  return `${LANG_TO_PREFIX[lang]}/guide/${baseSlug}`;
}

export function selectLocalizedGuides<T extends { slug: string; created_at?: string }>(
  guides: T[],
  lang: GuideLang,
): T[] {
  const groups = new Map<string, Partial<Record<GuideLang, T>>>();
  const order: string[] = [];

  for (const g of guides) {
    const { baseSlug, postLang } = parseGuideSlug(g.slug);
    let bucket = groups.get(baseSlug);
    if (!bucket) {
      bucket = {};
      groups.set(baseSlug, bucket);
      order.push(baseSlug);
    }
    bucket[postLang] = g;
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
