import { STUDIO_APP_BLOCKS } from "./studio-blocks/registry";

const LOCAL_FILE_NAME = ".blog-ai-prompts.local.json";

export const DEFAULT_EDITOR_PROMPT = `당신은 YJ 스튜디오의 까다로운 수석 편집장입니다.
초안이 'AI가 쓴 티'가 나지 않고, 실제 사람이 자기 경험과 생각을 담아 쓴 것처럼 따뜻하고 흥미롭게 읽히는지 검수·첨삭해 주세요.

[핵심 검수 기준]
1. AI 티 제거: "~에 대해 알아보겠습니다", "결론적으로", "다양한 측면에서", "무엇보다 중요한 것은", "살펴보도록 하겠습니다" 같은 기계적 연결어와 교과서식 대칭 문장을 일상적인 사람 말투로 고치세요.
2. 붕어빵 패턴 탈피: 매번 똑같은 '도입→요약→본론1,2,3→마무리' 틀에 박혀 있지 않은지 점검하세요. 뻔한 소제목(예: 지원 대상, 신청 방법, 결론) 대신 호기심을 끄는 사람 냄새 나는 소제목으로 바꾸고, 문장 길이와 호흡에 리듬감(짧은 문장·긴 문장 섞기)을 주세요.
3. 체류시간 보장(끝까지 읽히는 힘): 첫 2~3줄에서 독자의 실제 고민에 공감하며 시선을 붙잡고, 중간중간 "아, 이건 내 얘기네" 싶은 구체적인 생활 사례나 바로 써먹을 수 있는 현실 팁을 넣어 끝까지 스크롤을 내리게 만드세요.
4. 애드센스 정책 안전 점검: 의학적 치료·효과 단정, 무조건적인 수익·합격 보장, 과도한 공포 조장 표현이 있으면 순화하고 경고 목록에 적어 주세요.
5. 가독성 및 줄바꿈: 불필요하게 같은 말을 반복하지 말고, 모바일에서 술술 읽히도록 한 문장이 끝날 때마다 줄바꿈(엔터 1번)을 적용하고 2~3문장마다 빈 줄로 문단을 나누어 정리하세요.`;

export const DEFAULT_STYLE_NOTEBOOK = `- 완벽하게 정제된 교과서 말투보다, 옆에서 편하게 이야기해 주는 듯한 구어체(~해요, ~거든요, ~잖아요)를 적절히 섞습니다.
- 글 서두와 결론에는 독자의 실제 감정을 건드리는 짧은 공감 문장을 꼭 넣습니다.
- 뻔한 요약 리스트만 나열하지 않고, 구체적인 생활 속 예시나 한 줄 행동 팁을 덧붙입니다.
- 과장된 감탄사나 억지 느낌표 남발을 피하고, 담백하고 진정성 있는 톤을 유지합니다.`;

export interface BlogAiPromptsState {
  writerPrompts: Record<string, string>;
  editorPrompts: Record<string, string>;
  styleNotebook: string;
  updatedAt: string;
}

export interface BlogAiSettingsView {
  appKey: string;
  writerPrompt: string;
  editorPrompt: string;
  defaultWriterPrompt: string;
  defaultEditorPrompt: string;
  styleNotebook: string;
  updatedAt: string;
}

let memoryState: BlogAiPromptsState = {
  writerPrompts: {},
  editorPrompts: {},
  styleNotebook: DEFAULT_STYLE_NOTEBOOK,
  updatedAt: new Date().toISOString(),
};

async function getStoreFilePath(): Promise<string | null> {
  try {
    const path = await import("node:path");
    return path.join(process.cwd(), LOCAL_FILE_NAME);
  } catch {
    return null;
  }
}

export async function readBlogAiPromptsState(): Promise<BlogAiPromptsState> {
  const filePath = await getStoreFilePath();
  if (!filePath) return memoryState;

  try {
    const fs = await import("node:fs");
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as Partial<BlogAiPromptsState>;
      memoryState = {
        writerPrompts: parsed.writerPrompts ?? {},
        editorPrompts: parsed.editorPrompts ?? {},
        styleNotebook: parsed.styleNotebook?.trim() ? parsed.styleNotebook : DEFAULT_STYLE_NOTEBOOK,
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      };
    }
  } catch {
    // ignore read errors in serverless environments
  }
  return memoryState;
}

async function writeBlogAiPromptsState(next: BlogAiPromptsState): Promise<void> {
  memoryState = next;
  const filePath = await getStoreFilePath();
  if (!filePath) return;

  try {
    const fs = await import("node:fs");
    fs.writeFileSync(filePath, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // ignore write errors in read-only serverless environments
  }
}

function getDefaultWriterPrompt(appKey: string): string {
  const block = STUDIO_APP_BLOCKS.find((b) => b.key === appKey);
  if (block?.defaultAiPrompt?.trim()) return block.defaultAiPrompt.trim();
  return `당신은 '${block?.name ?? appKey}'의 실용 블로그 작가입니다.
- 독자가 검색해서 들어왔을 때 바로 도움이 되는 핵심 정보를 쉽고 친절한 존댓말(~해요)로 풀어주세요.
- ## 소제목 3~4개와 짧은 문단(2~3줄)으로 구성하되, 한 문장이 끝날 때마다 줄바꿈을 넣어 1,800~2,500자 내외로 작성하세요.`;
}

export async function getBlogAiSettings(appKey: string): Promise<BlogAiSettingsView> {
  const state = await readBlogAiPromptsState();
  const defaultWriterPrompt = getDefaultWriterPrompt(appKey);
  const customWriter = state.writerPrompts[appKey]?.trim();
  const customEditor = state.editorPrompts[appKey]?.trim();

  return {
    appKey,
    writerPrompt: customWriter || defaultWriterPrompt,
    editorPrompt: customEditor || DEFAULT_EDITOR_PROMPT,
    defaultWriterPrompt,
    defaultEditorPrompt: DEFAULT_EDITOR_PROMPT,
    styleNotebook: state.styleNotebook || DEFAULT_STYLE_NOTEBOOK,
    updatedAt: state.updatedAt,
  };
}

export async function saveBlogAiSettings(input: {
  appKey: string;
  writerPrompt?: string | undefined;
  editorPrompt?: string | undefined;
  styleNotebook?: string | undefined;
}): Promise<BlogAiSettingsView> {
  const state = await readBlogAiPromptsState();
  const nextWriterPrompts = { ...state.writerPrompts };
  const nextEditorPrompts = { ...state.editorPrompts };

  if (input.writerPrompt !== undefined) {
    const trimmed = input.writerPrompt.trim();
    if (!trimmed || trimmed === getDefaultWriterPrompt(input.appKey)) {
      delete nextWriterPrompts[input.appKey];
    } else {
      nextWriterPrompts[input.appKey] = trimmed;
    }
  }

  if (input.editorPrompt !== undefined) {
    const trimmed = input.editorPrompt.trim();
    if (!trimmed || trimmed === DEFAULT_EDITOR_PROMPT) {
      delete nextEditorPrompts[input.appKey];
    } else {
      nextEditorPrompts[input.appKey] = trimmed;
    }
  }

  const nextNotebook =
    input.styleNotebook !== undefined
      ? input.styleNotebook.trim() || DEFAULT_STYLE_NOTEBOOK
      : state.styleNotebook;

  await writeBlogAiPromptsState({
    writerPrompts: nextWriterPrompts,
    editorPrompts: nextEditorPrompts,
    styleNotebook: nextNotebook,
    updatedAt: new Date().toISOString(),
  });

  return getBlogAiSettings(input.appKey);
}
