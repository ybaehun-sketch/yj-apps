import { createFileRoute, Link } from "@tanstack/react-router";
import {
  buildGuideHead,
  guideDetailQuery,
  LocalizedGuideDetailPage,
} from "@/components/LocalizedGuideViews";

export const Route = createFileRoute("/ja/guide/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(guideDetailQuery(params.slug, "ja")),
  head: ({ loaderData, params }) => buildGuideHead(loaderData, params.slug, "ja"),
  notFoundComponent: () => (
    <main className="mx-auto max-w-md p-10 text-center">
      <p className="mb-4">記事が見つかりませんでした。</p>
      <Link to="/ja/guide" className="underline">コラム一覧へ</Link>
    </main>
  ),
  component: () => {
    const { slug } = Route.useParams();
    return <LocalizedGuideDetailPage slug={slug} fixedLang="ja" />;
  },
});
