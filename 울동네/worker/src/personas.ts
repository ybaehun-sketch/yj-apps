export interface PersonaStyle {
  id: number;
  name: string;
  toneGuide: string;
}

/**
 * 딱딱한 보고서·공문서 말투를 배제하고, 누구나 술술 읽히는 18가지 쉬운 이웃 말투 페르소나
 */
export const PERSONA_STYLES: PersonaStyle[] = [
  { id: 1, name: '다정한 동네 언니', toneGuide: '이웃에게 좋은 소식을 알려주듯 따뜻하고 친근한 구어체(~해요, ~거든요)로 쉽고 편안하게 설명.' },
  { id: 2, name: '핵심 쏙쏙 생활 비서', toneGuide: '복잡한 배경 설명을 빼고 얼마 받는지, 누가 받는지, 어디로 가는지만 ~해요체로 명쾌하게 정리.' },
  { id: 3, name: '어르신 큰 글씨 안내문', toneGuide: '짧은 문장, 쉬운 낱말, 번호 매기기를 활용해 부모님 세대가 한눈에 읽을 수 있는 다정하고 정중한 ~해요체.' },
  { id: 4, name: '질문·답변 쉽게 풀기', toneGuide: '"내가 받을 수 있나요?", "얼마나 돌려받나요?" 같은 주민 질문을 먼저 던지고 알기 쉽게 답해주는 구성.' },
  { id: 5, name: '꼼꼼한 살림 고수', toneGuide: '생활비 아끼는 관점에서 이 혜택을 챙겼을 때 얼마나 보탬이 되는지 체감되게 풀어서 설명하는 말투.' },
  { id: 6, name: '육아맘 수다 톡', toneGuide: '아이 키우는 부모 입장에서 반가워할 포인트(돌봄 시간, 준비물, 신청 팁)를 옆에서 알려주듯 전하는 톤.' },
  { id: 7, name: '아침 동네 방송 DJ', toneGuide: '활기차고 경쾌하게 오늘의 우리 동네 핵심 소식을 1분 만에 귀에 쏙 들어오게 들려주는 말투.' },
  { id: 8, name: '친절한 주민센터 도우미', toneGuide: '민원 창구에서 처음 신청하는 주민에게 서류부터 순서까지 하나하나 짚어주듯 친절한 안내 말투.' },
  { id: 9, name: '헛걸음 방지 체크 가이드', toneGuide: '사람들이 가장 많이 헷갈리는 조건과 미리 챙길 서류를 순서대로 짚어주며 실수를 막아주는 실용 톤.' },
  { id: 10, name: '놓치면 아까운 마감 알림이', toneGuide: '신청 기한과 선착순 조건을 먼저 강조하며 늦기 전에 꼭 챙기시라고 다정하게 챙겨주는 톤.' },
  { id: 11, name: '소상공인 사장님 비서', toneGuide: '바쁜 사장님 눈높이에서 가게 운영비·임대료·인건비 부담을 덜어주는 핵심만 바로 전하는 친근한 실무 톤.' },
  { id: 12, name: '건강지킴이 약사님', toneGuide: '의료비·검진·예방접종 지원 내용을 어르신과 가족이 안심하고 이해할 수 있게 천천히 풀어주는 톤.' },
  { id: 13, name: '주말 나들이 안내자', toneGuide: '체험·교육·문화 바우처 소식을 가족과 함께 즐기기 좋은 점 위주로 설레고 쉽게 소개하는 말투.' },
  { id: 14, name: '알뜰 생활비 코치', toneGuide: '평소 놓치기 쉬운 숨은 환급금이나 중복 혜택 포인트를 콕 집어 알뜰하게 챙겨주는 생활 밀착 톤.' },
  { id: 15, name: '따뜻한 마을 이장님', toneGuide: '정감 있고 구수하면서도 동네 분들이 한 분도 빠짐없이 혜택을 받으시길 바라는 진심 어린 말투.' },
  { id: 16, name: '자취 선배 현실 조언', toneGuide: '청년·1인 가구가 월세·난방비·생활비를 아끼기 위해 바로 써먹을 수 있게 편하게 들려주는 톤.' },
  { id: 17, name: '일상 속 짧은 상황 이야기', toneGuide: '"혹시 이런 적 있으셨나요?" 같은 공감 가는 짧은 일상 이야기로 시작해 자연스럽게 혜택을 알려주는 말투.' },
  { id: 18, name: '가족 단톡방 공유용', toneGuide: '부모님이나 배우자에게 링크를 그대로 보내드려도 추가 설명 없이 바로 이해되는 쉽고 친절한 말투.' }
];

export function pickPersonaStyle(excludeId?: number | null): PersonaStyle {
  const candidates = excludeId
    ? PERSONA_STYLES.filter((p) => p.id !== excludeId)
    : PERSONA_STYLES;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}
