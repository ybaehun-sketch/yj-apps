import { forwardRef, useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/sound";
import { useT } from "@/lib/story-lang-context";
import type { SiteLang } from "@/lib/site-i18n";

export type LottoPick = {
  main: number[];
  bonus?: number;
};

function pickUnique(count: number, max: number): number[] {
  const s = new Set<number>();
  while (s.size < count) s.add(1 + Math.floor(Math.random() * max));
  return [...s].sort((a, b) => a - b);
}

/** 언어(국가)별 공식 로또 규격 번호 생성: 한국 6/45, 미국 Powerball(5/69+1/26), 일본 ロト6(6/43), 대만 大樂透(6/49) */
export function pickLottoForLang(lang: SiteLang): LottoPick {
  if (lang === "en") {
    return {
      main: pickUnique(5, 69),
      bonus: 1 + Math.floor(Math.random() * 26),
    };
  }
  if (lang === "ja") return { main: pickUnique(6, 43) };
  if (lang === "zh-TW") return { main: pickUnique(6, 49) };
  return { main: pickUnique(6, 45) };
}

function ballClass(n: number) {
  if (n <= 10) return "bg-amber-400 text-slate-950";
  if (n <= 20) return "bg-sky-400 text-slate-950";
  if (n <= 30) return "bg-rose-500 text-white";
  if (n <= 40) return "bg-slate-400 text-slate-950";
  return "bg-emerald-400 text-slate-950";
}

export const LottoScratch = forwardRef<
  HTMLDivElement,
  {
    pick: LottoPick;
    prescription: string;
    ticket: string;
    revealed?: boolean;
    onReveal?: () => void;
  }
>(({ pick, prescription, ticket, revealed: controlledRevealed, onReveal }, ref) => {
  const { t, lang } = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [internalRevealed, setInternalRevealed] = useState(false);
  const revealed = controlledRevealed ?? internalRevealed;
  const drawing = useRef(false);

  const reveal = () => {
    setInternalRevealed(true);
    onReveal?.();
  };

  useEffect(() => {
    if (revealed) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    cv.width = Math.max(200, r.width * 2);
    cv.height = Math.max(120, r.height * 2);
    const g = cv.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, cv.width, cv.height);
    grad.addColorStop(0, "#94a3b8");
    grad.addColorStop(0.5, "#fde68a");
    grad.addColorStop(1, "#94a3b8");
    g.fillStyle = grad;
    g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = "#1e293b";
    g.font = `bold ${Math.max(26, cv.height / 6.5)}px "Gowun Batang", sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(t.lotto.coin, cv.width / 2, cv.height / 2);
  }, [t.lotto.coin, revealed, pick]);

  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || revealed) return;
    const cv = canvasRef.current!;
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * 2;
    const y = (e.clientY - r.top) * 2;
    const g = cv.getContext("2d")!;
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.arc(x, y, 36, 0, Math.PI * 2);
    g.fill();
    if (Math.random() < 0.3) sfx.scratch();
    if (Math.random() < 0.12) {
      const d = g.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0;
      for (let i = 3; i < d.length; i += 64) if (d[i] === 0) clear++;
      if (clear / (d.length / 64) > 0.45) {
        reveal();
        sfx.reward();
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={ref}
        aria-label={t.lotto.aria}
        className="w-full max-w-sm overflow-hidden rounded-2xl border border-emerald-500/40 bg-gradient-to-b from-[#0b1f17] via-[#0e261d] to-[#081510] p-5 text-slate-100 shadow-xl"
      >
        <div className="mb-3 flex items-center justify-between text-xs text-emerald-300/80">
          <span>{t.lotto.brand}</span>
          <span className="font-mono opacity-80">{ticket}</span>
        </div>

        <div className="mb-4 text-center">
          <div className="mb-2 inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
            {t.lotto.badge}
          </div>
          <h3 className="font-display text-xl font-bold text-white">{t.lotto.title}</h3>
          <p className="mt-1 text-xs text-emerald-200/75">{t.lotto.rule}</p>
        </div>

        <div className="relative flex min-h-[118px] flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-amber-400/50 bg-[#112c21] p-4">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {pick.main.map((n) => (
              <span
                key={n}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold shadow-md ${
                  lang === "en" ? "bg-white text-slate-900" : ballClass(n)
                }`}
              >
                {n}
              </span>
            ))}
            {pick.bonus !== undefined && (
              <>
                <span className="px-0.5 text-xs font-bold text-amber-300">+</span>
                <span
                  title="Powerball"
                  className="relative flex h-10 w-10 items-center justify-center rounded-full bg-rose-600 text-sm font-bold text-white ring-2 ring-amber-300 shadow-md"
                >
                  {pick.bonus}
                  <span className="absolute -bottom-1.5 rounded bg-slate-950/90 px-1 text-[9px] font-bold text-rose-300">
                    PB
                  </span>
                </span>
              </>
            )}
          </div>
          <p className="mt-3 text-center text-xs leading-relaxed text-amber-200/90">“{prescription}”</p>

          {!revealed && (
            <canvas
              ref={canvasRef}
              className="absolute inset-0 h-full w-full touch-none cursor-pointer transition-opacity duration-500"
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
      </div>

      <p className="text-center text-sm text-muted-foreground">
        {revealed ? t.lotto.revealed : t.lotto.hint}
      </p>
    </div>
  );
});
LottoScratch.displayName = "LottoScratch";
