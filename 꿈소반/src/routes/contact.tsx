import { createFileRoute, Link } from "@tanstack/react-router";
import { useDocMeta, useT } from "@/lib/guide-lang-context";

const T = "문의하기 — 꿈소반";
const D = "꿈소반 운영팀(와이제이 스튜디오) 연락처 및 이용 문의 안내입니다.";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://dreamsoban.app/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const t = useT();
  useDocMeta("contactMetaTitle", "contactMetaDesc");
  return (
    <main className="mx-auto max-w-2xl space-y-8 px-5 py-10">
      <div>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">{t.backHome}</Link>
        <h1 className="mt-4 font-serif text-3xl font-bold">{t.contactH1}</h1>
        <p className="mt-2 text-muted-foreground">
          {t.contactLead}
        </p>
      </div>

      <section className="glass space-y-4 rounded-3xl p-6 text-sm leading-relaxed">
        <h2 className="font-serif text-lg font-bold">{t.contactSection}</h2>
        <dl className="space-y-2.5 text-muted-foreground">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
            <dt className="w-28 shrink-0 font-semibold text-foreground">{t.contactOperator}</dt>
            <dd>{t.operator}</dd>
          </div>
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
            <dt className="w-28 shrink-0 font-semibold text-foreground">{t.contactEmail}</dt>
            <dd>
              <a href="mailto:contact@yjstudio.app" className="font-medium text-moon underline underline-offset-4">
                contact@yjstudio.app
              </a>
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
            <dt className="w-28 shrink-0 font-semibold text-foreground">{t.contactSite}</dt>
            <dd>https://dreamsoban.app</dd>
          </div>
        </dl>
        <p className="pt-2 text-xs text-muted-foreground">
          {t.contactNote}
        </p>
      </section>
    </main>
  );
}
