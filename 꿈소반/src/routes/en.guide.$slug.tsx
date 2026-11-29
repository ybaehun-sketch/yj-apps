import { createFileRoute, Link } from "@tanstack/react-router";
import {
  buildGuideHead,
  guideDetailQuery,
  LocalizedGuideDetailPage,
} from "@/components/LocalizedGuideViews";

export const Route = createFileRoute("/en/guide/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(guideDetailQuery(params.slug, "en")),
  head: ({ loaderData, params }) => buildGuideHead(loaderData, params.slug, "en"),
  notFoundComponent: () => (
    <main className="mx-auto max-w-md p-10 text-center">
      <p className="mb-4">Article not found.</p>
      <Link to="/en/guide" className="underline">Back to Dream Dictionary</Link>
    </main>
  ),
  component: () => {
    const { slug } = Route.useParams();
    return <LocalizedGuideDetailPage slug={slug} lang="en" />;
  },
});
