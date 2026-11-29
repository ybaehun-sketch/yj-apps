import { createFileRoute } from "@tanstack/react-router";
import { guidesListQuery, LocalizedGuideListPage } from "@/components/LocalizedGuideViews";

const T = "夢占い事典 — 夢ソバン";
const D = "伝統的な夢判断と心理学の視点から、昨夜の夢の意味をやさしく紐解きます。";

export const Route = createFileRoute("/ja/guide/")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://dreamsoban.app/ja/guide" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(guidesListQuery),
  component: () => <LocalizedGuideListPage lang="ja" />,
});
