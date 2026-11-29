import { createFileRoute, Link } from "@tanstack/react-router";
import {
  buildGuideHead,
  guideDetailQuery,
  LocalizedGuideDetailPage,
} from "@/components/LocalizedGuideViews";

export const Route = createFileRoute("/zh-tw/guide/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(guideDetailQuery(params.slug, "zh-TW")),
  head: ({ loaderData, params }) => buildGuideHead(loaderData, params.slug, "zh-TW"),
  notFoundComponent: () => (
    <main className="mx-auto max-w-md p-10 text-center">
      <p className="mb-4">找不到這篇文章。</p>
      <Link to="/zh-tw/guide" className="underline">回到文章列表</Link>
    </main>
  ),
  component: () => {
    const { slug } = Route.useParams();
    return <LocalizedGuideDetailPage slug={slug} fixedLang="zh-TW" />;
  },
});
