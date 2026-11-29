import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { sfx } from "@/lib/sfx";
import { useT } from "@/lib/guide-lang-context";

export function AdModal({
  open,
  message,
  seconds = 5,
  onDone,
}: {
  open: boolean;
  message: string;
  seconds?: number;
  onDone: () => void;
}) {
  const t = useT();
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (!open) return;
    setLeft(seconds);
    const id = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          clearInterval(id);
          setTimeout(onDone, 250);
          return 0;
        }
        sfx.tap();
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Dialog open={open}>
      <DialogContent
        className="glass max-w-sm border-border text-foreground [&>button]:hidden"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogTitle className="text-center text-lg">{t.adTitle}</DialogTitle>
        <DialogDescription className="text-center text-muted-foreground">{message}</DialogDescription>
        <div className="relative mt-2 flex aspect-video flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-border/60 bg-background/40">
          <span className="text-4xl">✨</span>
          <span className="text-xs text-muted-foreground">{t.adWait(left)}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-moon-gradient transition-all duration-1000 ease-linear"
            style={{ width: `${((seconds - left) / seconds) * 100}%` }}
          />
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {left > 0 ? t.adCountdown(left) : t.adReady}
        </p>
      </DialogContent>
    </Dialog>
  );
}
