import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/story-lang-context";

const TITLE = "서비스 소개 — 대나무숲 속풀이";
const DESC = "회원가입 없이, 저장 없이 답답한 마음을 털어놓고 태우는 익명 AI 속풀이 공간입니다.";

export const Route = createFileRoute("/about")({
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
    links: [{ rel: "canonical", href: "https://bambooforest.app/about" }],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { t } = useT();
  useEffect(() => {
    document.title = t.about.title;
  }, [t.about.title]);
  return (
    <main className="mx-auto max-w-2xl space-y-8 px-5 py-10 pb-16">
      <div>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
          {t.about.back}
        </Link>
        <h1 className="mt-4 font-serif text-3xl font-bold">{t.about.h1}</h1>
        <p className="mt-2 text-muted-foreground">{t.about.desc}</p>
      </div>

      <section className="space-y-3 rounded-3xl border border-border bg-card/70 p-6 text-sm leading-relaxed text-muted-foreground">
        <h2 className="font-serif text-lg font-bold text-foreground">{t.about.h2a}</h2>
        <ul className="list-disc space-y-2 pl-5">
          {t.about.points.map((p) => (
            <li key={p.b}><strong className="text-foreground">{p.b}</strong> {p.t}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-2 rounded-3xl border border-border bg-card/70 p-6 text-sm leading-relaxed text-muted-foreground">
        <h2 className="font-serif text-lg font-bold text-foreground">{t.about.h2b}</h2>
        <p>{t.about.p1}</p>
        <p>{t.about.p2}</p>
      </section>

      <div className="flex justify-center">
        <Button asChild size="lg">
          <Link to="/">{t.about.cta}</Link>
        </Button>
      </div>
    </main>
  );
}
