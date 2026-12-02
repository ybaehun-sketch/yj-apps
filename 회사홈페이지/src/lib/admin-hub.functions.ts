import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "./admin-auth";
import { STUDIO_APP_BLOCKS } from "./studio-blocks/registry";

export const getHubOverview = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const [{ isRemoteConnected }, { getAlertChannelStatus }, { supabaseAdmin }] = await Promise.all([
      import("./studio-blocks/remote-bridge.server"),
      import("./alerts.server"),
      import("@/integrations/supabase/client.server"),
    ]);

    const blocks = STUDIO_APP_BLOCKS.map((b) => ({
      ...b,
      remoteConnected: b.remoteEnvPrefix ? isRemoteConnected(b.key) : false,
    }));

    let recentContacts: Array<{
      id: string;
      name: string;
      email: string;
      message: string;
      created_at: string;
    }> = [];

    try {
      const { data } = await supabaseAdmin
        .from("contact_submissions")
        .select("id, name, email, message, created_at")
        .order("created_at", { ascending: false })
        .limit(15);
      recentContacts = data ?? [];
    } catch {
      recentContacts = [];
    }

    return {
      blocks,
      alertChannels: getAlertChannelStatus(),
      recentContacts,
      geminiConfigured: Boolean(process.env["GEMINI_API_KEY"]),
      playStoreConfigured: Boolean(process.env["GOOGLE_PLAY_SERVICE_ACCOUNT_JSON"]),
    };
  });

export const hubListRemotePosts = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ appKey: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const { remoteListPosts } = await import("./studio-blocks/remote-bridge.server");
    return remoteListPosts(data.appKey);
  });

export const hubGetBlogFreshness = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ appKeys: z.array(z.string().min(1)) }).parse(d))
  .handler(async ({ data }) => {
    const { remoteGetBlogFreshness } = await import("./studio-blocks/remote-bridge.server");
    return remoteGetBlogFreshness(data.appKeys);
  });

export const hubSaveRemotePost = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        appKey: z.string().min(1),
        id: z.string().optional(),
        slug: z.string().optional(),
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().max(300).optional(),
        body: z.string().min(1).max(50000),
        published: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { remoteSavePost } = await import("./studio-blocks/remote-bridge.server");
    return remoteSavePost(data.appKey, data);
  });

export const hubDeleteRemotePost = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ appKey: z.string().min(1), id: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const { remoteDeletePost } = await import("./studio-blocks/remote-bridge.server");
    return remoteDeletePost(data.appKey, data.id);
  });

function sanitizeJsonStringLiterals(raw: string): string {
  let out = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && inString) {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString) {
      const code = ch.charCodeAt(0);
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      if (ch === "\r") {
        out += "\\r";
        continue;
      }
      if (ch === "\t") {
        out += "\\t";
        continue;
      }
      if (code < 0x20) {
        continue;
      }
    }
    out += ch;
  }

  return out;
}

function parseGeminiJsonSafely<T>(cleaned: string): T {
  const candidates = [cleaned];
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    candidates.push(cleaned.slice(start, end + 1));
  }

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as T;
    } catch {
      // try sanitized version
    }
    try {
      return JSON.parse(sanitizeJsonStringLiterals(candidate)) as T;
    } catch {
      // try next candidate
    }
  }

  console.error("[블로그 AI JSON 파싱 실패]", cleaned.slice(0, 300));
  throw new Error("AI 응답 형식을 해석하지 못했어요. 다시 한 번 시도해 주세요.");
}

async function callBlogGeminiJson<T>(promptText: string, estimatedWon: number): Promise<T> {
  const { ensureLocalEnvLoaded } = await import("./server-env.server");
  await ensureLocalEnvLoaded();
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    throw new Error("서버에 AI 열쇠(GEMINI_API_KEY)가 아직 설정되지 않았어요.");
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          responseMimeType: "application/json",
          maxOutputTokens: 8192,
        },
      }),
    },
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("[블로그 AI 요청 실패]", res.status, errText.slice(0, 300));
    throw new Error("AI 요청이 실패했어요. 잠시 후 다시 시도해 주세요.");
  }
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const raw = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error("AI 응답이 비어 있어요.");

  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const { recordEstimatedAiSpend } = await import("./ai-key-monitor.server");
  await recordEstimatedAiSpend("studio", estimatedWon);

  return parseGeminiJsonSafely<T>(cleaned);
}

export const hubGetBlogAiSettings = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ appKey: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const { getBlogAiSettings } = await import("./blog-ai-prompts.server");
    return getBlogAiSettings(data.appKey);
  });

export const hubSaveBlogAiSettings = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        appKey: z.string().min(1),
        writerPrompt: z.string().max(4000).optional(),
        editorPrompt: z.string().max(4000).optional(),
        styleNotebook: z.string().max(3000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { saveBlogAiSettings } = await import("./blog-ai-prompts.server");
    return saveBlogAiSettings(data);
  });

export const hubGenerateBlogDraft = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z.object({ appKey: z.string().min(1), prompt: z.string().min(1), topic: z.string().optional() }).parse(d),
  )
  .handler(async ({ data }) => {
    const { getBlogAiSettings } = await import("./blog-ai-prompts.server");
    const settings = await getBlogAiSettings(data.appKey);
    const activePrompt = data.prompt.trim() || settings.writerPrompt;

    const userPrompt = `${activePrompt}\n\n[대표님 말투 수첩]\n${settings.styleNotebook}\n\n주제: ${data.topic?.trim() || "오늘 독자들이 가장 궁금해할 만한 실용적인 주제"}\n\n반드시 아래 JSON 형식으로만 답해 주세요:\n{"slug":"english-url-slug","title":"제목","description":"한줄요약(120자 이내)","body":"마크다운 본문"}`;

    const parsed = await callBlogGeminiJson<{
      slug?: string;
      title?: string;
      description?: string;
      body?: string;
    }>(userPrompt, 3);

    return {
      slug: (parsed.slug || `draft-${Date.now()}`).toLowerCase().replace(/[^a-z0-9-]/g, "-"),
      title: parsed.title || "AI 초안 제목",
      description: parsed.description || "",
      body: parsed.body || "",
    };
  });

export const hubReviewBlogDraft = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        appKey: z.string().min(1),
        title: z.string().min(1),
        description: z.string().optional(),
        body: z.string().min(1),
        editorPrompt: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { getBlogAiSettings } = await import("./blog-ai-prompts.server");
    const settings = await getBlogAiSettings(data.appKey);
    const activeEditorPrompt = data.editorPrompt?.trim() || settings.editorPrompt;

    const reviewPrompt = `${activeEditorPrompt}\n\n[대표님 말투 수첩]\n${settings.styleNotebook}\n\n[검수할 초안]\n제목: ${data.title}\n한 줄 요약: ${data.description || "(없음)"}\n본문:\n${data.body}\n\n반드시 아래 JSON 형식으로만 답해 주세요:\n{"score":88,"summary":"편집장 한줄 총평","aiCliches":["발견된 AI 티 문구 (없으면 빈 배열)"],"adsenseWarnings":["애드센스 주의 문구 (문제 없으면 빈 배열)"],"revisedTitle":"다듬어진 제목","revisedDescription":"다듬어진 한줄요약(120자 이내)","revisedBody":"다듬어진 마크다운 본문"}`;

    const parsed = await callBlogGeminiJson<{
      score?: number;
      summary?: string;
      aiCliches?: string[];
      adsenseWarnings?: string[];
      revisedTitle?: string;
      revisedDescription?: string;
      revisedBody?: string;
    }>(reviewPrompt, 2);

    return {
      score: Math.max(0, Math.min(100, Math.round(Number(parsed.score ?? 85)))),
      summary: parsed.summary || "전체적인 흐름을 다듬었습니다.",
      aiCliches: Array.isArray(parsed.aiCliches) ? parsed.aiCliches.slice(0, 6) : [],
      adsenseWarnings: Array.isArray(parsed.adsenseWarnings) ? parsed.adsenseWarnings.slice(0, 6) : [],
      revisedTitle: parsed.revisedTitle || data.title,
      revisedDescription: parsed.revisedDescription ?? data.description ?? "",
      revisedBody: parsed.revisedBody || data.body,
    };
  });

export const hubLearnStyleFromEdit = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        appKey: z.string().min(1),
        originalBody: z.string().min(1),
        editedBody: z.string().min(1),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { getBlogAiSettings, saveBlogAiSettings } = await import("./blog-ai-prompts.server");
    const settings = await getBlogAiSettings(data.appKey);

    const learnPrompt = `대표님이 AI 초안을 직접 수정하셨습니다. 기존 말투 수첩을 바탕으로, 대표님이 고친 어투·단어·문장 호흡 규칙만 뽑아 20줄 이내의 간결한 불릿(-) 목록으로 압축·갱신해 주세요.\n\n[기존 말투 수첩]\n${settings.styleNotebook}\n\n[AI 초안 일부]\n${data.originalBody.slice(0, 1500)}\n\n[대표님 수정본 일부]\n${data.editedBody.slice(0, 1500)}\n\n반드시 아래 JSON 형식으로만 답해 주세요:\n{"updatedNotebook":"- 규칙1\\n- 규칙2","learnedNote":"이번에 새로 배운 핵심 습관 1줄 요약"}`;

    const parsed = await callBlogGeminiJson<{
      updatedNotebook?: string;
      learnedNote?: string;
    }>(learnPrompt, 1);

    const updated = await saveBlogAiSettings({
      appKey: data.appKey,
      styleNotebook: parsed.updatedNotebook?.trim() || settings.styleNotebook,
    });

    return {
      styleNotebook: updated.styleNotebook,
      learnedNote: parsed.learnedNote || "대표님의 수정 말투를 수첩에 반영했어요.",
    };
  });

const localizedPostSchema = z.object({
  title: z.string(),
  description: z.string(),
  body: z.string(),
});

const LANG_LABELS: Record<"en" | "ja" | "zhTW", string> = {
  en: "영어(English)",
  ja: "일본어(日本語)",
  zhTW: "대만 중국어 번체(繁體中文, 반드시 번체자 사용)",
};

async function translateSingleLanguage(
  lang: "en" | "ja" | "zhTW",
  input: { title: string; description?: string | undefined; body: string },
) {
  const translatePrompt = `당신은 YJ 스튜디오의 글로벌 콘텐츠 현지화 팀입니다.
아래 한국어 블로그 글을 ${LANG_LABELS[lang]}로 자연스럽게 현지화 번역해 주세요.
- 단순 직역이 아니라, 해당 언어권 독자가 읽기 편하고 검색하기 좋은 자연스러운 어투와 마크다운 구조를 유지하세요.
- 모바일·웹 가독성을 위해 문장이 끝날 때마다 줄바꿈(줄 1칸 내리기)을 유지하고, 문단 구분(빈 줄)도 원문의 호흡 그대로 살려 주세요.

[원문]
제목: ${input.title}
한 줄 요약: ${input.description || ""}
본문:
${input.body}

반드시 아래 JSON 형식으로만 답해 주세요:
{"title": "...", "description": "...", "body": "..."}`;

  const parsed = await callBlogGeminiJson<{
    title?: string;
    description?: string;
    body?: string;
  }>(translatePrompt, 2);

  return {
    title: parsed.title || input.title,
    description: parsed.description || "",
    body: parsed.body || "",
  };
}

async function translateToThreeLanguages(input: {
  title: string;
  description?: string | undefined;
  body: string;
}) {
  const [en, ja, zhTW] = await Promise.all([
    translateSingleLanguage("en", input),
    translateSingleLanguage("ja", input),
    translateSingleLanguage("zhTW", input),
  ]);

  return { en, ja, zhTW };
}

export const hubTranslateBlogPost = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        appKey: z.string().min(1),
        postKey: z.string().optional(),
        title: z.string().min(1),
        description: z.string().optional(),
        body: z.string().min(1),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const translations = await translateToThreeLanguages({
      title: data.title,
      description: data.description,
      body: data.body,
    });
    if (data.postKey?.trim()) {
      const { saveMultilangBundle } = await import("./blog-multilang.server");
      await saveMultilangBundle(data.appKey, data.postKey, translations);
      if (["teacuptarot", "dreamsoban", "bambooforest"].includes(data.appKey)) {
        const { remoteSaveMultilangPosts } = await import("./studio-blocks/remote-bridge.server");
        await remoteSaveMultilangPosts(data.appKey, data.postKey, translations, true);
      }
    }
    return translations;
  });

export const hubGetMultilangBundle = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ appKey: z.string().min(1), postKey: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const { getMultilangBundle } = await import("./blog-multilang.server");
    return getMultilangBundle(data.appKey, data.postKey);
  });

export const hubSaveMultilangBundle = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        appKey: z.string().min(1),
        postKey: z.string().min(1),
        en: localizedPostSchema.optional(),
        ja: localizedPostSchema.optional(),
        zhTW: localizedPostSchema.optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { saveMultilangBundle } = await import("./blog-multilang.server");
    const saved = await saveMultilangBundle(data.appKey, data.postKey, {
      ...(data.en ? { en: data.en } : {}),
      ...(data.ja ? { ja: data.ja } : {}),
      ...(data.zhTW ? { zhTW: data.zhTW } : {}),
    });
    if (["teacuptarot", "dreamsoban", "bambooforest"].includes(data.appKey)) {
      const { remoteSaveMultilangPosts } = await import("./studio-blocks/remote-bridge.server");
      await remoteSaveMultilangPosts(data.appKey, data.postKey, saved, true);
    }
    return saved;
  });

export const hubOneClickPublishPost = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        appKey: z.string().min(1),
        topic: z.string().optional(),
        includeMultilang: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { getBlogAiSettings } = await import("./blog-ai-prompts.server");
    const { remoteSavePost } = await import("./studio-blocks/remote-bridge.server");
    const { saveMultilangBundle } = await import("./blog-multilang.server");

    const settings = await getBlogAiSettings(data.appKey);
    const topicLine =
      data.topic?.trim() || "오늘 독자들이 가장 공감하고 오래 머물며 읽을 만한 참신하고 실용적인 주제";

    const draftPrompt = `${settings.writerPrompt}\n\n[대표님 말투 수첩]\n${settings.styleNotebook}\n\n주제: ${topicLine}\n\n반드시 아래 JSON 형식으로만 답해 주세요:\n{"slug":"english-url-slug","title":"제목","description":"한줄요약(120자 이내)","body":"마크다운 본문"}`;
    const draft = await callBlogGeminiJson<{
      slug?: string;
      title?: string;
      description?: string;
      body?: string;
    }>(draftPrompt, 3);

    const slug = `${(draft.slug || "post").toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "post"}-${Date.now().toString(36).slice(-4)}`;
    const draftTitle = draft.title || "AI 추천 글";
    const draftDesc = draft.description || "";
    const draftBody = draft.body || "";

    const reviewPrompt = `${settings.editorPrompt}\n\n[대표님 말투 수첩]\n${settings.styleNotebook}\n\n[검수할 초안]\n제목: ${draftTitle}\n한 줄 요약: ${draftDesc}\n본문:\n${draftBody}\n\n반드시 아래 JSON 형식으로만 답해 주세요:\n{"score":90,"summary":"편집장 한줄 총평","revisedTitle":"다듬어진 제목","revisedDescription":"다듬어진 한줄요약(120자 이내)","revisedBody":"다듬어진 마크다운 본문"}`;
    const reviewed = await callBlogGeminiJson<{
      score?: number;
      summary?: string;
      revisedTitle?: string;
      revisedDescription?: string;
      revisedBody?: string;
    }>(reviewPrompt, 2);

    const finalTitle = reviewed.revisedTitle || draftTitle;
    const finalDesc = reviewed.revisedDescription ?? draftDesc;
    const finalBody = reviewed.revisedBody || draftBody;

    await remoteSavePost(data.appKey, {
      slug,
      title: finalTitle,
      description: finalDesc,
      body: finalBody,
      published: true,
    });

    let translations: Awaited<ReturnType<typeof translateToThreeLanguages>> | null = null;
    let translationWarning: string | undefined;
    if (data.includeMultilang) {
      try {
        translations = await translateToThreeLanguages({
          title: finalTitle,
          description: finalDesc,
          body: finalBody,
        });
        await saveMultilangBundle(data.appKey, slug, translations);
        if (["teacuptarot", "dreamsoban", "bambooforest"].includes(data.appKey)) {
          const { remoteSaveMultilangPosts } = await import("./studio-blocks/remote-bridge.server");
          await remoteSaveMultilangPosts(data.appKey, slug, translations, true);
        }
      } catch (err) {
        console.error("[원클릭 3개 국어 번역 오류]", err);
        translationWarning = "한국어 글 작성·검수·발행은 완료되었지만, 3개 국어 번역 중 일시적인 오류가 발생했어요. '4개 국어 동시 번역' 버튼을 눌러 다시 시도해 주세요.";
      }
    }

    return {
      slug,
      title: finalTitle,
      description: finalDesc,
      body: finalBody,
      reviewScore: Math.max(0, Math.min(100, Math.round(Number(reviewed.score ?? 88)))),
      reviewSummary: reviewed.summary || "작성 및 편집장 검수 완료",
      translations,
      translationWarning,
    };
  });

export const hubLookupTarotMember = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ email: z.string().trim().email() }).parse(d))
  .handler(async ({ data }) => {
    const { remoteLookupTarotMember } = await import("./studio-blocks/remote-bridge.server");
    return remoteLookupTarotMember(data.email);
  });

export const hubAdjustTarotLeaves = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z.object({
      userId: z.string().uuid(),
      delta: z.number().int().min(-100).max(100).refine((n) => n !== 0),
      reason: z.string().trim().min(1).max(200),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { remoteAdjustTarotLeaves } = await import("./studio-blocks/remote-bridge.server");
    return remoteAdjustTarotLeaves(data.userId, data.delta, data.reason);
  });

export const hubSendTestAlert = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z.object({
      appName: z.string().min(1),
      message: z.string().min(1).max(500),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { sendUrgentAlert } = await import("./alerts.server");
    return sendUrgentAlert(
      {
        appKey: "test",
        appName: data.appName,
        title: "관제센터 긴급 알림 테스트",
        message: data.message,
        severity: "warning",
      },
      { bypassCooldown: true },
    );
  });

export const hubListUldongneTargets = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { remoteListUldongneTargets } = await import("./studio-blocks/remote-bridge.server");
    return remoteListUldongneTargets();
  });

export const hubListUldongneBriefings = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { remoteListUldongneBriefings } = await import("./studio-blocks/remote-bridge.server");
    return remoteListUldongneBriefings();
  });

export const hubGetAiKeyMonitor = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { checkAllAiKeys } = await import("./ai-key-monitor.server");
    return checkAllAiKeys();
  });

export const hubTestAiKeyDeep = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z.object({ groupId: z.enum(["service", "patrol", "studio"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { runDeepAiKeyTest } = await import("./ai-key-monitor.server");
    return runDeepAiKeyTest(data.groupId);
  });

export const hubUpdateSharedAiWallet = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        monthlyBudgetKrw: z.number().min(0).max(100000000),
        alertThresholdPercent: z.number().min(5).max(80),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { updateSharedAiWallet } = await import("./ai-key-monitor.server");
    return updateSharedAiWallet({
      monthlyBudgetKrw: data.monthlyBudgetKrw,
      alertThresholdPercent: data.alertThresholdPercent,
    });
  });

export const hubUpdateAiKeySpent = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        groupId: z.enum(["service", "patrol", "studio"]),
        estimatedSpentKrw: z.number().min(0).max(100000000),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { updateAiKeySpent } = await import("./ai-key-monitor.server");
    return updateAiKeySpent(data.groupId, data.estimatedSpentKrw);
  });

export const hubGetRecentAlerts = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { listRecentAlerts } = await import("./alerts.server");
    return listRecentAlerts();
  });

export const hubResolveAlert = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { resolveRecordedAlert } = await import("./alerts.server");
    return resolveRecordedAlert(data.id);
  });

export const hubGetLiveTelemetry = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { readLiveTelemetry } = await import("./telemetry.server");
    return readLiveTelemetry();
  });

export const hubGetGooglePlaySyncStatus = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { getGooglePlaySyncStatus } = await import("./google-play-sync.server");
    return getGooglePlaySyncStatus();
  });

export const hubSyncGooglePlay = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { syncGooglePlayMetrics } = await import("./google-play-sync.server");
    return syncGooglePlayMetrics();
  });

export const hubGetExternalIntegrations = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { getExternalIntegrationsStatus } = await import("./external-integrations.server");
    return getExternalIntegrationsStatus();
  });

export const hubGetStudioExpenses = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { getStudioExpenses } = await import("./studio-expenses.server");
    return getStudioExpenses();
  });

export const hubUpdateStudioExpenseItem = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().min(1),
        amountKrw: z.number().min(0),
        billingCycle: z.enum(["monthly", "yearly"]).optional(),
        renewalDate: z.string().optional(),
        memo: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { updateStudioExpenseItem } = await import("./studio-expenses.server");
    return updateStudioExpenseItem(data);
  });

export const hubAddStudioExpenseItem = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        category: z.enum(["subscription", "ai", "domain", "scale_wait"]),
        name: z.string().min(1),
        amountKrw: z.number().min(0),
        billingCycle: z.enum(["monthly", "yearly"]),
        renewalDate: z.string().optional(),
        memo: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { addStudioExpenseItem } = await import("./studio-expenses.server");
    return addStudioExpenseItem(data);
  });

export const hubDeleteStudioExpenseItem = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { deleteStudioExpenseItem } = await import("./studio-expenses.server");
    return deleteStudioExpenseItem(data.id);
  });

export const hubRunUldongneManualPatrol = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        targetId: z.string().min(1).optional(),
        sigungu: z.string().min(1).optional(),
      })
      .optional()
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();

    try {
      const { startUldongneManualPatrol } = await import("./uldongne-patrol-runner.server");
      return await startUldongneManualPatrol(data);
    } catch {
      return {
        ok: false as const,
        error: "클라우드 서버에서는 윈도우 수동 순찰을 실행할 수 없습니다. 내 컴퓨터 미리보기에서 실행해 주세요.",
      };
    }
  });

export const hubGetUldongneManualPatrolStatus = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => {
    try {
      const { getUldongneManualPatrolStatus } = await import("./uldongne-patrol-runner.server");
      return {
        ok: true as const,
        state: getUldongneManualPatrolStatus(),
      };
    } catch {
      return {
        ok: false as const,
        state: { status: "idle" as const },
      };
    }
  });

export const hubAddUldongneTarget = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        region_sido: z.string().min(1),
        region_sigungu: z.string().min(1),
        target_url: z.string().min(1),
        org_name: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { remoteAddUldongneTarget } = await import("./studio-blocks/remote-bridge.server");
    return remoteAddUldongneTarget(data);
  });

export const hubUpdateUldongneTarget = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().min(1),
        org_name: z.string().optional(),
        target_url: z.string().min(1),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { remoteUpdateUldongneTarget } = await import("./studio-blocks/remote-bridge.server");
    return remoteUpdateUldongneTarget(data);
  });

export const hubTogglePauseUldongneTarget = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().min(1),
        status: z.enum(["active", "paused"]),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { remoteTogglePauseUldongneTarget } = await import("./studio-blocks/remote-bridge.server");
    return remoteTogglePauseUldongneTarget(data);
  });

export const hubDeleteUldongneTarget = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().min(1),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { remoteDeleteUldongneTarget } = await import("./studio-blocks/remote-bridge.server");
    return remoteDeleteUldongneTarget(data.id);
  });

export const hubListUldongneAppPosts = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { remoteListUldongneAppPosts } = await import("./studio-blocks/remote-bridge.server");
    return remoteListUldongneAppPosts();
  });

export const hubUpdateUldongneAppPostStatus = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().min(1),
        app_status: z.enum(["published", "hidden"]),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { ensureLocalEnvLoaded } = await import("./server-env.server");
    await ensureLocalEnvLoaded();
    const { remoteUpdateUldongneAppPostStatus } = await import("./studio-blocks/remote-bridge.server");
    return remoteUpdateUldongneAppPostStatus(data);
  });
