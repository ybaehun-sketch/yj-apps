import { useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Sparkles,
  Send,
  Trash2,
  RefreshCw,
  FileText,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Shield,
  SlidersHorizontal,
  BookOpenCheck,
  Wand2,
  RotateCcw,
  Languages,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { StudioAppBlock } from "@/lib/studio-blocks/registry";
import {
  hubDeleteRemotePost,
  hubGenerateBlogDraft,
  hubGetBlogAiSettings,
  hubGetBlogFreshness,
  hubGetMultilangBundle,
  hubLearnStyleFromEdit,
  hubListRemotePosts,
  hubListUldongneAppPosts,
  hubListUldongneBriefings,
  hubListUldongneTargets,
  hubOneClickPublishPost,
  hubReviewBlogDraft,
  hubSaveBlogAiSettings,
  hubSaveMultilangBundle,
  hubSaveRemotePost,
  hubTranslateBlogPost,
  hubUpdateUldongneAppPostStatus,
} from "@/lib/admin-hub.functions";
import { UldongnePatrolBriefingModal } from "./UldongnePatrolBriefingModal";
import { UldongnePatrolModal } from "./UldongnePatrolModal";

function formatElapsedBadge(lastPublishedAt: string | null | undefined, connected?: boolean) {
  if (!connected) return { text: "미연결", urgent: false };
  if (!lastPublishedAt) return { text: "발행 없음", urgent: true };
  const diffMs = Date.now() - new Date(lastPublishedAt).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return { text: "오늘", urgent: false };
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 1) return { text: "방금", urgent: false };
  if (hours < 24) return { text: `${hours}시간 전`, urgent: false };
  const days = Math.floor(hours / 24);
  return { text: `${days}일 전`, urgent: days >= 5 };
}

interface Props {
  blogApps: Array<StudioAppBlock & { remoteConnected: boolean }>;
  geminiConfigured: boolean;
}

const emptyForm = {
  id: undefined as string | undefined,
  slug: "",
  title: "",
  description: "",
  body: "",
  published: true,
};

export function UnifiedBlogStudio({ blogApps, geminiConfigured }: Props) {
  const [selectedKey, setSelectedKey] = useState(blogApps[0]?.key ?? "uldongne");
  const [patrolModalOpen, setPatrolModalOpen] = useState(false);
  const [briefingModalOpen, setBriefingModalOpen] = useState(false);
  const [appPanelMode, setAppPanelMode] = useState<"published" | "pending" | null>(null);
  const [busyAppPostId, setBusyAppPostId] = useState<string | null>(null);
  const activeApp = blogApps.find((a) => a.key === selectedKey) ?? blogApps[0];

  const listFn = useServerFn(hubListRemotePosts);
  const listTargetsFn = useServerFn(hubListUldongneTargets);
  const listBriefingsFn = useServerFn(hubListUldongneBriefings);
  const listUldongneAppPostsFn = useServerFn(hubListUldongneAppPosts);
  const updateUldongneAppPostStatusFn = useServerFn(hubUpdateUldongneAppPostStatus);
  const freshnessFn = useServerFn(hubGetBlogFreshness);
  const saveFn = useServerFn(hubSaveRemotePost);
  const deleteFn = useServerFn(hubDeleteRemotePost);
  const draftFn = useServerFn(hubGenerateBlogDraft);
  const getAiSettingsFn = useServerFn(hubGetBlogAiSettings);
  const saveAiSettingsFn = useServerFn(hubSaveBlogAiSettings);
  const reviewDraftFn = useServerFn(hubReviewBlogDraft);
  const learnStyleFn = useServerFn(hubLearnStyleFromEdit);
  const translateFn = useServerFn(hubTranslateBlogPost);
  const getMultilangFn = useServerFn(hubGetMultilangBundle);
  const saveMultilangFn = useServerFn(hubSaveMultilangBundle);
  const oneClickFn = useServerFn(hubOneClickPublishPost);
  const qc = useQueryClient();

  const appKeys = blogApps.map((a) => a.key);
  const { data: freshness } = useQuery({
    queryKey: ["hub-blog-freshness", appKeys.join(",")],
    queryFn: () => freshnessFn({ data: { appKeys } }),
    enabled: appKeys.length > 0,
  });

  const { data: aiSettings } = useQuery({
    queryKey: ["hub-blog-ai-settings", selectedKey],
    queryFn: () => getAiSettingsFn({ data: { appKey: selectedKey } }),
    enabled: Boolean(selectedKey),
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["hub-remote-posts", selectedKey],
    queryFn: () => listFn({ data: { appKey: selectedKey } }),
    enabled: Boolean(selectedKey),
  });

  const {
    data: uldongneTargets = [],
    isLoading: targetsLoading,
    error: targetsError,
  } = useQuery({
    queryKey: ["hub-uldongne-targets"],
    queryFn: () => listTargetsFn(),
    enabled: selectedKey === "uldongne" && patrolModalOpen,
  });

  const {
    data: uldongneBriefings = [],
    isLoading: briefingsLoading,
    error: briefingsError,
  } = useQuery({
    queryKey: ["hub-uldongne-briefings"],
    queryFn: () => listBriefingsFn(),
    enabled: selectedKey === "uldongne" && briefingModalOpen,
  });

  const {
    data: uldongneAppPosts,
    isLoading: appPostsLoading,
  } = useQuery({
    queryKey: ["hub-uldongne-app-posts"],
    queryFn: () => listUldongneAppPostsFn(),
    enabled: selectedKey === "uldongne",
  });

  async function handleUldongneAppPostAction(id: string, nextStatus: "published" | "hidden") {
    setBusyAppPostId(id);
    try {
      await updateUldongneAppPostStatusFn({ data: { id, app_status: nextStatus } });
      toast.success(
        nextStatus === "published"
          ? "울동네 앱에 소식을 발행했습니다."
          : "울동네 앱 목록에서 숨김 처리했습니다.",
      );
      await qc.invalidateQueries({ queryKey: ["hub-uldongne-app-posts"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "상태 변경에 실패했습니다.");
    } finally {
      setBusyAppPostId(null);
    }
  }

  const [form, setForm] = useState(emptyForm);
  const [topic, setTopic] = useState("");
  const [writerPrompt, setWriterPrompt] = useState(activeApp?.defaultAiPrompt ?? "");
  const [editorPrompt, setEditorPrompt] = useState("");
  const [styleNotebook, setStyleNotebook] = useState("");
  const [promptPanelOpen, setPromptPanelOpen] = useState(false);
  const [promptTab, setPromptTab] = useState<"writer" | "editor" | "notebook">("writer");
  const [savingPrompts, setSavingPrompts] = useState(false);

  const [busy, setBusy] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [learningStyle, setLearningStyle] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [oneClicking, setOneClicking] = useState(false);
  const [activeLang, setActiveLang] = useState<"ko" | "en" | "ja" | "zhTW">("ko");
  const [translations, setTranslations] = useState<{
    en?: { title: string; description: string; body: string };
    ja?: { title: string; description: string; body: string };
    zhTW?: { title: string; description: string; body: string };
  }>({});
  const [lastAiBody, setLastAiBody] = useState<string | null>(null);
  const [reviewResult, setReviewResult] = useState<{
    score: number;
    summary: string;
    aiCliches: string[];
    adsenseWarnings: string[];
    revisedTitle: string;
    revisedDescription: string;
    revisedBody: string;
  } | null>(null);

  useEffect(() => {
    setForm(emptyForm);
    setTopic("");
    setReviewResult(null);
    setLastAiBody(null);
    setActiveLang("ko");
    setTranslations({});
  }, [selectedKey]);

  useEffect(() => {
    if (aiSettings) {
      setWriterPrompt(aiSettings.writerPrompt);
      setEditorPrompt(aiSettings.editorPrompt);
      setStyleNotebook(aiSettings.styleNotebook);
    }
  }, [aiSettings]);

  const isUldongne = selectedKey === "uldongne";

  const handleSaveAiSettings = async () => {
    setSavingPrompts(true);
    try {
      const updated = await saveAiSettingsFn({
        data: {
          appKey: selectedKey,
          writerPrompt,
          editorPrompt,
          styleNotebook,
        },
      });
      qc.setQueryData(["hub-blog-ai-settings", selectedKey], updated);
      toast.success("작가·편집장 AI 지침과 말투 수첩을 저장했어요.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "지침을 저장하지 못했어요.");
    } finally {
      setSavingPrompts(false);
    }
  };

  const handleResetPrompt = (target: "writer" | "editor") => {
    if (!aiSettings) return;
    if (target === "writer") {
      setWriterPrompt(aiSettings.defaultWriterPrompt);
      toast.info("글작성 지침을 기본값으로 되돌렸어요. 저장을 누르면 확정됩니다.");
    } else {
      setEditorPrompt(aiSettings.defaultEditorPrompt);
      toast.info("첨삭 지침을 기본값으로 되돌렸어요. 저장을 누르면 확정됩니다.");
    }
  };

  const handleGenerate = async () => {
    if (!writerPrompt.trim()) {
      toast.error("글작성 지침을 먼저 입력해 주세요.");
      return;
    }
    setDrafting(true);
    setReviewResult(null);
    try {
      const res = await draftFn({ data: { appKey: selectedKey, prompt: writerPrompt, topic } });
      setForm({
        id: undefined,
        slug: res.slug,
        title: res.title,
        description: res.description,
        body: res.body,
        published: true,
      });
      setLastAiBody(res.body);
      toast.success("AI 초안을 작성했어요. '편집장 AI 검수'로 한 번 더 다듬어 보세요.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "초안을 만들지 못했어요.");
    } finally {
      setDrafting(false);
    }
  };

  const handleReviewDraft = async () => {
    if (!form.title.trim() || !form.body.trim()) {
      toast.error("검수할 제목과 본문을 먼저 작성하거나 목록에서 선택해 주세요.");
      return;
    }
    setReviewing(true);
    try {
      const res = await reviewDraftFn({
        data: {
          appKey: selectedKey,
          title: form.title,
          description: form.description,
          body: form.body,
          editorPrompt,
        },
      });
      setReviewResult(res);
      toast.success(`편집장 AI 검수 완료 (${res.score}점). 추천본을 확인해 보세요.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "검수에 실패했어요.");
    } finally {
      setReviewing(false);
    }
  };

  const handleApplyReview = () => {
    if (!reviewResult) return;
    setForm((p) => ({
      ...p,
      title: reviewResult.revisedTitle,
      description: reviewResult.revisedDescription,
      body: reviewResult.revisedBody,
    }));
    setLastAiBody(reviewResult.revisedBody);
    toast.success("편집장 추천본을 본문에 적용했어요.");
  };

  const handleLearnStyle = async () => {
    if (!lastAiBody || !form.body.trim() || form.body === lastAiBody) return;
    setLearningStyle(true);
    try {
      const res = await learnStyleFn({
        data: {
          appKey: selectedKey,
          originalBody: lastAiBody,
          editedBody: form.body,
        },
      });
      setStyleNotebook(res.styleNotebook);
      setLastAiBody(form.body);
      qc.invalidateQueries({ queryKey: ["hub-blog-ai-settings", selectedKey] });
      toast.success(res.learnedNote);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "말투 학습에 실패했어요.");
    } finally {
      setLearningStyle(false);
    }
  };

  const handleTranslate = async () => {
    if (!form.title.trim() || !form.body.trim()) {
      toast.error("번역할 한국어 제목과 본문을 먼저 입력해 주세요.");
      return;
    }
    setTranslating(true);
    try {
      const postKey = form.slug.trim() || form.id || "";
      const res = await translateFn({
        data: {
          appKey: selectedKey,
          postKey: postKey || undefined,
          title: form.title,
          description: form.description,
          body: form.body,
        },
      });
      setTranslations(res);
      toast.success("영어 · 일본어 · 대만 중국어 번역을 완료했어요. 위 언어 스위치로 바로 확인해 보세요!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "4개 국어 번역에 실패했어요.");
    } finally {
      setTranslating(false);
    }
  };

  const handleOneClickPublish = async () => {
    setOneClicking(true);
    setReviewResult(null);
    try {
      const res = await oneClickFn({
        data: {
          appKey: selectedKey,
          topic: topic.trim() || undefined,
          includeMultilang: !isUldongne,
        },
      });
      setForm({
        id: undefined,
        slug: res.slug,
        title: res.title,
        description: res.description,
        body: res.body,
        published: true,
      });
      setTranslations(res.translations ?? {});
      setActiveLang("ko");
      setLastAiBody(res.body);
      setReviewResult({
        score: res.reviewScore,
        summary: res.reviewSummary,
        aiCliches: [],
        adsenseWarnings: [],
        revisedTitle: res.title,
        revisedDescription: res.description,
        revisedBody: res.body,
      });
      qc.invalidateQueries({ queryKey: ["hub-remote-posts", selectedKey] });
      qc.invalidateQueries({ queryKey: ["hub-blog-freshness"] });
      if (res.translationWarning) {
        toast.warning(res.translationWarning);
      } else {
        toast.success(
          isUldongne
            ? `${activeApp?.name} 글을 원클릭 작성·검수·발행했어요!`
            : `${activeApp?.name} 글을 원클릭 작성·검수·4개 국어 번역 및 발행했어요!`,
        );
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "원클릭 발행에 실패했어요.");
    } finally {
      setOneClicking(false);
    }
  };

  const handleSelectPost = async (item: {
    id: string;
    slug?: string;
    title: string;
    description?: string;
    body: string;
    published: boolean;
  }) => {
    setForm({
      id: item.id,
      slug: item.slug ?? "",
      title: item.title,
      description: item.description ?? "",
      body: item.body,
      published: item.published,
    });
    setActiveLang("ko");
    setReviewResult(null);
    setLastAiBody(null);
    setTranslations({});

    const postKey = (item.slug || item.id || "").trim();
    if (postKey && !isUldongne) {
      try {
        const bundle = await getMultilangFn({ data: { appKey: selectedKey, postKey } });
        if (bundle) {
          setTranslations({
            ...(bundle.en ? { en: bundle.en } : {}),
            ...(bundle.ja ? { ja: bundle.ja } : {}),
            ...(bundle.zhTW ? { zhTW: bundle.zhTW } : {}),
          });
        }
      } catch {
        // ignore bundle fetch error
      }
    }
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.body.trim()) {
      toast.error("제목과 본문을 모두 입력해 주세요.");
      return;
    }
    setBusy(true);
    try {
      const slugVal = form.slug.trim() || undefined;
      await saveFn({
        data: {
          appKey: selectedKey,
          id: form.id,
          slug: slugVal,
          title: form.title,
          description: form.description || undefined,
          body: form.body,
          published: form.published,
        },
      });
      const postKey = slugVal || form.id || "";
      if (postKey && (translations.en || translations.ja || translations.zhTW)) {
        await saveMultilangFn({
          data: {
            appKey: selectedKey,
            postKey,
            ...(translations.en ? { en: translations.en } : {}),
            ...(translations.ja ? { ja: translations.ja } : {}),
            ...(translations.zhTW ? { zhTW: translations.zhTW } : {}),
          },
        });
      }
      toast.success(form.published ? `${activeApp?.name}에 발행했어요.` : "임시 저장했어요.");
      setForm(emptyForm);
      setTranslations({});
      setActiveLang("ko");
      qc.invalidateQueries({ queryKey: ["hub-remote-posts", selectedKey] });
      qc.invalidateQueries({ queryKey: ["hub-blog-freshness"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "저장에 실패했어요.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("정말 이 글을 삭제(또는 숨김) 처리할까요?")) return;
    setBusy(true);
    try {
      await deleteFn({ data: { appKey: selectedKey, id } });
      toast.success("처리했어요.");
      if (form.id === id) setForm(emptyForm);
      qc.invalidateQueries({ queryKey: ["hub-remote-posts", selectedKey] });
      qc.invalidateQueries({ queryKey: ["hub-blog-freshness"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "삭제에 실패했어요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 앱 선택 바 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap gap-2">
          {blogApps.map((app) => {
            const active = app.key === selectedKey;
            const fInfo = freshness?.[app.key];
            const elapsed = formatElapsedBadge(fInfo?.lastPublishedAt, fInfo?.connected ?? app.remoteConnected);
            return (
              <button
                key={app.key}
                type="button"
                onClick={() => setSelectedKey(app.key)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:bg-muted"
                }`}
              >
                <span>{app.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    active
                      ? "bg-white/20 text-white"
                      : elapsed.urgent
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {elapsed.text}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          {activeApp?.publicUrl && (
            <Button variant="outline" size="sm" asChild>
              <a href={activeApp.publicUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                사이트 바로가기
              </a>
            </Button>
          )}
          {activeApp?.adminUrl && (
            <Button variant="outline" size="sm" asChild>
              <a href={activeApp.adminUrl} target="_blank" rel="noreferrer">
                <Shield className="mr-1.5 h-3.5 w-3.5" />
                전용 관리자 페이지
              </a>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            새로고침
          </Button>
        </div>
      </div>

      {/* 연결 상태 안내 배너 */}
      {!data?.connected && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium">{activeApp?.name} 창고 연결 열쇠가 아직 등록되지 않았어요.</p>
            <p className="mt-1 text-xs text-amber-800">
              서버 설정에 <code className="rounded bg-amber-100 px-1 py-0.5">REMOTE_{activeApp?.remoteEnvPrefix}_URL</code>과{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5">REMOTE_{activeApp?.remoteEnvPrefix}_SERVICE_KEY</code>를 넣으면
              기존 {activeApp?.name} 글 목록을 바로 불러와 여기서 발행할 수 있습니다.
            </p>
          </div>
        </div>
      )}

      {/* 울동네 순찰 요약 */}
      {isUldongne && data?.patrolSummary && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm">
            <span>
              전체 복지 수집처: <strong className="text-foreground">{data.patrolSummary.total}곳</strong>
            </span>
            <span>
              오류 수집처:{" "}
              <strong className={data.patrolSummary.errorCount > 0 ? "text-destructive" : "text-emerald-600"}>
                {data.patrolSummary.errorCount}곳
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setPatrolModalOpen(true)}
              className="rounded-lg border border-[#d2e3fc] bg-[#f8fbff] px-3.5 py-1.5 text-xs font-semibold text-[#1a73e8] transition hover:bg-[#e8f0fe]"
            >
              순찰지역 테이블 보기 ({data.patrolSummary.total}곳)
            </button>
            <button
              type="button"
              onClick={() => setBriefingModalOpen(true)}
              className="rounded-lg border border-[#dadce0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3c4043] transition hover:bg-[#f1f3f4]"
            >
              순찰 현황 브리핑
            </button>
            <button
              type="button"
              onClick={() => setAppPanelMode((prev) => (prev === "published" ? null : "published"))}
              className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
                appPanelMode === "published"
                  ? "border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8]"
                  : "border-[#dadce0] bg-white text-[#3c4043] hover:bg-[#f1f3f4]"
              }`}
            >
              앱 전용 발행 목록 ({uldongneAppPosts?.publishedItems.length ?? 0}건){" "}
              {appPanelMode === "published" ? "▴" : "▾"}
            </button>
            <button
              type="button"
              onClick={() => setAppPanelMode((prev) => (prev === "pending" ? null : "pending"))}
              className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
                appPanelMode === "pending"
                  ? "border-[#b06000] bg-[#fef7e0] text-[#b06000]"
                  : (uldongneAppPosts?.pendingItems.length ?? 0) > 0
                    ? "border-[#feefc3] bg-[#fef7e0]/60 text-[#b06000] hover:bg-[#fef7e0]"
                    : "border-[#dadce0] bg-white text-[#3c4043] hover:bg-[#f1f3f4]"
              }`}
            >
              발행 검수 대기 목록 ({uldongneAppPosts?.pendingItems.length ?? 0}건){" "}
              {appPanelMode === "pending" ? "▴" : "▾"}
            </button>
          </div>

          {appPanelMode && (
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-foreground">
                  {appPanelMode === "published"
                    ? `앱 전용 발행 목록 (${uldongneAppPosts?.publishedItems.length ?? 0}건)`
                    : `발행 검수 대기 목록 (${uldongneAppPosts?.pendingItems.length ?? 0}건)`}
                </h4>
                <button
                  type="button"
                  onClick={() => setAppPanelMode(null)}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  접기 ▴
                </button>
              </div>

              {appPostsLoading ? (
                <p className="py-6 text-center text-xs text-muted-foreground">목록을 불러오는 중입니다...</p>
              ) : (() => {
                const list =
                  appPanelMode === "published"
                    ? (uldongneAppPosts?.publishedItems ?? [])
                    : (uldongneAppPosts?.pendingItems ?? []);

                if (list.length === 0) {
                  return (
                    <div className="rounded-lg border border-dashed border-border bg-muted/20 py-6 text-center text-xs text-muted-foreground">
                      {appPanelMode === "published"
                        ? "현재 앱에 발행된 소식이 없습니다."
                        : "현재 검수 대기 중인 앱 소식이 없습니다."}
                    </div>
                  );
                }

                return (
                  <div className="max-h-[380px] divide-y divide-border overflow-y-auto rounded-lg border border-border bg-background">
                    {list.map((post) => {
                      const dateSrc =
                        appPanelMode === "published"
                          ? post.app_published_at || post.created_at
                          : post.created_at;
                      const dateObj = new Date(dateSrc);
                      const shortDate = Number.isNaN(dateObj.getTime())
                        ? ""
                        : `${String(dateObj.getMonth() + 1).padStart(2, "0")}.${String(dateObj.getDate()).padStart(2, "0")}`;

                      return (
                        <div key={post.id} className="flex flex-wrap items-start justify-between gap-3 p-3.5 text-xs">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                              <span
                                className={`rounded px-1.5 py-0.5 font-semibold ${
                                  appPanelMode === "published"
                                    ? "bg-[#e8f0fe] text-[#1a73e8]"
                                    : "bg-[#fef7e0] text-[#b06000]"
                                }`}
                              >
                                {post.region_sigungu || post.region_sido}
                              </span>
                              <span>{post.category}</span>
                              <span>확신도 {post.ai_confidence}점</span>
                              <span>· {post.org_name}</span>
                              {shortDate && (
                                <span className="rounded bg-muted px-1.5 py-0.5 font-medium text-foreground">
                                  {shortDate} {appPanelMode === "published" ? "발행" : "수집"}
                                </span>
                              )}
                            </div>
                            <div className="font-semibold text-foreground">{post.app_title}</div>
                            {post.app_summary_3lines && (
                              <p className="line-clamp-2 whitespace-pre-line text-[11px] text-muted-foreground">
                                {post.app_summary_3lines}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {post.source_url && (
                              <a
                                href={post.source_url}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded border border-border bg-white px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted"
                              >
                                원문 ↗
                              </a>
                            )}
                            {appPanelMode === "pending" ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busyAppPostId === post.id}
                                  onClick={() => void handleUldongneAppPostAction(post.id, "published")}
                                  className="rounded bg-[#1a73e8] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1557b0] disabled:opacity-50"
                                >
                                  앱에 발행
                                </button>
                                <button
                                  type="button"
                                  disabled={busyAppPostId === post.id}
                                  onClick={() => void handleUldongneAppPostAction(post.id, "hidden")}
                                  className="rounded border border-border bg-white px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted disabled:opacity-50"
                                >
                                  제외
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={busyAppPostId === post.id}
                                onClick={() => void handleUldongneAppPostAction(post.id, "hidden")}
                                className="rounded border border-border bg-white px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted disabled:opacity-50"
                              >
                                앱에서 숨기기
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* 왼쪽: 글 작성/수정 및 AI 초안 */}
        <div className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">
              {form.id ? "글 수정 및 발행" : isUldongne ? "울동네 초안 검수" : `${activeApp?.name} 새 글 작성`}
            </h3>
            {form.id && (
              <Button variant="ghost" size="sm" onClick={() => setForm(emptyForm)}>
                새 글로 초기화
              </Button>
            )}
          </div>

          <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                <Sparkles className="h-3.5 w-3.5" /> 작가 · 편집장 AI 작업실
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  onClick={() => setPromptPanelOpen((v) => !v)}
                >
                  <SlidersHorizontal className="mr-1 h-3 w-3" />
                  {promptPanelOpen ? "AI 지침 닫기" : "작가 · 첨삭 지침 / 말투 수첩"}
                </Button>
                <span className="text-xs text-muted-foreground">
                  {geminiConfigured ? "AI 연결 준비됨" : "AI 열쇠(GEMINI_API_KEY) 필요"}
                </span>
              </div>
            </div>

            {!isUldongne && (
              <div className="flex flex-wrap gap-2">
                <Input
                  className="min-w-[200px] flex-1"
                  placeholder="글 주제를 입력하세요 (비워두면 AI가 알아서 추천 주제로 작성해요)"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleGenerate}
                  disabled={drafting || oneClicking || !geminiConfigured}
                >
                  {drafting ? "작성 중..." : "초안 생성"}
                </Button>
                <Button
                  type="button"
                  onClick={handleOneClickPublish}
                  disabled={oneClicking || drafting || !geminiConfigured || !data?.connected}
                >
                  <Zap className="mr-1.5 h-3.5 w-3.5" />
                  {oneClicking ? "원클릭 진행 중..." : "원클릭 작성·검수·4개국어 발행"}
                </Button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
              <span className="text-xs text-muted-foreground">
                편집장 검수(약 2원) · 영·일·번체 3개국어 동시 번역(약 5원)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleReviewDraft}
                  disabled={reviewing || !geminiConfigured || !form.body.trim()}
                >
                  <BookOpenCheck className="mr-1.5 h-3.5 w-3.5 text-primary" />
                  {reviewing ? "검수·첨삭 중..." : "편집장 AI 검수·첨삭"}
                </Button>
                {!isUldongne && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleTranslate}
                    disabled={translating || !geminiConfigured || !form.body.trim()}
                  >
                    <Languages className="mr-1.5 h-3.5 w-3.5 text-primary" />
                    {translating ? "번역 중..." : "4개 국어 동시 번역"}
                  </Button>
                )}
              </div>
            </div>

            {promptPanelOpen && (
              <div className="space-y-3 rounded-lg border border-border bg-background p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPromptTab("writer")}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        promptTab === "writer"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      글작성(작가) AI 지침
                    </button>
                    <button
                      type="button"
                      onClick={() => setPromptTab("editor")}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        promptTab === "editor"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      첨삭(편집장) AI 지침
                    </button>
                    <button
                      type="button"
                      onClick={() => setPromptTab("notebook")}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        promptTab === "notebook"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      대표님 말투 수첩 (공통)
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {promptTab !== "notebook" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => handleResetPrompt(promptTab)}
                      >
                        <RotateCcw className="mr-1 h-3 w-3" />
                        기본값 복원
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      className="h-7 px-3 text-xs"
                      onClick={handleSaveAiSettings}
                      disabled={savingPrompts}
                    >
                      {savingPrompts ? "저장 중..." : "지침 저장"}
                    </Button>
                  </div>
                </div>

                {promptTab === "writer" && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-muted-foreground">
                      {activeApp?.name} 초안을 쓸 때 작가 AI에게 전달되는 지침입니다. 수정 후 저장하면 다음 초안부터 바로 반영됩니다.
                    </p>
                    <Textarea
                      className="min-h-[130px] text-xs leading-relaxed"
                      value={writerPrompt}
                      onChange={(e) => setWriterPrompt(e.target.value)}
                    />
                  </div>
                )}

                {promptTab === "editor" && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-muted-foreground">
                      초안을 검수·첨삭할 때 편집장 AI에게 전달되는 지침입니다. ({activeApp?.name} 전용으로 저장됩니다)
                    </p>
                    <Textarea
                      className="min-h-[140px] text-xs leading-relaxed"
                      value={editorPrompt}
                      onChange={(e) => setEditorPrompt(e.target.value)}
                    />
                  </div>
                )}

                {promptTab === "notebook" && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-muted-foreground">
                      모든 앱의 작가·편집장 AI가 공통으로 참고하는 대표님만의 글쓰기 습관 수첩(20~30줄 권장)입니다.
                    </p>
                    <Textarea
                      className="min-h-[140px] text-xs leading-relaxed"
                      value={styleNotebook}
                      onChange={(e) => setStyleNotebook(e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {reviewResult && (
            <div className="space-y-2.5 rounded-lg border border-blue-200 bg-blue-50/50 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-blue-600 px-2.5 py-0.5 font-semibold text-white">
                    사람 맛 · 안전 점수 {reviewResult.score}점
                  </span>
                  <span className="font-medium text-slate-800">{reviewResult.summary}</span>
                </div>
                <Button type="button" size="sm" className="h-7 px-3 text-xs" onClick={handleApplyReview}>
                  <Wand2 className="mr-1 h-3 w-3" />
                  추천본 본문에 적용
                </Button>
              </div>
              {reviewResult.aiCliches.length > 0 && (
                <p className="text-slate-600">
                  <strong className="text-slate-800">다듬은 AI 티 표현:</strong> {reviewResult.aiCliches.join(" · ")}
                </p>
              )}
              {reviewResult.adsenseWarnings.length > 0 && (
                <p className="text-amber-800">
                  <strong>애드센스 주의 점검:</strong> {reviewResult.adsenseWarnings.join(" · ")}
                </p>
              )}
            </div>
          )}

          <div className="space-y-3">
            {!isUldongne && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/20 p-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { key: "ko", label: "🇰🇷 한국어", ready: Boolean(form.body.trim()) },
                      { key: "en", label: "🇺🇸 English", ready: Boolean(translations.en?.body) },
                      { key: "ja", label: "🇯🇵 日本語", ready: Boolean(translations.ja?.body) },
                      { key: "zhTW", label: "🇹🇼 繁體中文", ready: Boolean(translations.zhTW?.body) },
                    ] as const
                  ).map((langOpt) => (
                    <button
                      key={langOpt.key}
                      type="button"
                      onClick={() => setActiveLang(langOpt.key)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        activeLang === langOpt.key
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span>{langOpt.label}</span>
                      {langOpt.ready && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            activeLang === langOpt.key ? "bg-white" : "bg-emerald-500"
                          }`}
                        />
                      )}
                    </button>
                  ))}
                </div>
                <span className="px-1 text-[11px] text-muted-foreground">
                  {activeLang === "ko"
                    ? "한국어 원문 편집 중"
                    : translations[activeLang]?.body
                      ? "현지화 번역본 확인·수정 중"
                      : "아직 번역 전입니다 (위 '4개 국어 동시 번역' 클릭)"}
                </span>
              </div>
            )}

            {!isUldongne && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">주소 이름 (영어·하이픈)</label>
                  <Input
                    placeholder="example-post-slug"
                    value={form.slug}
                    onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    한 줄 요약 {activeLang !== "ko" ? `(${activeLang})` : ""}
                  </label>
                  <Input
                    placeholder="검색 화면에 보일 짧은 설명"
                    value={activeLang === "ko" ? form.description : (translations[activeLang]?.description ?? "")}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (activeLang === "ko") {
                        setForm((p) => ({ ...p, description: val }));
                      } else {
                        setTranslations((p) => ({
                          ...p,
                          [activeLang]: {
                            title: p[activeLang]?.title ?? "",
                            description: val,
                            body: p[activeLang]?.body ?? "",
                          },
                        }));
                      }
                    }}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                제목 {activeLang !== "ko" ? `(${activeLang})` : ""}
              </label>
              <Input
                placeholder="글 제목을 입력하세요"
                value={activeLang === "ko" ? form.title : (translations[activeLang]?.title ?? "")}
                onChange={(e) => {
                  const val = e.target.value;
                  if (activeLang === "ko") {
                    setForm((p) => ({ ...p, title: val }));
                  } else {
                    setTranslations((p) => ({
                      ...p,
                      [activeLang]: {
                        title: val,
                        description: p[activeLang]?.description ?? "",
                        body: p[activeLang]?.body ?? "",
                      },
                    }));
                  }
                }}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                본문 내용 {activeLang !== "ko" ? `(${activeLang})` : ""}
              </label>
              <Textarea
                className="min-h-[280px] font-sans text-sm leading-relaxed"
                placeholder="본문을 작성하거나 오른쪽 목록에서 기존 글을 선택하세요"
                value={activeLang === "ko" ? form.body : (translations[activeLang]?.body ?? "")}
                onChange={(e) => {
                  const val = e.target.value;
                  if (activeLang === "ko") {
                    setForm((p) => ({ ...p, body: val }));
                  } else {
                    setTranslations((p) => ({
                      ...p,
                      [activeLang]: {
                        title: p[activeLang]?.title ?? "",
                        description: p[activeLang]?.description ?? "",
                        body: val,
                      },
                    }));
                  }
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                  className="h-4 w-4 accent-primary"
                />
                <span>저장 즉시 사이트에 공개 발행</span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {lastAiBody && form.body.trim() && form.body !== lastAiBody && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleLearnStyle}
                    disabled={learningStyle || !geminiConfigured}
                  >
                    {learningStyle ? "학습 중..." : "내 수정 말투 학습"}
                  </Button>
                )}
                <Button onClick={handleSave} disabled={busy || !data?.connected}>
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  {busy ? "저장 중..." : form.published ? "저장 및 발행" : "임시 저장"}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* 오른쪽: 기존 글/초안 목록 */}
        <div className="space-y-3 rounded-xl border border-border bg-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">
              {isUldongne ? "블로그 초안 · 발행 목록" : "등록된 글 목록"}
            </h3>
            <span className="text-xs text-muted-foreground">{data?.items.length ?? 0}건</span>
          </div>

          <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {isLoading && <p className="py-8 text-center text-sm text-muted-foreground">불러오는 중...</p>}
            {!isLoading && (data?.items.length ?? 0) === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {data?.connected ? "등록된 글이 없습니다." : "연결 열쇠를 등록하면 글 목록이 나타납니다."}
              </p>
            )}
            {data?.items.map((item) => {
              const shortDate = (() => {
                if (!item.updatedAt) return "";
                const d = new Date(item.updatedAt);
                if (Number.isNaN(d.getTime())) return "";
                const nowYear = new Date().getFullYear();
                const yy = String(d.getFullYear()).slice(-2);
                const mm = String(d.getMonth() + 1).padStart(2, "0");
                const dd = String(d.getDate()).padStart(2, "0");
                const dateStr = d.getFullYear() === nowYear ? `${mm}.${dd}` : `${yy}.${mm}.${dd}`;
                return `${dateStr} ${item.published ? "발행" : "초안"}`;
              })();

              return (
                <div
                  key={item.id}
                  className={`rounded-lg border p-3 transition-colors ${
                    form.id === item.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => handleSelectPost(item)}
                    >
                      <div className="flex items-center gap-1.5">
                        {item.published ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                        )}
                        <span className="line-clamp-1 text-sm font-medium">{item.title}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="line-clamp-1 flex-1">{item.description || "\u00A0"}</span>
                        {shortDate && (
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium ${
                              item.published
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {shortDate}
                          </span>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      title="삭제"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <UldongnePatrolModal
        open={patrolModalOpen}
        targets={uldongneTargets}
        loading={targetsLoading}
        errorMessage={targetsError instanceof Error ? targetsError.message : undefined}
        onClose={() => setPatrolModalOpen(false)}
      />

      <UldongnePatrolBriefingModal
        open={briefingModalOpen}
        briefings={uldongneBriefings}
        loading={briefingsLoading}
        errorMessage={briefingsError instanceof Error ? briefingsError.message : undefined}
        onClose={() => setBriefingModalOpen(false)}
      />
    </div>
  );
}
