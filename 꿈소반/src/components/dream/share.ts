import { toPng } from "html-to-image";
import { toast } from "sonner";
import { SITE_DICT, type SiteLang } from "@/lib/site-i18n";

export async function shareNode(node: HTMLElement | null, filename: string, text: string, lang: SiteLang = "ko") {
  if (!node) return;
  const t = SITE_DICT[lang];
  try {
    const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true });
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], filename, { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], title: t.shareTitle, text });
      return;
    }
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    a.click();
    toast.success(t.shareSaved);
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return;
    toast.error(t.shareFail);
  }
}
