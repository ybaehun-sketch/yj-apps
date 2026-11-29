import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  guideListPathForLang,
  guidePathForLang,
  parseGuideSlug,
  type GuideLang,
} from "./guide-i18n";
import { detectDeviceLang, HTML_LANG, SITE_DICT, type SiteDict } from "./site-i18n";

export const LANG_LABELS: Record<GuideLang, { label: string; flag: string }> = {
  ko: { label: "한국어", flag: "🇰🇷" },
  en: { label: "English", flag: "🇺🇸" },
  ja: { label: "日本語", flag: "🇯🇵" },
  "zh-TW": { label: "繁體中文", flag: "🇹🇼" },
};

const SUPPORTED: GuideLang[] = ["ko", "en", "ja", "zh-TW"];
const STORAGE_KEY = "dreamsoban_lang";

interface Ctx {
  lang: GuideLang;
  setLang: (l: GuideLang, opts?: { navigate?: boolean }) => void;
}

const GuideLangContext = createContext<Ctx>({
  lang: "ko",
  setLang: () => {},
});

function detectLangFromPath(pathname: string): GuideLang | null {
  if (pathname.startsWith("/en/guide")) return "en";
  if (pathname.startsWith("/ja/guide")) return "ja";
  if (pathname.startsWith("/zh-tw/guide")) return "zh-TW";
  if (pathname.startsWith("/guide")) return "ko";
  return null;
}

export function GuideLangProvider({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [lang, setLangState] = useState<GuideLang>(() => detectLangFromPath(pathname) ?? "ko");

  useEffect(() => {
    const pathLang = detectLangFromPath(pathname);
    if (pathLang) {
      setLangState(pathLang);
      try {
        localStorage.setItem(STORAGE_KEY, pathLang);
      } catch {
        // ignore
      }
      return;
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as GuideLang | null;
      if (saved && SUPPORTED.includes(saved)) {
        setLangState(saved);
      } else {
        // 처음 방문: 기기 언어를 자동 감지
        setLangState(detectDeviceLang());
      }
    } catch {
      setLangState(detectDeviceLang());
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof document !== "undefined") document.documentElement.lang = HTML_LANG[lang];
  }, [lang]);

  const setLang = (next: GuideLang, opts?: { navigate?: boolean }) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
    if (opts?.navigate !== false) {
      const m = pathname.match(/^\/(?:en|ja|zh-tw)?\/?guide(?:\/([^/]+))?/);
      if (m) {
        const slugPart = m[1];
        if (slugPart) {
          const { baseSlug } = parseGuideSlug(slugPart);
          void navigate({ to: guidePathForLang(baseSlug, next) });
        } else {
          void navigate({ to: guideListPathForLang(next) });
        }
      }
    }
  };

  return (
    <GuideLangContext.Provider value={{ lang, setLang }}>
      {children}
    </GuideLangContext.Provider>
  );
}

export function useGuideLang() {
  return useContext(GuideLangContext);
}

/** 현재 선택된 언어의 사이트 문구 사전 */
export function useT(): SiteDict {
  const { lang } = useGuideLang();
  return SITE_DICT[lang];
}

/** 페이지 제목/설명을 선택 언어로 갱신 (서버 렌더 기본값은 한국어) */
export function useDocMeta(titleKey: keyof SiteDict, descKey: keyof SiteDict) {
  const t = useT();
  const title = t[titleKey] as string;
  const desc = t[descKey] as string;
  useEffect(() => {
    document.title = title;
    const set = (sel: string, val: string) => document.querySelector(sel)?.setAttribute("content", val);
    set('meta[name="description"]', desc);
    set('meta[property="og:title"]', title);
    set('meta[property="og:description"]', desc);
  }, [title, desc]);
}

export function LanguageSelector() {
  const { lang, setLang } = useGuideLang();
  const [open, setOpen] = useState(false);
  const t = useT();

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t.langAria}
        className="flex items-center gap-1.5 rounded-full border border-border/80 bg-card/60 px-2.5 py-1 text-xs font-medium text-foreground/80 transition-colors hover:bg-accent hover:text-foreground"
      >
        <span>{LANG_LABELS[lang].flag}</span>
        <span className="hidden sm:inline">{LANG_LABELS[lang].label}</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-1.5 w-32 origin-top-right rounded-xl border border-border bg-popover p-1 shadow-lg ring-1 ring-black/5 animate-in fade-in zoom-in-95">
            {SUPPORTED.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => {
                  setLang(l);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                  lang === l ? "bg-primary/10 font-bold text-primary" : "text-popover-foreground hover:bg-accent"
                }`}
              >
                <span>{LANG_LABELS[l].flag}</span>
                <span>{LANG_LABELS[l].label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
