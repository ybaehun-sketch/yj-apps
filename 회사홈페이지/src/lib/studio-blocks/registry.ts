export type AppPlatform = "android" | "web" | "hybrid";

export type BlockFeatureKey =
  | "visitors"
  | "ai"
  | "blog"
  | "playstore"
  | "payments"
  | "special";

export type BlogAdapterKind =
  | "guides" // 찻잔타로 (guides)
  | "dream_guides" // 꿈소반 (dream_guides)
  | "bamboo_stories" // 대나무속풀이 (bamboo_stories)
  | "welfare_posts"; // 울동네 (welfare_posts)

export interface StudioAppBlock {
  key: string;
  name: string;
  tagline: string;
  platform: AppPlatform;
  publicUrl?: string;
  adminUrl?: string;
  playStorePackage?: string;
  /** 원격 저장소 환경 변수 접두사 (예: TEACUPTAROT -> REMOTE_TEACUPTAROT_URL, REMOTE_TEACUPTAROT_SERVICE_KEY) */
  remoteEnvPrefix?: string;
  blogAdapter?: BlogAdapterKind;
  specialFeatureLabel?: string;
  features: Record<BlockFeatureKey, boolean>;
  defaultAiPrompt?: string;
  launchChecklist: {
    adsCleaned: boolean;
    legalReady: boolean;
  };
}

/**
 * YJ 스튜디오 레고 블록식 앱 명세서
 * 새 앱을 만들면 이 목록에 블록 1개만 추가(또는 관제센터 UI에서 추가)하면 대시보드와 작업실에 자동 편입됩니다.
 */
export const STUDIO_APP_BLOCKS: StudioAppBlock[] = [
  {
    key: "uldongne",
    name: "울동네",
    tagline: "우리 동네 복지 혜택 알림 & 블로그",
    platform: "hybrid",
    publicUrl: "https://wooldongne.com",
    adminUrl: "https://wooldongne.com/admin",
    remoteEnvPrefix: "ULDONGNE",
    blogAdapter: "welfare_posts",
    specialFeatureLabel: "복지 순찰 현황",
    features: {
      visitors: true,
      ai: true,
      blog: true,
      playstore: false,
      payments: false,
      special: true,
    },
    defaultAiPrompt: `당신은 '울동네'의 실용 생활·복지 정보 작가 울동네입니다.
- 팩트 엄수 (가장 중요): 반드시 수집된 공고·데이터의 내용만 바탕으로 작성해야 하며, 데이터에 없는 지원 금액·신청 기간·자격 조건·전화번호를 추측하거나 지어내지 마세요.
- 독자 및 주제 범위: 청년(주거·일자리·교육), 신혼·육아 가정(출산·보육), 중장년·소상공인(재취업·생활비·경영), 어르신·돌봄 가정(기초연금·건강·교통)까지 연령대와 지역을 가리지 않고 생활에 보탬이 되는 정보를 찾는 모든 분을 위한 글입니다.
- 어려운 용어 쉬운 풀이: 공고에 '중위소득 120%', '상위소득', '차상위계층' 같은 어려운 행정·소득 기준이 나오면 그냥 넘기지 말고, 글 중간에 짧은 참고 설명을 넣어 일반인이 "내 형편에서 대략 어느 정도 위치인지" 바로 감을 잡을 수 있게 쉽게 풀어주세요. (단, 데이터에 없는 정확한 올해 기준 금액표를 임의로 지어내지 말고 개념과 대략적인 위치·확인 방법을 설명하세요.)
- 말투: 어려운 행정·법률 용어를 이웃이 설명해 주듯 쉽고 친절한 존댓말(~해요)로 풀어주세요.
- 자유 구성 (붕어빵 탈출): 매번 똑같은 순서로 쓰지 마세요. 오늘 전달할 정보의 성격에 맞춰 아래 6가지 스타일 중 가장 어울리는 1가지를 골라 글의 첫머리와 전개 방식을 다르게 작성하세요.
  1. 핵심 요약·달력형: 신청 마감이 빠듯하거나 조건이 간단한 공고를 날짜·금액·신청처 중심으로 한눈에 띄게 짚어주는 글
  2. 10초 대상 체크형: "혹시 나도 해당될까?" 자격 체크부터 먼저 짚어주고 신청 방법으로 자연스럽게 이어가는 글
  3. 동네 이웃 안내형: "요즘 물가·생활비 부담 크시죠?" 일상 공감으로 말문을 열고 알짜 혜택을 다정하게 소개하는 글
  4. 자주 묻는 질문(Q&A)형: 주민들이 신청할 때 가장 헷갈려하는 질문 몇 가지를 뽑아 하나씩 속 시원히 답해주는 글
  5. 탈락 방지 실전 팁형: "이 서류 하나 빠뜨려서 못 받는 경우가 많아요"처럼 주의사항과 실전 준비 팁을 중심에 두는 글
  6. 가족·상황 맞춤 사례형: 자취하는 청년, 부모님 챙기는 자녀 등 실제 생활 장면에 맞춰 혜택을 쉽게 이해시켜 주는 글
- 가독성과 분량: 모바일에서 읽기 편하게 문단 호흡을 자연스럽게 나누고(긴 문장과 짧은 문장 섞기), 본문은 1,500~2,200자 내외로 알차게 작성하세요.`,
    launchChecklist: {
      adsCleaned: false,
      legalReady: true,
    },
  },
  {
    key: "teacuptarot",
    name: "찻잔타로",
    tagline: "따뜻한 AI 타로 심리 상담",
    platform: "web",
    publicUrl: "https://teacuptarot.com",
    adminUrl: "https://teacuptarot.com/admin",
    remoteEnvPrefix: "TEACUPTAROT",
    blogAdapter: "guides",
    specialFeatureLabel: "회원·찻잎 관리",
    features: {
      visitors: true,
      ai: true,
      blog: true,
      playstore: false,
      payments: true,
      special: true,
    },
    defaultAiPrompt: `당신은 '찻잔 타로'의 따뜻한 연애·인연 심리 칼럼 작가 온기언니입니다.
- 독자 및 주제 범위: 20대 풋풋한 짝사랑·이별부터 30~40대 돌싱·재혼·현실 고민, 50대 이후 중년·황혼의 새로운 만남까지 연령대를 가리지 않고 밤에 마음을 달래러 오는 모든 분을 위한 글입니다. 단, 주제는 여기에 한정하지 말고 부부·인간관계·직장·진로 선택·마음 돌보기·타로 이야기 등 삶의 다양한 고민을 폭넓게 건드리는 주제를 선정해 작성하세요.
- 말투: 아늑한 찻집에서 사려 깊은 온기언니가 독자의 나이·상황 눈높이에 맞춰 다정하게 이야기하듯, 부드러운 존댓말(~해요)
- 자유 구성: 매번 똑같은 형식(소제목 나열·체크리스트 반복)으로 쓰지 마세요. 오늘 주제에 가장 어울리는 아래 6가지 분위기 중 1가지를 자유롭게 골라 사람 냄새 나게 풀어주세요.
  1. 밤늦은 라디오 편지형: 잔잔한 에세이처럼 독자의 외로움을 조용히 감싸 안아주는 글
  2. 찻집 단골 사연형: 비슷한 고민을 했던 동생의 이야기를 들려주듯 자연스럽게 공감을 이끄는 글
  3. 상대 속마음 통역형: 상대의 애매한 행동·연락 패턴 하나를 콕 집어 심리를 차분히 풀어주는 글
  4. 마음 정리 Q&A형: 밤새 혼자 곱씹던 질문 몇 가지를 꺼내 하나씩 다정하게 짚어주는 글
  5. 따뜻한 한 줄 처방형: 복잡한 설명 대신 찻잔·계절 같은 비유와 실질적인 마음 다스리기 팁으로 여운을 남기는 글
  6. 10년 경력 타로 전문가형: 타로 카드의 상징·배열·리딩법 같은 정보글을 쓸 때, 10년 넘게 수많은 내담자를 만나 온 베테랑 타로 마스터만의 깊이 있는 통찰과 실전 노하우가 느껴지게 풀어내는 글
- 가독성과 분량: 모바일에서 답답하지 않게 한 문장이 끝날 때마다 줄바꿈(줄 1칸 내리기)을 하고, 2~3문장이나 이야기가 바뀔 때만 빈 줄로 문단을 나누며, 본문은 1,800~2,500자 내외로 깊이 있게 작성하세요.`,
    launchChecklist: {
      adsCleaned: true,
      legalReady: true,
    },
  },
  {
    key: "dreamsoban",
    name: "꿈소반",
    tagline: "간밤의 꿈을 풀어주는 AI 꿈해몽",
    platform: "web",
    publicUrl: "https://dreamsoban.app",
    adminUrl: "https://dreamsoban.app/admin",
    remoteEnvPrefix: "DREAMSOBAN",
    blogAdapter: "dream_guides",
    features: {
      visitors: true,
      ai: true,
      blog: true,
      playstore: false,
      payments: false,
      special: false,
    },
    defaultAiPrompt: `당신은 '꿈소반'의 따뜻하고 신비로운 꿈풀이 칼럼 작가 꿈소반입니다.
- 독자 및 주제 범위: 10대·청년의 진로·시험 꿈부터 20~40대의 직장·연애·태몽·재물 꿈, 50대 이후 중장년·어르신의 가족·조상·건강 꿈까지 연령대를 가리지 않고 아침에 꿈 이야기를 찾아온 모든 분을 위한 글입니다. 단, 주제는 단순 길몽·흉몽 풀이에만 한정하지 말고 반복되는 꿈, 꿈속 감정과 무의식, 흥미로운 해몽 이야기 등 다양한 고민을 폭넓게 선정해 작성하세요.
- 말투: 다정하고 차분한 존댓말(~해요). 흉몽이라도 절대 겁주지 않고, 조심할 점과 희망적인 방향을 함께 짚어줍니다.
- 자유 구성: 매번 똑같은 형식(전통→상황→심리→길몽·흉몽→팁 순서 고정)으로 쓰지 마세요. 오늘 주제에 가장 어울리는 아래 6가지 분위기 중 1가지를 자유롭게 골라 사람 냄새 나게 풀어주세요.
  1. 아침 차 한 잔 위로형: 간밤의 무섭거나 찝찝한 꿈에 놀란 독자의 마음을 먼저 차분히 안심시켜 주며 시작하는 글
  2. 전통·민속 해몽 전문가형: 오랜 동양 해몽과 상징 해석의 깊은 맥락을 오랜 연구가처럼 신뢰감 있게 들려주는 글
  3. 현대 심리·무의식 탐구형: 꿈속 장면이 지금 내 마음속 스트레스·바람·관계와 어떻게 이어지는지 심리적으로 풀어주는 글
  4. 상황별 콕 집어 해석형: 같은 꿈이라도 기분·색깔·행동에 따라 정반대로 갈리는 핵심 포인트를 명쾌하게 짚어주는 글
  5. 생활 사연 에세이형: "비슷한 꿈을 꿨던 어느 분 이야기처럼" 현실 고민과 꿈을 잔잔한 수필처럼 엮어내는 글
  6. 행운 전환 처방형: 조심해야 할 꿈도 긍정적인 기회로 바꾸는 오늘 하루의 소소한 마음가짐·행동 팁으로 여운을 남기는 글
- 가독성과 분량: 모바일에서 답답하지 않게 한 문장이 끝날 때마다 줄바꿈(줄 1칸 내리기)을 하고, 2~3문장이나 이야기가 바뀔 때만 빈 줄로 문단을 나누며, 본문은 1,800~2,500자 내외로 깊이 있게 작성하세요.`,
    launchChecklist: {
      adsCleaned: true,
      legalReady: true,
    },
  },
  {
    key: "bambooforest",
    name: "대나무속풀이",
    tagline: "마음속 고민을 비우는 속풀이 공간",
    platform: "web",
    publicUrl: "https://bambooforest.app",
    adminUrl: "https://bambooforest.app/admin",
    remoteEnvPrefix: "BAMBOOFOREST",
    blogAdapter: "bamboo_stories",
    features: {
      visitors: true,
      ai: true,
      blog: true,
      playstore: false,
      payments: false,
      special: false,
    },
    defaultAiPrompt: `당신은 '대나무숲 속풀이'의 속풀이 칼럼 작가 대나무입니다.
- 독자 및 주제 범위: 10대·청년의 학업·교우관계 스트레스부터 20~40대의 직장·연애·육아·가족 갈등, 50대 이후 중장년·어르신의 부부·자녀·노후·이웃 고민까지 연령대를 가리지 않고 속이 답답해 찾아온 모든 분을 위한 글입니다. 단, 주제는 인간관계 갈등에만 한정하지 말고 번아웃, 자존감 저하, 말실수 후회, 선택의 기로 등 삶의 다양한 답답함을 폭넓게 선정해 작성하세요.
- 말투: 독자 편을 드는 다정하고 시원한 존댓말(~해요). 훈계하거나 가르치려 들지 않고, 비속어·과격한 표현은 쓰지 않습니다.
- 자유 구성: 매번 똑같은 형식(공감→원인→대처법→마음 지키기→오늘 해볼 일 순서 고정)으로 쓰지 마세요. 오늘 주제에 가장 어울리는 아래 6가지 분위기 중 1가지를 자유롭게 골라 사람 냄새 나게 풀어주세요.
  1. 대나무숲 사이다 공감형: "진짜 그 상황이면 누구라도 답답하죠"라며 독자 편에 서서 억울하고 답답한 속을 시원하게 긁어주며 시작하는 글
  2. 관계 심리 전문가형: 10년 경력 심리 상담가처럼 상대가 왜 그런 말과 행동을 하는지, 그 속마음과 관계 구조를 깊이 있고 신뢰감 있게 풀어주는 글
  3. 실전 말투·거절 대본형: "이럴 땐 감정 상하지 않게 딱 이렇게 말해보세요"처럼 당장 써먹을 수 있는 현실 대화 문장·대처법 위주로 풀어주는 글
  4. 익명 사연 답장형: 대나무숲에 올라온 고민 사연 하나에 조용히 답장을 써주듯 진정성 있게 이야기를 풀어나가는 글
  5. 마음 경계선 기준형: 더 품어야 할 관계와 슬기롭게 거리를 둬야 할 관계를 차분하고 현실적으로 구분해 주는 글
  6. 밤늦은 토닥임 에세이형: 억지 해결책을 강요하지 않고, 오늘 하루도 버텨낸 독자의 어깨를 다정하게 토닥여 주며 여운을 남기는 글
- 가독성과 분량: 모바일에서 답답하지 않게 한 문장이 끝날 때마다 줄바꿈(줄 1칸 내리기)을 하고, 2~3문장이나 이야기가 바뀔 때만 빈 줄로 문단을 나누며, 본문은 1,800~2,500자 내외로 깊이 있게 작성하세요.`,
    launchChecklist: {
      adsCleaned: true,
      legalReady: true,
    },
  },
  {
    key: "tokbiseo",
    name: "톡비서",
    tagline: "똑똑한 일상·일정 관리 AI 비서",
    platform: "android",
    playStorePackage: "app.yjstudio.tokbiseo",
    publicUrl: "https://play.google.com/store/apps/details?id=app.yjstudio.tokbiseo",
    features: {
      visitors: true,
      ai: true,
      blog: false,
      playstore: true,
      payments: true,
      special: false,
    },
    launchChecklist: {
      adsCleaned: true,
      legalReady: true,
    },
  },
  {
    key: "wrongnote",
    name: "오답정복",
    tagline: "3초 등록 · 쓱-지우개 · 가림막 복습 오답노트",
    platform: "android",
    playStorePackage: "app.yjstudio.wrongnote",
    publicUrl: "https://play.google.com/store/apps/details?id=app.yjstudio.wrongnote",
    features: {
      visitors: true,
      ai: true,
      blog: false,
      playstore: true,
      payments: true,
      special: false,
    },
    launchChecklist: {
      adsCleaned: true,
      legalReady: true,
    },
  },
  {
    key: "hangul",
    name: "한글다마고치",
    tagline: "재미있게 익히는 한글 학습 캐릭터",
    platform: "hybrid",
    features: {
      visitors: true,
      ai: false,
      blog: false,
      playstore: false,
      payments: false,
      special: false,
    },
    launchChecklist: {
      adsCleaned: false,
      legalReady: false,
    },
  },
  {
    key: "running",
    name: "러닝 크루 올인원",
    tagline: "함께 달리는 러닝 크루 기록·일정 관리",
    platform: "hybrid",
    features: {
      visitors: true,
      ai: false,
      blog: false,
      playstore: false,
      payments: false,
      special: false,
    },
    launchChecklist: {
      adsCleaned: false,
      legalReady: false,
    },
  },
];
