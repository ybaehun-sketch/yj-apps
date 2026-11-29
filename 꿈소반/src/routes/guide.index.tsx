import { createFileRoute } from "@tanstack/react-router";
import { guidesListQuery, LocalizedGuideListPage } from "@/components/LocalizedGuideViews";

const T = "꿈해몽 사전 — 꿈소반";
const D = "이가 빠지는 꿈, 돼지꿈, 뱀꿈… 간밤의 꿈이 마음에 걸린다면 전통 해몽과 심리학으로 풀어낸 꿈풀이 글을 읽어보세요.";

export const Route = createFileRoute("/guide/")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://dreamsoban.app/guide" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(guidesListQuery),
  component: () => <LocalizedGuideListPage lang="ko" />,
});
