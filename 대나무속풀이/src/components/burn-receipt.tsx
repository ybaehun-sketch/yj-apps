import { forwardRef } from "react";
import type { Receipt, VentResult } from "@/lib/forest";
import { useT } from "@/lib/story-lang-context";

export const BurnReceipt = forwardRef<HTMLDivElement, { result: VentResult; receipt: Receipt }>(
  ({ result, receipt }, ref) => {
    const { t } = useT();
    return (
      <div ref={ref} className="burn-receipt mx-auto aspect-[9/16] w-full max-w-[360px] p-6 text-center" aria-label={t.receipt.aria}>
        <div className="flex h-full min-h-0 flex-col">
          <p className="font-mono text-xs">{t.receipt.brand}</p>
          <h2 className="font-display mt-3 text-2xl font-bold">{t.receipt.title}</h2>
          <p className="mt-1 font-mono text-xs">{t.receipt.sub}</p>
          <div className="receipt-divider my-5" />
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-left text-xs">
            <dt>{t.receipt.burnedAt}</dt><dd className="text-right">{new Intl.DateTimeFormat(t.locale, { dateStyle: "short", timeStyle: "short" }).format(new Date(receipt.burnedAt))}</dd>
            <dt>{t.receipt.ticket}</dt><dd className="text-right font-mono">{receipt.ticket}</dd>
            <dt>{t.receipt.remaining}</dt><dd className="text-right">{t.receipt.remainingVal}</dd>
          </dl>
          <div className="receipt-divider my-5" />
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <p className="text-xs">{t.receipt.todayRx}</p>
            <p className="font-display text-lg font-bold">{result.title}</p>
            <p className="font-display break-words text-2xl font-bold leading-relaxed">“{result.prescription}”</p>
            <div className="receipt-stamp mt-2 px-4 py-2 text-xl font-bold">{t.receipt.stamp}</div>
          </div>
          <div className="receipt-divider my-4" />
          <div className="receipt-barcode mx-auto h-9 w-4/5" aria-hidden="true" />
          <p className="mt-2 font-mono text-[10px]">{receipt.ticket}</p>
          <p className="mt-3 text-[10px]">{t.receipt.footer}</p>
        </div>
      </div>
    );
  },
);
BurnReceipt.displayName = "BurnReceipt";