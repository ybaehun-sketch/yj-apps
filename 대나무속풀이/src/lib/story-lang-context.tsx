import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  parseStorySlug,
  storyListPathForLang,
  storyPathForLang,
  type StoryLang,
} from "./story-i18n";
import { detectDeviceLang, getDict, isSiteLang } from "./site-i18n";

export const LANG_LABELS: Record<StoryLang, { label: string; flag: string }> = {
  ko: { label: "한국어", flag: "🇰🇷" },
  en: { label: "English", flag: "🇺🇸" },
  ja: { label: "日本語", flag: "🇯🇵" },
  "zh-TW": { label: "繁體中文", flag: "🇹🇼" },
};

const SUPPORTED: StoryLang[] = ["ko", "en", "ja", "zh-TW"];
const STORAGE_KEY = "bambooforest_lang";

interface Ctx {
  lang: StoryLang;
  setLang: (l: StoryLang, opts?: { navigate?: boolean }) => void;
}

const StoryLangContext = createContext<Ctx>({
  lang: "ko",
  setLang: () => {},
});

function detectLangFromPath(pathname: string): StoryLang | null {
  if (pathname.startsWith("/en/story")) return "en";
  if (pathname.startsWith("/ja/story")) return "ja";
  if (pathname.startsWith("/zh-tw/story")) return "zh-TW";
  if (pathname.startsWith("/story")) return "ko";
  return null;
}

export function StoryLangProvider({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [lang, setLangState] = useState<StoryLang>(() => detectLangFromPath(pathname) ?? "ko");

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
      const saved = localStorage.getItem(STORAGE_KEY);
      if (isSiteLang(saved)) {
        setLangState(saved);
      } else {
        setLangState(detectDeviceLang());
      }
    } catch {
      // ignore
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof document !== "undefined") document.documentElement.lang = getDict(lang).htmlLang;
  }, [lang]);

  const setLang = (next: StoryLang, opts?: { navigate?: boolean }) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
    if (opts?.navigate !== false) {
      const m = pathname.match(/^\/(?:en|ja|zh-tw)?\/?story(?:\/([^/]+))?/);
      if (m) {
        const slugPart = m[1];
        if (slugPart) {
          const { baseSlug } = parseStorySlug(slugPart);
          void navigate({ to: storyPathForLang(baseSlug, next) });
        } else {
          void navigate({ to: storyListPathForLang(next) });
        }
      }
    }
  };

  return (
    <StoryLangContext.Provider value={{ lang, setLang }}>
      {children}
    </StoryLangContext.Provider>
  );
}

export function useStoryLang() {
  return useContext(StoryLangContext);
}

/** 현재 언어의 번역 사전. const { t, lang } = useT(); t.home.submit */
export function useT() {
  const { lang } = useStoryLang();
  return { t: getDict(lang), lang };
}

export function LanguageSelector() {
  const { lang, setLang } = useStoryLang();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={getDict(lang).langAria}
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
