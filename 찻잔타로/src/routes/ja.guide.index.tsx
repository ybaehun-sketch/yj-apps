import { createFileRoute } from "@tanstack/react-router";
import { guidesListQuery, LocalizedGuideListPage } from "@/components/LocalizedGuideViews";

const T = "心のお茶屋コラム — ティーカップタロット";
const D = "タロットの意味や恋愛・仕事・人間関係の悩みに寄り添うコラムをお届けします。";

export const Route = createFileRoute("/ja/guide/")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://teacuptarot.com/ja/guide" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(guidesListQuery),
  component: () => <LocalizedGuideListPage fixedLang="ja" />,
});
