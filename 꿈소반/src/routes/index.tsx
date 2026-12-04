import { createFileRoute, Link } from "@tanstack/react-router";
import { listGuides } from "@/lib/guides.functions";
import { guideListPathForLang, guidePathForLang, selectLocalizedGuides } from "@/lib/guide-i18n";
import { useGuideLang, useT, useDocMeta } from "@/lib/guide-lang-context";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { FREE_DAILY_LIMIT, MAX_DAILY_LIMIT, getUsedToday, recordUse } from "@/lib/daily-limit";
import { toast } from "sonner";
import { Loader2, ExternalLink, Share2, Copy, Download } from "lucide-react";
import { toPng } from "html-to-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Toaster } from "@/components/ui/sonner";
import { interpretDream, type FirstReading } from "@/lib/dream.functions";
import { sfx } from "@/lib/sfx";
import { StarField } from "@/components/dream/StarField";
import { AdModal } from "@/components/dream/AdModal";
import { EnergyGauge } from "@/components/dream/EnergyGauge";
import { LottoScratch, formatLottoText, pickLottoForLang, type LottoPick } from "@/components/dream/LottoScratch";

const TITLE = "꿈소반 — 심층 꿈풀이 · 무의식이 보낸 꿈의 암호 해독";
const DESC = "회원가입 없이 100% 무료·익명. 전통 해몽과 현대 심리학으로 어젯밤 꿈을 풀고, 재미로 받아보는 행운의 로또 번호까지.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://dreamsoban.app/" }],
  }),
  loader: async () => await listGuides(),
  component: Index,
});

const TAROT_URL = "https://teacuptarot.com";

const SNS_IDS = [
  { id: "instagram", icon: "📸" },
  { id: "kakao", icon: "💬" },
  { id: "x", icon: "✖️" },
  { id: "facebook", icon: "📘" },
  { id: "threads", icon: "🧵" },
  { id: "band", icon: "🟢" },
  { id: "copy", icon: "🔗" },
] as const;

function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`glass animate-rise rounded-3xl p-5 sm:p-7 ${className}`}>{children}</section>;
}

function Index() {
  const { lang } = useGuideLang();
  const t = useT();
  useDocMeta("metaHomeTitle", "metaHomeDesc");
  const interpret = useServerFn(interpretDream);
  const allGuides = Route.useLoaderData();
  const guides = selectLocalizedGuides(allGuides, lang).slice(0, 8);

  const [dream, setDream] = useState("");
  const [loading, setLoading] = useState<"first" | null>(null);
  const [first, setFirst] = useState<FirstReading | null>(null);
  const [gaugeOn, setGaugeOn] = useState(false);
  const [gaugeDone, setGaugeDone] = useState(false);
  const [ad, setAd] = useState<null | "reward" | "decode">(null);
  const [reward, setReward] = useState(false);
  const [lottoPick, setLottoPick] = useState<LottoPick>(() => pickLottoForLang(lang));
  const [lottoRevealed, setLottoRevealed] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [used, setUsed] = useState(0);
  useEffect(() => { setUsed(getUsedToday()); }, []);
  useEffect(() => { setLottoPick(pickLottoForLang(lang)); }, [lang]);
  const exhausted = used >= MAX_DAILY_LIMIT;
  const firstRef = useRef<HTMLDivElement>(null);
  const energyCardRef = useRef<HTMLDivElement>(null);

  const energy = first?.energy ?? 0;
  const isLucky = energy >= 70;

  const scrollTo = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);

  async function executeDecode() {
    if (getUsedToday() >= MAX_DAILY_LIMIT) { setUsed(MAX_DAILY_LIMIT); return; }
    setLoading("first");
    setFirst(null); setGaugeOn(false); setGaugeDone(false); setReward(false); setLottoRevealed(false);
    setLottoPick(pickLottoForLang(lang));
    try {
      const r = await interpret({ data: { dream, lang } });
      setUsed(recordUse());
      setFirst(r);
      sfx.chime();
      scrollTo("first");
      setTimeout(() => setGaugeOn(true), 400);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(null);
    }
  }

  function onDecode() {
    sfx.tap();
    const currentUsed = getUsedToday();
    if (currentUsed >= MAX_DAILY_LIMIT) { setUsed(MAX_DAILY_LIMIT); return; }
    if (dream.trim().length < 5) { toast(t.toastMoreDream); return; }
    if (currentUsed >= FREE_DAILY_LIMIT) {
      setAd("decode");
      return;
    }
    void executeDecode();
  }

  async function makePng() {
    if (!energyCardRef.current) return null;
    if (!lottoRevealed) {
      setLottoRevealed(true);
      await new Promise((r) => setTimeout(r, 120));
    }
    await document.fonts.ready;
    return toPng(energyCardRef.current, {
      pixelRatio: 3,
      cacheBust: true,
      backgroundColor: "#14102b",
      style: { margin: "0" },
    });
  }

  async function downloadImg() {
    const url = await makePng();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = t.lottoDownloadName;
    a.click();
  }

  async function copyImg() {
    try {
      const url = await makePng();
      if (!url) return;
      const blob = await (await fetch(url)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast(t.toastImgCopied);
    } catch {
      toast(t.toastImgCopyFail);
    }
  }

  async function shareTo(snsId: (typeof SNS_IDS)[number]["id"], label: string) {
    const site = window.location.origin;
    const msg = t.shareMsg(formatLottoText(lottoPick));
    const url = await makePng();
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], t.lottoDownloadName, { type: "image/png" });
    if (snsId !== "copy" && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: t.shareNativeTitle, text: `${msg} ${site}` });
        setShareOpen(false);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    if (snsId === "copy") {
      await navigator.clipboard.writeText(`${msg} ${site}`);
      toast(t.toastLinkCopied);
      setShareOpen(false);
      return;
    }
    await downloadImg();
    const e = encodeURIComponent;
    const links: Record<string, string> = {
      x: `https://twitter.com/intent/tweet?text=${e(msg)}&url=${e(site)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${e(site)}`,
      threads: `https://www.threads.net/intent/post?text=${e(`${msg} ${site}`)}`,
      band: `https://band.us/plugin/share?body=${e(`${msg} ${site}`)}&route=${e(site)}`,
      kakao: `https://story.kakao.com/share?url=${e(site)}`,
      instagram: "https://www.instagram.com/",
    };
    window.open(links[snsId], "_blank", "noopener,noreferrer");
    toast(t.toastSavedToSns(label));
    setShareOpen(false);
  }

  async function exportImage(action: () => Promise<void>) {
    if (exporting) return;
    setExporting(true);
    try { await action(); } catch { toast(t.toastImgFail); }
    finally { setExporting(false); }
  }

  const midZone = energy > 40 && energy < 70;

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <StarField />
      <Toaster position="top-center" />
      <main className="relative z-10 mx-auto flex max-w-3xl flex-col gap-6 px-4 pt-14">
        {/* Hero */}
        <header className="animate-rise text-center">
          <p className="mb-4 text-xs tracking-[0.35em] text-moon">{t.heroEyebrow}</p>
          <h1 className="font-serif text-[1.7rem] leading-snug sm:text-4xl">
            {t.heroTitle1}
            <br />
            <span className="text-moon-gradient">{t.heroTitle2}</span>
            {t.heroTitle3}
          </h1>
          <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-border bg-background/40 px-4 py-2 text-xs text-muted-foreground">
            <span>{t.badgeNoSignup}</span>·<span>{t.badgeNoStore}</span>·<span>{t.badgeAnon}</span>
          </div>
        </header>

        {/* Step 1 input */}
        <Section>
          <label htmlFor="dream" className="mb-3 block font-serif text-lg">{t.dreamLabel}</label>
          <Textarea
            id="dream"
            value={dream}
            onChange={(e) => setDream(e.target.value)}
            maxLength={1500}
            placeholder={t.dreamPlaceholder}
            className="min-h-44 resize-none rounded-2xl border-border bg-background/40 text-base leading-relaxed md:text-base"
          />
          <div className="mt-1 text-right text-xs text-muted-foreground">{dream.length}/1500</div>
          {exhausted ? (
            <div className="mt-3 rounded-2xl border border-moon/40 bg-moon/10 p-5 text-center">
              <p className="font-serif text-lg">{t.exhaustedTitle}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t.exhaustedDesc}</p>
              <Link to={guideListPathForLang(lang)} className="mt-4 inline-block rounded-full border border-border px-5 py-2 text-sm hover:bg-background/40">{t.exhaustedBtn}</Link>
            </div>
          ) : (
            <Button
              onClick={onDecode}
              disabled={loading === "first"}
              className="mt-3 h-14 w-full rounded-2xl bg-moon-gradient font-serif text-lg text-primary-foreground shadow-glow hover:opacity-90"
            >
              {loading === "first" ? (<><Loader2 className="animate-spin" /> {t.decoding}</>) : used >= FREE_DAILY_LIMIT ? t.decodeAdBtn : t.decodeBtn}
            </Button>
          )}
          <p className="mt-2 text-center text-xs text-muted-foreground">{t.remaining(Math.max(0, MAX_DAILY_LIMIT - used), MAX_DAILY_LIMIT)}</p>
          <p className="mt-1.5 text-center text-[11px] leading-relaxed text-muted-foreground/80">
            {t.disclaimerShort}
          </p>
        </Section>

        {/* Step 1 result */}
        {first && (
          <div id="first" className="scroll-mt-6">
            <Section>
              <div ref={firstRef}>
                <h2 className="mb-3 font-serif text-2xl">{t.resKeySymbols}</h2>
                <div className="mb-4 flex flex-wrap gap-2">
                  {first.keywords.map((k) => (
                    <span key={k} className="rounded-full border border-moon/50 bg-moon/10 px-3.5 py-1 text-base text-moon">#{k}</span>
                  ))}
                </div>
                <p className="text-[17px] leading-[1.85] text-muted-foreground sm:text-lg">{first.summary}</p>
                <h2 className="mb-2 mt-7 font-serif text-2xl">{t.resTraditional}</h2>
                <p className="text-[17px] leading-[1.85] sm:text-lg">{first.traditional}</p>
                <h2 className="mb-2 mt-7 font-serif text-2xl">{t.resPsych}</h2>
                <p className="text-[17px] leading-[1.85] sm:text-lg">{first.psychological}</p>
              </div>
            </Section>
          </div>
        )}

        {/* Step 2 gauge + viral reward */}
        {gaugeOn && (
          <Section>
            <div id="gauge" className="scroll-mt-6">
              <div ref={energyCardRef} className="rounded-2xl p-2 sm:p-3">
                <h2 className="mb-4 text-center font-serif text-2xl">{t.gaugeTitle}</h2>
                <EnergyGauge value={energy} onSettled={() => { setGaugeDone(true); sfx.chime(); }} />
                {gaugeDone && (
                  <div className="animate-rise mt-6 text-center">
                    {isLucky ? (
                      <p className="font-serif text-xl leading-relaxed">🔥 <b className="text-lucky">{t.luckyLine1}</b><br />{t.luckyLine2}</p>
                    ) : midZone ? (
                      <p className="font-serif text-xl leading-relaxed">✨ {t.midLine}<br />{t.midLine2}</p>
                    ) : (
                      <p className="font-serif text-xl leading-relaxed">🌪️ <b className="text-calm">{t.lowLine}</b><br />{t.lowLine2}</p>
                    )}
                    {!reward ? (
                      <Button onClick={() => { sfx.tap(); setAd("reward"); }} className="mt-5 h-13 rounded-full bg-moon-gradient px-7 py-3 text-base text-primary-foreground shadow-glow">
                        {t.btnLotto}
                      </Button>
                    ) : (
                      <div className="mt-6">
                        <LottoScratch
                          pick={lottoPick}
                          revealed={lottoRevealed}
                          onReveal={() => setLottoRevealed(true)}
                        />
                        <p className="mt-3 text-sm text-muted-foreground">
                          {t.shareHintLucky}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {gaugeDone && reward && (
                <div className="mt-5 grid grid-cols-3 gap-2">
                  <Button
                    disabled={exporting}
                    onClick={() => setShareOpen(true)}
                    className="h-auto flex-col bg-moon-gradient px-1 py-3 text-primary-foreground shadow-glow hover:opacity-90 sm:flex-row"
                  >
                    <Share2 className="h-4 w-4" />
                    {t.btnShare}
                  </Button>
                  <Button
                    disabled={exporting}
                    variant="outline"
                    onClick={() => exportImage(copyImg)}
                    className="h-auto flex-col px-1 py-3 sm:flex-row"
                  >
                    <Copy className="h-4 w-4" />
                    {t.btnCopyImg}
                  </Button>
                  <Button
                    disabled={exporting}
                    variant="outline"
                    onClick={() => exportImage(downloadImg)}
                    className="h-auto flex-col px-1 py-3 sm:flex-row"
                  >
                    <Download className="h-4 w-4" />
                    {t.btnSave}
                  </Button>
                </div>
              )}
            </div>
          </Section>
        )}

        {/* Tarot funnel CTA */}
        {reward && (
          <a
            href={TAROT_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => sfx.tap()}
            className="bg-tarot animate-rise group block rounded-3xl border border-moon/30 p-6 shadow-glow transition-transform hover:-translate-y-1 sm:p-8"
          >
            <h2 className="font-serif text-2xl leading-snug">{t.tarotTitle}</h2>
            <p className="mt-3 text-[17px] leading-[1.85] text-muted-foreground sm:text-lg">
              {t.tarotBody1}
              <br />
              {t.tarotBody2a}
              <b className="text-moon">{t.tarotName}</b>
              {t.tarotBody2b}
            </p>
            <div className="mt-5 flex items-center justify-between">
              <span className="font-serif text-2xl">☕ {t.tarotName}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-moon-gradient px-4 py-2 text-sm text-primary-foreground">
                {t.tarotGo} <ExternalLink className="h-4 w-4" />
              </span>
            </div>
          </a>
        )}

        {guides.length > 0 && (
          <section className="animate-rise">
            <div className="mb-3 flex items-end justify-between">
              <h2 className="font-serif text-xl">{t.guidesTitle}</h2>
              <Link to={guideListPathForLang(lang)} className="text-sm text-muted-foreground hover:text-foreground">{t.guidesAll}</Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {guides.map((g) => (
                <Link key={g.slug} to={guidePathForLang(g.slug, lang)} className="glass rounded-2xl p-4 transition-colors hover:bg-background/40">
                  <p className="font-serif leading-snug">{g.title}</p>
                  {g.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{g.description}</p>}
                </Link>
              ))}
            </div>
          </section>
        )}

        <Section>
          <h2 className="font-serif text-xl">{t.usageTitle}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.usageDesc}
          </p>
          <ul className="mt-4 divide-y divide-border/50 text-sm">
            {t.usage.map(([title, desc, badge]) => (
              <li key={title} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
                <p className="shrink-0 font-bold text-moon">{badge}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section>
          <h2 className="font-serif text-xl">{t.faqTitle}</h2>
          <dl className="mt-4 space-y-3 text-sm leading-relaxed">
            {t.faq.map(([q, a]) => (
              <div key={q}>
                <dt className="font-semibold">{q}</dt>
                <dd className="mt-0.5 text-muted-foreground">{a}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </main>
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-serif">{t.shareDialogTitle}</DialogTitle>
            <DialogDescription>{t.shareDialogDesc}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-2">
            {SNS_IDS.map((s) => {
              const label = t.snsLabels[s.id];
              return (
                <Button key={s.id} variant="outline" disabled={exporting} onClick={() => exportImage(() => shareTo(s.id, label))} className="h-auto flex-col gap-1 py-3 text-xs">
                  <span className="text-2xl" aria-hidden>{s.icon}</span>{label}
                </Button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
      <AdModal
        open={ad !== null}
        message={ad === "decode" ? t.adDecodeMsg : t.adLuckyMsg}
        onDone={() => {
          const mode = ad;
          setAd(null);
          if (mode === "decode") {
            void executeDecode();
          } else if (mode === "reward") {
            setReward(true);
            sfx.reward();
            setTimeout(() => document.getElementById("gauge")?.scrollIntoView({ behavior: "smooth", block: "start" }), 200);
          }
        }}
        onCancel={() => {
          setAd(null);
          toast(t.adCancelled);
        }}
      />
    </div>
  );
}
