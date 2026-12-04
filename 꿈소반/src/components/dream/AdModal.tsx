import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { sfx } from "@/lib/sfx";
import { useT } from "@/lib/guide-lang-context";

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (msg: string) => void };
  }
}

export function isAppWrapper(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(window.ReactNativeWebView) || new URLSearchParams(window.location.search).get("app") === "1";
}

export function AdModal({
  open,
  message,
  seconds = 5,
  onDone,
  onCancel,
}: {
  open: boolean;
  message: string;
  seconds?: number;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const t = useT();
  const [left, setLeft] = useState(seconds);
  const [nativeAdActive, setNativeAdActive] = useState(false);
  const onDoneRef = useRef(onDone);
  const onCancelRef = useRef(onCancel);
  onDoneRef.current = onDone;
  onCancelRef.current = onCancel;

  useEffect(() => {
    if (!open) {
      setNativeAdActive(false);
      return;
    }

    let settled = false;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    setLeft(seconds);

    const startWebTimer = () => {
      if (intervalId) return;
      intervalId = setInterval(() => {
        setLeft((l) => {
          if (l <= 1) {
            if (intervalId) clearInterval(intervalId);
            if (!settled) {
              settled = true;
              setTimeout(() => onDoneRef.current(), 250);
            }
            return 0;
          }
          sfx.tap();
          return l - 1;
        });
      }, 1000);
    };

    if (typeof window !== "undefined" && window.ReactNativeWebView) {
      let acked = false;
      const handleMsg = (e: MessageEvent) => {
        try {
          const data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
          if (data?.type === "REWARDED_AD_ACK") {
            acked = true;
            setNativeAdActive(true);
          } else if (data?.type === "REWARDED_AD_DONE") {
            acked = true;
            if (!settled) {
              settled = true;
              onDoneRef.current();
            }
          } else if (data?.type === "REWARDED_AD_CLOSED") {
            acked = true;
            if (!settled) {
              settled = true;
              onCancelRef.current?.();
            }
          }
        } catch {
          /* ignore non-JSON messages */
        }
      };

      window.addEventListener("message", handleMsg);
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: "SHOW_REWARDED_AD" }));
      const fallback = setTimeout(() => {
        if (!acked) startWebTimer();
      }, 1200);

      return () => {
        clearTimeout(fallback);
        if (intervalId) clearInterval(intervalId);
        window.removeEventListener("message", handleMsg);
      };
    }

    startWebTimer();
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [open, seconds]);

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
          <span className="px-4 text-center text-xs text-muted-foreground">
            {nativeAdActive ? t.adWaitNative : t.adWait(left)}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-moon-gradient transition-all duration-1000 ease-linear"
            style={{ width: `${nativeAdActive ? 50 : ((seconds - left) / seconds) * 100}%` }}
          />
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {nativeAdActive ? t.adChecking : left > 0 ? t.adCountdown(left) : t.adReady}
        </p>
      </DialogContent>
    </Dialog>
  );
}
