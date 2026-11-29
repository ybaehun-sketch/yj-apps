import { Link } from "@tanstack/react-router";
import { storyListPathForLang } from "@/lib/story-i18n";
import { useT } from "@/lib/story-lang-context";

export function LegalFooter() {
  const { t, lang } = useT();
  return (
    <footer className="mx-auto mt-12 flex max-w-3xl flex-col items-center gap-2 border-t border-border/50 px-5 pb-10 pt-6 text-center text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <Link to="/about" className="underline-offset-4 hover:text-foreground hover:underline">
          {t.footer.about}
        </Link>
        <span aria-hidden>·</span>
        <Link to={storyListPathForLang(lang)} className="underline-offset-4 hover:text-foreground hover:underline">
          {t.footer.column}
        </Link>
        <span aria-hidden>·</span>
        <Link to="/contact" className="underline-offset-4 hover:text-foreground hover:underline">
          {t.footer.contact}
        </Link>
        <span aria-hidden>·</span>
        <Link to="/terms" className="underline-offset-4 hover:text-foreground hover:underline">
          {t.footer.terms}
        </Link>
        <span aria-hidden>·</span>
        <Link to="/privacy" className="font-semibold underline-offset-4 hover:text-foreground hover:underline">
          {t.footer.privacy}
        </Link>
      </div>
      <p>{t.footer.disclaimer}</p>
      <p>
        © 2026 {t.company}. {t.footer.rights} ·{" "}
        <a href="mailto:contact@yjstudio.app" className="underline-offset-2 hover:underline">
          contact@yjstudio.app
        </a>
      </p>
    </footer>
  );
}
