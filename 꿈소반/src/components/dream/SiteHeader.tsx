import { Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { LanguageSelector, useGuideLang, useT } from "@/lib/guide-lang-context";
import { guideListPathForLang } from "@/lib/guide-i18n";

const item = "rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-background/40 hover:text-foreground";

export function SiteHeader() {
  const { lang } = useGuideLang();
  const t = useT();
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/60 backdrop-blur-md">
      <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-2.5">
        <Link to="/" className="font-serif text-lg text-foreground">🌙 {t.brand}</Link>
        <div className="flex items-center gap-1">
          <LanguageSelector />
          <Link to="/" className={item} activeProps={{ className: `${item} text-foreground` }} activeOptions={{ exact: true }}>{t.navHome}</Link>
          <Link to="/about" className={item} activeProps={{ className: `${item} text-foreground` }}>{t.navAbout}</Link>
          <Link to={guideListPathForLang(lang)} className={item} activeProps={{ className: `${item} text-foreground` }}>{t.navGuide}</Link>
          <Dialog>
            <DialogTrigger className={item}>{t.navHowTo}</DialogTrigger>
            <DialogContent className="glass max-h-[80vh] overflow-y-auto text-foreground">
              <DialogHeader><DialogTitle className="font-serif">{t.howToTitle}</DialogTitle></DialogHeader>
              <ol className="space-y-3 text-base leading-relaxed text-muted-foreground">
                {t.howTo.map(([h, b]) => (
                  <li key={h}><b className="text-foreground">{h}</b> — {b}</li>
                ))}
              </ol>
            </DialogContent>
          </Dialog>
        </div>
      </nav>
    </header>
  );
}
