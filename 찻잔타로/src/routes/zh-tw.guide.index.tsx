import { createFileRoute } from "@tanstack/react-router";
import { guidesListQuery, LocalizedGuideListPage } from "@/components/LocalizedGuideViews";

const T = "暖心茶屋專欄 — 茶杯塔羅";
const D = "塔羅牌義解析，以及陪伴戀愛、工作與人際煩惱的溫暖短文。";

export const Route = createFileRoute("/zh-tw/guide/")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://teacuptarot.com/zh-tw/guide" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(guidesListQuery),
  component: () => <LocalizedGuideListPage fixedLang="zh-TW" />,
});
