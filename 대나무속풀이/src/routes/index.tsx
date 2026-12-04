import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { ventToForest, type VentResult } from "@/lib/vent.functions";
import { PERSONAS, createReceipt, detectsCrisis, fallbackResult, type Persona, type Receipt } from "@/lib/forest";
import { useT } from "@/lib/story-lang-context";
import { AD_MAX_PER_DAY, COOLDOWN_MS, adsLeft, check, consume, loadQuota, saveQuota, watchAd, type Quota } from "@/lib/quota";
import { LottoScratch, pickLottoForLang, type LottoPick } from "@/components/lotto-scratch";
import { AdModal } from "@/components/ad-modal";
import { LatestStories } from "@/components/latest-stories";
import { HomeGuideFaq } from "@/components/home-guide-faq";
import { storiesQuery } from "@/lib/stories-query";
import { PaperBurn } from "@/components/paper-burn";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SoundToggle } from "@/components/sound-toggle";
import { sfx } from "@/lib/sound";
import { Copy, Download, Share2, ArrowUpRight } from "lucide-react";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "대나무숲 속풀이 — 임금님 귀는 당나귀 귀!" },
      { name: "description", content: "말 못 할 분노와 억울함을 익명으로 외치고 태우세요. 저장 없이 AI가 무조건 내 편을 들어줍니다." },
      { property: "og:title", content: "대나무숲 속풀이 — 임금님 귀는 당나귀 귀!" },
      { property: "og:description", content: "회원가입 없음 · 저장되지 않음 · 완벽한 익명. 소리 지르고 태우고 사이다 처방 받기." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://bambooforest.app/" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storiesQuery).catch(() => []),
  component: Index,
});

type Phase = "input" | "burning" | "result";

const SNS_IDS = [
  { id: "instagram", icon: "📸" },
  { id: "kakao", icon: "💬" },
  { id: "x", icon: "✖️" },
  { id: "facebook", icon: "📘" },
  { id: "threads", icon: "🧵" },
  { id: "band", icon: "🟢" },
  { id: "copy", icon: "🔗" },
] as const;

function Index() {
  const { t, lang } = useT();
  useEffect(() => {
    document.title = t.home.metaTitle;
  }, [t.home.metaTitle]);
  const vent = useServerFn(ventToForest);
  const [persona, setPersona] = useState<Persona>("comfort");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [exporting, setExporting] = useState(false);
  const submitting = useRef(false);
  const [text, setText] = useState("");
  const [burnText, setBurnText] = useState("");
  const [phase, setPhase] = useState<Phase>("input");
  const [result, setResult] = useState<VentResult | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const [satisfied, setSatisfied] = useState(false);
  const [lottoPick, setLottoPick] = useState<LottoPick | null>(null);
  useEffect(() => {
    setLottoPick((prev) => (prev ? pickLottoForLang(lang) : null));
  }, [lang]);
  const [lottoRevealed, setLottoRevealed] = useState(false);
  const [rescratchCount, setRescratchCount] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [adMode, setAdMode] = useState<null | "vent" | "lotto" | "rescratch">(null);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => { setQuota(loadQuota(Date.now())); setNow(Date.now()); }, []);
  const cooldownLeft = quota && quota.used > 0 ? Math.max(0, Math.ceil((quota.lastAt + COOLDOWN_MS - now) / 1000)) : 0;
  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [cooldownLeft]);

  async function submit() {
    if (submitting.current) return;
    if (text.trim().length < 2) {
      toast(t.home.toast.shout);
      return;
    }
    const nowMs = Date.now();
    const q0 = loadQuota(nowMs);
    const c = check(q0, nowMs);
    if (!c.ok) {
      if (c.reason === "cooldown") toast(t.home.toast.cooldown(Math.ceil(c.waitMs / 1000)));
      else setChargeOpen(true);
      return;
    }
    const q1 = consume(q0, nowMs);
    saveQuota(q1); setQuota(q1); setNow(nowMs);
    submitting.current = true;
    const payload = { text, persona, lang };
    const crisis = detectsCrisis(text);
    setBurnText(text);
    setText(""); // 원문 즉시 소멸
    setPhase("burning");
    sfx.burn();
    const minWait = new Promise((r) => setTimeout(r, 5600));
    try {
      const res = await vent({ data: payload });
      payload.text = "";
      setReceipt(createReceipt());
      await minWait;
      setBurnText("");
      setResult(res);
      setPhase("result");
      sfx.chime();
    } catch {
      payload.text = "";
      await minWait;
      setBurnText("");
      setResult(fallbackResult(persona, crisis, lang));
      setReceipt(createReceipt());
      setPhase("result");
      sfx.chime();
    } finally {
      setBurnText("");
      payload.text = "";
      submitting.current = false;
    }
  }

  async function makePng() {
    if (!cardRef.current) return null;
    if (!lottoRevealed) {
      setLottoRevealed(true);
      await new Promise((r) => setTimeout(r, 80));
    }
    await document.fonts.ready;
    return toPng(cardRef.current, { pixelRatio: 3, cacheBust: true, style: { margin: "0" } });
  }
  async function download() {
    const url = await makePng();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = t.downloadName;
    a.click();
  }
  async function copyImg() {
    try {
      const url = await makePng();
      if (!url) return;
      const blob = await (await fetch(url)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast(t.home.toast.copied);
    } catch {
      toast(t.home.toast.copyFail);
    }
  }
  async function shareTo(snsId: (typeof SNS_IDS)[number]["id"], label: string) {
    const site = window.location.origin;
    const msg = t.home.shareMsg(result?.prescription ?? "");
    const url = await makePng();
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], t.downloadName, { type: "image/png" });
    if (snsId !== "copy" && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: t.home.shareNativeTitle, text: `${msg} ${site}` });
        setShareOpen(false);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    if (snsId === "copy") {
      await navigator.clipboard.writeText(`${msg} ${site}`);
      toast(t.home.toast.linkCopied);
      setShareOpen(false);
      return;
    }
    await download();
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
    toast(t.home.toast.saved(label));
    setShareOpen(false);
  }
  async function exportImage(action: () => Promise<void>) {
    if (exporting) return;
    setExporting(true);
    try { await action(); } catch { toast(t.home.toast.imgFail); }
    finally { setExporting(false); }
  }
  function reset() {
    setResult(null);
    setReceipt(null);
    setSatisfied(false);
    setLottoPick(null);
    setLottoRevealed(false);
    setRescratchCount(0);
    setAdMode(null);
    setText("");
    setBurnText("");
    setPhase("input");
    window.scrollTo({ top: 0 });
  }
  function again() {
    const q = loadQuota(Date.now());
    const c = check(q, Date.now());
    if (c.ok || c.reason === "cooldown") reset();
    else setChargeOpen(true);
  }
  function startAd() {
    setChargeOpen(false);
    setAdMode("vent");
  }
  function handleAdDone() {
    const mode = adMode;
    setAdMode(null);
    if (mode === "vent") {
      const q = watchAd(loadQuota(Date.now()));
      saveQuota(q);
      setQuota(q);
      toast(t.home.toast.charged);
      reset();
    } else if (mode === "lotto") {
      setLottoPick(pickLottoForLang(lang));
      setLottoRevealed(false);
      setRescratchCount(0);
      setSatisfied(true);
      sfx.chime();
    } else if (mode === "rescratch") {
      setLottoPick(pickLottoForLang(lang));
      setLottoRevealed(false);
      setRescratchCount((c) => c + 1);
      sfx.chime();
    }
  }
  function handleAdCancel() {
    setAdMode(null);
    toast(t.home.adCanceled);
  }
  const leftAds = quota ? adsLeft(quota) : AD_MAX_PER_DAY;
  // 영수증 단계의 전용 타로 안내가 나올 때는 하단 공용 타로 카드를 가려 중복을 막는다.
  const showStageTarot = satisfied && !result?.crisis;

  return (
    <>
    <main className="forest-bg relative min-h-screen overflow-hidden pb-12 text-foreground">
      <div className="bamboo-layer" aria-hidden />
      <div className="moon" aria-hidden />
      <div className="absolute right-4 top-4 z-20"><SoundToggle /></div>

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">{t.home.shareTitle}</DialogTitle>
            <DialogDescription>{t.home.shareDesc}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-2">
            {SNS_IDS.map((s) => {
              const label = t.home.sns[s.id];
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
        open={adMode !== null}
        message={
          adMode === "lotto"
            ? t.home.adLottoMessage
            : adMode === "rescratch"
              ? t.home.adRescratchMessage
              : t.home.adVentMessage
        }
        onDone={handleAdDone}
        onCancel={handleAdCancel}
      />

      <Dialog open={chargeOpen} onOpenChange={setChargeOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">{leftAds > 0 ? t.home.chargeTitleMore : t.home.chargeTitleDone}</DialogTitle>
            <DialogDescription>{leftAds > 0 ? t.home.chargeDescMore : t.home.chargeDescDone}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            {leftAds > 0 && (
              <Button onClick={startAd} className="fire-btn h-auto flex-col gap-1 py-4 text-ember-foreground">
                <span className="font-semibold">{t.home.adBtn}</span>
                <span className="text-xs opacity-90">{t.home.adLeft(leftAds)}</span>
              </Button>
            )}
            <a href="https://teacuptarot.com" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-accent/40 bg-accent/10 p-4 text-center text-sm transition hover:bg-accent/20">
              <span className="block font-semibold">{t.home.tarotChargeA}</span>
              <span className="text-xs text-muted-foreground">{t.home.tarotChargeB}</span>
            </a>
            <p className="text-center text-[11px] text-muted-foreground">{t.home.cooldownNote}</p>
          </div>
        </DialogContent>
      </Dialog>

      <div className="relative z-10 mx-auto flex max-w-3xl flex-col gap-8 px-5 py-14">
        <header className="text-center">
          <p className="font-display text-sm tracking-[0.3em] text-primary">{t.home.kicker}</p>
          <h1 className="font-display mt-4 text-4xl font-bold leading-tight text-glow sm:text-5xl">
            {t.home.h1a}<br />{t.home.h1b}
          </h1>
          <p className="mt-5 leading-relaxed text-muted-foreground">
            {t.home.introA}<br />
            {t.home.introB}
          </p>
          <span className="red-pen mt-5 inline-block px-1 text-sm font-semibold text-foreground">
            {t.home.badge}
          </span>
        </header>

        {phase === "input" && (
          <section className="flex flex-col gap-4">
            <div role="group" aria-label={t.home.personaAria} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PERSONAS.map((mode) => (
                <Button key={mode.id} variant={persona === mode.id ? "default" : "outline"} onClick={() => { sfx.tap(); setPersona(mode.id); }} aria-pressed={persona === mode.id} className="h-auto min-h-14 whitespace-normal break-keep px-3 py-3 text-base font-semibold leading-relaxed">
                  {t.home.personas[mode.id]}
                </Button>
              ))}
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 2000))}
              rows={7}
              aria-label={t.home.textareaAria}
              placeholder={t.home.placeholder}
              wrap="soft"
              className="block w-full min-w-0 max-w-full resize-none overflow-x-hidden whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-2xl border border-border bg-card/70 p-5 leading-relaxed backdrop-blur placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <Button
              onClick={submit}
              disabled={cooldownLeft > 0}
              className="fire-btn h-auto whitespace-normal rounded-2xl px-6 py-4 text-lg font-bold text-ember-foreground transition active:scale-[0.98]"
            >
              {cooldownLeft > 0 ? t.home.cooling(cooldownLeft) : t.home.submit}
            </Button>
            <p className="text-center text-xs leading-relaxed text-muted-foreground">
              {t.home.disclaimer}
            </p>
          </section>
        )}

        {phase === "burning" && (
          <section className="flex flex-col items-center gap-6 py-6">
            <PaperBurn text={burnText} />
            <p role="status" className="text-center text-sm leading-relaxed text-ember-glow">{t.home.burning[0]}<br />{t.home.burning[1]}</p>
          </section>
        )}

        {phase === "result" && result && (
          <section className="flex animate-in fade-in slide-in-from-bottom-4 flex-col gap-6 duration-700">
            <p className="text-center text-xs text-muted-foreground">{t.home.gone}</p>
            <div className="rounded-2xl border border-primary/30 bg-card/70 p-6 backdrop-blur">
              <p className="mb-2 text-sm text-primary">{t.home.replyLabel}</p>
              <p className="whitespace-pre-wrap text-lg leading-relaxed">{result.reply}</p>
              {persona === "apology" && !result.crisis && <p className="mt-4 text-xs text-muted-foreground">{t.home.apologyNote}</p>}
            </div>
            {result.crisis && <aside role="alert" className="border-l-2 border-primary bg-primary/10 p-4">
              <p className="mb-3 font-semibold">{t.home.crisisTitle}</p>
              <div className="flex flex-col gap-2">{t.safety.hotlines.map((line) => <Button key={line.number} asChild variant="outline" className="h-auto whitespace-normal py-3"><a href={`tel:${line.number}`}>{line.label} {line.number}</a></Button>)}</div>
              <p className="mt-3 text-sm text-muted-foreground">{t.home.crisisNote}</p>
            </aside>}
            {!satisfied && !result.crisis && (
              <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/60 p-5 text-center backdrop-blur">
                <p className="font-display text-lg font-bold">{t.home.askTitle}</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button variant="outline" onClick={again} className="h-auto flex-col gap-1 whitespace-normal py-4 text-base"><span>{t.home.notYet}</span><span className="text-sm text-muted-foreground">{t.home.notYetSub}</span></Button>
                  <Button variant="outline" onClick={() => setAdMode("lotto")} className="h-auto flex-col gap-1 whitespace-normal py-4 text-base"><span>{t.home.relieved}</span><span className="text-sm text-muted-foreground">{t.home.relievedSub}</span></Button>
                </div>
              </div>
            )}

            {satisfied && !result.crisis && lottoPick && receipt && <>
              <LottoScratch
                ref={cardRef}
                pick={lottoPick}
                prescription={result.prescription}
                ticket={receipt.ticket}
                revealed={lottoRevealed}
                onReveal={() => setLottoRevealed(true)}
              />
              <div className="grid grid-cols-3 gap-2">
                <Button disabled={exporting} onClick={() => setShareOpen(true)} className="h-auto flex-col px-1 py-3 sm:flex-row"><Share2 />{t.home.share}</Button>
                <Button disabled={exporting} variant="outline" onClick={() => exportImage(copyImg)} className="h-auto flex-col px-1 py-3 sm:flex-row"><Copy />{t.home.copyImg}</Button>
                <Button disabled={exporting} variant="outline" onClick={() => exportImage(download)} className="h-auto flex-col px-1 py-3 sm:flex-row"><Download />{t.home.save}</Button>
              </div>
              <Button
                variant="outline"
                disabled={rescratchCount >= 3}
                onClick={() => setAdMode("rescratch")}
                className="h-auto flex-col gap-0.5 py-3 text-sm"
              >
                <span className="font-semibold">{t.lotto.rescratchBtn}</span>
                <span className="text-xs text-muted-foreground">
                  {rescratchCount >= 3 ? t.lotto.rescratchDone : t.lotto.rescratchLeft(3 - rescratchCount)}
                </span>
              </Button>
              <Button variant="link" onClick={again} className="text-sm text-muted-foreground">{t.home.again}</Button>
            </>}

            {satisfied && !result.crisis && <div className="mt-4 border-t border-accent/40 px-2 py-7 text-center">
              <div className="text-3xl">{t.home.tarotEmoji}</div>
              <p className="font-display mt-2 text-xl font-bold">{t.home.tarotTitle}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t.home.tarotBody}
              </p>
              <Button asChild className="mt-5 h-auto whitespace-normal bg-accent px-6 py-3 font-semibold text-accent-foreground hover:bg-accent/90"><a
                href="https://teacuptarot.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t.home.tarotBtn} <ArrowUpRight />
              </a></Button>
            </div>}
          </section>
        )}
        {phase !== "burning" && !showStageTarot && (
          <a
            href="https://teacuptarot.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-accent/40 bg-card/60 p-4 backdrop-blur transition hover:border-accent"
          >
            <span className="text-3xl" aria-hidden>🍵</span>
            <span className="flex-1 text-sm leading-relaxed">
              <span className="block font-semibold">{t.home.bannerA}</span>
              <span className="text-muted-foreground">{t.home.bannerB}</span>
            </span>
            <ArrowUpRight className="size-5 shrink-0 text-accent" />
          </a>
        )}
        <LatestStories />
        <HomeGuideFaq />
      </div>
    </main>
    </>
  );
}
