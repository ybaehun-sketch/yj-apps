import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useT } from "@/lib/story-lang-context";

const TITLE = "이용약관 — 대나무숲 속풀이";
const DESC = "대나무숲 속풀이 서비스 이용약관 및 AI 답변 면책 안내입니다.";

export const Route = createFileRoute("/terms")({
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
  component: TermsPage,
});

function TermsPage() {
  const { t } = useT();
  useEffect(() => {
    document.title = t.terms.title;
  }, [t.terms.title]);
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 pb-16">
      <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
        {t.terms.back}
      </Link>
      <h1 className="mt-4 font-serif text-3xl font-bold">{t.terms.h1}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t.terms.desc}</p>

      <dl className="mt-8 flex flex-col gap-6 rounded-3xl border border-border bg-card/70 p-6 text-sm leading-relaxed">
        {t.terms.items.map(([heading, body]) => (
          <div key={heading}>
            <dt className="font-semibold text-primary">{heading}</dt>
            <dd className="mt-1.5 text-muted-foreground">{body}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex items-center justify-between text-xs text-muted-foreground">
        <span>{t.terms.effective}</span>
        <Link to="/privacy" className="text-primary hover:underline">
          {t.terms.other}
        </Link>
      </div>
    </main>
  );
}
