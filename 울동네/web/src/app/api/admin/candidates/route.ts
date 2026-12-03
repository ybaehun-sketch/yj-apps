import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  fetchCrawlTargetCandidatesAdmin,
  saveCrawlTargetCandidatesAdmin
} from '@/lib/candidates';
import {
  createCrawlTargetAdmin,
  deleteCrawlTargetAdmin,
  fetchCrawlTargetsAdmin,
  findRegionCodeAdmin
} from '@/lib/supabase';

function normalizeUrlKey(url: string): string {
  return url
    .trim()
    .replace(/^http:\/\//i, 'https://')
    .replace(/\/+$/, '');
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
  }

  const [candidates, targets] = await Promise.all([
    fetchCrawlTargetCandidatesAdmin(),
    fetchCrawlTargetsAdmin()
  ]);

  const existingUrls = new Set(targets.map((t) => normalizeUrlKey(t.target_url)));
  const enriched = candidates.map((c) => ({
    ...c,
    already_registered: existingUrls.has(normalizeUrlKey(c.target_url))
  }));

  return NextResponse.json({
    ok: true,
    candidates: enriched
  });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
  }

  const body = (await request.json()) as {
    action?: 'approve' | 'approve_bulk' | 'reject' | 'reset';
    id?: string;
    ids?: string[];
  };

  const action = body.action;
  const targetIds = new Set<string>(
    Array.isArray(body.ids) ? body.ids : body.id ? [body.id] : []
  );

  if (!action || targetIds.size === 0) {
    return NextResponse.json({ error: '처리할 후보와 작업을 지정해 주세요.' }, { status: 400 });
  }

  const candidates = await fetchCrawlTargetCandidatesAdmin();

  if (action === 'reject' || action === 'reset') {
    const nextStatus = action === 'reject' ? 'rejected' : 'pending';
    const removedTargetIds: string[] = [];

    if (action === 'reset') {
      const approvedToRevert = candidates.filter(
        (c) => targetIds.has(c.id) && c.status === 'approved'
      );
      if (approvedToRevert.length > 0) {
        const revertUrls = new Set(
          approvedToRevert.map((c) => normalizeUrlKey(c.target_url))
        );
        const existingTargets = await fetchCrawlTargetsAdmin();
        for (const t of existingTargets) {
          if (revertUrls.has(normalizeUrlKey(t.target_url))) {
            await deleteCrawlTargetAdmin(t.id);
            removedTargetIds.push(t.id);
          }
        }
      }
    }

    const updated = candidates.map((c) =>
      targetIds.has(c.id)
        ? {
            ...c,
            status: nextStatus as 'rejected' | 'pending',
            ...(action === 'reset' && c.status === 'approved'
              ? { already_registered: false }
              : {})
          }
        : c
    );
    await saveCrawlTargetCandidatesAdmin(updated);
    return NextResponse.json({ ok: true, candidates: updated, removedTargetIds });
  }

  // approve or approve_bulk
  let approvedCount = 0;
  let skippedDuplicateCount = 0;
  const approvedSet = new Set<string>();
  const approvedTargets: Awaited<ReturnType<typeof createCrawlTargetAdmin>>[] = [];

  for (const cand of candidates) {
    if (!targetIds.has(cand.id)) continue;
    try {
      const regionCode =
        cand.region_code && cand.region_code !== '00000'
          ? cand.region_code
          : await findRegionCodeAdmin(cand.region_sido, cand.region_sigungu);

      const created = await createCrawlTargetAdmin({
        region_sido: cand.region_sido,
        region_sigungu: cand.region_sigungu,
        region_code: regionCode,
        org_name: cand.org_name,
        source_type: cand.source_type,
        target_url: cand.target_url
      });
      approvedTargets.push(created);
      approvedCount++;
      approvedSet.add(cand.id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('409') || msg.includes('23505') || msg.includes('duplicate key')) {
        skippedDuplicateCount++;
        approvedSet.add(cand.id);
      }
    }
  }

  const updated = candidates.map((c) =>
    approvedSet.has(c.id)
      ? { ...c, status: 'approved' as const, already_registered: true }
      : c
  );
  await saveCrawlTargetCandidatesAdmin(updated);

  return NextResponse.json({
    ok: true,
    approvedCount,
    skippedDuplicateCount,
    approvedTargets,
    candidates: updated
  });
}
