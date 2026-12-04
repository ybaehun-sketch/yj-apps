import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { sfx } from "@/lib/sound";
import { useT } from "@/lib/story-lang-context";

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
  const { t } = useT();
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
      <DialogContent className="max-w-xs border-border/80 bg-card/95 text-center backdrop-blur [&>button]:hidden">
        <DialogTitle className="font-display text-lg text-primary">{t.home.breathLabel}</DialogTitle>
        <DialogDescription className="text-sm text-foreground">{message}</DialogDescription>
        <div className="my-4 flex items-center justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-primary bg-primary/10">
            <span className="font-display text-3xl text-primary">
              {nativeAdActive ? "···" : left}
            </span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{t.home.breathBody}</p>
      </DialogContent>
    </Dialog>
  );
}
