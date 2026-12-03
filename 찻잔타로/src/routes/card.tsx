import { QRCodeSVG } from "qrcode.react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { decodeLuckyCardToken } from "@/lib/tarot";
import { useI18n } from "@/lib/i18n";

const APP_URL = "https://teacuptarot.com";

export const Route = createFileRoute("/card")({
  validateSearch: (s: Record<string, unknown>) => ({
    d: typeof s["d"] === "string" ? s["d"] : "",
  }),
  head: ({ match }) => {
    const d = (match.search as { d?: string })?.d ?? "";
    const parsed = decodeLuckyCardToken(d);
    const title = parsed ? `${parsed.action} — 찻잔타로` : "오늘의 행운 카드 — 찻잔타로";
    const desc = parsed
      ? `오늘의 색: ${parsed.color} · 행운 숫자: ${parsed.number} · ${parsed.action}`
      : "찻잔타로에서 오늘의 행운 카드를 확인해 보세요.";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:image", content: d ? `${APP_URL}/api/public/lucky-card.svg?d=${encodeURIComponent(d)}` : `${APP_URL}/og-image.jpg` },
      ],
    };
  },
  component: SharedCardPage,
});

function SharedCardPage() {
  const { d } = Route.useSearch();
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const card = decodeLuckyCardToken(d);

  async function saveImage() {
    if (!ref.current) return;
    try {
      const url = await toPng(ref.current, { pixelRatio: 1080 / ref.current.offsetWidth, cacheBust: true });
      const a = document.createElement("a");
      a.href = url;
      a.download = "teacup-tarot.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success(t("rxSaved"));
    } catch {
      toast.error(t("rxImgError"));
    }
  }

  if (!card) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center px-5 py-16 text-center">
        <p className="font-serif text-xl font-bold">{t("rxScratchTitle")}</p>
        <p className="mt-2 text-sm text-muted-foreground">{t("rxCardPageCta")}</p>
        <Button asChild className="mt-6">
          <Link to="/">{t("rxCardPageCta")}</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-md flex-col items-center px-5 py-8">
      <div
        ref={ref}
        className="rx-paper relative mx-auto flex aspect-[9/16] w-full max-w-[300px] flex-col items-center justify-between overflow-hidden rounded-2xl p-6 text-center text-cocoa shadow-warm"
      >
        <div className="pointer-events-none absolute inset-3 rounded-xl border border-gold/70" />
        <div className="pointer-events-none absolute inset-[18px] rounded-lg border border-gold/30" />
        <div className="relative pt-5">
          <p className="text-[9px] tracking-[0.4em] text-primary">TEACUP TAROT</p>
          <p className="mt-2 font-serif text-[22px] font-bold">{t("rxScratchTitle")}</p>
          <p className="mt-1 text-[10px] tracking-widest opacity-70">{card.date}</p>
        </div>

        <div className="relative flex w-full flex-col items-center justify-center px-2">
          <div className="flex w-full items-center justify-center gap-6">
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-[9px] tracking-widest text-primary">{t("rxLuckyColor")}</span>
              <div className="flex items-center gap-1.5">
                <span
                  className="size-3.5 shrink-0 rounded-full border border-cocoa/20"
                  style={{ backgroundColor: card.colorHex }}
                />
                <span className="font-serif text-[15px] font-bold">{card.color}</span>
              </div>
            </div>
            <span className="h-8 w-px bg-gold/45" />
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-[9px] tracking-widest text-primary">{t("rxLuckyNumber")}</span>
              <span className="font-serif text-[20px] font-bold leading-none">{card.number}</span>
            </div>
          </div>

          <div className="mt-5 w-full">
            <div className="mx-auto mb-3.5 h-px w-16 bg-gold/60" />
            <p className="mb-1.5 text-[9px] tracking-[0.25em] text-primary">{t("rxLuckyActionLabel")}</p>
            <p className="min-h-14 font-serif text-[16px] font-bold leading-relaxed">“{card.action}”</p>
            <div className="mx-auto mt-3.5 h-px w-16 bg-gold/60" />
          </div>
        </div>

        <div className="relative flex flex-col items-center gap-1 pb-4">
          <div className="rounded-md bg-card p-1">
            <QRCodeSVG value={APP_URL} size={46} bgColor="transparent" fgColor="currentColor" className="text-cocoa" />
          </div>
          <span className="text-[9px] font-semibold tracking-tight text-primary">{t("rxVisitLink")}</span>
        </div>
      </div>

      <div className="mt-5 flex w-full max-w-[300px] flex-col gap-2">
        <Button asChild className="w-full">
          <Link to="/">{t("rxCardPageCta")}</Link>
        </Button>
        <Button variant="outline" className="w-full" onClick={() => void saveImage()}>
          {t("rxSaveImage")}
        </Button>
      </div>
    </main>
  );
}
