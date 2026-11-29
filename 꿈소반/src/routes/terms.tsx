import { createFileRoute, Link } from "@tanstack/react-router";
import { useDocMeta, useT } from "@/lib/guide-lang-context";

const T = "이용약관 — 꿈소반";
const D = "꿈소반 AI 꿈해몽 서비스 이용약관 및 면책 안내입니다.";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://dreamsoban.app/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  const t = useT();
  useDocMeta("termsMetaTitle", "termsMetaDesc");
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">{t.backHome}</Link>
      <h1 className="mt-4 font-serif text-3xl font-bold">{t.termsH1}</h1>
      <p className="mt-1 text-xs text-muted-foreground">{t.effective}</p>
      <dl className="glass mt-8 space-y-6 rounded-3xl p-6 text-sm leading-relaxed">
        {t.terms.map(([heading, body]) => (
          <div key={heading}>
            <dt className="font-semibold text-foreground">{heading}</dt>
            <dd className="mt-1.5 text-muted-foreground">{body}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
