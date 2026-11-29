import { Link } from "@tanstack/react-router";
import { useT } from "@/lib/guide-lang-context";

export function Footer() {
  const t = useT();
  return (
    <footer className="relative z-10 mx-auto mt-16 max-w-3xl border-t border-border/50 px-4 pb-12 pt-6 text-center text-xs text-muted-foreground">
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
        <Link to="/about" className="underline-offset-4 hover:text-foreground hover:underline">
          {t.footAbout}
        </Link>
        <Link to="/guide" className="underline-offset-4 hover:text-foreground hover:underline">
          {t.footGuide}
        </Link>
        <Link to="/contact" className="underline-offset-4 hover:text-foreground hover:underline">
          {t.footContact}
        </Link>
        <Link to="/terms" className="underline-offset-4 hover:text-foreground hover:underline">
          {t.footTerms}
        </Link>
        <Link to="/privacy" className="font-semibold underline-offset-4 hover:text-foreground hover:underline">
          {t.footPrivacy}
        </Link>
      </div>
      <p className="mt-3 opacity-80">{t.footDisclaimer}</p>
      <p className="mt-1.5 opacity-70">
        {t.footCopy}{" "}
        <a href="mailto:contact@yjstudio.app" className="underline-offset-2 hover:underline">
          contact@yjstudio.app
        </a>
      </p>
    </footer>
  );
}
