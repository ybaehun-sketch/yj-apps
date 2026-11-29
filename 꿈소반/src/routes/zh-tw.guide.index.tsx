import { createFileRoute } from "@tanstack/react-router";
import { guidesListQuery, LocalizedGuideListPage } from "@/components/LocalizedGuideViews";

const T = "解夢百科 — 夢小盤";
const D = "結合傳統解夢象徵與現代心理學，溫柔解析昨晚夢境帶來的訊息。";

export const Route = createFileRoute("/zh-tw/guide/")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://dreamsoban.app/zh-tw/guide" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(guidesListQuery),
  component: () => <LocalizedGuideListPage lang="zh-TW" />,
});
