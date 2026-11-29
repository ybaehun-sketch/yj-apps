import { createFileRoute, Link } from "@tanstack/react-router";
import {
  buildGuideHead,
  guideDetailQuery,
  LocalizedGuideDetailPage,
} from "@/components/LocalizedGuideViews";

export const Route = createFileRoute("/guide/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(guideDetailQuery(params.slug, "ko")),
  head: ({ loaderData, params }) => buildGuideHead(loaderData, params.slug, "ko"),
  notFoundComponent: () => (
    <main className="mx-auto max-w-md p-10 text-center">
      <p className="mb-4">찾으시는 글이 없어요.</p>
      <Link to="/guide" className="underline">꿈해몽 사전으로</Link>
    </main>
  ),
  component: () => {
    const { slug } = Route.useParams();
    return <LocalizedGuideDetailPage slug={slug} lang="ko" />;
  },
});
