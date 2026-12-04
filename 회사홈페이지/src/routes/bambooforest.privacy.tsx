import { createFileRoute } from "@tanstack/react-router";
import { SiblingLegalView } from "@/components/SiblingLegalView";

const PAGE_TITLE = "대나무숲 속풀이 개인정보처리방침 | YJ Studio";
const PAGE_DESC = "대나무숲 속풀이(bambooforest.app)의 비저장 익명 원칙과 개인정보처리방침 안내입니다.";

export const Route = createFileRoute("/bambooforest/privacy")({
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
  component: BambooForestPrivacyPage,
});

function BambooForestPrivacyPage() {
  return <SiblingLegalView service="bambooforest" kind="privacy" />;
}
