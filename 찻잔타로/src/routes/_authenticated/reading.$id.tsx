import { QRCodeSVG } from "qrcode.react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { RewardedAdDialog, isAppWrapper, requestNativeIapPurchase } from "@/components/MockAds";
import { CheckoutDialog, type Product } from "@/components/CheckoutDialog";
import { PACKS } from "@/lib/products";
import {
  AD_TURNS,
  LEAF_TURNS,
  addExtraTurns,
  getExtraTurns,
  getMembership,
  setMembership,
  spendLeaf,
  grantAdTurns,
  syncWallet,
  turnsLeft,
} from "@/lib/membership";
import { toast } from "sonner";
import {
  AD_ONLY_MODE,
  ADSENSE_APPROVED,
  DAY_PASS_MAX_TURNS,
  IAP_EXTEND_TURNS,
  IAP_PRODUCTS,
  adsLeftToday,
  isAdminEmail,
  kstDayKey,
  recordAdWatched,
} from "@/lib/access";
import { sfx } from "@/lib/sound";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { CardFace, PersonaAvatar } from "@/components/TarotCardView";
import { PERSONAS, POSITIONS, cardById, encodeLuckyCardToken, parsePrescription, type DrawnCard, type PersonaId, type PrescriptionLucky } from "@/lib/tarot";
import { grantGuestAdTurn, grantGuestIapPurchase, makeGuestPrescription, makePrescription, sendGuestMessage, sendMessage } from "@/lib/tarot.functions";
import { useI18n, usePersonaText } from "@/lib/i18n";
import { cardText } from "@/lib/tarot-i18n";

type Msg = { id: string; role: string; content: string };

type GuestStored = {
  reading: { id: string; concern: string; persona: string; cards: DrawnCard[]; prescription: string | null };
  messages: Msg[];
  turnToken: string;
};

const guestStorageKey = (id: string) => `teacup-guest-reading-${id}`;

const readingQuery = (id: string) =>
  queryOptions({
    queryKey: ["reading", id],
    queryFn: async () => {
      if (typeof window !== "undefined") {
        const raw = localStorage.getItem(guestStorageKey(id));
        if (raw) {
          const parsed = JSON.parse(raw) as GuestStored;
          return { ...parsed, isGuest: true as const };
        }
      }
      const [r, m] = await Promise.all([
        supabase.from("readings").select("*").eq("id", id).single(),
        supabase
          .from("reading_messages")
          .select("id, role, content")
          .eq("reading_id", id)
          .order("created_at", { ascending: true }),
      ]);
      if (r.error) throw r.error;
      if (m.error) throw m.error;
      return { reading: r.data, messages: m.data as Msg[], isGuest: false as const, turnToken: "" };
    },
  });

export const Route = createFileRoute("/_authenticated/reading/$id")({
  head: () => ({
    meta: [
      { title: "타로 상담 중 — 찻잔 타로" },
      { name: "description", content: "고민과 카드로 이어가는 1:1 타로 대화" },
      { property: "og:title", content: "타로 상담 중 — 찻잔 타로" },
      { property: "og:description", content: "고민과 카드로 이어가는 1:1 타로 대화" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(readingQuery(params.id)),
  component: ReadingChat,
});

function ReadingChat() {
  const { id } = Route.useParams();
  return <Chat key={id} id={id} />;
}

function Chat({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const personaText = usePersonaText();
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(readingQuery(id));
  const { reading } = data;
  const persona = PERSONAS[reading.persona as PersonaId] ?? PERSONAS.sister;
  const personaName = personaText(persona.id).name;
  const cards = (reading.cards as DrawnCard[]) ?? [];
  const posLabels: Record<string, string> = {
    [POSITIONS[0]!]: t("posPast"),
    [POSITIONS[1]!]: t("posPresent"),
    [POSITIONS[2]!]: t("posFuture"),
  };
  const typingText =
    persona.id === "sister" ? t("typingSister") : persona.id === "fact" ? t("typingFact") : t("typingWitch");

  const [messages, setMessages] = useState<Msg[]>(data.messages);
  useEffect(() => {
    setMessages((cur) => (data.messages.length >= cur.filter((m) => !m.id.startsWith("tmp-")).length && data.messages.length >= cur.length ? data.messages : cur));
  }, [data.messages]);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [prescription, setPrescription] = useState<string | null>(reading.prescription);
  const [rxOpen, setRxOpen] = useState(false);
  const [rxAdOpen, setRxAdOpen] = useState(false);
  const [rxBusy, setRxBusy] = useState(false);
  const [luckyUnlocked, setLuckyUnlocked] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(`teacup-rx-lucky-${id}`) === "1";
  });
  const [dayPass, setDayPass] = useState(() => {
    if (typeof window === "undefined") return false;
    return Boolean((data as { dayPass?: boolean }).dayPass) || localStorage.getItem("teacup-day-pass") === kstDayKey();
  });
  const [iapBusy, setIapBusy] = useState(false);
  const canShowLuckyAd = isAppWrapper() || ADSENSE_APPROVED;
  const parsedRx = parsePrescription(prescription);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);
  useEffect(() => {
    if (!pending) inputRef.current?.focus();
  }, [pending]);

  const [premium, setPremium] = useState(false);
  const [extra, setExtra] = useState(0);
  const [leaves, setLeaves] = useState(0);
  const [adOpen, setAdOpen] = useState(false);
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAdmin(isAdminEmail(data.user?.email)));
  }, []);
  const openAd = () => {
    if (!admin && adsLeftToday(isAppWrapper()) <= 0) {
      toast.error(t(isAppWrapper() ? "rxAdLimit" : "rxWebLimit"));
      return;
    }
    setAdOpen(true);
  };

  async function handleIap(productId: typeof IAP_PRODUCTS.EXTEND_20 | typeof IAP_PRODUCTS.DAY_PASS) {
    if (iapBusy || !data.isGuest) return;
    setIapBusy(true);
    const iap = await requestNativeIapPurchase(productId);
    if (!iap.ok) {
      setIapBusy(false);
      if (iap.cancelled) toast.info(t("iapCancelled"));
      else toast.error(t("iapError"));
      return;
    }
    try {
      const dayToken = localStorage.getItem("teacup-guest-day") ?? undefined;
      const verified = await grantGuestIapPurchase({
        data: {
          productId,
          purchaseToken: iap.purchaseToken,
          orderId: iap.orderId,
          dayToken,
          turnToken: data.turnToken,
        },
      });
      if (verified.dayToken) localStorage.setItem("teacup-guest-day", verified.dayToken);
      const nextTurnToken = verified.turnToken ?? data.turnToken;
      localStorage.setItem(
        guestStorageKey(id),
        JSON.stringify({ reading, messages, turnToken: nextTurnToken, dayPass: productId === IAP_PRODUCTS.DAY_PASS ? true : dayPass }),
      );
      qc.setQueryData(readingQuery(id).queryKey, (old) =>
        old ? { ...old, turnToken: nextTurnToken } : old,
      );

      // 990원 연장권·1,900원 종일 패스 모두 행운 카드 광고 없이 열기 + 대화 추가
      setLuckyUnlocked(true);
      localStorage.setItem(`teacup-rx-lucky-${id}`, "1");
      if (productId === IAP_PRODUCTS.EXTEND_20) {
        addExtraTurns(id, IAP_EXTEND_TURNS, userTurns);
        refreshLimits();
        toast.success(t("iapSuccessExtend"));
      } else {
        localStorage.setItem("teacup-day-pass", kstDayKey());
        setDayPass(true);
        refreshLimits();
        toast.success(t("iapSuccessDayPass"));
      }
    } catch {
      toast.error(t("iapError"));
    } finally {
      setIapBusy(false);
    }
  }
  function refreshLimits() {
    const s = getMembership();
    setPremium(s.premium);
    setLeaves(s.leaves);
    setExtra(getExtraTurns(id));
  }
  useEffect(() => {
    refreshLimits();
    syncWallet().then(refreshLimits);
    const onFocus = () => refreshLimits();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [id]);
  const [buyLeaf, setBuyLeaf] = useState<Product | null>(null);
  const userTurns = messages.filter((m) => m.role === "user").length;
  const left = dayPass ? Math.max(0, DAY_PASS_MAX_TURNS + extra - userTurns) : turnsLeft(userTurns, extra);
  // 찻잎이 있으면 막지 않고, 보낼 때 자동으로 1개 우려 대화를 이어간다 (단, 광고 전용/애드센스 심사 중에는 무료 한도 후 잠금)
  const locked = left <= 0 && (AD_ONLY_MODE || !ADSENSE_APPROVED || leaves < 1) && !pending;

  async function send() {
    const t2 = text.trim();
    if (!t2 || pending || locked) return;
    if (left <= 0) {
      if (!(await spendLeaf(id, userTurns))) {
        toast.error("찻잎을 우리지 못했어요. 잠시 후 다시 시도해 주세요.");
        refreshLimits();
        return;
      }
      refreshLimits();
      toast.success(`찻잎 1개를 우려 대화 ${LEAF_TURNS}번이 이어져요.`, { duration: 2500 });
    }
    setText("");
    setMessages((m) => [...m, { id: `tmp-${Date.now()}`, role: "user", content: t2 }]);
    setPending(true);
    try {
      let reply = "";
      let nextTurnToken = data.turnToken;
      if (data.isGuest) {
        const res = await Promise.race([
          sendGuestMessage({
            data: {
              turnToken: data.turnToken,
              persona: (reading.persona as PersonaId) ?? "sister",
              concern: reading.concern,
              cards,
              messages: messages.map((m) => ({
                role: (m.role === "user" ? "user" : "assistant") as "user" | "assistant",
                content: m.content,
              })),
              text: t2,
              language: lang,
            },
          }),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error("TIMEOUT")), 40000)),
        ]);
        reply = res.reply;
        nextTurnToken = res.turnToken;
      } else {
        const res = await Promise.race([
          sendMessage({ data: { readingId: id, text: t2, language: lang } }),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error("TIMEOUT")), 40000)),
        ]);
        reply = res.reply;
      }
      toast.dismiss("chat-error");
      const now = Date.now();
      const userMsg = { id: `tmp-u-${now}`, role: "user", content: t2 };
      const aiMsg = { id: `tmp-a-${now}`, role: "assistant", content: reply };
      const nextMsgs = [...messages, userMsg, aiMsg];
      setMessages((m) => [...m, aiMsg]);
      sfx.clink();
      if (data.isGuest) {
        localStorage.setItem(
          guestStorageKey(id),
          JSON.stringify({ reading, messages: nextMsgs, turnToken: nextTurnToken }),
        );
      }
      qc.setQueryData(readingQuery(id).queryKey, (old) =>
        old ? { ...old, messages: nextMsgs, turnToken: nextTurnToken } : old,
      );
      qc.invalidateQueries({ queryKey: ["readings"] });
      qc.invalidateQueries({ queryKey: ["reading", id] });
    } catch (e) {
      const timedOut = e instanceof Error && e.message === "TIMEOUT";
      const raw = e instanceof Error ? e.message : "";
      const isNetwork = /failed to fetch|networkerror|load failed|network request failed|fetch/i.test(raw);
      const hasKorean = /[가-힣]/.test(raw);
      // 연결이 끊겼을 수 있으니 서버에 실제로 저장됐는지 다시 확인
      qc.invalidateQueries({ queryKey: ["reading", id] });
      setText(t2);
      setMessages((m) => m.slice(0, -1));
      toast.error(
        timedOut
          ? t("chatTimeout")
          : isNetwork || !hasKorean
            ? t("chatNetErr")
            : raw,
        { id: "chat-error", action: { label: t("retry"), onClick: () => document.getElementById("chat-send")?.click() } },
      );
    } finally {
      setPending(false);
    }
  }

  async function ensurePrescription() {
    if (prescription) return;
    setRxBusy(true);
    try {
      let p = "";
      if (data.isGuest && data.turnToken) {
        const res = await makeGuestPrescription({
          data: {
            turnToken: data.turnToken,
            persona: persona.id,
            concern: reading.concern,
            messages: messages.map((m) => ({
              role: m.role === "user" ? ("user" as const) : ("assistant" as const),
              content: m.content,
            })),
            language: lang,
          },
        });
        p = res.prescription;
        try {
          const raw = localStorage.getItem(guestStorageKey(id));
          if (raw) {
            const parsed = JSON.parse(raw) as GuestStored;
            parsed.reading.prescription = p;
            localStorage.setItem(guestStorageKey(id), JSON.stringify(parsed));
          }
        } catch { /* ignore */ }
      } else {
        const res = await makePrescription({ data: { readingId: id, language: lang } });
        p = res.prescription;
        qc.invalidateQueries({ queryKey: ["readings"] });
      }
      setPrescription(p);
      sfx.clink();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("rxError"));
      setRxOpen(false);
    } finally {
      setRxBusy(false);
    }
  }

  function finish() {
    if (canShowLuckyAd && !luckyUnlocked && !dayPass) {
      setRxAdOpen(true);
      void ensurePrescription();
      return;
    }
    setRxOpen(true);
    void ensurePrescription();
  }

  return (
    <main className="mx-auto flex h-[calc(100dvh-68px)] max-h-[calc(100svh-68px)] max-w-2xl flex-col px-3 sm:px-5">
      <div className="flex items-center gap-3 rounded-2xl border bg-card/80 p-3">
        <PersonaAvatar id={persona.id} emoji={persona.emoji} className="size-12 text-2xl" />
        <div className="min-w-0 flex-1">
          <p className="font-serif font-bold">{personaName}</p>
          <p className="truncate text-xs text-muted-foreground">{reading.concern}</p>
        </div>
        <Button size="sm" onClick={finish}>
          {t("finishReading")}
        </Button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto py-4">
        <div className="mx-auto grid max-w-sm grid-cols-3 gap-3">
          {cards.map((c) => (
            <div key={c.position} className="text-center">
              <div className="aspect-[5/8]">
                <CardFace card={cardById(c.id)} />
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">{posLabels[c.position] ?? c.position}</p>
            </div>
          ))}
        </div>

        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-cocoa px-4 py-2.5 text-cocoa-foreground">
                {m.content}
              </p>
            </div>
          ) : (
            <div key={m.id} className="flex gap-2">
              <PersonaAvatar id={persona.id} emoji={persona.emoji} className="size-8 border" />
              <div className="flex max-w-[85%] flex-col items-start gap-1.5">
                {m.content
                  .split(/\n\s*\n/)
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((para, i) => (
                    <p
                      key={i}
                      className={`whitespace-pre-wrap rounded-2xl border bg-card px-4 py-2.5 leading-relaxed text-foreground shadow-warm ${i === 0 ? "rounded-tl-sm" : ""}`}
                    >
                      {para}
                    </p>
                  ))}
              </div>
            </div>
          ),
        )}
        {pending && (
          <div className="flex gap-2">
            <PersonaAvatar id={persona.id} emoji={persona.emoji} className="size-8 border" />
            <p className="flex items-center gap-2 rounded-2xl rounded-tl-sm border bg-card px-4 py-2.5 text-muted-foreground">
              <span className="animate-pulse">{typingText ?? t("typingFallback")}</span>
              <span className="flex gap-1">{[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-primary/60" style={{ animationDelay: `${d * 150}ms` }} />)}</span>
            </p>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {left > 0 && (
        <p className="mb-1 text-center text-xs text-muted-foreground">{t("turnsLeftMsg", { n: left })}</p>
      )}
      {locked ? (
        !isAppWrapper() && !ADSENSE_APPROVED ? (
          <div className="mb-3 space-y-2 rounded-2xl border bg-card p-4 text-center shadow-warm">
            <p className="text-sm font-medium text-muted-foreground">{t("freeLimitReached")}</p>
            <Button size="sm" onClick={finish}>{t("finishReading")}</Button>
          </div>
        ) : (
        <div className="mb-3 space-y-2 rounded-2xl border bg-card p-4 text-center shadow-warm">
          <p className="font-serif font-bold">{t("outOfTeaTitle")}</p>
          <p className="text-xs text-muted-foreground">{t("outOfTeaDesc")}</p>
          <div className="grid gap-2 pt-1">
            {isAppWrapper() && (
              <>
                <Button disabled={iapBusy} onClick={() => void handleIap(IAP_PRODUCTS.EXTEND_20)}>
                  {iapBusy ? t("iapBusy") : t("iapExtendBtn")}
                </Button>
                {!dayPass && (
                  <Button variant="secondary" disabled={iapBusy} onClick={() => void handleIap(IAP_PRODUCTS.DAY_PASS)}>
                    {iapBusy ? t("iapBusy") : t("iapDayPassBtn")}
                  </Button>
                )}
                {!dayPass && <p className="text-[11px] text-muted-foreground">{t("iapDayPassSub")}</p>}
              </>
            )}
            <Button variant={AD_ONLY_MODE && !isAppWrapper() ? "default" : "outline"} onClick={openAd}>
              {t(isAppWrapper() ? "watchAdMoreTurns" : "watchWebMoreTurns", { n: AD_TURNS })}
            </Button>
            {!AD_ONLY_MODE && (
              <Button onClick={() => setBuyLeaf(PACKS[0] ?? null)}>
                {t("useLeafMoreTurns", { n: LEAF_TURNS })}
              </Button>
            )}
            {isAppWrapper() && (
              <Button size="sm" variant="ghost" onClick={finish}>{t("finishReading")}</Button>
            )}
          </div>
        </div>
        )
      ) : (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="mb-3 flex items-end gap-2 rounded-2xl border bg-card p-2 shadow-warm"
      >
        <Textarea
          ref={inputRef}
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          onFocus={(e) => {
            const el = e.currentTarget;
            setTimeout(() => el.scrollIntoView({ block: "end", behavior: "smooth" }), 300);
          }}
          placeholder={t("chatPlaceholder", { name: personaName })}
          className="max-h-32 min-h-10 resize-none border-none bg-transparent shadow-none focus-visible:ring-0"
        />
        <Button id="chat-send" type="submit" disabled={pending || !text.trim()} className="shrink-0">
          {t("sendButton")}
        </Button>
      </form>
      )}
      <RewardedAdDialog
        open={adOpen}
        onOpenChange={setAdOpen}
        onReward={async () => {
          recordAdWatched(isAppWrapper());
          let ok = false;
          if (data.isGuest) {
            const res = await grantGuestAdTurn({ data: { turnToken: data.turnToken, isApp: isAppWrapper() } }).catch(() => null);
            if (res?.ok) {
              ok = true;
              addExtraTurns(id, AD_TURNS, userTurns);
              localStorage.setItem(
                guestStorageKey(id),
                JSON.stringify({ reading, messages, turnToken: res.turnToken }),
              );
              qc.setQueryData(readingQuery(id).queryKey, (old) =>
                old ? { ...old, turnToken: res.turnToken } : old,
              );
            }
          } else {
            ok = await grantAdTurns(id, userTurns);
          }
          refreshLimits();
          if (ok) toast.success(t("rxTurnsAdded", { n: AD_TURNS }));
          else toast.error(t(isAppWrapper() ? "rxAdTurnLimit" : "rxWebTurnLimit"));
        }}
      />

      <CheckoutDialog
        product={buyLeaf}
        onClose={() => setBuyLeaf(null)}
        doneLabel={t("adContinue")}
        onDone={(_p, real) => {
          const m = getMembership();
          if (!real) setMembership({ ...m, leaves: m.leaves + 1 });
          void spendLeaf(id, userTurns).then((ok) => {
            refreshLimits();
            if (ok) toast.success(t("rxTurnsAdded", { n: LEAF_TURNS }));
          });
        }}
      />

      <RewardedAdDialog
        open={rxAdOpen}
        onOpenChange={setRxAdOpen}
        onReward={() => {
          setLuckyUnlocked(true);
          try {
            localStorage.setItem(`teacup-rx-lucky-${id}`, "1");
          } catch { /* ignore */ }
          setRxOpen(true);
        }}
      />

      <PrescriptionDialog
        readingId={id}
        open={rxOpen}
        onOpenChange={setRxOpen}
        busy={rxBusy}
        lucky={
          parsedRx?.lucky ??
          (parsedRx?.line ? { color: "연노랑", colorHex: "#F5D76E", number: "7", action: parsedRx.line } : null)
        }
      />
    </main>
  );
}

const TYPING: Record<string, string> = {
  sister: "옆집 언니가 따뜻한 차를 우리며 답장을 쓰고 있어",
  fact: "츤데레 오빠가 무심한 척 답장 쓰는 중",
  witch: "달빛 마녀가 별의 속삭임을 받아 적고 있소",
};
// 스토어 출시 후 이 주소만 앱 다운로드 링크로 바꾸면 됩니다.
const APP_URL = "https://teacuptarot.com";
const SNS = [
  { name: "카카오톡", icon: "카" },
  { name: "인스타그램", icon: "인" },
  { name: "X", icon: "𝕏" },
  { name: "페이스북", icon: "f" },
  { name: "밴드", icon: "B" },
  { name: "문자", icon: "문" },
];
function PrescriptionDialog({
  readingId,
  open,
  onOpenChange,
  busy,
  lucky,
}: {
  readingId: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  busy: boolean;
  lucky: PrescriptionLucky | null;
}) {
  const { t, lang } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [scratched, setScratched] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(`teacup-rx-scratched-${readingId}`) === "1";
  });
  const locale = lang === "ja" ? "ja-JP" : lang === "zh-TW" ? "zh-TW" : lang === "en" ? "en-US" : "ko-KR";
  const today = new Date().toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
  const cardToken = lucky
    ? encodeLuckyCardToken({
        color: lucky.color,
        colorHex: lucky.colorHex ?? "#F5D76E",
        number: lucky.number,
        action: lucky.action,
        date: today,
        lang,
      })
    : "";
  const cardUrl = cardToken ? `${APP_URL}/card?d=${cardToken}` : APP_URL;
  const cardImageUrl = cardToken ? `${APP_URL}/api/public/lucky-card.svg?d=${cardToken}` : `${APP_URL}/og-image.jpg`;

  function markScratched() {
    setScratched(true);
    try {
      localStorage.setItem(`teacup-rx-scratched-${readingId}`, "1");
    } catch { /* ignore */ }
    sfx.reward();
  }

  // 꿈소반 LottoScratch 캔버스 금박 긁기 레이어 재활용
  useEffect(() => {
    if (!open || busy || !lucky || scratched) return;
    const timer = setTimeout(() => {
      const cv = canvasRef.current;
      if (!cv) return;
      const r = cv.getBoundingClientRect();
      if (!r.width || !r.height) return;
      cv.width = r.width * 2;
      cv.height = r.height * 2;
      const g = cv.getContext("2d");
      if (!g) return;
      const grad = g.createLinearGradient(0, 0, cv.width, cv.height);
      grad.addColorStop(0, "#d9be8b");
      grad.addColorStop(0.5, "#f3e3be");
      grad.addColorStop(1, "#c8a464");
      g.fillStyle = grad;
      g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = "#5c4330";
      g.font = `bold ${Math.round(cv.width / 15)}px serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(t("rxScratchCoin"), cv.width / 2, cv.height / 2);
    }, 60);
    return () => clearTimeout(timer);
  }, [open, busy, lucky, scratched, t]);

  function scratch(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || scratched) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * 2;
    const y = (e.clientY - r.top) * 2;
    const g = cv.getContext("2d");
    if (!g) return;
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.arc(x, y, 42, 0, Math.PI * 2);
    g.fill();
    if (Math.random() < 0.3) sfx.scratch();
    if (Math.random() < 0.12) {
      const d = g.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0;
      for (let i = 3; i < d.length; i += 64) if (d[i] === 0) clear++;
      if (clear / (d.length / 64) > 0.45) {
        markScratched();
      }
    }
  }

  async function makeImage() {
    if (!ref.current) throw new Error("no card");
    const url = await toPng(ref.current, { pixelRatio: 1080 / ref.current.offsetWidth, cacheBust: true });
    const bin = atob(url.split(",")[1] ?? "");
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { url, file: new File([bytes], "teacup-tarot.png", { type: "image/png" }) };
  }

  function download(url: string) {
    const a = document.createElement("a");
    a.href = url;
    a.download = "teacup-tarot.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const ready = useRef<Promise<{ url: string; file: File }> | null>(null);
  useEffect(() => {
    ready.current = null;
    if (!open || busy || !lucky || !scratched) return;
    const timer = setTimeout(() => {
      ready.current = makeImage();
      ready.current.catch(() => { ready.current = null; });
    }, 400);
    return () => clearTimeout(timer);
  }, [open, busy, lucky?.color, lucky?.number, lucky?.action, scratched]);

  async function run(kind: "save" | "share" | "imageOnly") {
    let img: { url: string; file: File };
    try {
      img = await (ready.current ?? makeImage());
    } catch {
      toast.error(t("rxImgError"));
      return;
    }
    if (kind === "save") {
      download(img.url);
      toast.success(t("rxSaved"));
      return;
    }
    if (kind === "imageOnly") {
      try {
        if (navigator.canShare?.({ files: [img.file] })) {
          await navigator.share({ files: [img.file] });
          return;
        }
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
      try { await navigator.clipboard?.writeText(cardImageUrl); } catch { /* ignore */ }
      download(img.url);
      toast.success(t("rxImageLinkCopied"));
      return;
    }
    const luckyText = lucky ? `\n${t("rxLuckySummary", lucky)}` : "";
    const shareText = `${t("rxScratchTitle")}${luckyText}\n${t("rxShareCta")}: ${APP_URL}`;
    try {
      if (navigator.canShare?.({ files: [img.file] })) {
        await navigator.share({ files: [img.file], title: t("rxScratchTitle"), text: shareText });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: t("rxScratchTitle"), text: shareText, url: APP_URL });
        return;
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
    try { await navigator.clipboard?.writeText(shareText); } catch { /* ignore */ }
    download(img.url);
    toast.success(t("rxSavedAndCopied"));
  }

  async function copyUrl(targetUrl: string, successMsg: string, silent = false) {
    try {
      await navigator.clipboard.writeText(targetUrl);
      if (!silent) toast.success(successMsg);
      return true;
    } catch {
      if (!silent) toast.error(t("rxCopyFail"));
      return false;
    }
  }

  async function openSns(name: string) {
    const u = encodeURIComponent(cardUrl);
    const enc = encodeURIComponent(`${t("rxScratchTitle")} · ${lucky?.action ?? ""}`);
    const urls: Record<string, string> = {
      X: `https://twitter.com/intent/tweet?text=${enc}&url=${u}`,
      페이스북: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      밴드: `https://band.us/plugin/share?body=${enc}%0A${u}&route=${u}`,
      문자: `sms:?&body=${enc}%20${u}`,
    };
    if (urls[name]) {
      window.open(urls[name], "_blank", "noopener,noreferrer");
      return;
    }
    if (name === "인스타그램") {
      await run("imageOnly");
      return;
    }
    // 카카오톡: 카드 이미지 + 찻잔타로 주소 함께 공유
    await run("share");
  }

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-sm overflow-y-auto overflow-x-hidden border-none bg-background p-4">
        <DialogTitle className="sr-only">{t("rxScratchTitle")}</DialogTitle>
        <div
          ref={ref}
          className="rx-paper relative mx-auto flex aspect-[9/16] w-full max-w-[300px] flex-col items-center justify-between overflow-hidden rounded-2xl p-6 text-center text-cocoa"
        >
          <div className="pointer-events-none absolute inset-3 rounded-xl border border-gold/70" />
          <div className="pointer-events-none absolute inset-[18px] rounded-lg border border-gold/30" />
          <div className="relative pt-5">
            <p className="text-[9px] tracking-[0.4em] text-primary">TEACUP TAROT</p>
            <p className="mt-2 font-serif text-[22px] font-bold">{t("rxScratchTitle")}</p>
            <p className="mt-1 text-[10px] tracking-widest opacity-70">{today}</p>
          </div>

          <div className="relative flex w-full flex-col items-center justify-center px-2">
            {/* 오늘의 색 · 숫자 */}
            <div className="flex w-full items-center justify-center gap-6">
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[9px] tracking-widest text-primary">{t("rxLuckyColor")}</span>
                <div className="flex items-center gap-1.5">
                  {lucky?.colorHex && (
                    <span
                      className="size-3.5 shrink-0 rounded-full border border-cocoa/20"
                      style={{ backgroundColor: lucky.colorHex }}
                    />
                  )}
                  <span className="font-serif text-[15px] font-bold">{lucky?.color ?? "—"}</span>
                </div>
              </div>
              <span className="h-8 w-px bg-gold/45" />
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[9px] tracking-widest text-primary">{t("rxLuckyNumber")}</span>
                <span className="font-serif text-[20px] font-bold leading-none">{lucky?.number ?? "—"}</span>
              </div>
            </div>

            {/* 오늘의 행운 행동 */}
            <div className="mt-5 w-full">
              <div className="mx-auto mb-3.5 h-px w-16 bg-gold/60" />
              <p className="mb-1.5 text-[9px] tracking-[0.25em] text-primary">{t("rxLuckyActionLabel")}</p>
              <p className="min-h-14 font-serif text-[16px] font-bold leading-relaxed">
                {busy || !lucky ? t("rxWriting") : `“${lucky.action}”`}
              </p>
              <div className="mx-auto mt-3.5 h-px w-16 bg-gold/60" />
            </div>

            {/* 금박 긁기 커버 (다 긁으면 사라짐) */}
            {!busy && lucky && !scratched && (
              <canvas
                ref={canvasRef}
                className="absolute inset-0 z-10 h-full w-full touch-none cursor-pointer rounded-xl"
                onPointerDown={(e) => {
                  drawing.current = true;
                  scratch(e);
                }}
                onPointerMove={scratch}
                onPointerUp={() => (drawing.current = false)}
                onPointerLeave={() => (drawing.current = false)}
              />
            )}
          </div>

          <div className="relative flex flex-col items-center gap-1 pb-4">
            <div className="rounded-md bg-card p-1">
              <QRCodeSVG value={APP_URL} size={46} bgColor="transparent" fgColor="currentColor" className="text-cocoa" />
            </div>
            <a href={APP_URL} target="_blank" rel="noopener noreferrer" className="text-[9px] font-semibold tracking-tight text-primary underline underline-offset-2">
              {t("rxVisitLink")}
            </a>
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {scratched ? t("rxScratchRevealed") : t("rxScratchHint")}
        </p>
        <div className="mt-1 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => void run("save")} disabled={busy || !lucky || !scratched}>
            {t("rxSaveImage")}
          </Button>
          <Button onClick={() => void run("share")} disabled={busy || !lucky || !scratched}>
            {t("rxShare")}
          </Button>
        </div>
        <div className="mt-1 flex min-w-0 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
          <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{cardUrl}</span>
          <Button size="sm" variant="secondary" className="shrink-0" onClick={() => void copyUrl(cardUrl, t("rxLinkCopied"))}>{t("rxCopy")}</Button>
        </div>
        <div className="grid grid-cols-6 gap-1 text-center">
          {SNS.map((s) => (
            <button
              key={s.name}
              type="button"
              onClick={() => void openSns(s.name)}
              className="flex flex-col items-center gap-1 rounded-lg py-1 text-[10px] text-foreground hover:bg-muted"
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-muted text-sm font-semibold">{s.icon}</span>
              {s.name}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
