import type { CrawlTargetCandidate } from './types';

const BUCKET_ID = 'uldongne-candidates';
const OBJECT_PATH = 'candidates.json';

function getAdminHeaders(): { baseUrl: string; headers: Record<string, string> } {
  const baseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  if (!baseUrl || !serviceKey) {
    throw new Error('Supabase 환경 변수가 설정되지 않았습니다.');
  }
  return {
    baseUrl: baseUrl.replace(/\/$/, ''),
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`
    }
  };
}

export async function fetchCrawlTargetCandidatesAdmin(): Promise<CrawlTargetCandidate[]> {
  const { baseUrl, headers } = getAdminHeaders();
  const url = `${baseUrl}/storage/v1/object/${BUCKET_ID}/${OBJECT_PATH}`;
  const res = await fetch(url, {
    headers,
    cache: 'no-store'
  });

  if (res.status === 404 || res.status === 400) {
    return [];
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (text.includes('not_found') || text.includes('Object not found')) {
      return [];
    }
    throw new Error(`후보 목록 조회 실패 (${res.status}): ${text}`);
  }

  const data = (await res.json()) as unknown;
  return Array.isArray(data) ? (data as CrawlTargetCandidate[]) : [];
}

export async function saveCrawlTargetCandidatesAdmin(
  candidates: CrawlTargetCandidate[]
): Promise<void> {
  const { baseUrl, headers } = getAdminHeaders();
  const url = `${baseUrl}/storage/v1/object/${BUCKET_ID}/${OBJECT_PATH}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json; charset=utf-8',
      'x-upsert': 'true'
    },
    body: JSON.stringify(candidates)
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`후보 목록 저장 실패 (${res.status}): ${text}`);
  }
}
