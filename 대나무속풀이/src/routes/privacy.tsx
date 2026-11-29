import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useT } from "@/lib/story-lang-context";

const TITLE = "개인정보처리방침 — 대나무숲 속풀이";
const DESC = "대나무숲 속풀이의 비저장 익명 원칙과 개인정보처리방침 안내입니다.";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  const { t } = useT();
  useEffect(() => {
    document.title = t.privacy.title;
  }, [t.privacy.title]);
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 pb-16">
      <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
        {t.privacy.back}
      </Link>
      <h1 className="mt-4 font-serif text-3xl font-bold">{t.privacy.h1}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t.privacy.desc}</p>

      <dl className="mt-8 flex flex-col gap-6 rounded-3xl border border-border bg-card/70 p-6 text-sm leading-relaxed">
        {t.privacy.items.map(([heading, body]) => (
          <div key={heading}>
            <dt className="font-semibold text-primary">{heading}</dt>
            <dd className="mt-1.5 text-muted-foreground">{body}</dd>
          </div>
        ))}
        <div>
          <dt className="font-semibold text-primary">{t.privacy.adsHeading}</dt>
          <dd className="mt-1.5 text-muted-foreground">
            {t.privacy.adsA}{" "}
            <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {t.privacy.adsLink1}
            </a>
            {t.privacy.adsB}{" "}
            <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {t.privacy.adsLink2}
            </a>
            {t.privacy.adsC}
          </dd>
        </div>
      </dl>

      <div className="mt-6 flex items-center justify-between text-xs text-muted-foreground">
        <span>{t.privacy.effective}</span>
        <Link to="/terms" className="text-primary hover:underline">
          {t.privacy.other}
        </Link>
      </div>
    </main>
  );
}
