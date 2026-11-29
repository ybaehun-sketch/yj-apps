import { createFileRoute, Link } from "@tanstack/react-router";
import {
  buildStoryHead,
  LocalizedStoryDetailPage,
  storyDetailQuery,
} from "@/components/LocalizedStoryViews";

export const Route = createFileRoute("/ja/story/$slug")({
  staticData: { sitemap: true },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(storyDetailQuery(params.slug, "ja")),
  head: ({ loaderData, params }) => buildStoryHead(loaderData, params.slug, "ja"),
  notFoundComponent: () => (
    <main className="mx-auto max-w-md p-10 text-center">
      <p className="mb-4">記事が見つかりませんでした。</p>
      <Link to="/ja/story" className="underline">コラム一覧へ</Link>
    </main>
  ),
  component: () => {
    const { slug } = Route.useParams();
    return <LocalizedStoryDetailPage slug={slug} lang="ja" />;
  },
});
