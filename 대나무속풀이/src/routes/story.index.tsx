import { createFileRoute } from "@tanstack/react-router";
import { storiesQuery } from "@/lib/stories-query";
import { LocalizedStoryListPage } from "@/components/LocalizedStoryViews";

const T = "속풀이 칼럼 — 대나무숲 속풀이";
const D = "얄미운 상사, 서운한 친구, 답답한 가족… 속 터지는 상황별 대처법과 내 마음 지키는 법을 읽어보세요.";

export const Route = createFileRoute("/story/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://bambooforest.app/story" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storiesQuery),
  component: () => <LocalizedStoryListPage lang="ko" />,
});
