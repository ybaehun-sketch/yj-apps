import { createFileRoute, Link } from "@tanstack/react-router";
import {
  buildStoryHead,
  LocalizedStoryDetailPage,
  storyDetailQuery,
} from "@/components/LocalizedStoryViews";

export const Route = createFileRoute("/story/$slug")({
  staticData: { sitemap: true },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(storyDetailQuery(params.slug, "ko")),
  head: ({ loaderData, params }) => buildStoryHead(loaderData, params.slug, "ko"),
  notFoundComponent: () => (
    <main className="mx-auto max-w-md p-10 text-center">
      <p className="mb-4">찾으시는 글이 없어요.</p>
      <Link to="/story" className="underline">속풀이 칼럼으로</Link>
    </main>
  ),
  component: () => {
    const { slug } = Route.useParams();
    return <LocalizedStoryDetailPage slug={slug} lang="ko" />;
  },
});
