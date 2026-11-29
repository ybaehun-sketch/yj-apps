import { createFileRoute } from "@tanstack/react-router";
import { storiesQuery } from "@/lib/stories-query";
import { LocalizedStoryListPage } from "@/components/LocalizedStoryViews";

const T = "竹林暖心專欄 — 竹林解憂";
const D = "陪伴你面對職場與人際壓力，溫柔學會設立界線、照顧自己的內心。";

export const Route = createFileRoute("/zh-tw/story/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://bambooforest.app/zh-tw/story" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storiesQuery),
  component: () => <LocalizedStoryListPage lang="zh-TW" />,
});
