import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useT } from "@/lib/story-lang-context";

const TITLE = "문의하기 — 대나무숲 속풀이";
const DESC = "대나무숲 속풀이 운영팀(와이제이 스튜디오) 연락처 및 문의 안내입니다.";

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://bambooforest.app/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { t } = useT();
  useEffect(() => {
    document.title = t.contact.title;
  }, [t.contact.title]);
  return (
    <main className="mx-auto max-w-2xl space-y-8 px-5 py-10 pb-16">
      <div>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
          {t.contact.back}
        </Link>
        <h1 className="mt-4 font-serif text-3xl font-bold">{t.contact.h1}</h1>
        <p className="mt-2 text-muted-foreground">
          {t.contact.intro}
        </p>
      </div>

      <section className="space-y-4 rounded-3xl border border-border bg-card/70 p-6 text-sm leading-relaxed">
        <h2 className="font-serif text-lg font-bold">{t.contact.h2}</h2>
        <dl className="space-y-2.5 text-muted-foreground">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
            <dt className="w-28 shrink-0 font-semibold text-foreground">{t.contact.operator}</dt>
            <dd>{t.company}</dd>
          </div>
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
            <dt className="w-28 shrink-0 font-semibold text-foreground">{t.contact.email}</dt>
            <dd>
              <a href="mailto:contact@yjstudio.app" className="font-medium text-primary underline underline-offset-4">
                contact@yjstudio.app
              </a>
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
            <dt className="w-28 shrink-0 font-semibold text-foreground">{t.contact.site}</dt>
            <dd>https://bambooforest.app</dd>
          </div>
        </dl>
        <p className="pt-2 text-xs text-muted-foreground">
          {t.contact.note}
        </p>
      </section>
    </main>
  );
}
