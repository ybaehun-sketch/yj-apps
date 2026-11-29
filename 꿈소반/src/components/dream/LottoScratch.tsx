import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/sfx";
import { useGuideLang, useT } from "@/lib/guide-lang-context";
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

export function formatLottoText(pick: LottoPick): string {
  const base = pick.main.join(", ");
  return pick.bonus !== undefined ? `${base} + PB ${pick.bonus}` : base;
}

function ballClass(n: number) {
  if (n <= 10) return "bg-moon text-primary-foreground";
  if (n <= 20) return "bg-calm text-primary-foreground";
  if (n <= 30) return "bg-destructive text-destructive-foreground";
  if (n <= 40) return "bg-muted-foreground text-background";
  return "bg-lucky text-primary-foreground";
}

export function LottoScratch({
  pick,
  revealed: controlledRevealed,
  onReveal,
}: {
  pick?: LottoPick;
  revealed?: boolean;
  onReveal?: () => void;
}) {
  const { lang } = useGuideLang();
  const t = useT();
  const [fallbackPick] = useState<LottoPick>(() => pickLottoForLang(lang));
  const activePick = pick ?? fallbackPick;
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
    cv.width = r.width * 2;
    cv.height = r.height * 2;
    const g = cv.getContext("2d")!;
    const css = getComputedStyle(document.documentElement);
    const grad = g.createLinearGradient(0, 0, cv.width, cv.height);
    grad.addColorStop(0, css.getPropertyValue("--muted-foreground"));
    grad.addColorStop(0.5, css.getPropertyValue("--moon"));
    grad.addColorStop(1, css.getPropertyValue("--muted-foreground"));
    g.fillStyle = grad;
    g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = css.getPropertyValue("--primary-foreground");
    g.font = `bold ${cv.height / 6}px "Gowun Dodum", sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(t.lottoCoin, cv.width / 2, cv.height / 2);
  }, [t.lottoCoin, revealed]);

  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || revealed) return;
    const cv = canvasRef.current!;
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * 2;
    const y = (e.clientY - r.top) * 2;
    const g = cv.getContext("2d")!;
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.arc(x, y, 34, 0, Math.PI * 2);
    g.fill();
    if (Math.random() < 0.3) sfx.scratch();
    if (Math.random() < 0.1) {
      const d = g.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0;
      for (let i = 3; i < d.length; i += 64) if (d[i] === 0) clear++;
      if (clear / (d.length / 64) > 0.5) {
        reveal();
        sfx.reward();
      }
    }
  };

  return (
    <div className="animate-rise flex flex-col items-center gap-3">
      <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border-2 border-moon/60 bg-secondary p-5">
        <p className="mb-1 text-center font-serif text-base text-moon">{t.lottoTitle}</p>
        <p className="mb-3 text-center text-[11px] text-muted-foreground">{t.lottoRule}</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {activePick.main.map((n) => (
            <span
              key={n}
              className={`flex h-10 w-10 items-center justify-center rounded-full font-bold shadow-glow ${
                lang === "en" ? "bg-white text-slate-900" : ballClass(n)
              }`}
            >
              {n}
            </span>
          ))}
          {activePick.bonus !== undefined && (
            <>
              <span className="text-xs font-bold text-muted-foreground">+</span>
              <span
                title="Powerball"
                className="relative flex h-10 w-10 items-center justify-center rounded-full bg-rose-600 font-bold text-white ring-2 ring-rose-300/70 shadow-glow"
              >
                {activePick.bonus}
                <span className="absolute -bottom-1.5 rounded bg-background/90 px-1 text-[9px] font-bold text-rose-400">
                  PB
                </span>
              </span>
            </>
          )}
        </div>
        {!revealed && (
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full touch-none cursor-pointer transition-opacity duration-700"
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
      <p className="text-center text-sm text-muted-foreground">
        {revealed ? t.lottoRevealed : t.lottoHint}
      </p>
    </div>
  );
}
