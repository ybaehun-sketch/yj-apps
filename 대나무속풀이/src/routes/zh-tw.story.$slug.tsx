import { createFileRoute, Link } from "@tanstack/react-router";
import {
  buildStoryHead,
  LocalizedStoryDetailPage,
  storyDetailQuery,
} from "@/components/LocalizedStoryViews";

export const Route = createFileRoute("/zh-tw/story/$slug")({
  staticData: { sitemap: true },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(storyDetailQuery(params.slug, "zh-TW")),
  head: ({ loaderData, params }) => buildStoryHead(loaderData, params.slug, "zh-TW"),
  notFoundComponent: () => (
    <main className="mx-auto max-w-md p-10 text-center">
      <p className="mb-4">找不到這篇文章。</p>
      <Link to="/zh-tw/story" className="underline">回到專欄列表</Link>
    </main>
  ),
  component: () => {
    const { slug } = Route.useParams();
    return <LocalizedStoryDetailPage slug={slug} lang="zh-TW" />;
  },
});
