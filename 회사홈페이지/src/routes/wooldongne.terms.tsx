import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

const PAGE_TITLE = "울동네 이용약관 | YJ Studio";
const PAGE_DESC = "울동네(wooldongne.com) 서비스 이용약관 및 안내입니다.";

export const Route = createFileRoute("/wooldongne/terms")({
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
  component: WooldongneTermsPage,
});

function WooldongneTermsPage() {
  return (
    <LegalPage title="울동네 이용약관">
      <p>
        본 약관은 와이제이 스튜디오가 운영하는 <strong>울동네</strong>(
        <a className="text-primary underline" href="https://wooldongne.com" target="_blank" rel="noopener noreferrer">
          wooldongne.com
        </a>
        ) 웹 및 모바일 앱 서비스에 적용됩니다. (시행일: 2026년 11월){" "}
        <Link className="text-primary underline" to="/wooldongne/privacy">
          개인정보처리방침 보기
        </Link>
      </p>

      <section>
        <h2>1. 서비스 목적 및 성격</h2>
        <p>
          울동네는 중앙부처 및 지방자치단체의 복지·생활혜택 공고를 알기 쉽게 모아 안내하는 민간 큐레이션 서비스입니다.
          정부 또는 지자체 공식 앱이 아니며, 모든 공고에는 공식 출처 기관명과 원문 안내 링크를 함께 제공합니다.
        </p>
      </section>

      <section>
        <h2>2. 정보 정확성 및 면책</h2>
        <p>
          서비스에서 제공하는 요약 정보는 이용자의 편의를 돕기 위한 참고용입니다. 실제 신청 자격, 마감 기한, 준비 서류 등
          최종 기준은 반드시 연결된 공식 기관의 원문 공고에서 확인하셔야 하며, 기관 사정에 따른 변경·종료로 인한 손해에
          대해서는 책임을 지지 않습니다.
        </p>
      </section>

      <section>
        <h2>3. 광고 게재 및 이용 제한</h2>
        <p>
          무료 서비스 운영을 위해 웹 및 앱 화면에 광고(Google AdSense, Google AdMob)가 표시될 수 있습니다. 자동화 도구를
          이용한 비정상적 수집·반복 요청이나 서비스 운영을 방해하는 행위는 제한됩니다.
        </p>
      </section>

      <section>
        <h2>4. 약관 변경 및 운영자 정보</h2>
        <p>약관이 바뀌면 이 페이지에 공지합니다.</p>
        <p>서비스명: 울동네 (wooldongne.com)</p>
        <p>운영: 와이제이 스튜디오 (YJ Studio)</p>
        <p>
          문의:{" "}
          <a className="text-primary underline" href="mailto:contact@yjstudio.app">
            contact@yjstudio.app
          </a>
        </p>
      </section>
    </LegalPage>
  );
}
