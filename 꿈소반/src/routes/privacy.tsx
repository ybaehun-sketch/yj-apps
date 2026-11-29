import { createFileRoute, Link } from "@tanstack/react-router";
import { useDocMeta, useT } from "@/lib/guide-lang-context";

const T = "개인정보처리방침 — 꿈소반";
const D = "꿈소반의 익명·비저장 원칙과 개인정보 및 쿠키 처리 방침 안내입니다.";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://dreamsoban.app/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  const t = useT();
  useDocMeta("privMetaTitle", "privMetaDesc");
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">{t.backHome}</Link>
      <h1 className="mt-4 font-serif text-3xl font-bold">{t.privH1}</h1>
      <p className="mt-1 text-xs text-muted-foreground">{t.effective}</p>
      <dl className="glass mt-8 space-y-6 rounded-3xl p-6 text-sm leading-relaxed">
        {t.priv.map(([heading, body]) => (
          <div key={heading}>
            <dt className="font-semibold text-foreground">{heading}</dt>
            <dd className="mt-1.5 text-muted-foreground">{body}</dd>
          </div>
        ))}
        <div>
          <dt className="font-semibold text-foreground">{t.priv4Title}</dt>
          <dd className="mt-1.5 text-muted-foreground">
            {t.priv4[0]}{" "}
            <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {t.priv4[1]}
            </a>
            {t.priv4[2]}{" "}
            <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {t.priv4[3]}
            </a>
            {t.priv4[4]}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-foreground">{t.priv5Title}</dt>
          <dd className="mt-1.5 text-muted-foreground">{t.priv5}</dd>
        </div>
      </dl>
    </main>
  );
}
