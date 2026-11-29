import { createFileRoute, Link } from "@tanstack/react-router";
import {
  buildStoryHead,
  LocalizedStoryDetailPage,
  storyDetailQuery,
} from "@/components/LocalizedStoryViews";

export const Route = createFileRoute("/en/story/$slug")({
  staticData: { sitemap: true },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(storyDetailQuery(params.slug, "en")),
  head: ({ loaderData, params }) => buildStoryHead(loaderData, params.slug, "en"),
  notFoundComponent: () => (
    <main className="mx-auto max-w-md p-10 text-center">
      <p className="mb-4">Article not found.</p>
      <Link to="/en/story" className="underline">Back to columns</Link>
    </main>
  ),
  component: () => {
    const { slug } = Route.useParams();
    return <LocalizedStoryDetailPage slug={slug} lang="en" />;
  },
});
