import type { Language } from "./i18n";

export type SiblingService = "teacuptarot" | "dreamsoban" | "bambooforest";
export type LegalKind = "terms" | "privacy";
export type SiblingLegalLang = "ko" | "en" | "ja" | "zh-TW";

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  hasGoogleAdsLinks?: boolean;
  hasContactEmail?: boolean;
}

export interface SiblingLegalDoc {
  title: string;
  introPrefix: string;
  serviceName: string;
  domain: string;
  introSuffix: string;
  crossLinkLabel: string;
  crossLinkTo:
    | "/teacuptarot/terms"
    | "/teacuptarot/privacy"
    | "/dreamsoban/terms"
    | "/dreamsoban/privacy"
    | "/bambooforest/terms"
    | "/bambooforest/privacy";
  sections: LegalSection[];
  googleAdsText?: {
    beforeSettings: string;
    settingsLabel: string;
    between: string;
    policyLabel: string;
    afterPolicy: string;
  };
  contactLabel: string;
}

export function resolveSiblingLegalLang(lang: Language): SiblingLegalLang {
  if (lang === "ko" || lang === "ja" || lang === "zh-TW") return lang;
  return "en";
}

const TEACUP_TERMS: Record<SiblingLegalLang, SiblingLegalDoc> = {
  ko: {
    title: "찻잔타로 이용약관",
    introPrefix: "본 약관은 와이제이 스튜디오가 운영하는 ",
    serviceName: "찻잔 타로",
    domain: "teacuptarot.com",
    introSuffix: " 웹 및 모바일 앱 서비스에 적용됩니다. (시행일: 2026년 12월)",
    crossLinkLabel: "개인정보처리방침 보기",
    crossLinkTo: "/teacuptarot/privacy",
    contactLabel: "문의:",
    sections: [
      {
        heading: "1. 목적",
        paragraphs: ["이 약관은 찻잔 타로(이하 \"서비스\")를 이용하는 조건과 절차, 이용자와 운영자의 권리·의무를 정해요."],
      },
      {
        heading: "2. 서비스의 성격",
        paragraphs: [
          "서비스의 모든 상담은 인공지능(AI) 상담사와 나누는 대화예요. 타로 카드를 매개로 마음을 돌아보고 위로를 얻기 위한 오락·참고용 콘텐츠예요.",
          "AI의 답변은 사실과 다르거나 부정확할 수 있으며, 미래를 예언하거나 결과를 보장하지 않아요.",
        ],
      },
      {
        heading: "3. 전문 조언의 제한",
        paragraphs: [
          "서비스는 의료·건강, 법률, 투자·금융 등 전문 자격과 법적 책임이 따르는 영역의 진단, 판단, 자문을 제공하지 않으며 이를 대신할 수 없어요.",
          "이용자가 상담 내용을 근거로 내린 결정의 책임은 이용자에게 있어요. 위급한 상황에서는 119, 자살예방상담 109 등 전문 기관에 바로 연락해 주세요.",
        ],
      },
      {
        heading: "4. 이용 방법, 광고 및 인앱결제",
        paragraphs: [
          "서비스는 만 14세 이상 누구나 별도의 회원가입 없이 무료로 이용할 수 있어요.",
          "무료 서비스 운영을 위해 웹(Google AdSense) 및 모바일 앱(Google AdMob 보상형 광고 등)에 광고가 표시될 수 있으며, 모바일 앱에서는 '타로 대화 연장권' 등 구글 플레이 인앱결제 상품을 선택해 이용할 수 있어요. 유료 상품의 환불은 Google Play 스토어 정책 및 관련 법령을 따릅니다.",
          "하루 무료 상담 횟수와 대화 이어가기 횟수는 원활한 서비스 운영을 위해 정해져 있으며, 운영 상황에 따라 바뀔 수 있어요.",
        ],
      },
      {
        heading: "5. 이용 제한",
        paragraphs: ["다음의 경우 경고 없이 상담 이용이 제한될 수 있어요."],
        bullets: [
          "의료·법률·투자 등 전문 자문을 반복해서 요구하는 경우",
          "욕설, 혐오, 성적인 내용 등 부적절한 대화를 이어가는 경우",
          "타인의 개인정보나 사생활을 알아내려는 목적으로 이용하는 경우",
          "범죄나 자해를 조장하는 내용을 입력하는 경우",
          "자동화 도구 사용 등으로 서비스 운영을 방해하는 경우",
        ],
      },
      {
        heading: "6. 콘텐츠의 권리",
        paragraphs: [
          "찻잔 타로의 상담 문구, 카드 해설, 가이드 글, 디자인 등 서비스 안의 저작물에 대한 권리는 운영자에게 있어요.",
          "운영자의 동의 없이 콘텐츠를 복제·배포하거나, 자동화 도구로 수집하거나, 다른 인공지능의 학습 자료로 쓰는 것은 허용되지 않아요.",
        ],
      },
      {
        heading: "7. 건강한 이용",
        paragraphs: [
          "찻잔 타로는 마음을 잠시 들여다보고 쉬어가는 공간이에요. 결과에 지나치게 기대기보다 하나의 조언으로 가볍게 참고해 주세요.",
          "깊은 우울감이나 위기를 겪고 계시다면 보건복지상담센터 129, 자살예방상담 109 등 전문 기관에 꼭 도움을 요청해 주세요.",
        ],
      },
      {
        heading: "8. 서비스의 변경·중단 및 면책",
        paragraphs: [
          "운영자는 점검, 장애, 운영상 필요에 따라 서비스의 일부 또는 전부를 바꾸거나 중단할 수 있으며, 가능한 한 미리 알려드려요.",
          "운영자는 천재지변, 외부 AI·호스팅 서비스 장애 등 운영자의 책임이 없는 사유로 생긴 손해에 대해 책임지지 않아요. 또한 AI 답변을 근거로 한 이용자의 결정과 그 결과에 대해서도 책임지지 않아요.",
        ],
      },
      {
        heading: "9. 분쟁 해결 및 운영자 정보",
        paragraphs: [
          "서비스 이용과 관련한 분쟁은 대한민국 법을 따르며, 관할 법원은 민사소송법에 따라 정해요.",
          "서비스명: 찻잔 타로 (teacuptarot.com) · 운영: 와이제이 스튜디오",
        ],
        hasContactEmail: true,
      },
    ],
  },
  en: {
    title: "Teacup Tarot Terms of Service",
    introPrefix: "These Terms of Service apply to the ",
    serviceName: "Teacup Tarot",
    domain: "teacuptarot.com",
    introSuffix: " web and mobile app services operated by YJ Studio. (Effective: December 2026)",
    crossLinkLabel: "View Privacy Policy",
    crossLinkTo: "/teacuptarot/privacy",
    contactLabel: "Contact:",
    sections: [
      {
        heading: "1. Purpose",
        paragraphs: ["These Terms set forth the conditions, procedures, rights, and obligations between users and the operator for using Teacup Tarot (the \"Service\")."],
      },
      {
        heading: "2. Nature of the Service",
        paragraphs: [
          "All readings in the Service are conversations with an AI counselor. They are entertainment and self-reflection content designed to offer comfort and insight through tarot cards.",
          "AI responses may be inaccurate or differ from facts, and do not predict the future or guarantee any outcome.",
        ],
      },
      {
        heading: "3. No Professional Advice",
        paragraphs: [
          "The Service does not provide or substitute for professional diagnosis, judgment, or advice in fields requiring licensed expertise such as medicine, health, law, or finance.",
          "Users are solely responsible for any decisions made based on readings. In an emergency, please contact your local emergency or crisis support services immediately.",
        ],
      },
      {
        heading: "4. Usage, Ads, and In-App Purchases",
        paragraphs: [
          "Anyone aged 14 or older (or the minimum age required by local law) may use the Service free of charge without registration.",
          "To keep the Service free, advertisements may appear on the web (Google AdSense) and mobile app (Google AdMob, including rewarded ads). In the mobile app, optional Google Play in-app purchases such as 'Tarot Conversation Extension Pass' may be offered; refunds follow Google Play Store policies and applicable laws.",
          "Daily free reading and conversation limits are set for stable operation and may change as needed.",
        ],
      },
      {
        heading: "5. Restrictions on Use",
        paragraphs: ["Access may be restricted without prior notice in the following cases:"],
        bullets: [
          "Repeatedly requesting professional medical, legal, or financial advice",
          "Engaging in abusive, hateful, or sexually explicit conversations",
          "Attempting to obtain personal or private information about others",
          "Submitting content that promotes crime or self-harm",
          "Disrupting service operations via automated tools or bots",
        ],
      },
      {
        heading: "6. Intellectual Property",
        paragraphs: [
          "All rights to reading texts, card interpretations, guide articles, and designs belong to YJ Studio.",
          "Copying, redistributing, scraping with automated tools, or using Service content to train other AI models without permission is prohibited.",
        ],
      },
      {
        heading: "7. Healthy Use",
        paragraphs: [
          "Teacup Tarot is a quiet space to reflect and rest. Please treat results as lighthearted inspiration rather than absolute truth.",
          "If you are experiencing severe distress or crisis, please reach out to local mental health or crisis support professionals.",
        ],
      },
      {
        heading: "8. Changes, Suspension, and Disclaimer",
        paragraphs: [
          "The operator may modify or suspend all or part of the Service due to maintenance, outages, or operational needs, with prior notice whenever possible.",
          "The operator is not liable for damages caused by force majeure, third-party AI/hosting outages, or decisions made by users based on AI responses.",
        ],
      },
      {
        heading: "9. Governing Law & Operator Info",
        paragraphs: [
          "Disputes relating to the Service are governed by the laws of the Republic of Korea.",
          "Service: Teacup Tarot (teacuptarot.com) · Operator: YJ Studio",
        ],
        hasContactEmail: true,
      },
    ],
  },
  ja: {
    title: "ティーカップタロット 利用規約",
    introPrefix: "本規約は、YJ Studioが運営する ",
    serviceName: "ティーカップタロット",
    domain: "teacuptarot.com",
    introSuffix: " のWebおよびモバイルアプリサービスに適用されます。（施行日：2026年12月）",
    crossLinkLabel: "プライバシーポリシーを見る",
    crossLinkTo: "/teacuptarot/privacy",
    contactLabel: "お問い合わせ：",
    sections: [
      {
        heading: "1. 目的",
        paragraphs: ["本規約は、ティーカップタロット（以下「本サービス」）の利用条件、手続き、および利用者と運営者の権利・義務を定めるものです。"],
      },
      {
        heading: "2. サービスの性質",
        paragraphs: [
          "本サービスの相談はすべてAI（人工知能）カウンセラーとの対話です。タロットカードを通じて心を見つめ、癒やしを得るためのエンターテインメント・参考用コンテンツです。",
          "AIの回答は事実と異なる場合や不正確な場合があり、未来を予言したり結果を保証したりするものではありません。",
        ],
      },
      {
        heading: "3. 専門的助言の制限",
        paragraphs: [
          "本サービスは、医療・健康、法律、投資・金融など専門資格や法的責任を伴う分野の診断、判断、助言を提供するものではなく、これらに代わるものではありません。",
          "相談内容をもとに行った判断の責任は利用者ご自身にあります。緊急時は119番や相談窓口（こころの健康相談統一ダイヤル等）へ速やかにご連絡ください。",
        ],
      },
      {
        heading: "4. 利用方法・広告・アプリ内課金",
        paragraphs: [
          "14歳以上の方であれば、会員登録なしでどなたでも無料でご利用いただけます。",
          "無料運営のため、Web（Google AdSense）およびアプリ（Google AdMobリワード広告等）に広告が表示される場合があります。モバイルアプリでは「タロット会話延長券」等のGoogle Playアプリ内課金商品をご利用いただけ、返金はGoogle Playストアのポリシーおよび関係法令に従います。",
          "1日の無料相談回数や会話延長回数は、安定した運営のため制限されており、状況により変更される場合があります。",
        ],
      },
      {
        heading: "5. 利用制限",
        paragraphs: ["以下の場合、予告なく利用を制限することがあります。"],
        bullets: [
          "医療・法律・投資などの専門的助言を繰り返し求める場合",
          "暴言、ヘイト表現、性的な内容など不適切な対話を続ける場合",
          "他者の個人情報やプライバシーを詮索する目的で利用する場合",
          "犯罪や自傷行為を助長する内容を入力する場合",
          "自動化ツール等を用いてサービス運営を妨害する場合",
        ],
      },
      {
        heading: "6. コンテンツの権利",
        paragraphs: [
          "本サービス内の相談文、カード解説、ガイド記事、デザイン等の著作権は運営者に帰属します。",
          "無断での複製・配布、自動化ツールによる収集、他のAIの学習データとしての利用は禁止します。",
        ],
      },
      {
        heading: "7. 健全なご利用のために",
        paragraphs: [
          "ティーカップタロットは心をそっと休める場所です。結果に過度に依存せず、ひとつの参考としてお楽しみください。",
          "深い落ち込みや危機的な状況にある場合は、必ず専門機関にご相談ください。",
        ],
      },
      {
        heading: "8. 変更・中断および免責",
        paragraphs: [
          "運営者は、メンテナンスや障害、運営上の必要により本サービスの一部または全部を変更・中断することがあります。",
          "不可抗力、外部AI・ホスティング障害、またはAIの回答に基づく利用者の判断によって生じた損害について、運営者は責任を負いません。",
        ],
      },
      {
        heading: "9. 準拠法および運営者情報",
        paragraphs: [
          "本サービスに関する紛争は大韓民国法に準拠します。",
          "サービス名：ティーカップタロット (teacuptarot.com) ・ 運営：YJ Studio",
        ],
        hasContactEmail: true,
      },
    ],
  },
  "zh-TW": {
    title: "茶杯塔羅 服務條款",
    introPrefix: "本條款適用於 YJ Studio 營運之 ",
    serviceName: "茶杯塔羅",
    domain: "teacuptarot.com",
    introSuffix: " 網頁與行動應用程式服務。（生效日：2026年12月）",
    crossLinkLabel: "查看隱私權政策",
    crossLinkTo: "/teacuptarot/privacy",
    contactLabel: "聯絡方式：",
    sections: [
      {
        heading: "1. 目的",
        paragraphs: ["本條款旨在規範使用茶杯塔羅（以下稱「本服務」）之條件、程序，以及使用者與營運者間之權利義務。"],
      },
      {
        heading: "2. 服務性質",
        paragraphs: [
          "本服務的所有占卜皆為與人工智慧（AI）諮詢師的對話，屬於透過塔羅牌進行自我反思與心靈慰藉的娛樂及參考性質內容。",
          "AI 的回覆可能與事實不符或有所誤差，亦不預測未來或保證任何結果。",
        ],
      },
      {
        heading: "3. 專業建議之限制",
        paragraphs: [
          "本服務不提供且無法取代醫療健康、法律、投資理財等須具備專業執照與法律責任之診斷、判斷或諮詢。",
          "使用者依據占卜內容所做決策之責任由使用者自行承擔。若遇緊急狀況，請立即聯繫當地緊急救援或心理危機諮詢專線。",
        ],
      },
      {
        heading: "4. 使用方式、廣告與應用程式內購",
        paragraphs: [
          "年滿 14 歲以上即可免註冊免費使用本服務。",
          "為維持免費營運，網頁（Google AdSense）及行動應用程式（Google AdMob 獎勵式廣告等）可能會顯示廣告；行動應用程式亦可能提供「塔羅對話延長券」等 Google Play 內購項目，退款事宜依 Google Play 商店政策及相關法令辦理。",
          "每日免費占卜與續聊次數係為維持系統穩定而設，並可能依營運狀況調整。",
        ],
      },
      {
        heading: "5. 使用限制",
        paragraphs: ["若發生下列情形，營運者得不經預告限制使用："],
        bullets: [
          "反覆要求醫療、法律、投資等專業諮詢",
          "持續進行謾罵、仇恨或色情等不當對話",
          "意圖探詢他人隱私或個人資料",
          "輸入助長犯罪或自傷之內容",
          "利用自動化工具干擾服務正常運作",
        ],
      },
      {
        heading: "6. 內容權利",
        paragraphs: [
          "本服務中之占卜文案、牌義解析、指南文章與設計等著作權均歸營運者所有。",
          "未經同意，禁止複製、散布、使用自動化工具擷取，或作為其他 AI 模型之訓練資料。",
        ],
      },
      {
        heading: "7. 健康使用原則",
        paragraphs: [
          "茶杯塔羅是讓心靈稍作歇息的空間，請將結果視為輕鬆的參考建議，勿過度依賴。",
          "若正經歷嚴重情緒低落或危機，請務必尋求專業心理或醫療機構協助。",
        ],
      },
      {
        heading: "8. 服務變更、中斷與免責",
        paragraphs: [
          "營運者得因系統維護、障礙或營運需求變更或暫停部分或全部服務。",
          "對於不可抗力、外部 AI 或主機服務異常，以及使用者依 AI 回覆所做決定而產生之損害，營運者不負賠償責任。",
        ],
      },
      {
        heading: "9. 準據法與營運者資訊",
        paragraphs: [
          "本服務相關爭議適用大韓民國法律。",
          "服務名稱：茶杯塔羅 (teacuptarot.com) · 營運：YJ Studio",
        ],
        hasContactEmail: true,
      },
    ],
  },
};

const TEACUP_PRIVACY: Record<SiblingLegalLang, SiblingLegalDoc> = {
  ko: {
    title: "찻잔타로 개인정보처리방침",
    introPrefix: "본 방침은 와이제이 스튜디오가 운영하는 ",
    serviceName: "찻잔 타로",
    domain: "teacuptarot.com",
    introSuffix: " 웹 및 모바일 앱 서비스의 개인정보 처리 기준을 안내합니다. (시행일: 2026년 12월)",
    crossLinkLabel: "이용약관 보기",
    crossLinkTo: "/teacuptarot/terms",
    contactLabel: "문의:",
    googleAdsText: {
      beforeSettings: "Google의 맞춤형 광고를 끄려면 ",
      settingsLabel: "Google 광고 설정",
      between: "에서 변경할 수 있으며, Google의 쿠키 사용 방식은 ",
      policyLabel: "Google 광고 정책 안내",
      afterPolicy: "에서 확인할 수 있어요. 문의가 있으시면 아래 메일로 연락해 주세요.",
    },
    sections: [
      {
        heading: "1. 수집하는 정보",
        bullets: [
          "별도의 회원가입이나 로그인 없이 이용할 수 있어 이름·이메일·전화번호 등 개인을 직접 알아볼 수 있는 정보를 받지 않아요.",
          "상담 이용: 입력한 고민 내용, 뽑은 카드, 상담사와 나눈 대화 내용",
          "자동 수집: 하루 이용 횟수 확인용 임시 토큰, 접속 일시, 기기·브라우저 정보, 웹/앱 광고 제공을 위한 쿠키 및 비식별 광고 식별자",
          "인앱결제 이용 시: Google Play 결제를 통한 구매 상태 확인 정보(결제 카드 등 민감 정보는 Google이 직접 처리하며 운영사는 저장하지 않아요)",
        ],
      },
      {
        heading: "2. 이용 목적",
        bullets: [
          "AI 타로 상담 답변 생성 및 대화 이어가기",
          "하루 무료 이용 횟수 관리 및 부정 이용 방지",
          "서비스 안정성 유지, 품질 개선 및 웹/앱 광고·인앱결제 제공",
        ],
      },
      {
        heading: "3. 보관 기간과 파기",
        paragraphs: [
          "회원가입이 없는 상담 대화는 이용자의 브라우저·기기 안에 임시로 보관되며, 브라우저·앱 데이터를 지우면 즉시 삭제돼요.",
          "서버 접속 기록은 관련 법령(통신비밀보호법)에 따라 3개월간 보관한 뒤 지체 없이 파기해요.",
        ],
      },
      {
        heading: "4. 처리 위탁과 국외 이전",
        paragraphs: ["서비스 운영을 위해 다음 업무를 외부에 맡겨요."],
        bullets: [
          "웹 호스팅·보안: Cloudflare (미국 등 글로벌 엣지 서버)",
          "데이터 저장·관리: Supabase (국외 클라우드 서버)",
          "AI 답변 생성: Google Gemini 등 AI 모델 제공사 (미국 등 국외 서버)",
          "광고 제공: Google AdSense(웹) 및 Google AdMob(앱) (쿠키·광고 식별자 기반 맞춤형/비맞춤형 광고)",
        ],
      },
      {
        heading: "5. 제3자 제공",
        paragraphs: ["이용자의 동의가 있거나 법령에 따른 요청이 있는 경우를 빼고는 정보를 다른 곳에 제공하지 않아요."],
      },
      {
        heading: "6. 이용자의 권리",
        paragraphs: ["이용자는 언제든 브라우저·기기 저장소와 쿠키를 삭제하거나, 광고 맞춤 설정을 끌 수 있어요."],
        hasGoogleAdsLinks: true,
      },
      {
        heading: "7. 안전 조치 및 만 14세 미만",
        paragraphs: [
          "모든 통신 구간은 암호화(HTTPS)하며, 무로그인 이용 횟수 검증 토큰은 서버 서명으로 안전하게 보호해요.",
          "서비스는 만 14세 미만 아동을 대상으로 개인정보를 수집하지 않아요.",
        ],
      },
      {
        heading: "8. 개인정보 보호 문의",
        paragraphs: ["운영: 와이제이 스튜디오 (YJ Studio)"],
        hasContactEmail: true,
      },
    ],
  },
  en: {
    title: "Teacup Tarot Privacy Policy",
    introPrefix: "This Privacy Policy explains how ",
    serviceName: "Teacup Tarot",
    domain: "teacuptarot.com",
    introSuffix: " web and mobile app services operated by YJ Studio handle information. (Effective: December 2026)",
    crossLinkLabel: "View Terms of Service",
    crossLinkTo: "/teacuptarot/terms",
    contactLabel: "Contact:",
    googleAdsText: {
      beforeSettings: "To opt out of personalized ads, visit ",
      settingsLabel: "Google Ads Settings",
      between: ". Learn how Google uses cookies in advertising at ",
      policyLabel: "Google Advertising Policies",
      afterPolicy: ".",
    },
    sections: [
      {
        heading: "1. Information We Collect",
        bullets: [
          "No account or login is required, so we do not collect personally identifiable details such as your name, email, or phone number.",
          "Reading usage: concerns you enter, cards drawn, and AI conversation messages.",
          "Automatically collected: temporary tokens for daily usage limits, access timestamps, device/browser info, and cookies or non-personal advertising IDs for ads.",
          "In-app purchases: purchase status verification via Google Play (payment card details are processed solely by Google and never stored by us).",
        ],
      },
      {
        heading: "2. Purpose of Use",
        bullets: [
          "Generating AI tarot reading responses and continuing conversations",
          "Managing daily free limits and preventing abuse",
          "Maintaining stability, improving quality, and delivering ads and in-app purchases",
        ],
      },
      {
        heading: "3. Retention and Deletion",
        paragraphs: [
          "Conversation history is stored locally on your browser or device and deleted immediately when you clear browser/app data.",
          "Server access logs are retained for 3 months as required by applicable law and then promptly deleted.",
        ],
      },
      {
        heading: "4. Service Providers & International Processing",
        paragraphs: ["We rely on the following trusted providers to operate the Service:"],
        bullets: [
          "Web hosting & security: Cloudflare",
          "Database management: Supabase",
          "AI response generation: Google Gemini and AI model providers (encrypted via HTTPS; no personal identifiers attached)",
          "Advertising: Google AdSense (web) and Google AdMob (mobile app)",
        ],
      },
      {
        heading: "5. Third-Party Sharing",
        paragraphs: ["We do not sell or share your information with third parties except with your consent or as required by law."],
      },
      {
        heading: "6. Your Rights & Ad Controls",
        paragraphs: ["You may clear your browser/app storage and cookies or disable personalized ads at any time."],
        hasGoogleAdsLinks: true,
      },
      {
        heading: "7. Security & Children",
        paragraphs: [
          "All communications are encrypted via HTTPS. We do not knowingly collect personal information from children under 14.",
        ],
      },
      {
        heading: "8. Contact",
        paragraphs: ["Operator: YJ Studio"],
        hasContactEmail: true,
      },
    ],
  },
  ja: {
    title: "ティーカップタロット プライバシーポリシー",
    introPrefix: "本ポリシーは、YJ Studioが運営する ",
    serviceName: "ティーカップタロット",
    domain: "teacuptarot.com",
    introSuffix: " のWebおよびモバイルアプリにおける情報取り扱いを説明します。（施行日：2026年12月）",
    crossLinkLabel: "利用規約を見る",
    crossLinkTo: "/teacuptarot/terms",
    contactLabel: "お問い合わせ：",
    googleAdsText: {
      beforeSettings: "パーソナライズ広告を無効にする場合は ",
      settingsLabel: "Google 広告設定",
      between: " から変更でき、Cookieの詳細は ",
      policyLabel: "Google 広告ポリシー",
      afterPolicy: " をご確認ください。",
    },
    sections: [
      {
        heading: "1. 収集する情報",
        bullets: [
          "会員登録・ログインは不要であり、氏名・メールアドレス・電話番号など個人を特定できる情報は収集しません。",
          "相談利用：入力されたお悩み内容、引いたカード、AIとの対話内容",
          "自動収集：1日の利用回数確認用トークン、アクセス日時、端末・ブラウザ情報、広告配信のためのCookieおよび非個人広告識別子",
          "アプリ内課金：Google Play決済を通じた購入状態の確認情報（決済カード等の機密情報はGoogleが直接処理し、運営者は保存しません）",
        ],
      },
      {
        heading: "2. 利用目的",
        bullets: [
          "AIタロット相談の回答生成および対話の継続",
          "1日の無料利用回数管理および不正利用の防止",
          "サービスの安定運営、品質向上、広告配信およびアプリ内課金の提供",
        ],
      },
      {
        heading: "3. 保存期間と削除",
        paragraphs: [
          "相談履歴はご利用のブラウザ・端末内にのみ一時保存され、ブラウザ・アプリデータを削除すると直ちに消去されます。",
          "サーバーアクセス記録は関係法令に基づき3か月間保存した後、速やかに破棄します。",
        ],
      },
      {
        heading: "4. 業務委託および国外処理",
        paragraphs: ["本サービスの運営にあたり、以下の外部事業者を利用しています。"],
        bullets: [
          "Webホスティング・セキュリティ：Cloudflare",
          "データ管理：Supabase",
          "AI回答生成：Google Gemini等のAIモデル提供事業者（HTTPS暗号化通信・個人識別情報は非送信）",
          "広告配信：Google AdSense（Web）・Google AdMob（アプリ）",
        ],
      },
      {
        heading: "5. 第三者提供",
        paragraphs: ["利用者の同意がある場合または法令に基づく場合を除き、情報を第三者へ提供しません。"],
      },
      {
        heading: "6. 利用者の権利",
        paragraphs: ["ブラウザ・端末のデータやCookieはいつでも削除でき、広告のパーソナライズ設定もオフにできます。"],
        hasGoogleAdsLinks: true,
      },
      {
        heading: "7. 安全対策および14歳未満について",
        paragraphs: ["すべての通信はHTTPSで暗号化しています。14歳未満のお子様から個人情報を意図的に収集することはありません。"],
      },
      {
        heading: "8. お問い合わせ",
        paragraphs: ["運営：YJ Studio"],
        hasContactEmail: true,
      },
    ],
  },
  "zh-TW": {
    title: "茶杯塔羅 隱私權政策",
    introPrefix: "本政策說明 YJ Studio 營運之 ",
    serviceName: "茶杯塔羅",
    domain: "teacuptarot.com",
    introSuffix: " 網頁與行動應用程式的資訊處理原則。（生效日：2026年12月）",
    crossLinkLabel: "查看服務條款",
    crossLinkTo: "/teacuptarot/terms",
    contactLabel: "聯絡方式：",
    googleAdsText: {
      beforeSettings: "若想關閉個人化廣告，可前往 ",
      settingsLabel: "Google 廣告設定",
      between: " 調整；Cookie 使用說明請參閱 ",
      policyLabel: "Google 廣告政策",
      afterPolicy: "。",
    },
    sections: [
      {
        heading: "1. 蒐集之資訊",
        bullets: [
          "免註冊、免登入即可使用，不蒐集姓名、電子郵件、電話等可直接識別個人身分的資料。",
          "占卜使用：輸入之煩惱內容、抽取的牌卡及與 AI 之對話內容。",
          "自動蒐集：確認每日使用次數之暫存權杖、連線時間、裝置與瀏覽器資訊，以及用於廣告顯示之 Cookie 與非識別性廣告識別碼。",
          "應用程式內購：透過 Google Play 驗證購買狀態之資訊（付款卡號等敏感資訊由 Google 直接處理，營運方不予儲存）。",
        ],
      },
      {
        heading: "2. 使用目的",
        bullets: [
          "產生 AI 塔羅回覆與延續對話",
          "管理每日免費次數與防止異常濫用",
          "維持系統穩定、改善品質並提供廣告與內購功能",
        ],
      },
      {
        heading: "3. 保存期間與刪除",
        paragraphs: [
          "對話紀錄僅暫存於您的瀏覽器或裝置中，清除瀏覽器或應用程式資料後即立即刪除。",
          "伺服器連線紀錄依相關法令保存 3 個月後即行銷毀。",
        ],
      },
      {
        heading: "4. 委託處理與跨境傳輸",
        paragraphs: ["為維持服務運作，我們採用以下外部服務供應商："],
        bullets: [
          "網頁託管與安全：Cloudflare",
          "資料管理：Supabase",
          "AI 回覆生成：Google Gemini 等 AI 模型供應商（全程 HTTPS 加密，不附帶個人識別資訊）",
          "廣告服務：Google AdSense（網頁）與 Google AdMob（應用程式）",
        ],
      },
      {
        heading: "5. 第三方提供",
        paragraphs: ["除經您同意或依法令要求外，不會將資訊提供予第三方。"],
      },
      {
        heading: "6. 使用者權利",
        paragraphs: ["您可隨時清除瀏覽器或裝置儲存資料與 Cookie，或關閉個人化廣告設定。"],
        hasGoogleAdsLinks: true,
      },
      {
        heading: "7. 安全措施與未滿 14 歲兒童",
        paragraphs: ["所有通訊皆採 HTTPS 加密。本服務不針對未滿 14 歲兒童蒐集個人資料。"],
      },
      {
        heading: "8. 聯絡窗口",
        paragraphs: ["營運：YJ Studio"],
        hasContactEmail: true,
      },
    ],
  },
};

const DREAMSOBAN_TERMS: Record<SiblingLegalLang, SiblingLegalDoc> = {
  ko: {
    title: "꿈소반 이용약관",
    introPrefix: "본 약관은 와이제이 스튜디오가 운영하는 ",
    serviceName: "꿈소반",
    domain: "dreamsoban.app",
    introSuffix: " 웹 및 모바일 앱 서비스에 적용됩니다. (시행일: 2026년 12월)",
    crossLinkLabel: "개인정보처리방침 보기",
    crossLinkTo: "/dreamsoban/privacy",
    contactLabel: "문의:",
    sections: [
      {
        heading: "1. 목적",
        paragraphs: ["본 약관은 와이제이 스튜디오(이하 '운영사')가 제공하는 꿈소반(dreamsoban.app) 서비스의 이용 조건과 책임을 규정합니다."],
      },
      {
        heading: "2. 서비스 성격 및 면책",
        paragraphs: [
          "꿈소반의 해몽 결과, 액막이 부적, 행운 번호 추천은 AI 및 무작위 생성에 기반한 가벼운 재미·자기 성찰 참고용입니다.",
          "의학·심리·법률·투자·사행성 판단을 대신하거나 미래를 보장하지 않으며, 이를 근거로 한 결정의 책임은 이용자 본인에게 있습니다.",
        ],
      },
      {
        heading: "3. 위기 상황 안내",
        paragraphs: ["정서적 어려움이나 위기 상황에 놓인 경우 전문 기관(자살예방 상담전화 109, 정신건강 상담전화 1577-0199)의 도움을 받으시기 바랍니다."],
      },
      {
        heading: "4. 이용 한도, 광고 및 이용 제한",
        paragraphs: [
          "꿈소반은 별도의 회원가입 없이 하루 1회 무료 꿈해몽을 제공하며, 추가 해몽 및 행운 번호 추천 이용 시 웹(Google AdSense) 또는 모바일 앱(Google AdMob 보상형 광고) 광고가 연동될 수 있습니다.",
          "안정적인 운영을 위해 하루 이용 횟수가 제한되며, 비정상적인 자동화 요청이나 서비스 방해 행위는 차단될 수 있습니다.",
        ],
      },
      {
        heading: "5. 약관 변경 및 운영자 정보",
        paragraphs: [
          "약관 변경 시 본 페이지에 고지합니다.",
          "서비스명: 꿈소반 (dreamsoban.app) · 운영: 와이제이 스튜디오 (YJ Studio)",
        ],
        hasContactEmail: true,
      },
    ],
  },
  en: {
    title: "DreamSoban Terms of Service",
    introPrefix: "These Terms of Service apply to the ",
    serviceName: "DreamSoban",
    domain: "dreamsoban.app",
    introSuffix: " web and mobile app services operated by YJ Studio. (Effective: December 2026)",
    crossLinkLabel: "View Privacy Policy",
    crossLinkTo: "/dreamsoban/privacy",
    contactLabel: "Contact:",
    sections: [
      {
        heading: "1. Purpose",
        paragraphs: ["These Terms define the conditions and responsibilities for using DreamSoban (dreamsoban.app), operated by YJ Studio."],
      },
      {
        heading: "2. Nature of Service & Disclaimer",
        paragraphs: [
          "Dream interpretations, protective talisman cards, and lucky number suggestions in DreamSoban are generated using AI and randomization strictly for lighthearted entertainment and self-reflection.",
          "They do not replace medical, psychological, legal, financial, or gambling advice, nor do they guarantee future outcomes. Users assume full responsibility for decisions made based on the Service.",
        ],
      },
      {
        heading: "3. Crisis Support",
        paragraphs: ["If you are experiencing emotional distress or a crisis, please contact your local mental health or crisis support services promptly."],
      },
      {
        heading: "4. Usage Limits, Ads & Restrictions",
        paragraphs: [
          "DreamSoban provides one free dream interpretation per day without sign-up. Additional interpretations and lucky number draws may be supported by ads on the web (Google AdSense) or rewarded ads in the mobile app (Google AdMob).",
          "Daily usage limits apply for service stability, and automated scraping or disruptive activity may be blocked.",
        ],
      },
      {
        heading: "5. Changes & Operator Info",
        paragraphs: [
          "Updates to these Terms will be posted on this page.",
          "Service: DreamSoban (dreamsoban.app) · Operator: YJ Studio",
        ],
        hasContactEmail: true,
      },
    ],
  },
  ja: {
    title: "ユメソバン 利用規約",
    introPrefix: "本規約は、YJ Studioが運営する ",
    serviceName: "ユメソバン（夢占い）",
    domain: "dreamsoban.app",
    introSuffix: " のWebおよびモバイルアプリサービスに適用されます。（施行日：2026年12月）",
    crossLinkLabel: "プライバシーポリシーを見る",
    crossLinkTo: "/dreamsoban/privacy",
    contactLabel: "お問い合わせ：",
    sections: [
      {
        heading: "1. 目的",
        paragraphs: ["本規約は、YJ Studioが提供するユメソバン（dreamsoban.app）の利用条件および責任を定めるものです。"],
      },
      {
        heading: "2. サービスの性質および免責",
        paragraphs: [
          "ユメソバンの夢占い結果、厄除けお守り、ラッキーナンバー推薦は、AIおよびランダム生成に基づくエンターテインメント・自己省察の参考用コンテンツです。",
          "医療・心理・法律・投資・射幸的判断に代わるものではなく、未来を保証しません。これらに基づく判断の責任は利用者ご自身にあります。",
        ],
      },
      {
        heading: "3. 緊急時のご案内",
        paragraphs: ["精神的なつらさや危機的状況にある場合は、お近くの専門相談機関へご相談ください。"],
      },
      {
        heading: "4. 利用上限・広告および利用制限",
        paragraphs: [
          "会員登録なしで1日1回無料の夢占いを提供しており、追加の夢占いやラッキーナンバー利用時にはWeb（Google AdSense）またはモバイルアプリ（Google AdMobリワード広告）が連携する場合があります。",
          "安定運営のため1日の利用回数には上限があり、自動化ツール等による不正なアクセスは遮断される場合があります。",
        ],
      },
      {
        heading: "5. 規約変更および運営者情報",
        paragraphs: [
          "規約が変更された場合は本ページにてお知らせします。",
          "サービス名：ユメソバン (dreamsoban.app) ・ 運営：YJ Studio",
        ],
        hasContactEmail: true,
      },
    ],
  },
  "zh-TW": {
    title: "夢小盤 服務條款",
    introPrefix: "本條款適用於 YJ Studio 營運之 ",
    serviceName: "夢小盤",
    domain: "dreamsoban.app",
    introSuffix: " 網頁與行動應用程式服務。（生效日：2026年12月）",
    crossLinkLabel: "查看隱私權政策",
    crossLinkTo: "/dreamsoban/privacy",
    contactLabel: "聯絡方式：",
    sections: [
      {
        heading: "1. 目的",
        paragraphs: ["本條款規範使用 YJ Studio 所提供夢小盤（dreamsoban.app）服務之條件與責任。"],
      },
      {
        heading: "2. 服務性質與免責聲明",
        paragraphs: [
          "夢小盤之解夢結果、擋煞御守與幸運號碼推薦皆由 AI 與隨機機制產生，僅供輕鬆娛樂與自我省思參考。",
          "本服務不取代醫療、心理、法律、投資或博弈判斷，亦不保證未來結果；使用者依此所做任何決定之責任均由本人承擔。",
        ],
      },
      {
        heading: "3. 危機協助說明",
        paragraphs: ["若您正面臨情緒困擾或危機狀況，請立即尋求當地專業心理或醫療機構協助。"],
      },
      {
        heading: "4. 使用限額、廣告與使用限制",
        paragraphs: [
          "夢小盤免註冊即可每日免費解夢 1 次；進行額外解夢與幸運號碼推薦時，網頁（Google AdSense）或行動應用程式（Google AdMob 獎勵式廣告）可能會顯示廣告。",
          "為維持系統穩定，每日使用次數設有上限，異常自動化請求或干擾服務之行為將予以阻擋。",
        ],
      },
      {
        heading: "5. 條款修訂與營運者資訊",
        paragraphs: [
          "條款如有修訂，將於本頁面公告。",
          "服務名稱：夢小盤 (dreamsoban.app) · 營運：YJ Studio",
        ],
        hasContactEmail: true,
      },
    ],
  },
};

const DREAMSOBAN_PRIVACY: Record<SiblingLegalLang, SiblingLegalDoc> = {
  ko: {
    title: "꿈소반 개인정보처리방침",
    introPrefix: "본 방침은 와이제이 스튜디오가 운영하는 ",
    serviceName: "꿈소반",
    domain: "dreamsoban.app",
    introSuffix: " 웹 및 모바일 앱 서비스의 개인정보 처리 기준을 안내합니다. (시행일: 2026년 12월)",
    crossLinkLabel: "이용약관 보기",
    crossLinkTo: "/dreamsoban/terms",
    contactLabel: "이메일:",
    googleAdsText: {
      beforeSettings: "이용자는 언제든 브라우저 설정에서 저장 데이터와 쿠키를 삭제할 수 있습니다. Google의 맞춤형 광고를 원치 않으시면 ",
      settingsLabel: "Google 광고 설정",
      between: "에서 해제할 수 있으며, 쿠키 사용 방식은 ",
      policyLabel: "Google 광고 정책 안내",
      afterPolicy: "에서 확인할 수 있습니다.",
    },
    sections: [
      {
        heading: "1. 수집하지 않는 정보 및 비저장 원칙",
        paragraphs: ["꿈소반은 회원가입을 받지 않으며 이름·이메일·전화번호 등 개인을 식별할 수 있는 정보를 수집하지 않습니다. 입력하신 꿈 내용은 AI 해몽 생성에만 일회성으로 사용되며 서버 데이터베이스에 저장되지 않습니다."],
      },
      {
        heading: "2. 기기 내 임시 저장 및 광고",
        paragraphs: ["하루 이용 횟수 확인을 위해 이용자의 브라우저·기기 저장소에만 횟수 정보가 임시 기록됩니다. 또한 무료 서비스 운영을 위해 웹(Google AdSense) 및 모바일 앱(Google AdMob 보상형 광고)에서 쿠키 또는 비식별 광고 식별자를 사용할 수 있습니다."],
      },
      {
        heading: "3. 처리 위탁 및 국외 이전",
        paragraphs: ["안정적인 서비스 제공을 위해 웹 호스팅(Cloudflare) 및 AI 해몽 생성(Google Gemini / OpenAI) 과정에서 입력 내용이 암호화(HTTPS)되어 국외 서버로 일시 전달될 수 있습니다. 개인을 식별하는 정보는 함께 전송하지 않습니다."],
      },
      {
        heading: "4. 이용자의 권리 및 광고 맞춤 설정",
        hasGoogleAdsLinks: true,
      },
      {
        heading: "5. 개인정보 보호 문의",
        paragraphs: ["운영사: 와이제이 스튜디오 (YJ Studio)"],
        hasContactEmail: true,
      },
    ],
  },
  en: {
    title: "DreamSoban Privacy Policy",
    introPrefix: "This Privacy Policy explains how ",
    serviceName: "DreamSoban",
    domain: "dreamsoban.app",
    introSuffix: " web and mobile app services operated by YJ Studio handle information. (Effective: December 2026)",
    crossLinkLabel: "View Terms of Service",
    crossLinkTo: "/dreamsoban/terms",
    contactLabel: "Email:",
    googleAdsText: {
      beforeSettings: "You can delete stored data and cookies in your browser settings at any time. To opt out of personalized ads, visit ",
      settingsLabel: "Google Ads Settings",
      between: " or read ",
      policyLabel: "Google Advertising Policies",
      afterPolicy: ".",
    },
    sections: [
      {
        heading: "1. No Personal Data & Non-Storage Policy",
        paragraphs: ["DreamSoban requires no sign-up and does not collect personally identifiable information such as name, email, or phone number. Your dream text is used once to generate an AI interpretation and is never stored in a server database."],
      },
      {
        heading: "2. Local Device Storage & Advertising",
        paragraphs: ["Daily usage counts are stored only in your browser or device storage. To support free operation, Google AdSense (web) and Google AdMob (mobile app) may use cookies or non-personal advertising IDs."],
      },
      {
        heading: "3. Processing & International Transfer",
        paragraphs: ["Dream text is transmitted securely via HTTPS to cloud hosting (Cloudflare) and AI providers (Google Gemini / OpenAI) solely to generate responses, without any personal identifiers."],
      },
      {
        heading: "4. Your Rights & Ad Controls",
        hasGoogleAdsLinks: true,
      },
      {
        heading: "5. Contact",
        paragraphs: ["Operator: YJ Studio"],
        hasContactEmail: true,
      },
    ],
  },
  ja: {
    title: "ユメソバン プライバシーポリシー",
    introPrefix: "本ポリシーは、YJ Studioが運営する ",
    serviceName: "ユメソバン",
    domain: "dreamsoban.app",
    introSuffix: " のWebおよびモバイルアプリにおける情報取り扱いを説明します。（施行日：2026年12月）",
    crossLinkLabel: "利用規約を見る",
    crossLinkTo: "/dreamsoban/terms",
    contactLabel: "メール：",
    googleAdsText: {
      beforeSettings: "ブラウザ設定から保存データやCookieをいつでも削除できます。パーソナライズ広告を無効にする場合は ",
      settingsLabel: "Google 広告設定",
      between: " を、Cookieポリシーは ",
      policyLabel: "Google 広告ポリシー",
      afterPolicy: " をご確認ください。",
    },
    sections: [
      {
        heading: "1. 収集しない情報および非保存原則",
        paragraphs: ["ユメソバンは会員登録を行わず、氏名・メールアドレス・電話番号など個人を特定する情報を収集しません。入力された夢の内容はAI夢占いの生成に一度のみ使用され、サーバーデータベースには保存されません。"],
      },
      {
        heading: "2. 端末内の一時保存および広告",
        paragraphs: ["1日の利用回数確認のため、ブラウザ・端末内ストレージにのみ回数情報が記録されます。また、無料運営のためWeb（Google AdSense）およびアプリ（Google AdMobリワード広告）でCookieや非個人広告識別子を使用する場合があります。"],
      },
      {
        heading: "3. 処理委託および国外移転",
        paragraphs: ["Webホスティング（Cloudflare）およびAI夢占い生成（Google Gemini / OpenAI）にあたり、入力内容がHTTPS暗号化通信により国外サーバーへ一時送信される場合がありますが、個人識別情報は送信されません。"],
      },
      {
        heading: "4. 利用者の権利および広告設定",
        hasGoogleAdsLinks: true,
      },
      {
        heading: "5. お問い合わせ",
        paragraphs: ["運営：YJ Studio"],
        hasContactEmail: true,
      },
    ],
  },
  "zh-TW": {
    title: "夢小盤 隱私權政策",
    introPrefix: "本政策說明 YJ Studio 營運之 ",
    serviceName: "夢小盤",
    domain: "dreamsoban.app",
    introSuffix: " 網頁與行動應用程式的資訊處理原則。（生效日：2026年12月）",
    crossLinkLabel: "查看服務條款",
    crossLinkTo: "/dreamsoban/terms",
    contactLabel: "電子郵件：",
    googleAdsText: {
      beforeSettings: "您可隨時透過瀏覽器設定刪除暫存資料與 Cookie。若不希望看到個人化廣告，可前往 ",
      settingsLabel: "Google 廣告設定",
      between: " 關閉，或參閱 ",
      policyLabel: "Google 廣告政策",
      afterPolicy: "。",
    },
    sections: [
      {
        heading: "1. 不蒐集個資與不儲存原則",
        paragraphs: ["夢小盤無須註冊會員，亦不蒐集姓名、電子郵件、電話等可識別個人身分的資料。您輸入的夢境內容僅一次性用於 AI 解夢生成，不會儲存於伺服器資料庫中。"],
      },
      {
        heading: "2. 裝置暫存與廣告",
        paragraphs: ["為確認每日使用次數，僅於您的瀏覽器或裝置中暫存次數資訊。另為維持免費營運，網頁（Google AdSense）與行動應用程式（Google AdMob 獎勵式廣告）可能使用 Cookie 或非識別性廣告識別碼。"],
      },
      {
        heading: "3. 委託處理與跨境傳輸",
        paragraphs: ["於網頁託管（Cloudflare）及 AI 解夢生成（Google Gemini / OpenAI）過程中，輸入內容將透過 HTTPS 加密暫時傳送至境外伺服器，且不附帶任何個人識別資訊。"],
      },
      {
        heading: "4. 使用者權利與廣告設定",
        hasGoogleAdsLinks: true,
      },
      {
        heading: "5. 聯絡窗口",
        paragraphs: ["營運：YJ Studio"],
        hasContactEmail: true,
      },
    ],
  },
};

const BAMBOO_TERMS: Record<SiblingLegalLang, SiblingLegalDoc> = {
  ko: {
    title: "대나무숲 속풀이 이용약관",
    introPrefix: "본 약관은 와이제이 스튜디오가 운영하는 ",
    serviceName: "대나무숲 속풀이",
    domain: "bambooforest.app",
    introSuffix: " 웹 및 모바일 앱 서비스에 적용됩니다. (시행일: 2026년 12월)",
    crossLinkLabel: "개인정보처리방침 보기",
    crossLinkTo: "/bambooforest/privacy",
    contactLabel: "문의:",
    sections: [
      {
        heading: "1. 서비스 목적",
        paragraphs: ["대나무숲 속풀이는 익명으로 감정을 털어놓고 AI의 맞장구와 위로를 받는 오락·감정 해소용 서비스입니다."],
      },
      {
        heading: "2. AI 답변 면책",
        paragraphs: ["AI 답변은 재미와 위로를 위한 것으로, 의료·법률·심리 상담 등 전문 서비스를 대신하지 않습니다. 가상 상대의 사과는 허구의 역할극입니다."],
      },
      {
        heading: "3. 이용 방법, 광고 및 이용 제한",
        paragraphs: ["자동화 도구를 이용한 반복 요청, 타인을 해치려는 목적의 이용은 제한될 수 있습니다. 무료 서비스 운영을 위해 웹(Google AdSense) 및 모바일 앱(Google AdMob 보상형 광고)이 연동되며, 액땜 로또 기능은 다시 긁기 최대 3회, 하루 최대 10회 한도로 제공됩니다."],
      },
      {
        heading: "4. 위기 상황 안내",
        paragraphs: ["스스로를 해치고 싶은 마음이 든다면 자살예방상담전화 109 또는 정신건강위기상담전화 1577-0199로 언제든 연락하세요."],
      },
      {
        heading: "5. 약관 변경 및 운영자 정보",
        paragraphs: [
          "약관이 바뀌면 이 페이지에 공지합니다.",
          "서비스명: 대나무숲 속풀이 (bambooforest.app) · 운영: 와이제이 스튜디오 (YJ Studio)",
        ],
        hasContactEmail: true,
      },
    ],
  },
  en: {
    title: "Bamboo Forest Terms of Service",
    introPrefix: "These Terms of Service apply to the ",
    serviceName: "Bamboo Forest",
    domain: "bambooforest.app",
    introSuffix: " web and mobile app services operated by YJ Studio. (Effective: December 2026)",
    crossLinkLabel: "View Privacy Policy",
    crossLinkTo: "/bambooforest/privacy",
    contactLabel: "Contact:",
    sections: [
      {
        heading: "1. Purpose",
        paragraphs: ["Bamboo Forest is an anonymous emotional release and entertainment service where users vent freely and receive comforting AI responses."],
      },
      {
        heading: "2. AI Response Disclaimer",
        paragraphs: ["AI responses are intended solely for comfort and entertainment, and do not substitute for medical, legal, or professional psychological counseling. Virtual apology role-plays are fictional."],
      },
      {
        heading: "3. Usage, Ads & Restrictions",
        paragraphs: ["Automated repeated requests or use intended to harm others may be restricted. To keep the Service free, ads are supported via Google AdSense (web) and Google AdMob rewarded ads (mobile app). The Lucky Scratch feature allows up to 3 re-scratches and up to 10 plays per day."],
      },
      {
        heading: "4. Crisis Support",
        paragraphs: ["If you are having thoughts of self-harm or experiencing a crisis, please contact your local emergency or crisis support hotline immediately."],
      },
      {
        heading: "5. Changes & Operator Info",
        paragraphs: [
          "Any updates to these Terms will be posted on this page.",
          "Service: Bamboo Forest (bambooforest.app) · Operator: YJ Studio",
        ],
        hasContactEmail: true,
      },
    ],
  },
  ja: {
    title: "竹林の本音 利用規約",
    introPrefix: "本規約は、YJ Studioが運営する ",
    serviceName: "竹林の本音",
    domain: "bambooforest.app",
    introSuffix: " のWebおよびモバイルアプリサービスに適用されます。（施行日：2026年12月）",
    crossLinkLabel: "プライバシーポリシーを見る",
    crossLinkTo: "/bambooforest/privacy",
    contactLabel: "お問い合わせ：",
    sections: [
      {
        heading: "1. サービスの目的",
        paragraphs: ["竹林の本音は、匿名で気持ちを打ち明け、AIの共感や励ましを受けるエンターテインメント・気分転換用サービスです。"],
      },
      {
        heading: "2. AI回答に関する免責",
        paragraphs: ["AIの回答は楽しみと癒やしを目的としたものであり、医療・法律・心理カウンセリング等の専門サービスに代わるものではありません。仮想の謝罪ロールプレイはフィクションです。"],
      },
      {
        heading: "3. 利用方法・広告および利用制限",
        paragraphs: ["自動化ツールによる反復アクセスや他者を傷つける目的での利用は制限される場合があります。無料運営のためWeb（Google AdSense）およびモバイルアプリ（Google AdMobリワード広告）が連携しており、厄払いロト機能は削り直し最大3回・1日最大10回までご利用いただけます。"],
      },
      {
        heading: "4. 緊急時のご案内",
        paragraphs: ["自傷行為を考えたり危機的な状況にある場合は、お近くの専門相談窓口へ速やかにご連絡ください。"],
      },
      {
        heading: "5. 規約変更および運営者情報",
        paragraphs: [
          "規約を変更する場合は本ページにてお知らせします。",
          "サービス名：竹林の本音 (bambooforest.app) ・ 運営：YJ Studio",
        ],
        hasContactEmail: true,
      },
    ],
  },
  "zh-TW": {
    title: "竹林心事 服務條款",
    introPrefix: "本條款適用於 YJ Studio 營運之 ",
    serviceName: "竹林心事",
    domain: "bambooforest.app",
    introSuffix: " 網頁與行動應用程式服務。（生效日：2026年12月）",
    crossLinkLabel: "查看隱私權政策",
    crossLinkTo: "/bambooforest/privacy",
    contactLabel: "聯絡方式：",
    sections: [
      {
        heading: "1. 服務目的",
        paragraphs: ["竹林心事是一項讓使用者匿名傾訴情緒並獲得 AI 陪伴與安慰的娛樂及舒壓服務。"],
      },
      {
        heading: "2. AI 回覆免責聲明",
        paragraphs: ["AI 回覆僅供舒壓與娛樂參考，無法取代醫療、法律或專業心理諮商。虛擬對象的道歉演繹純屬虛構角色扮演。"],
      },
      {
        heading: "3. 使用方式、廣告與使用限制",
        paragraphs: ["禁止利用自動化工具重複發送請求或意圖傷害他人之使用行為。為維持免費營運，網頁（Google AdSense）與行動應用程式（Google AdMob 獎勵式廣告）可能顯示廣告；轉運刮刮樂功能提供最多重刮 3 次、每日上限 10 次。"],
      },
      {
        heading: "4. 危機協助說明",
        paragraphs: ["若您有自傷念頭或正處於危機之中，請立即撥打當地心理危機諮詢或緊急救援專線尋求協助。"],
      },
      {
        heading: "5. 條款修訂與營運者資訊",
        paragraphs: [
          "條款如有修訂，將於本頁面公告。",
          "服務名稱：竹林心事 (bambooforest.app) · 營運：YJ Studio",
        ],
        hasContactEmail: true,
      },
    ],
  },
};

const BAMBOO_PRIVACY: Record<SiblingLegalLang, SiblingLegalDoc> = {
  ko: {
    title: "대나무숲 속풀이 개인정보처리방침",
    introPrefix: "본 방침은 와이제이 스튜디오가 운영하는 ",
    serviceName: "대나무숲 속풀이",
    domain: "bambooforest.app",
    introSuffix: " 웹 및 모바일 앱 서비스의 개인정보 처리 기준을 안내합니다. (시행일: 2026년 12월)",
    crossLinkLabel: "이용약관 보기",
    crossLinkTo: "/bambooforest/terms",
    contactLabel: "문의:",
    googleAdsText: {
      beforeSettings: "Google의 맞춤형 광고를 원치 않으시면 ",
      settingsLabel: "Google 광고 설정",
      between: "에서 해제할 수 있으며, 쿠키 사용 정책은 ",
      policyLabel: "Google 광고 정책 안내",
      afterPolicy: "에서 확인할 수 있습니다.",
    },
    sections: [
      {
        heading: "1. 수집하지 않는 정보",
        paragraphs: ["회원가입이 없으며 이름, 연락처, 이메일 등 개인을 알아볼 수 있는 정보를 받지 않습니다."],
      },
      {
        heading: "2. 작성하신 글",
        paragraphs: ["입력한 글은 AI 답변을 만드는 데 한 번만 쓰이고 즉시 사라집니다. 서버에 저장하거나 기록하지 않습니다."],
      },
      {
        heading: "3. 기기에 남는 정보",
        paragraphs: ["오늘 사용 횟수, 대기 시간, 소리 설정 같은 숫자만 사용자 기기(브라우저·앱)에 보관됩니다. 브라우저·앱 데이터를 지우면 함께 삭제됩니다."],
      },
      {
        heading: "4. 광고 및 쿠키",
        paragraphs: ["무료 서비스 운영을 위해 웹(Google AdSense) 및 모바일 앱(Google AdMob 보상형 광고)에서 쿠키 또는 비식별 광고 식별자를 사용해 광고를 보여줄 수 있습니다."],
        hasGoogleAdsLinks: true,
      },
      {
        heading: "5. AI 처리",
        paragraphs: ["답변 생성을 위해 글이 AI 제공사에 전달되며, 저장하지 않는 방식으로 요청합니다."],
      },
      {
        heading: "6. 운영 및 문의",
        paragraphs: ["서비스 운영: 와이제이 스튜디오 (YJ Studio)"],
        hasContactEmail: true,
      },
    ],
  },
  en: {
    title: "Bamboo Forest Privacy Policy",
    introPrefix: "This Privacy Policy explains how ",
    serviceName: "Bamboo Forest",
    domain: "bambooforest.app",
    introSuffix: " web and mobile app services operated by YJ Studio handle information. (Effective: December 2026)",
    crossLinkLabel: "View Terms of Service",
    crossLinkTo: "/bambooforest/terms",
    contactLabel: "Contact:",
    googleAdsText: {
      beforeSettings: "To opt out of personalized ads, visit ",
      settingsLabel: "Google Ads Settings",
      between: " or read ",
      policyLabel: "Google Advertising Policies",
      afterPolicy: ".",
    },
    sections: [
      {
        heading: "1. Information We Do Not Collect",
        paragraphs: ["There is no registration, and we do not collect personally identifiable information such as your name, phone number, or email address."],
      },
      {
        heading: "2. Your Submitted Text",
        paragraphs: ["Text you enter is used once solely to generate an AI response and disappears immediately. It is never saved or logged on our servers."],
      },
      {
        heading: "3. Local Device Storage",
        paragraphs: ["Only basic counters and preferences such as daily usage count, cooldown timers, and sound settings are stored on your browser or device. Clearing browser/app data deletes them."],
      },
      {
        heading: "4. Advertising & Cookies",
        paragraphs: ["To keep the Service free, Google AdSense (web) and Google AdMob (mobile app) may use cookies or non-personal advertising identifiers."],
        hasGoogleAdsLinks: true,
      },
      {
        heading: "5. AI Processing",
        paragraphs: ["Your text is sent to the AI provider to generate a response using non-retention settings."],
      },
      {
        heading: "6. Operator & Contact",
        paragraphs: ["Operator: YJ Studio"],
        hasContactEmail: true,
      },
    ],
  },
  ja: {
    title: "竹林の本音 プライバシーポリシー",
    introPrefix: "本ポリシーは、YJ Studioが運営する ",
    serviceName: "竹林の本音",
    domain: "bambooforest.app",
    introSuffix: " のWebおよびモバイルアプリにおける情報取り扱いを説明します。（施行日：2026年12月）",
    crossLinkLabel: "利用規約を見る",
    crossLinkTo: "/bambooforest/terms",
    contactLabel: "お問い合わせ：",
    googleAdsText: {
      beforeSettings: "パーソナライズ広告を無効にする場合は ",
      settingsLabel: "Google 広告設定",
      between: " を、Cookieポリシーは ",
      policyLabel: "Google 広告ポリシー",
      afterPolicy: " をご確認ください。",
    },
    sections: [
      {
        heading: "1. 収集しない情報",
        paragraphs: ["会員登録はなく、氏名・連絡先・メールアドレスなど個人を特定できる情報は受け取りません。"],
      },
      {
        heading: "2. 入力された文章",
        paragraphs: ["入力された文章はAIの回答を生成するために一度のみ使用され、直ちに消滅します。サーバーに保存・記録することはありません。"],
      },
      {
        heading: "3. 端末内に残る情報",
        paragraphs: ["本日の利用回数、待機時間、音声設定などの数値のみがご利用の端末（ブラウザ・アプリ）に保存されます。ブラウザ・アプリデータを削除すると同時に消去されます。"],
      },
      {
        heading: "4. 広告およびCookie",
        paragraphs: ["無料運営のため、Web（Google AdSense）およびモバイルアプリ（Google AdMobリワード広告）でCookieまたは非個人広告識別子を使用して広告を表示する場合があります。"],
        hasGoogleAdsLinks: true,
      },
      {
        heading: "5. AI処理",
        paragraphs: ["回答生成のため文章がAIプロバイダーへ送信されますが、保存されない方式でリクエストします。"],
      },
      {
        heading: "6. 運営およびお問い合わせ",
        paragraphs: ["運営：YJ Studio"],
        hasContactEmail: true,
      },
    ],
  },
  "zh-TW": {
    title: "竹林心事 隱私權政策",
    introPrefix: "本政策說明 YJ Studio 營運之 ",
    serviceName: "竹林心事",
    domain: "bambooforest.app",
    introSuffix: " 網頁與行動應用程式的資訊處理原則。（生效日：2026年12月）",
    crossLinkLabel: "查看服務條款",
    crossLinkTo: "/bambooforest/terms",
    contactLabel: "聯絡方式：",
    googleAdsText: {
      beforeSettings: "若不希望看到個人化廣告，可前往 ",
      settingsLabel: "Google 廣告設定",
      between: " 關閉，或參閱 ",
      policyLabel: "Google 廣告政策",
      afterPolicy: "。",
    },
    sections: [
      {
        heading: "1. 不蒐集之資訊",
        paragraphs: ["無須註冊會員，不會索取姓名、聯絡方式或電子郵件等可識別個人身分的資料。"],
      },
      {
        heading: "2. 您輸入的內容",
        paragraphs: ["輸入的文字僅一次性用於產生 AI 回覆，隨即消散，不會儲存或記錄於伺服器。"],
      },
      {
        heading: "3. 裝置端暫存資訊",
        paragraphs: ["僅每日使用次數、冷卻時間與音效設定等數值會暫存於您的裝置（瀏覽器或應用程式），清除資料即一併刪除。"],
      },
      {
        heading: "4. 廣告與 Cookie",
        paragraphs: ["為維持免費營運，網頁（Google AdSense）與行動應用程式（Google AdMob 獎勵式廣告）可能使用 Cookie 或非識別性廣告識別碼顯示廣告。"],
        hasGoogleAdsLinks: true,
      },
      {
        heading: "5. AI 處理方式",
        paragraphs: ["文字將傳送至 AI 供應商以生成回覆，並採用不保留資料之方式請求。"],
      },
      {
        heading: "6. 營運與聯絡方式",
        paragraphs: ["營運：YJ Studio"],
        hasContactEmail: true,
      },
    ],
  },
};

export const SIBLING_LEGAL_DOCS: Record<
  SiblingService,
  Record<LegalKind, Record<SiblingLegalLang, SiblingLegalDoc>>
> = {
  teacuptarot: { terms: TEACUP_TERMS, privacy: TEACUP_PRIVACY },
  dreamsoban: { terms: DREAMSOBAN_TERMS, privacy: DREAMSOBAN_PRIVACY },
  bambooforest: { terms: BAMBOO_TERMS, privacy: BAMBOO_PRIVACY },
};
