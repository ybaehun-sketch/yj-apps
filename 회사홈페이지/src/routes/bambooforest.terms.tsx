import { createFileRoute } from "@tanstack/react-router";
import { SiblingLegalView } from "@/components/SiblingLegalView";

const PAGE_TITLE = "대나무숲 속풀이 이용약관 | YJ Studio";
const PAGE_DESC = "대나무숲 속풀이(bambooforest.app) 서비스 이용약관 및 AI 답변 면책 안내입니다.";

export const Route = createFileRoute("/bambooforest/terms")({
  head: () => ({
    meta: [
      { title: PAGE_TITLE },
      { name: "description", content: PAGE_DESC },
      { property: "og:title", content: PAGE_TITLE },
      { property: "og:description", content: PAGE_DESC },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BambooForestTermsPage,
});

function BambooForestTermsPage() {
  return <SiblingLegalView service="bambooforest" kind="terms" />;
}
