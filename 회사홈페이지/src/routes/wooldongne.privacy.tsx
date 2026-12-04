import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

const PAGE_TITLE = "울동네 개인정보처리방침 | YJ Studio";
const PAGE_DESC = "울동네(wooldongne.com) 서비스의 개인정보처리방침 안내입니다.";

export const Route = createFileRoute("/wooldongne/privacy")({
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
  component: WooldongnePrivacyPage,
});

function WooldongnePrivacyPage() {
  return (
    <LegalPage title="울동네 개인정보처리방침">
      <p>
        본 방침은 와이제이 스튜디오가 운영하는 <strong>울동네</strong>(
        <a className="text-primary underline" href="https://wooldongne.com" target="_blank" rel="noopener noreferrer">
          wooldongne.com
        </a>
        ) 웹 및 모바일 앱 서비스의 개인정보 처리 기준을 안내합니다. (시행일: 2026년 11월){" "}
        <Link className="text-primary underline" to="/wooldongne/terms">
          이용약관 보기
        </Link>
      </p>

      <section>
        <h2>1. 수집하지 않는 개인정보</h2>
        <p>
          울동네는 회원가입 및 로그인 절차가 없으며, 이름·연락처·이메일·주민등록번호 등 이용자를 식별할 수 있는 개인정보를
          서버에 수집하거나 저장하지 않습니다.
        </p>
      </section>

      <section>
        <h2>2. 기기 내 설정 저장 및 알림</h2>
        <p>
          이용자가 선택한 관심 지역·관심 분야 설정은 이용자 기기 내부 저장소에만 보관되며, 지역 맞춤 새 소식 알림을 위해
          푸시 알림(Firebase Cloud Messaging) 토픽 구독 기능만 사용됩니다. 알림 설정은 기기 및 앱 설정에서 언제든 해제할
          수 있습니다.
        </p>
      </section>

      <section>
        <h2>3. 광고 서비스 및 제3자 제공</h2>
        <p>
          서비스는 무료 운영을 위해 Google AdSense(웹) 및 Google AdMob(앱)을 사용하며, 이 과정에서 광고 제공을 위한
          비식별 광고 식별자 또는 쿠키가 활용될 수 있습니다. 회사는 이용자의 정보를 별도로 판매하거나 임의로 제3자에게
          제공하지 않습니다.
        </p>
      </section>

      <section>
        <h2>4. 문의처</h2>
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
