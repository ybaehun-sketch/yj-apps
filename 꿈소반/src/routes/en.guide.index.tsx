import { createFileRoute } from "@tanstack/react-router";
import { guidesListQuery, LocalizedGuideListPage } from "@/components/LocalizedGuideViews";

const T = "Dream Dictionary — DreamSoban";
const D = "Explore gentle dream interpretations blending Eastern symbolism and modern psychology.";

export const Route = createFileRoute("/en/guide/")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://dreamsoban.app/en/guide" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(guidesListQuery),
  component: () => <LocalizedGuideListPage lang="en" />,
});
