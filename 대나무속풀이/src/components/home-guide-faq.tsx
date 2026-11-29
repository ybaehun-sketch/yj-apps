import { useT } from "@/lib/story-lang-context";

export function HomeGuideFaq() {
  const { t } = useT();
  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="home-how-to" className="flex flex-col gap-4">
        <div>
          <h2 id="home-how-to" className="font-display text-2xl font-bold">
            {t.faq.howtoTitle}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.faq.howtoDesc}
          </p>
        </div>
        <ol className="grid gap-3 sm:grid-cols-2">
          {t.faq.steps.map((item, idx) => (
            <li
              key={item.title}
              className="rounded-2xl border border-border bg-card/70 p-5"
            >
              <span className="text-xs font-bold tracking-widest text-primary">
                {t.faq.step} {String(idx + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-1 font-serif text-lg font-bold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="home-faq" className="flex flex-col gap-4">
        <div>
          <h2 id="home-faq" className="font-display text-2xl font-bold">
            {t.faq.title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.faq.desc}
          </p>
        </div>
        <dl className="flex flex-col gap-3">
          {t.faq.items.map((item) => (
            <div
              key={item.q}
              className="rounded-2xl border border-border bg-card/70 p-5"
            >
              <dt className="font-serif text-base font-bold text-foreground">
                Q. {item.q}
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.a}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
