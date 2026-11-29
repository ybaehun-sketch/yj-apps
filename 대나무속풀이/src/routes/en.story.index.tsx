import { createFileRoute } from "@tanstack/react-router";
import { storiesQuery } from "@/lib/stories-query";
import { LocalizedStoryListPage } from "@/components/LocalizedStoryViews";

const T = "Bamboo Forest Columns — Bamboo Forest";
const D = "Warm, practical reads on setting boundaries, handling tough relationships, and protecting your peace.";

export const Route = createFileRoute("/en/story/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://bambooforest.app/en/story" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storiesQuery),
  component: () => <LocalizedStoryListPage lang="en" />,
});
