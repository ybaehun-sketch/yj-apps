import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { discoverHelpfulBoards } from '@/lib/boardDiscovery';

export type { DiscoveredBoard } from '@/lib/boardDiscovery';

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
  }

  const body = (await request.json()) as { url?: string };
  const rawUrl = body.url?.trim();
  if (!rawUrl) {
    return NextResponse.json({ error: '홈페이지 주소를 입력해 주세요.' }, { status: 400 });
  }

  try {
    new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
  } catch {
    return NextResponse.json({ error: '올바른 홈페이지 주소 형식이 아닙니다.' }, { status: 400 });
  }

  try {
    const boards = await discoverHelpfulBoards(rawUrl, { maxBoards: 12, maxVerify: 12 });
    return NextResponse.json({
      ok: true,
      boards
    });
  } catch {
    return NextResponse.json(
      { error: '홈페이지 접속 시간이 초과되었거나 보안 설정으로 메뉴를 읽지 못했습니다.' },
      { status: 502 }
    );
  }
}
