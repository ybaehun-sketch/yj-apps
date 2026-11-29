import { createFileRoute } from "@tanstack/react-router";
import { guidesListQuery, LocalizedGuideListPage } from "@/components/LocalizedGuideViews";

const T = "마음 찻집 이야기 — 찻잔 타로";
const D = "잠 못 드는 밤, 혼자 끙끙대던 연애·일·관계 고민에 따뜻한 차 한잔 같은 글을 건네요.";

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
    links: [{ rel: "canonical", href: "https://teacuptarot.com/guide" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(guidesListQuery),
  component: () => <LocalizedGuideListPage />,
});
