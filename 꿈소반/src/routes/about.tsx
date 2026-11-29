import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useDocMeta, useT } from "@/lib/guide-lang-context";

const T = "서비스 소개 — 꿈소반";
const D = "회원가입 없이 100% 익명으로 전통 해몽과 현대 심리학 시선으로 꿈을 풀어주는 AI 꿈해몽 서비스, 꿈소반을 소개합니다.";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://dreamsoban.app/about" }],
  }),
  component: AboutPage,
});

function AboutPage() {
  const t = useT();
  useDocMeta("aboutMetaTitle", "aboutMetaDesc");
  return (
    <main className="mx-auto max-w-2xl space-y-8 px-5 py-10">
      <div>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">{t.backHome}</Link>
        <h1 className="mt-4 font-serif text-3xl font-bold">{t.aboutH1}</h1>
        <p className="mt-2 text-muted-foreground">{t.aboutLead}</p>
      </div>

      <section className="glass space-y-3 rounded-3xl p-6 text-sm leading-relaxed text-muted-foreground">
        <h2 className="font-serif text-lg font-bold text-foreground">{t.aboutFeatTitle}</h2>
        <ul className="list-disc space-y-2 pl-5">
          {t.aboutFeat.map(([label, desc]) => (
            <li key={label}><strong className="text-foreground">{label}</strong> {desc}</li>
          ))}
        </ul>
      </section>

      <section className="glass space-y-2 rounded-3xl p-6 text-sm leading-relaxed text-muted-foreground">
        <h2 className="font-serif text-lg font-bold text-foreground">{t.aboutDiscTitle}</h2>
        <p>{t.aboutDisc1}</p>
        <p>{t.aboutDisc2}</p>
      </section>

      <div className="flex justify-center">
        <Button asChild size="lg" className="rounded-full bg-moon-gradient text-primary-foreground">
          <Link to="/">{t.aboutCta}</Link>
        </Button>
      </div>
    </main>
  );
}
