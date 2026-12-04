import { createFileRoute } from "@tanstack/react-router";
import { SiblingLegalView } from "@/components/SiblingLegalView";

const PAGE_TITLE = "찻잔타로 이용약관 | YJ Studio";
const PAGE_DESC = "찻잔 타로 AI 상담 서비스의 이용 조건과 이용 제한 기준을 안내해요.";

export const Route = createFileRoute("/teacuptarot/terms")({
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
  component: TeacupTarotTermsPage,
});

function TeacupTarotTermsPage() {
  return <SiblingLegalView service="teacuptarot" kind="terms" />;
}
