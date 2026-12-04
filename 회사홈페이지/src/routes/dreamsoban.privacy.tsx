import { createFileRoute } from "@tanstack/react-router";
import { SiblingLegalView } from "@/components/SiblingLegalView";

const PAGE_TITLE = "꿈소반 개인정보처리방침 | YJ Studio";
const PAGE_DESC = "꿈소반(dreamsoban.app)의 익명·비저장 원칙과 개인정보 및 쿠키 처리 방침 안내입니다.";

export const Route = createFileRoute("/dreamsoban/privacy")({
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
  component: DreamsobanPrivacyPage,
});

function DreamsobanPrivacyPage() {
  return <SiblingLegalView service="dreamsoban" kind="privacy" />;
}
