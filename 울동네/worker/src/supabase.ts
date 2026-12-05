import type { BlogCandidateRow, CrawlTarget, Env, WelfarePostInsert } from './types';
import { normalizeTitleForDedup, normalizeUrlForDedup } from './utils';

function getHeaders(env: Env): HeadersInit {
  return {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json'
  };
}

async function fetchPagedCrawlTargets(
  env: Env,
  baseUrlWithoutLimit: string,
  maxLimit?: number
): Promise<CrawlTarget[]> {
  const all: CrawlTarget[] = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const take = maxLimit ? Math.min(pageSize, maxLimit - all.length) : pageSize;
    if (take <= 0) break;
    const res = await fetch(baseUrlWithoutLimit, {
      headers: {
        ...getHeaders(env),
        Range: `${offset}-${offset + take - 1}`
      }
    });
    if (!res.ok) {
      throw new Error(`Supabase fetch targets failed: ${res.status} ${await res.text()}`);
    }
    const page = (await res.json()) as CrawlTarget[];
    all.push(...page);
    if (page.length < take) break;
  }
  return all;
}

/**
 * status = 'active' 또는 'error' 이고 last_checked_at 이 가장 오래된 타겟 N개 조회
 * (정기·수동 순찰 시 오류로 멈춘 곳도 함께 재점검해 정상 확인 시 자동 복구되도록 포함, 일시정지 'paused' 제외)
 */
export async function fetchOldestActiveTargets(
  env: Env,
  limit: number,
  checkedBeforeIso?: string,
  sigungu?: string
): Promise<CrawlTarget[]> {
  const roundFilter = checkedBeforeIso
    ? `&or=(last_checked_at.is.null,last_checked_at.lt.${encodeURIComponent(checkedBeforeIso)})`
    : '';
  const sigunguFilter = sigungu
    ? `&region_sigungu=eq.${encodeURIComponent(sigungu)}`
    : '';
  const url =
    `${env.SUPABASE_URL}/rest/v1/uldongne_crawl_targets` +
    `?status=in.(active,error)${roundFilter}${sigunguFilter}&order=last_checked_at.asc.nullsfirst`;

  return fetchPagedCrawlTargets(env, url, limit);
}

/**
 * 한국 중계 순찰용: 해외 접속이 차단되는 가족센터(familynet.or.kr) 및 해외 차단·인증서 오류 기관 조회
 */
export async function fetchKoreanRelayTargets(env: Env): Promise<CrawlTarget[]> {
  const url =
    `${env.SUPABASE_URL}/rest/v1/uldongne_crawl_targets` +
    `?status=in.(active,error)&order=last_checked_at.asc.nullsfirst`;

  const rows = await fetchPagedCrawlTargets(env, url);
  return rows.filter((t) => {
    const urlLower = (t.target_url ?? '').toLowerCase();
    const lastMsg = t.last_item_title ?? '';
    return (
      urlLower.includes('familynet.or.kr') ||
      lastMsg.startsWith('HTTP 400') ||
      lastMsg.includes('unable to verify')
    );
  });
}

/**
 * 특정 타겟 ID 1건 조회 (개별 주소 재순찰용)
 */
export async function fetchTargetById(env: Env, targetId: string): Promise<CrawlTarget[]> {
  const url =
    `${env.SUPABASE_URL}/rest/v1/uldongne_crawl_targets` +
    `?id=eq.${encodeURIComponent(targetId)}&limit=1`;

  const res = await fetch(url, { headers: getHeaders(env) });
  if (!res.ok) {
    throw new Error(`Supabase fetchTargetById failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as CrawlTarget[];
}

/**
 * 오류('error') 또는 일시정지('paused')로 멈춘 타겟 N개 조회 (오후 6시 재점검용)
 */
export async function fetchStoppedTargets(
  env: Env,
  limit: number,
  checkedBeforeIso?: string
): Promise<CrawlTarget[]> {
  const roundFilter = checkedBeforeIso
    ? `&or=(last_checked_at.is.null,last_checked_at.lt.${encodeURIComponent(checkedBeforeIso)})`
    : '';
  const url =
    `${env.SUPABASE_URL}/rest/v1/uldongne_crawl_targets` +
    `?status=in.(error,paused)${roundFilter}&order=last_checked_at.asc.nullsfirst&limit=${limit}`;

  const res = await fetch(url, { headers: getHeaders(env) });
  if (!res.ok) {
    throw new Error(`Supabase fetch stopped targets failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as CrawlTarget[];
}

/**
 * 무료 일반 접속 예비순찰대 대상 조회
 * - 본순찰대 접속 실패('[예비순찰대 필요]') 또는 오류/일시정지 상태인 웹 게시판 타겟
 */
export async function fetchReserveTargets(
  env: Env,
  limit: number,
  sigungu?: string
): Promise<CrawlTarget[]> {
  const sigunguFilter = sigungu
    ? `&region_sigungu=eq.${encodeURIComponent(sigungu)}`
    : '';
  const reserveOr = `&or=(last_item_title.like.${encodeURIComponent('[예비순찰대 필요]%')},last_item_title.like.${encodeURIComponent('[예비순찰대 접속 실패]%')},status.eq.error)`;
  const url =
    `${env.SUPABASE_URL}/rest/v1/uldongne_crawl_targets` +
    `?source_type=in.(WEB_BOARD,FAMILYNET)${reserveOr}${sigunguFilter}&order=last_checked_at.asc.nullsfirst&limit=${limit}`;

  const res = await fetch(url, { headers: getHeaders(env) });
  if (!res.ok) {
    throw new Error(`Supabase fetch reserve targets failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as CrawlTarget[];
}

/**
 * 타겟 순찰 결과 갱신 (성공 시 해시/시간 업데이트, 3회 연속 실패 시 'error' 전환)
 */
export async function updateCrawlTargetState(
  env: Env,
  targetId: string,
  patch: Partial<Pick<CrawlTarget, 'last_page_hash' | 'last_item_title' | 'status' | 'fail_count' | 'last_checked_at'>>
): Promise<void> {
  const url = `${env.SUPABASE_URL}/rest/v1/uldongne_crawl_targets?id=eq.${encodeURIComponent(targetId)}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: getHeaders(env),
    body: JSON.stringify(patch)
  });

  if (!res.ok) {
    throw new Error(`Supabase update target failed: ${res.status} ${await res.text()}`);
  }
}

/**
 * external_id 중복 여부 확인 (이미 저장된 공고면 2차 AI 호출 방지)
 */
export async function checkPostExists(env: Env, externalId: string): Promise<boolean> {
  const url =
    `${env.SUPABASE_URL}/rest/v1/uldongne_welfare_posts` +
    `?external_id=eq.${encodeURIComponent(externalId)}&select=id&limit=1`;

  const res = await fetch(url, { headers: getHeaders(env) });
  if (!res.ok) {
    throw new Error(`Supabase checkPostExists failed: ${res.status} ${await res.text()}`);
  }
  const rows = (await res.json()) as Array<{ id: string }>;
  return rows.length > 0;
}

export interface ExistingPostSignatures {
  externalIds: Set<string>;
  normalizedUrls: Set<string>;
  normalizedTitles: Set<string>;
}

/**
 * 특정 기관(target_id)에 이미 수집·저장된 공고들의 식별자(ID/URL/제목)를 한 번에 조회합니다.
 */
export async function fetchExistingPostSignatures(
  env: Env,
  targetId: string
): Promise<ExistingPostSignatures> {
  const url =
    `${env.SUPABASE_URL}/rest/v1/uldongne_welfare_posts` +
    `?target_id=eq.${encodeURIComponent(targetId)}` +
    `&select=external_id,source_url,app_title` +
    `&order=created_at.desc&limit=300`;

  const res = await fetch(url, { headers: getHeaders(env) });
  if (!res.ok) {
    throw new Error(`Supabase fetchExistingPostSignatures failed: ${res.status} ${await res.text()}`);
  }

  const rows = (await res.json()) as Array<{
    external_id?: string | null;
    source_url?: string | null;
    app_title?: string | null;
  }>;

  const externalIds = new Set<string>();
  const normalizedUrls = new Set<string>();
  const normalizedTitles = new Set<string>();

  for (const row of rows) {
    if (row.external_id) externalIds.add(row.external_id);
    if (row.source_url) {
      const normUrl = normalizeUrlForDedup(row.source_url);
      if (normUrl) normalizedUrls.add(normUrl);
    }
    if (row.app_title) {
      const normTitle = normalizeTitleForDedup(row.app_title);
      if (normTitle.length >= 4) normalizedTitles.add(normTitle);
    }
  }

  return { externalIds, normalizedUrls, normalizedTitles };
}

/**
 * 오늘(KST 기준) 생성된 블로그 초안/발행 글 수 조회 (하루 최대 2~3건 제한용)
 */
export async function countTodayBlogDrafts(env: Env): Promise<number> {
  const now = new Date();
  const kstDate = new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const kstStartIso = new Date(`${kstDate}T00:00:00+09:00`).toISOString();

  const url =
    `${env.SUPABASE_URL}/rest/v1/uldongne_welfare_posts` +
    `?or=(blog_status.eq.draft,and(blog_status.eq.published,blog_published_at.gte.${encodeURIComponent(kstStartIso)}))&select=id`;

  const res = await fetch(url, { headers: getHeaders(env) });
  if (!res.ok) {
    throw new Error(`Supabase countTodayBlogDrafts failed: ${res.status} ${await res.text()}`);
  }
  const rows = (await res.json()) as Array<{ id: string }>;
  return rows.length;
}

/**
 * 현재 검수 대기 중인 블로그 초안 목록 조회 (점수 낮은 순 정렬: 밀어내기 비교용)
 */
export async function fetchActiveBlogDrafts(
  env: Env
): Promise<Array<{ id: string; ai_confidence: number; created_at: string }>> {
  const url =
    `${env.SUPABASE_URL}/rest/v1/uldongne_welfare_posts` +
    `?blog_status=eq.draft&select=id,ai_confidence,created_at&order=ai_confidence.asc,created_at.asc`;

  const res = await fetch(url, { headers: getHeaders(env) });
  if (!res.ok) {
    throw new Error(`Supabase fetchActiveBlogDrafts failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as Array<{ id: string; ai_confidence: number; created_at: string }>;
}

/**
 * 더 높은 점수의 후보로 교체될 때 기존 블로그 초안을 대기열에서 내림
 */
export async function demoteBlogDraftToNone(env: Env, postId: string): Promise<void> {
  const url = `${env.SUPABASE_URL}/rest/v1/uldongne_welfare_posts?id=eq.${encodeURIComponent(postId)}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: getHeaders(env),
    body: JSON.stringify({
      blog_status: 'none',
      publish_to_blog: false
    })
  });

  if (!res.ok) {
    throw new Error(`Supabase demoteBlogDraftToNone failed: ${res.status} ${await res.text()}`);
  }
}

/**
 * 가공된 복지 공고 저장 (중복 external_id 충돌 시 무시)
 */
export async function insertWelfarePost(env: Env, post: WelfarePostInsert): Promise<void> {
  const url = `${env.SUPABASE_URL}/rest/v1/uldongne_welfare_posts`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      ...getHeaders(env),
      Prefer: 'resolution=ignore-duplicates,return=minimal'
    },
    body: JSON.stringify(post)
  });

  if (!res.ok) {
    if (res.status === 409) {
      return;
    }
    const text = await res.text();
    if (text.includes('23505') || text.includes('duplicate key')) {
      return;
    }
    throw new Error(`Supabase insertWelfarePost failed: ${res.status} ${text}`);
  }
}

/**
 * 모아둔 블로그 후보 목록 조회 (publish_to_blog = true && blog_status = 'none')
 * ai_confidence(정확도+검색가치) 높은 순으로 정렬해 반환
 */
export async function fetchBlogCandidates(env: Env): Promise<BlogCandidateRow[]> {
  const url =
    `${env.SUPABASE_URL}/rest/v1/uldongne_welfare_posts` +
    `?publish_to_blog=eq.true&blog_status=eq.none` +
    `&select=id,region_sido,region_sigungu,org_name,category,app_title,app_summary_3lines,app_detail_summary,source_url,contact_phone,deadline_date,persona_style_id,ai_confidence` +
    `&order=ai_confidence.desc,created_at.desc&limit=50`;

  const res = await fetch(url, { headers: getHeaders(env) });
  if (!res.ok) {
    throw new Error(`Supabase fetchBlogCandidates failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as BlogCandidateRow[];
}

/**
 * 선별된 후보 1건을 블로그 초안('draft')으로 승격 저장
 */
export async function promoteCandidateToBlogDraft(
  env: Env,
  postId: string,
  blogTitle: string,
  blogContentMd: string
): Promise<void> {
  const url = `${env.SUPABASE_URL}/rest/v1/uldongne_welfare_posts?id=eq.${encodeURIComponent(postId)}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: getHeaders(env),
    body: JSON.stringify({
      blog_title: blogTitle,
      blog_content_md: blogContentMd,
      blog_status: 'draft'
    })
  });

  if (!res.ok) {
    throw new Error(`Supabase promoteCandidateToBlogDraft failed: ${res.status} ${await res.text()}`);
  }
}

/**
 * 새벽 5시 선별에서 제외된 나머지 후보 정리 (다음 날 후보와 섞이지 않도록)
 */
export async function clearRemainingBlogCandidates(env: Env, postIds: string[]): Promise<void> {
  if (postIds.length === 0) return;
  const inClause = postIds.map((id) => encodeURIComponent(id)).join(',');
  const url = `${env.SUPABASE_URL}/rest/v1/uldongne_welfare_posts?id=in.(${inClause})`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: getHeaders(env),
    body: JSON.stringify({
      publish_to_blog: false
    })
  });

  if (!res.ok) {
    throw new Error(`Supabase clearRemainingBlogCandidates failed: ${res.status} ${await res.text()}`);
  }
}

/**
 * 오래된·마감된 일반 앱 소식 자동 청소 (매일 새벽 5시 1회 실행)
 * - 블로그 글(draft/published)은 영구 보존(blog_status = 'none'만 대상)
 * - 검토 대기(app_status = 'draft') 14일 경과, 마감일 14일 경과, 게시 60일 경과 글 정리
 */
export async function cleanupOldWelfarePosts(env: Env): Promise<number> {
  const now = Date.now();
  const iso14DaysAgo = new Date(now - 14 * 24 * 60 * 60 * 1000).toISOString();
  const iso60DaysAgo = new Date(now - 60 * 24 * 60 * 60 * 1000).toISOString();
  const kst14DaysAgoDate = new Date(now + 9 * 60 * 60 * 1000 - 14 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const orClause =
    `or=(` +
    `and(app_status.eq.draft,created_at.lt.${encodeURIComponent(iso14DaysAgo)}),` +
    `and(deadline_date.not.is.null,deadline_date.lt.${encodeURIComponent(kst14DaysAgoDate)}),` +
    `created_at.lt.${encodeURIComponent(iso60DaysAgo)}` +
    `)`;

  const url =
    `${env.SUPABASE_URL}/rest/v1/uldongne_welfare_posts` +
    `?blog_status=eq.none&${orClause}&select=id`;

  const res = await fetch(url, {
    method: 'DELETE',
    headers: {
      ...getHeaders(env),
      Prefer: 'return=representation'
    }
  });

  if (!res.ok) {
    throw new Error(`Supabase cleanupOldWelfarePosts failed: ${res.status} ${await res.text()}`);
  }

  const deleted = (await res.json()) as Array<{ id: string }>;
  return deleted.length;
}

export interface PatrolBriefingTargetItem {
  org_name: string;
  region_sido: string;
  region_sigungu: string;
  target_url: string;
  reason?: string;
}

export function resolveKstPatrolSlot(isoTimestamp: string): {
  patrolDate: string;
  slot: 'slot_1' | 'slot_2' | 'slot_3';
} {
  const baseMs = new Date(isoTimestamp).getTime();
  const kstDateObj = new Date((Number.isNaN(baseMs) ? Date.now() : baseMs) + 9 * 60 * 60 * 1000);
  const patrolDate = kstDateObj.toISOString().slice(0, 10);
  const kstHour = kstDateObj.getUTCHours();

  const slot: 'slot_1' | 'slot_2' | 'slot_3' = kstHour < 15 ? 'slot_1' : 'slot_2';
  return { patrolDate, slot };
}

function mergeTargetItems(
  existing: PatrolBriefingTargetItem[],
  incoming: PatrolBriefingTargetItem[]
): PatrolBriefingTargetItem[] {
  const map = new Map<string, PatrolBriefingTargetItem>();
  for (const item of [...existing, ...incoming]) {
    const key = `${item.org_name}::${item.target_url}`;
    map.set(key, item);
  }
  return Array.from(map.values()).slice(0, 200);
}

/**
 * 순찰 회차별(1차/2차/3차 · 본순찰/예비순찰) 브리핑 이력 저장 및 이어달리기 배치 합산
 */
export async function recordPatrolBriefing(
  env: Env,
  params: {
    patrolType: 'main' | 'reserve';
    roundStartedAt: string;
    checkedCount: number;
    successCount: number;
    createdPosts: number;
    problemTargets?: PatrolBriefingTargetItem[];
    recoveredTargets?: PatrolBriefingTargetItem[];
    failedTargets?: PatrolBriefingTargetItem[];
  }
): Promise<void> {
  try {
    const { patrolDate, slot } = resolveKstPatrolSlot(params.roundStartedAt);
    const selectUrl =
      `${env.SUPABASE_URL}/rest/v1/uldongne_patrol_briefings` +
      `?patrol_date=eq.${patrolDate}&slot=eq.${slot}&patrol_type=eq.${params.patrolType}&limit=1`;

    const existingRes = await fetch(selectUrl, { headers: getHeaders(env) });
    if (!existingRes.ok) {
      return;
    }

    const existingRows = (await existingRes.json()) as Array<{
      round_started_at: string;
      checked_count: number;
      success_count: number;
      created_posts: number;
      problem_targets: PatrolBriefingTargetItem[];
      recovered_targets: PatrolBriefingTargetItem[];
      failed_targets: PatrolBriefingTargetItem[];
    }>;

    const existing = existingRows[0];
    const isSameRound = existing && existing.round_started_at === params.roundStartedAt;

    const payload = {
      patrol_date: patrolDate,
      slot,
      patrol_type: params.patrolType,
      round_started_at: params.roundStartedAt,
      checked_count: (isSameRound ? existing.checked_count : 0) + params.checkedCount,
      success_count: (isSameRound ? existing.success_count : 0) + params.successCount,
      created_posts: (isSameRound ? existing.created_posts : 0) + params.createdPosts,
      problem_targets: mergeTargetItems(
        isSameRound && Array.isArray(existing.problem_targets) ? existing.problem_targets : [],
        params.problemTargets ?? []
      ),
      recovered_targets: mergeTargetItems(
        isSameRound && Array.isArray(existing.recovered_targets) ? existing.recovered_targets : [],
        params.recoveredTargets ?? []
      ),
      failed_targets: mergeTargetItems(
        isSameRound && Array.isArray(existing.failed_targets) ? existing.failed_targets : [],
        params.failedTargets ?? []
      ),
      updated_at: new Date().toISOString()
    };

    const upsertUrl =
      `${env.SUPABASE_URL}/rest/v1/uldongne_patrol_briefings?on_conflict=patrol_date,slot,patrol_type`;
    await fetch(upsertUrl, {
      method: 'POST',
      headers: {
        ...getHeaders(env),
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.warn('[순찰 브리핑 기록 실패 - 순찰 흐름은 계속 진행]:', err);
  }
}

export interface RecentPatrolCheckResult {
  completed: boolean;
  elapsedMinutes?: number;
  row?: {
    patrol_date: string;
    slot: string;
    checked_count: number;
    success_count: number;
    created_posts: number;
    updated_at: string;
  };
}

/**
 * 최근 N분 이내에 해당 회차(슬롯)의 순찰이 이미 다른 기기(회사/집 등)에서 완료되었는지 확인
 */
export async function checkRecentPatrolCompleted(
  env: Env,
  options: {
    patrolType: 'main' | 'reserve';
    maxAgeMinutes?: number;
  }
): Promise<RecentPatrolCheckResult> {
  try {
    const maxAge = options.maxAgeMinutes ?? 45;
    const now = new Date();
    const { patrolDate, slot } = resolveKstPatrolSlot(now.toISOString());

    const selectUrl =
      `${env.SUPABASE_URL}/rest/v1/uldongne_patrol_briefings` +
      `?patrol_date=eq.${patrolDate}&slot=eq.${slot}&patrol_type=eq.${options.patrolType}&limit=1`;

    const res = await fetch(selectUrl, { headers: getHeaders(env) });
    if (!res.ok) {
      return { completed: false };
    }

    const rows = (await res.json()) as Array<{
      patrol_date: string;
      slot: string;
      checked_count: number;
      success_count: number;
      created_posts: number;
      updated_at: string;
    }>;

    if (!rows || rows.length === 0) {
      return { completed: false };
    }

    const row = rows[0];
    if ((row.checked_count ?? 0) <= 0) {
      return { completed: false };
    }

    const updatedAtMs = new Date(row.updated_at).getTime();
    if (Number.isNaN(updatedAtMs)) {
      return { completed: false };
    }

    const diffMinutes = Math.floor((now.getTime() - updatedAtMs) / (1000 * 60));
    if (diffMinutes >= 0 && diffMinutes <= maxAge) {
      return {
        completed: true,
        elapsedMinutes: diffMinutes,
        row
      };
    }

    return { completed: false };
  } catch (err) {
    console.warn('[최근 순찰 이력 확인 실패 - 순찰 계속 진행]:', err);
    return { completed: false };
  }
}
