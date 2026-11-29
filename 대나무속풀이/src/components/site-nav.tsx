import { Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { LanguageSelector, useT } from "@/lib/story-lang-context";
import { storyListPathForLang } from "@/lib/story-i18n";

export function SiteNav() {
  const { t, lang } = useT();
  return (
    <nav aria-label={t.nav.aria} className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-3 text-sm">
        <Link to="/" className="font-display font-bold text-primary">{t.brandNav}</Link>
        <div className="flex items-center gap-3 sm:gap-4">
          <LanguageSelector />
          <Link to="/" activeOptions={{ exact: true }} activeProps={{ className: "text-foreground font-semibold" }} className="text-muted-foreground hover:text-foreground">{t.nav.home}</Link>
          <Link to="/about" activeProps={{ className: "text-foreground font-semibold" }} className="text-muted-foreground hover:text-foreground">{t.nav.about}</Link>
          <Link to={storyListPathForLang(lang)} activeProps={{ className: "text-foreground font-semibold" }} className="text-muted-foreground hover:text-foreground">{t.nav.column}</Link>
          <Dialog>
            <DialogTrigger className="text-muted-foreground hover:text-foreground">{t.nav.howto}</DialogTrigger>
            <DialogContent className="max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t.nav.howtoTitle}</DialogTitle>
                <DialogDescription>{t.nav.howtoDesc}</DialogDescription>
              </DialogHeader>
              <ol className="space-y-4">
                {t.nav.steps.map((s) => (
                  <li key={s.title}>
                    <p className="font-semibold text-foreground">{s.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                  </li>
                ))}
              </ol>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </nav>
  );
}
