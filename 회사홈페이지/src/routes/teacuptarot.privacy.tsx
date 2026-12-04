import { createFileRoute } from "@tanstack/react-router";
import { SiblingLegalView } from "@/components/SiblingLegalView";

const PAGE_TITLE = "찻잔타로 개인정보처리방침 | YJ Studio";
const PAGE_DESC = "찻잔 타로가 어떤 개인정보를 왜 모으고, 얼마나 보관하며, 어떻게 지우는지 안내해요.";

export const Route = createFileRoute("/teacuptarot/privacy")({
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
  component: TeacupTarotPrivacyPage,
});

function TeacupTarotPrivacyPage() {
  return <SiblingLegalView service="teacuptarot" kind="privacy" />;
}
