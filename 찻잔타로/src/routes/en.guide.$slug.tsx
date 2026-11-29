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
      <p className="mb-4">Story not found.</p>
      <Link to="/en/guide" className="underline">Back to stories</Link>
    </main>
  ),
  component: () => {
    const { slug } = Route.useParams();
    return <LocalizedGuideDetailPage slug={slug} fixedLang="en" />;
  },
});
