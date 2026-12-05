import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { STUDIO_APP_BLOCKS, type BlogAdapterKind, type StudioAppBlock } from "./registry";

export interface UnifiedPostItem {
  id: string;
  slug?: string;
  title: string;
  description?: string;
  body: string;
  published: boolean;
  updatedAt?: string;
  extraMeta?: string;
}

function getBlock(appKey: string): StudioAppBlock {
  const block = STUDIO_APP_BLOCKS.find((b) => b.key === appKey);
  if (!block) throw new Error(`등록되지 않은 앱 블록입니다: ${appKey}`);
  return block;
}

function createRemoteSupabase(prefix?: string): SupabaseClient | null {
  if (!prefix) return null;
  const url = process.env[`REMOTE_${prefix}_URL`];
  const key = process.env[`REMOTE_${prefix}_SERVICE_KEY`];
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export function isRemoteConnected(appKey: string): boolean {
  const block = getBlock(appKey);
  if (!block.remoteEnvPrefix) return false;
  return Boolean(
    process.env[`REMOTE_${block.remoteEnvPrefix}_URL`] &&
      process.env[`REMOTE_${block.remoteEnvPrefix}_SERVICE_KEY`],
  );
}

function getTableName(adapter: BlogAdapterKind): string {
  switch (adapter) {
    case "guides":
      return "guides";
    case "dream_guides":
      return "dream_guides";
    case "bamboo_stories":
      return "bamboo_stories";
    case "welfare_posts":
      return "uldongne_welfare_posts";
  }
}

export async function remoteListPosts(appKey: string): Promise<{
  connected: boolean;
  items: UnifiedPostItem[];
  patrolSummary?: { total: number; errorCount: number };
}> {
  const block = getBlock(appKey);
  const client = createRemoteSupabase(block.remoteEnvPrefix);
  if (!client || !block.blogAdapter) {
    return { connected: false, items: [] };
  }

  const table = getTableName(block.blogAdapter);

  if (block.blogAdapter === "welfare_posts") {
    const [{ data: posts, error }, { data: targets }] = await Promise.all([
      client
        .from("uldongne_welfare_posts")
        .select("id, region_sido, region_sigungu, org_name, app_title, blog_title, blog_content_md, blog_status, blog_published_at, created_at")
        .in("blog_status", ["draft", "published"])
        .order("created_at", { ascending: false })
        .limit(40),
      client.from("uldongne_crawl_targets").select("id, status"),
    ]);

    if (error) throw new Error(`울동네 데이터를 불러오지 못했어요: ${error.message}`);

    const items: UnifiedPostItem[] = (posts ?? []).map((p) => {
      const isPublished = p.blog_status === "published";
      return {
        id: String(p.id),
        title: String(p.blog_title || p.app_title || "제목 없음"),
        description: `${p.region_sido ?? ""} ${p.region_sigungu ?? ""} · ${p.org_name ?? ""}`.trim(),
        body: String(p.blog_content_md || ""),
        published: isPublished,
        updatedAt: String((isPublished ? p.blog_published_at : null) || p.created_at || ""),
        extraMeta: isPublished ? "발행 완료" : "초안 대기중",
      };
    });

    const targetList = targets ?? [];
    return {
      connected: true,
      items,
      patrolSummary: {
        total: targetList.length,
        errorCount: targetList.filter((t) => t.status === "error").length,
      },
    };
  }

  const { data, error } = await client
    .from(table)
    .select("id, slug, title, description, body, published, updated_at, created_at")
    .order("created_at", { ascending: false })
    .limit(120);

  if (error) throw new Error(`${block.name} 글 목록을 불러오지 못했어요: ${error.message}`);

  const isLocalizedVariant = (s: string) => /--(en|ja|zh-tw)$/i.test(s);

  return {
    connected: true,
    items: (data ?? [])
      .filter((row) => !isLocalizedVariant(String(row.slug ?? "")))
      .map((row) => ({
        id: String(row.id),
        slug: String(row.slug ?? ""),
        title: String(row.title ?? ""),
        description: String(row.description ?? ""),
        body: String(row.body ?? ""),
        published: Boolean(row.published),
        updatedAt: String(row.updated_at || row.created_at || ""),
      })),
  };
}

export interface BlogFreshnessInfo {
  connected: boolean;
  lastPublishedAt: string | null;
}

export async function remoteGetBlogFreshness(
  appKeys: string[],
): Promise<Record<string, BlogFreshnessInfo>> {
  const result: Record<string, BlogFreshnessInfo> = {};

  await Promise.all(
    appKeys.map(async (appKey) => {
      try {
        const block = getBlock(appKey);
        const client = createRemoteSupabase(block.remoteEnvPrefix);
        if (!client || !block.blogAdapter) {
          result[appKey] = { connected: false, lastPublishedAt: null };
          return;
        }

        if (block.blogAdapter === "welfare_posts") {
          const { data } = await client
            .from("uldongne_welfare_posts")
            .select("blog_published_at, created_at")
            .eq("blog_status", "published")
            .order("blog_published_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          result[appKey] = {
            connected: true,
            lastPublishedAt: data ? String(data.blog_published_at || data.created_at || "") || null : null,
          };
          return;
        }

        const table = getTableName(block.blogAdapter);
        const { data } = await client
          .from(table)
          .select("updated_at, created_at")
          .eq("published", true)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        result[appKey] = {
          connected: true,
          lastPublishedAt: data ? String(data.created_at || data.updated_at || "") || null : null,
        };
      } catch {
        result[appKey] = { connected: false, lastPublishedAt: null };
      }
    }),
  );

  return result;
}

export async function remoteSavePost(
  appKey: string,
  input: {
    id?: string | undefined;
    slug?: string | undefined;
    title: string;
    description?: string | undefined;
    body: string;
    published: boolean;
  },
): Promise<{ ok: true; id?: string | undefined }> {
  const block = getBlock(appKey);
  const client = createRemoteSupabase(block.remoteEnvPrefix);
  if (!client || !block.blogAdapter) {
    throw new Error(`${block.name} 연결 열쇠가 아직 서버에 설정되지 않았어요.`);
  }

  if (block.blogAdapter === "welfare_posts") {
    if (!input.id) {
      throw new Error("울동네는 수집된 복지 초안을 선택해 수정·발행할 수 있어요.");
    }
    const { error } = await client
      .from("uldongne_welfare_posts")
      .update({
        blog_title: input.title,
        blog_content_md: input.body,
        blog_status: input.published ? "published" : "draft",
        publish_to_blog: input.published,
        ...(input.published ? { blog_published_at: new Date().toISOString() } : {}),
      })
      .eq("id", input.id);

    if (error) throw new Error(`울동네 저장 실패: ${error.message}`);
    return { ok: true };
  }

  const table = getTableName(block.blogAdapter);
  const cleanSlug = (input.slug || `post-${Date.now()}`).trim().toLowerCase();
  const payload = {
    slug: cleanSlug,
    title: input.title.trim(),
    description: (input.description ?? "").trim(),
    body: input.body,
    published: input.published,
    updated_at: new Date().toISOString(),
  };

  let targetId = input.id;
  if (!targetId) {
    const { data: existing } = await client
      .from(table)
      .select("id")
      .eq("slug", cleanSlug)
      .maybeSingle();
    if (existing?.id) {
      targetId = String(existing.id);
    }
  }

  const { data: savedRow, error } = targetId
    ? await client.from(table).update(payload).eq("id", targetId).select("id").maybeSingle()
    : await client.from(table).insert(payload).select("id").maybeSingle();

  if (error) throw new Error(`${block.name} 저장 실패: ${error.message}`);
  return { ok: true, id: savedRow?.id ? String(savedRow.id) : targetId };
}

export async function remoteSaveMultilangPosts(
  appKey: string,
  baseSlug: string,
  bundle: {
    en?: { title: string; description: string; body: string } | undefined;
    ja?: { title: string; description: string; body: string } | undefined;
    zhTW?: { title: string; description: string; body: string } | undefined;
  },
  published: boolean,
): Promise<void> {
  const block = getBlock(appKey);
  const client = createRemoteSupabase(block.remoteEnvPrefix);
  if (!client || !block.blogAdapter || block.blogAdapter === "welfare_posts") return;

  const table = getTableName(block.blogAdapter);
  const cleanBase = baseSlug.trim().toLowerCase().replace(/--(en|ja|zh-tw)$/i, "");
  if (!cleanBase) return;

  const entries: Array<[string, { title: string; description: string; body: string } | undefined]> = [
    [`${cleanBase}--en`, bundle.en],
    [`${cleanBase}--ja`, bundle.ja],
    [`${cleanBase}--zh-tw`, bundle.zhTW],
  ];

  const now = new Date().toISOString();
  for (const [slug, content] of entries) {
    if (!content?.title?.trim() || !content?.body?.trim()) continue;
    const { data: existing } = await client.from(table).select("id").eq("slug", slug).maybeSingle();
    const payload = {
      slug,
      title: content.title.trim(),
      description: (content.description ?? "").trim(),
      body: content.body,
      published,
      updated_at: now,
    };
    if (existing?.id) {
      await client.from(table).update(payload).eq("id", existing.id);
    } else {
      await client.from(table).insert(payload);
    }
  }
}

export async function remoteDeletePost(appKey: string, id: string): Promise<{ ok: true }> {
  const block = getBlock(appKey);
  const client = createRemoteSupabase(block.remoteEnvPrefix);
  if (!client || !block.blogAdapter) {
    throw new Error(`${block.name} 연결 열쇠가 설정되지 않았어요.`);
  }

  if (block.blogAdapter === "welfare_posts") {
    const { error } = await client
      .from("uldongne_welfare_posts")
      .update({ blog_status: "rejected", publish_to_blog: false })
      .eq("id", id);
    if (error) throw new Error(`울동네 초안 숨김 실패: ${error.message}`);
    return { ok: true };
  }

  const table = getTableName(block.blogAdapter);
  const { error } = await client.from(table).delete().eq("id", id);
  if (error) throw new Error(`${block.name} 글 삭제 실패: ${error.message}`);
  return { ok: true };
}

export async function remoteLookupTarotMember(email: string) {
  const client = createRemoteSupabase("TEACUPTAROT");
  if (!client) return { connected: false as const, found: false as const };

  const target = email.trim().toLowerCase();
  let foundUser: { id: string; email?: string; created_at: string } | undefined;
  for (let page = 1; page <= 10 && !foundUser; page++) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error("찻잔타로 회원 목록을 조회하지 못했어요.");
    foundUser = data.users.find((u) => u.email?.toLowerCase() === target);
    if (data.users.length < 200) break;
  }

  if (!foundUser) return { connected: true as const, found: false as const };

  const { data: wallet } = await client
    .from("wallets")
    .select("leaves, premium_until")
    .eq("user_id", foundUser.id)
    .maybeSingle();

  return {
    connected: true as const,
    found: true as const,
    userId: foundUser.id,
    email: foundUser.email ?? target,
    joinedAt: foundUser.created_at,
    leaves: wallet?.leaves ?? 0,
    premiumUntil: wallet?.premium_until ?? null,
  };
}

export async function remoteAdjustTarotLeaves(userId: string, delta: number, reason: string) {
  const client = createRemoteSupabase("TEACUPTAROT");
  if (!client) throw new Error("찻잔타로 연결 열쇠가 아직 설정되지 않았어요.");

  const { data: w } = await client.from("wallets").select("leaves").eq("user_id", userId).maybeSingle();
  const next = Math.max(0, (w?.leaves ?? 0) + delta);
  const { error } = await client
    .from("wallets")
    .upsert({ user_id: userId, leaves: next, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) throw new Error("찻잎 수량을 변경하지 못했어요.");

  await client.from("admin_adjustments").insert({
    admin_email: "studio-hub@yjstudio.app",
    user_id: userId,
    delta,
    reason,
  });

  return { leaves: next };
}

export interface UldongneCrawlTarget {
  id: string;
  region_sido: string;
  region_sigungu: string;
  region_code: string;
  org_name: string;
  source_type: string;
  target_url: string;
  status: "active" | "error" | "paused";
  fail_count: number;
  last_item_title: string | null;
  last_checked_at: string | null;
}

export async function remoteListUldongneTargets(): Promise<UldongneCrawlTarget[]> {
  const client = createRemoteSupabase("ULDONGNE");
  if (!client) return [];

  const { data, error } = await client
    .from("uldongne_crawl_targets")
    .select("id, region_sido, region_sigungu, region_code, org_name, source_type, target_url, status, fail_count, last_item_title, last_checked_at")
    .order("status", { ascending: true })
    .order("region_code", { ascending: true })
    .order("org_name", { ascending: true });

  if (error) throw new Error(`울동네 순찰 목록을 불러오지 못했어요: ${error.message}`);
  return (data ?? []) as UldongneCrawlTarget[];
}

export interface UldongnePatrolBriefingTargetItem {
  org_name: string;
  region_sido: string;
  region_sigungu: string;
  target_url: string;
  reason?: string;
}

export interface UldongnePatrolBriefing {
  id: string;
  patrol_date: string;
  slot: "slot_1" | "slot_2" | "slot_3";
  patrol_type: "main" | "reserve";
  round_started_at: string;
  checked_count: number;
  success_count: number;
  created_posts: number;
  problem_targets: UldongnePatrolBriefingTargetItem[];
  recovered_targets: UldongnePatrolBriefingTargetItem[];
  failed_targets: UldongnePatrolBriefingTargetItem[];
  updated_at: string;
}

export async function remoteListUldongneBriefings(limit = 60): Promise<UldongnePatrolBriefing[]> {
  const client = createRemoteSupabase("ULDONGNE");
  if (!client) return [];

  const { data, error } = await client
    .from("uldongne_patrol_briefings")
    .select("*")
    .order("patrol_date", { ascending: false })
    .order("slot", { ascending: true })
    .limit(limit);

  if (error) throw new Error(`울동네 순찰 브리핑을 불러오지 못했어요: ${error.message}`);
  return (data ?? []) as UldongnePatrolBriefing[];
}

async function fetchPageTitleQuick(targetUrl: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return "";
    const html = await res.text();
    const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    return m?.[1]
      ? m[1]
          .replace(/&gt;/gi, ">")
          .replace(/&lt;/gi, "<")
          .replace(/&amp;/gi, "&")
          .replace(/\s+/g, " ")
          .trim()
      : "";
  } catch {
    return "";
  }
}

async function inferUldongneBoardName(
  targetUrl: string,
  sigungu: string,
  isFamilynet: boolean,
): Promise<string> {
  if (isFamilynet && targetUrl.includes("/receipt/list.do")) {
    return `${sigungu}가족센터 프로그램홍보`;
  }
  const title = await fetchPageTitleQuick(targetUrl);
  if (title) {
    const segments = title
      .split(/[|>|\-/]/)
      .map((s) => s.replace(/목록|홈페이지|누리집/g, "").trim())
      .filter(
        (s) =>
          s.length >= 2 &&
          !s.includes(sigungu) &&
          !s.includes("시청") &&
          !s.includes("군청") &&
          !s.includes("구청"),
      );
    const boardLabel = segments[0];
    if (boardLabel) {
      return isFamilynet ? `${sigungu}가족센터 ${boardLabel}` : `${sigungu} ${boardLabel}`;
    }
  }
  return isFamilynet ? `${sigungu}가족센터 게시판` : `${sigungu} 새 게시판`;
}

export async function remoteAddUldongneTarget(input: {
  region_sido: string;
  region_sigungu: string;
  target_url: string;
  org_name?: string | undefined;
}): Promise<UldongneCrawlTarget> {
  const client = createRemoteSupabase("ULDONGNE");
  if (!client) throw new Error("울동네 원격 연결이 설정되지 않았습니다.");

  const trimmedUrl = input.target_url.trim();
  try {
    new URL(trimmedUrl);
  } catch {
    throw new Error("올바른 주소(http:// 또는 https://)를 입력해 주세요.");
  }

  const sido = input.region_sido.trim();
  const sigungu = input.region_sigungu.trim();
  const isFamilynet = trimmedUrl.includes("familynet.or.kr");
  const sourceType = isFamilynet ? "FAMILYNET" : "WEB_BOARD";

  const { data: regionRows } = await client
    .from("uldongne_crawl_targets")
    .select("region_code")
    .eq("region_sido", sido)
    .eq("region_sigungu", sigungu)
    .limit(1);

  const regionCode = (regionRows?.[0]?.region_code as string | undefined) || "00000";
  const orgName = input.org_name?.trim() || (await inferUldongneBoardName(trimmedUrl, sigungu, isFamilynet));

  const { data, error } = await client
    .from("uldongne_crawl_targets")
    .insert({
      region_sido: sido,
      region_sigungu: sigungu,
      region_code: regionCode,
      org_name: orgName,
      source_type: sourceType,
      target_url: trimmedUrl,
      status: "active",
      fail_count: 0,
    })
    .select("id, region_sido, region_sigungu, region_code, org_name, source_type, target_url, status, fail_count, last_item_title, last_checked_at")
    .single();

  if (error || !data) {
    throw new Error(`게시판 추가에 실패했어요: ${error?.message ?? "알 수 없는 오류"}`);
  }
  return data as UldongneCrawlTarget;
}

export async function remoteUpdateUldongneTarget(input: {
  id: string;
  org_name?: string | undefined;
  target_url: string;
}): Promise<UldongneCrawlTarget> {
  const client = createRemoteSupabase("ULDONGNE");
  if (!client) throw new Error("울동네 원격 연결이 설정되지 않았습니다.");

  const trimmedUrl = input.target_url.trim();
  try {
    new URL(trimmedUrl);
  } catch {
    throw new Error("올바른 주소(http:// 또는 https://)를 입력해 주세요.");
  }

  const patch: Record<string, unknown> = {
    target_url: trimmedUrl,
    status: "active",
    fail_count: 0,
    last_item_title: null,
  };
  if (input.org_name?.trim()) {
    patch["org_name"] = input.org_name.trim();
  }

  const { data, error } = await client
    .from("uldongne_crawl_targets")
    .update(patch)
    .eq("id", input.id)
    .select("id, region_sido, region_sigungu, region_code, org_name, source_type, target_url, status, fail_count, last_item_title, last_checked_at")
    .single();

  if (error || !data) {
    throw new Error(`게시판 수정에 실패했어요: ${error?.message ?? "알 수 없는 오류"}`);
  }
  return data as UldongneCrawlTarget;
}

export async function remoteTogglePauseUldongneTarget(input: {
  id: string;
  status: "active" | "paused";
}): Promise<UldongneCrawlTarget> {
  const client = createRemoteSupabase("ULDONGNE");
  if (!client) throw new Error("울동네 원격 연결이 설정되지 않았습니다.");

  const patch: Record<string, unknown> =
    input.status === "active"
      ? { status: "active", fail_count: 0 }
      : { status: "paused" };

  const { data, error } = await client
    .from("uldongne_crawl_targets")
    .update(patch)
    .eq("id", input.id)
    .select("id, region_sido, region_sigungu, region_code, org_name, source_type, target_url, status, fail_count, last_item_title, last_checked_at")
    .single();

  if (error || !data) {
    throw new Error(`상태 변경에 실패했어요: ${error?.message ?? "알 수 없는 오류"}`);
  }
  return data as UldongneCrawlTarget;
}

export async function remoteDeleteUldongneTarget(id: string): Promise<{ ok: true }> {
  const client = createRemoteSupabase("ULDONGNE");
  if (!client) throw new Error("울동네 원격 연결이 설정되지 않았습니다.");

  const { error } = await client.from("uldongne_crawl_targets").delete().eq("id", id);
  if (error) {
    throw new Error(`게시판 삭제에 실패했어요: ${error.message}`);
  }
  return { ok: true };
}

export interface UldongneAppPostItem {
  id: string;
  region_sido: string;
  region_sigungu: string;
  org_name: string;
  category: string;
  app_title: string;
  app_summary_3lines: string;
  source_url: string;
  ai_confidence: number;
  app_status: "pending" | "published" | "hidden";
  app_published_at: string | null;
  deadline_date?: string | null;
  created_at: string;
}

function isUldongneScheduleExpired(item: Pick<UldongneAppPostItem, "deadline_date" | "app_title" | "app_summary_3lines">): boolean {
  const todayKst = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (item.deadline_date && /^\d{4}-\d{2}-\d{2}$/.test(item.deadline_date) && item.deadline_date < todayKst) {
    return true;
  }
  if (/[\[【(]\s*(?:접수|모집|신청)?\s*(?:마감|종료)\s*[\]】)]/.test(item.app_title ?? "")) {
    return true;
  }
  const lines = (item.app_summary_3lines ?? "").split(/\r?\n/);
  for (const line of lines) {
    const isScheduleLine =
      /^\s*(?:[-•*]\s*)?(?:일정|일시|기간|접수|접수기간|모집|모집기간|신청|신청기간|마감|마감일|행사일|운영기간)\s*[:：]/.test(line) ||
      /(?:접수마감|모집마감|신청마감|진행종료)/.test(line);
    if (!isScheduleLine || /(?:상시|연중|수시|미정|추후)/.test(line)) continue;
    const dates: string[] = [];
    let lastYear: number | null = null;
    const fullMatches: Array<{ index: number; end: number }> = [];
    const fullRegex = /(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?/g;
    let m: RegExpExecArray | null;
    while ((m = fullRegex.exec(line)) !== null) {
      const y = Number(m[1]);
      const mo = Number(m[2]);
      const d = Number(m[3]);
      if (y >= 2000 && y <= 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
        lastYear = y;
        dates.push(`${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
        fullMatches.push({ index: m.index, end: m.index + m[0].length });
      }
    }
    if (lastYear !== null) {
      const shortRegex = /(?:~|-|부터|까지|\s)\s*(\d{1,2})\s*(?:[./]|월\s*)\s*(\d{1,2})\s*일?(?!\s*:)/g;
      while ((m = shortRegex.exec(line)) !== null) {
        if (fullMatches.some((fm) => m!.index >= fm.index && m!.index < fm.end)) continue;
        const mo = Number(m[1]);
        const d = Number(m[2]);
        if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
          dates.push(`${lastYear}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
        }
      }
    }
    if (dates.length > 0) {
      const maxDate = dates.slice().sort().at(-1);
      if (maxDate && maxDate < todayKst) return true;
    }
  }
  return false;
}

export async function remoteListUldongneAppPosts(): Promise<{
  publishedItems: UldongneAppPostItem[];
  pendingItems: UldongneAppPostItem[];
}> {
  const client = createRemoteSupabase("ULDONGNE");
  if (!client) return { publishedItems: [], pendingItems: [] };

  const selectCols =
    "id, region_sido, region_sigungu, org_name, category, app_title, app_summary_3lines, source_url, ai_confidence, app_status, app_published_at, deadline_date, created_at";

  const [publishedRes, pendingRes] = await Promise.all([
    client
      .from("uldongne_welfare_posts")
      .select(selectCols)
      .eq("app_status", "published")
      .order("app_published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(50),
    client
      .from("uldongne_welfare_posts")
      .select(selectCols)
      .eq("app_status", "pending")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (publishedRes.error) {
    throw new Error(`앱 발행 목록을 불러오지 못했어요: ${publishedRes.error.message}`);
  }
  if (pendingRes.error) {
    throw new Error(`앱 검수 대기 목록을 불러오지 못했어요: ${pendingRes.error.message}`);
  }

  const pendingItems = ((pendingRes.data ?? []) as UldongneAppPostItem[])
    .filter((item) => !isUldongneScheduleExpired(item))
    .slice(0, 50);

  return {
    publishedItems: (publishedRes.data ?? []) as UldongneAppPostItem[],
    pendingItems,
  };
}

export async function remoteUpdateUldongneAppPostStatus(input: {
  id: string;
  app_status: "published" | "hidden";
}): Promise<{ ok: true }> {
  const client = createRemoteSupabase("ULDONGNE");
  if (!client) throw new Error("울동네 원격 연결이 설정되지 않았습니다.");

  const patch: Record<string, unknown> = {
    app_status: input.app_status,
  };
  if (input.app_status === "published") {
    patch["app_published_at"] = new Date().toISOString();
  }

  const { error } = await client
    .from("uldongne_welfare_posts")
    .update(patch)
    .eq("id", input.id);

  if (error) {
    throw new Error(`앱 소식 상태 변경에 실패했어요: ${error.message}`);
  }
  return { ok: true };
}
