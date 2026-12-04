import { createFileRoute } from "@tanstack/react-router";
import { SiblingLegalView } from "@/components/SiblingLegalView";

const PAGE_TITLE = "꿈소반 이용약관 | YJ Studio";
const PAGE_DESC = "꿈소반(dreamsoban.app) AI 꿈해몽 서비스 이용약관 및 면책 안내입니다.";

export const Route = createFileRoute("/dreamsoban/terms")({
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
  component: DreamsobanTermsPage,
});

function DreamsobanTermsPage() {
  return <SiblingLegalView service="dreamsoban" kind="terms" />;
}
