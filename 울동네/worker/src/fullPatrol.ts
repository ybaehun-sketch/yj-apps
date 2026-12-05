import {
  collectFromGov24Api,
  collectFromWebBoard,
  collectFromWelfareApi,
  finalizeDailyBlogDrafts
} from './index';
import {
  buildEnvFromProcess,
  installTolerantGetFetch,
  loadDevVarsIfPresent
} from './nodeRunner';
import {
  cleanupOldWelfarePosts,
  checkRecentPatrolCompleted,
  fetchKoreanRelayTargets,
  fetchOldestActiveTargets,
  fetchTargetById,
  recordPatrolBriefing,
  updateCrawlTargetState,
  type PatrolBriefingTargetItem
} from './supabase';
import type { CrawlTarget, Env } from './types';

function parseCliArgs(argv: string[]): {
  sigungu?: string;
  targetId?: string;
  finalizeBlog?: boolean;
  koreanRelay: boolean;
  force: boolean;
} {
  let sigungu: string | undefined;
  let targetId: string | undefined;
  let finalizeBlog: boolean | undefined;
  let koreanRelay = false;
  let force = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--sigungu=')) {
      sigungu = arg.slice('--sigungu='.length).trim() || undefined;
    } else if (arg === '--sigungu' && argv[i + 1]) {
      sigungu = argv[++i].trim() || undefined;
    } else if (arg.startsWith('--target-id=')) {
      targetId = arg.slice('--target-id='.length).trim() || undefined;
    } else if (arg === '--target-id' && argv[i + 1]) {
      targetId = argv[++i].trim() || undefined;
    } else if (arg === '--finalize-blog') {
      finalizeBlog = true;
    } else if (arg === '--no-finalize-blog') {
      finalizeBlog = false;
    } else if (arg === '--korean-relay') {
      koreanRelay = true;
    } else if (arg === '--force') {
      force = true;
    }
  }

  return { sigungu, targetId, finalizeBlog, koreanRelay, force };
}

function isKstAfternoonBlogWindow(date = new Date()): boolean {
  const kstHour = new Date(date.getTime() + 9 * 60 * 60 * 1000).getUTCHours();
  return kstHour >= 16 && kstHour < 20;
}

function cleanSuccessItemTitle(rawTitle: string | null): string | null {
  if (!rawTitle) return null;
  const trimmed = rawTitle.trim();
  if (trimmed.startsWith('[예비순찰대 필요]') || trimmed.startsWith('[예비순찰대 완료]')) {
    const stripped = trimmed.replace(/^\[예비순찰대 (?:필요|완료)\]\s*/g, '').trim();
    if (!stripped || stripped.startsWith('본순찰대 접속 실패')) {
      return null;
    }
    return stripped;
  }
  return trimmed;
}

const hostQueue = new Map<string, Promise<void>>();
const SAME_HOST_DELAY_MS = 1500;

/**
 * 같은 지자체·기관 서버에 여러 게시판을 연속 요청할 때 최소 간격을 두어 응답 지연·차단을 예방한다.
 */
async function waitForHostSlot(targetUrl: string): Promise<void> {
  let host = '';
  try {
    host = new URL(targetUrl).hostname;
  } catch {
    return;
  }
  if (!host) return;

  const prev = hostQueue.get(host) ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  hostQueue.set(host, next);

  await prev;
  setTimeout(release, SAME_HOST_DELAY_MS);
}

async function runSingleTarget(
  env: Env,
  target: CrawlTarget,
  maxNewPosts: number
): Promise<{ ok: boolean; created: number; skippedByHash: number; errorReason?: string }> {
  const nowIso = new Date().toISOString();
  try {
    if (target.source_type === 'API_GOV24') {
      const result = await collectFromGov24Api(env, target, maxNewPosts);
      await updateCrawlTargetState(env, target.id, {
        last_item_title: cleanSuccessItemTitle(result.latestTitle),
        fail_count: 0,
        status: 'active',
        last_checked_at: nowIso
      });
      return { ok: true, created: result.created, skippedByHash: 0 };
    }

    if (target.source_type === 'API_WELFARE') {
      const result = await collectFromWelfareApi(env, target, maxNewPosts);
      await updateCrawlTargetState(env, target.id, {
        last_item_title: cleanSuccessItemTitle(result.latestTitle),
        fail_count: 0,
        status: 'active',
        last_checked_at: nowIso
      });
      return { ok: true, created: result.created, skippedByHash: 0 };
    }

    await waitForHostSlot(target.target_url);
    const result = await collectFromWebBoard(env, target, maxNewPosts);
    await updateCrawlTargetState(env, target.id, {
      last_page_hash: result.pageHash,
      last_item_title: cleanSuccessItemTitle(result.latestTitle),
      fail_count: 0,
      status: 'active',
      last_checked_at: nowIso
    });
    return {
      ok: true,
      created: result.created,
      skippedByHash: result.skippedByHash ? 1 : 0
    };
  } catch (err) {
    const errMessage = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      created: 0,
      skippedByHash: 0,
      errorReason: errMessage
    };
  }
}

async function main(): Promise<void> {
  installTolerantGetFetch();
  loadDevVarsIfPresent();
  const env = buildEnvFromProcess();

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.GEMINI_API_KEY) {
    throw new Error('필수 환경 변수(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY)가 없습니다.');
  }

  const { sigungu, targetId, finalizeBlog: cliFinalize, koreanRelay, force } = parseCliArgs(process.argv.slice(2));

  // 다른 컴퓨터(회사/집)에서 이미 최근에 순찰을 마쳤는지 확인하여 중복 실행 및 리소스/비용 낭비 방지 (단일 타겟 재순찰은 제외)
  if (!force && !sigungu && !targetId) {
    const recent = await checkRecentPatrolCompleted(env, {
      patrolType: koreanRelay ? 'reserve' : 'main',
      maxAgeMinutes: 60
    });
    if (recent.completed && recent.row) {
      console.log(
        `[울동네 순찰 자동 건너뛰기] 약 ${recent.elapsedMinutes}분 전에 다른 컴퓨터(기지)에서 이번 회차 순찰이 이미 완료되었습니다.\n` +
        `  - 순찰 회차: ${recent.row.patrol_date} (${recent.row.slot})\n` +
        `  - 점검 기관: ${recent.row.checked_count}곳 (새글: ${recent.row.created_posts}건)\n` +
        `  - 중복 실행 및 비용 절약을 위해 이번 회차는 안전하게 종료합니다. (수동 강제 실행 시: --force)`
      );
      return;
    }
  }

  const shouldFinalizeBlog = (koreanRelay || targetId) ? false : (cliFinalize ?? isKstAfternoonBlogWindow());
  const maxNewPosts = Number(env.MAX_NEW_POSTS_PER_TARGET || '5');
  const roundStartedAt = new Date().toISOString();

  if (shouldFinalizeBlog && !sigungu && !targetId) {
    try {
      const preSummary = await finalizeDailyBlogDrafts(env, { clearRemaining: false });
      console.log('[통합 순찰] 새벽 회차 선제 블로그 초안 보장:', JSON.stringify(preSummary));
    } catch (err) {
      console.warn('[통합 순찰] 선제 블로그 보장 실패 (순찰 후 재시도):', err);
    }
  }

  const targets = targetId
    ? await fetchTargetById(env, targetId)
    : koreanRelay
      ? await fetchKoreanRelayTargets(env)
      : await fetchOldestActiveTargets(env, 5000, roundStartedAt, sigungu);
  console.log(
    `[${targetId ? '울동네 개별 대상 직접 재순찰 출동' : koreanRelay ? '한국 중계 순찰 출동' : '울동네 통합 순찰 출동'}] 대상 ${targets.length}곳${targetId ? ` (ID: ${targetId})` : sigungu ? ` (${sigungu})` : ''}, 블로그마무리=${shouldFinalizeBlog}`
  );

  let createdPosts = 0;
  let skippedByHash = 0;
  const retryQueue: CrawlTarget[] = [];

  const CONCURRENCY = 12;
  for (let i = 0; i < targets.length; i += CONCURRENCY) {
    const chunk = targets.slice(i, i + CONCURRENCY);
    await Promise.all(
      chunk.map(async (target) => {
        const res = await runSingleTarget(env, target, maxNewPosts);
        if (res.ok) {
          createdPosts += res.created;
          skippedByHash += res.skippedByHash;
          if (res.created > 0) {
            console.log(`  [새 글 +${res.created}] ${target.org_name}`);
          }
        } else {
          retryQueue.push(target);
        }
      })
    );
    const done = Math.min(i + CONCURRENCY, targets.length);
    if (done % 80 === 0 || done === targets.length) {
      console.log(`  진행 현황: ${done}/${targets.length} (새글=${createdPosts}, 재시도대기=${retryQueue.length})`);
    }
  }

  // 일시적 지연이나 접속 오류 난 곳은 끝난 직후 1회 자동 재시도해 별도 예비순찰 대기 없이 즉시 수습
  const problemTargets: PatrolBriefingTargetItem[] = [];
  if (retryQueue.length > 0) {
    console.log(`[통합 순찰 2차 재확인] 지연·오류 ${retryQueue.length}곳 즉시 재점검`);
    const RETRY_CONCURRENCY = 4;
    for (let i = 0; i < retryQueue.length; i += RETRY_CONCURRENCY) {
      const chunk = retryQueue.slice(i, i + RETRY_CONCURRENCY);
      await Promise.all(
        chunk.map(async (target) => {
          const res = await runSingleTarget(env, target, maxNewPosts);
          if (res.ok) {
            createdPosts += res.created;
            skippedByHash += res.skippedByHash;
            if (res.created > 0) {
              console.log(`  [재확인 새 글 +${res.created}] ${target.org_name}`);
            }
          } else {
            const reason = res.errorReason ?? '접속 실패';
            const isInvalidBoard = reason.startsWith('[주소 점검 필요]');
            const nextFailCount = (target.fail_count ?? 0) + 1;
            const nextStatus =
              target.status === 'error' || isInvalidBoard || nextFailCount >= 3 ? 'error' : 'active';
            await updateCrawlTargetState(env, target.id, {
              last_item_title: reason.slice(0, 120),
              fail_count: nextFailCount,
              status: nextStatus,
              last_checked_at: new Date().toISOString()
            });
            problemTargets.push({
              org_name: target.org_name,
              region_sido: target.region_sido,
              region_sigungu: target.region_sigungu,
              target_url: target.target_url,
              reason: reason.slice(0, 120)
            });
          }
        })
      );
    }
  }

  const successCount = Math.max(0, targets.length - problemTargets.length);
  if (!sigungu && !targetId && targets.length > 0) {
    await recordPatrolBriefing(env, {
      patrolType: koreanRelay ? 'reserve' : 'main',
      roundStartedAt,
      checkedCount: targets.length,
      successCount,
      createdPosts,
      problemTargets
    });
  }

  let blogSummary: unknown;
  if (shouldFinalizeBlog && !sigungu && !targetId) {
    blogSummary = await finalizeDailyBlogDrafts(env, { clearRemaining: true });
    try {
      const cleanedCount = await cleanupOldWelfarePosts(env);
      if (cleanedCount > 0) {
        console.log(`[통합 순찰 자동 청소] 오래된·마감된 일반 앱 소식 ${cleanedCount}건 정리`);
      }
    } catch (err) {
      console.warn('[통합 순찰 자동 청소 실패]', err);
    }
  }

  console.log(
    '[울동네 통합 순찰 완료]',
    JSON.stringify({
      checkedTargets: targets.length,
      successCount,
      createdPosts,
      skippedByHash,
      failedCount: problemTargets.length,
      blogSummary
    })
  );
}

main().catch((err) => {
  console.error('[울동네 통합 순찰 오류]', err);
  process.exit(1);
});
