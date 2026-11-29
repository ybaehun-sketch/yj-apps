import { createFileRoute } from "@tanstack/react-router";
import { storiesQuery } from "@/lib/stories-query";
import { LocalizedStoryListPage } from "@/components/LocalizedStoryViews";

const T = "竹林のほっとコラム — 竹林のストレス解消";
const D = "人間関係のモヤモヤや心の境界線の守り方を、やさしく実践的にお届けします。";

export const Route = createFileRoute("/ja/story/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://bambooforest.app/ja/story" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storiesQuery),
  component: () => <LocalizedStoryListPage lang="ja" />,
});
