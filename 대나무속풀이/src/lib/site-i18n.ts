// 사이트 전체 다국어 사전 진입점 (ko / en / ja / zh-TW).
// 컴포넌트에서는 story-lang-context 의 useT() 를 쓰고, 서버/순수 함수에서는 getDict(lang) 를 쓴다.
import type { StoryLang } from "./story-i18n";
import { ko, type Dict } from "./i18n/dict.ko";
import { en } from "./i18n/dict.en";
import { ja } from "./i18n/dict.ja";
import { zhTW } from "./i18n/dict.zh-tw";

export type { Dict };
export type SiteLang = StoryLang;
export const SITE_LANGS: SiteLang[] = ["ko", "en", "ja", "zh-TW"];

const DICTS: Record<SiteLang, Dict> = { ko, en, ja, "zh-TW": zhTW };

export function isSiteLang(v: unknown): v is SiteLang {
  return typeof v === "string" && (SITE_LANGS as string[]).includes(v);
}

export function getDict(lang: SiteLang | undefined | null): Dict {
  return DICTS[lang && isSiteLang(lang) ? lang : "ko"];
}

/** 기기(브라우저) 언어로 기본 언어 추측. 저장된 선택이 없을 때만 사용. */
export function detectDeviceLang(): SiteLang {
  if (typeof navigator === "undefined") return "ko";
  const n = (navigator.language || navigator.languages?.[0] || "").toLowerCase();
  if (n.startsWith("ko")) return "ko";
  if (n.startsWith("ja")) return "ja";
  if (n.startsWith("zh")) return "zh-TW";
  return "en";
}

/** AI 답변에 지시할 언어 이름 (프롬프트용). */
export const LANG_NAME_FOR_PROMPT: Record<SiteLang, string> = {
  ko: "Korean (한국어)",
  en: "English",
  ja: "Japanese (日本語)",
  "zh-TW": "Traditional Chinese as used in Taiwan (繁體中文・台灣用語)",
};
