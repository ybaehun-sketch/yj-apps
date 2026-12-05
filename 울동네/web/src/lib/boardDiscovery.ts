import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

export interface DiscoveredBoard {
  label: string;
  url: string;
  sourceType: 'WEB_BOARD' | 'FAMILYNET';
  score: number;
  sampleTitles: string[];
}

const INCLUDE_KEYWORDS: Array<{ word: string; weight: number }> = [
  { word: '타기관소식', weight: 10 },
  { word: '타기관', weight: 10 },
  { word: '유관기관', weight: 10 },
  { word: '새소식', weight: 10 },
  { word: '공지사항', weight: 10 },
  { word: '문화행사', weight: 10 },
  { word: '행사안내', weight: 10 },
  { word: '행사소식', weight: 10 },
  { word: '프로그램홍보', weight: 10 },
  { word: '프로그램 홍보', weight: 10 },
  { word: '프로그램안내', weight: 10 },
  { word: '프로그램 안내', weight: 10 },
  { word: '프로그램신청', weight: 10 },
  { word: '프로그램 신청', weight: 10 },
  { word: '정책정보', weight: 9 },
  { word: '상주소식', weight: 9 },
  { word: '시정소식', weight: 9 },
  { word: '군정소식', weight: 9 },
  { word: '구정소식', weight: 9 },
  { word: '알림소식', weight: 9 },
  { word: '알림마당', weight: 8 },
  { word: '고시공고', weight: 7 },
  { word: '고시·공고', weight: 7 },
  { word: '고시/공고', weight: 7 },
  { word: '교육·문화', weight: 6 },
  { word: '교육문화', weight: 6 },
  { word: '복지', weight: 6 },
  { word: '일자리', weight: 6 },
  { word: '지원', weight: 5 },
  { word: '모집', weight: 5 },
  { word: '소식', weight: 4 },
  { word: '공고', weight: 3 },
  { word: '행사', weight: 4 }
];

const PORTAL_ENTRY_RE =
  /누리집|대표\s*홈페이지|시청\s*홈페이지|군청\s*홈페이지|구청\s*홈페이지|생활정보|복지\s*포털|행정\s*포털|메인\s*바로가기/i;

const EXCLUDE_MENU_RE =
  /로그인|회원가입|오시는길|찾아오시는|조직도|청사안내|인사말|연혁|개인정보|사이트맵|이메일|저작권|의회|운동장|체육관|사용료|주차|화장장|장례|자유게시판|질문|Q&A|FAQ|갤러리|포토|사진|동영상|유튜브|인스타|페이스북|블로그|입찰|분묘|수의계약|문화관광|연간일정|캘린더|달력|설문|만족도|공동육아나눔터|사이버상담|고객제안|민원|전화번호|유관기관|공공데이터|기반행정|우수사례|정보공개|부서안내|직원안내|군청안내|시청안내|구청안내|적극행정/i;

const ADMIN_TITLE_RE =
  /세입|세출|결산|추경|추가경정|업무추진비|정관|운영규정|운영위원회|감사결과|입찰|수의계약|용역|공사|물품구매|인사발령|공시송달|과태료|체납|주정차|분묘|불법광고|압류/i;

const BENEFIT_TITLE_RE =
  /지원|모집|신청|접수|교육|강좌|특강|체험|캠프|상담|나눔|행사|축제|프로그램|장학|바우처|수당|돌봄|부모|가족|아동|청소년|청년|어르신|다문화|소상공인|일자리|건강|무료|안내|선착순|할인|혜택|취업|창업/i;

const NAV_NOISE_RE =
  /^(더보기|목록|이전|다음|처음|끝|검색|로그인|회원가입|홈|공지사항|새소식|전체|닫기|확인|취소|바로가기|첨부파일|다운로드|인쇄)$/i;

const INDIVIDUAL_POST_URL_RE =
  /(?:view\.do|selectBbsNttView|BoardView|boardView|bbsView|Detail\.do|[?&](?:nttNo|nttId|article_seq|articleSeq|boardSeq|bbsSeq|ntatcSeq|pst_sn|bIdx|wr_id|contentId)=|[?&](?:act|mode|cmd)=view\b|[?&]seq=\d+)/i;

export async function fetchHtmlWithFallback(targetUrl: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8'
      }
    });
    clearTimeout(timer);
    if (res.ok) {
      return await res.text();
    }
    if (res.status >= 500) {
      throw new Error(`HTTP ${res.status}`);
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('HTTP 5')) {
      throw err;
    }
  }

  const curlBin = process.platform === 'win32' ? 'curl.exe' : 'curl';
  const { stdout } = await execFileAsync(
    curlBin,
    [
      '-s',
      '-L',
      '-k',
      '--max-time',
      '12',
      '-A',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      targetUrl
    ],
    { maxBuffer: 5 * 1024 * 1024 }
  );
  if (!stdout || stdout.trim().length < 50) {
    throw new Error('Empty response');
  }
  return stdout;
}

function cleanText(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&gt;/gi, '>')
    .replace(/&lt;/gi, '<')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractBoardPostTitles(html: string): string[] {
  const candidates: string[] = [];
  const seen = new Set<string>();

  const pushTitle = (raw: string) => {
    const t = cleanText(raw);
    if (t.length < 6 || t.length > 110) return;
    if (NAV_NOISE_RE.test(t)) return;
    if (/^\d{4}[-./]\d{1,2}[-./]\d{1,2}$/.test(t)) return;
    if (/^(공지|새글|NEW|첨부|번호|제목|작성자|등록일|조회)$/i.test(t)) return;
    if (seen.has(t)) return;
    seen.add(t);
    candidates.push(t);
  };

  // 1. <tbody> 내부 링크/제목 셀 우선
  const tbodyMatch = html.match(/<tbody[\s\S]*?<\/tbody>/gi);
  if (tbodyMatch) {
    for (const tbody of tbodyMatch) {
      const aMatches = tbody.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi);
      for (const m of aMatches) {
        pushTitle(m[1]);
      }
      if (candidates.length === 0) {
        const tdMatches = tbody.matchAll(/<td\b[^>]*class=["'][^"']*(?:subject|title|tit|left)[^"']*["'][^>]*>([\s\S]*?)<\/td>/gi);
        for (const m of tdMatches) {
          pushTitle(m[1]);
        }
      }
    }
  }

  // 2. 패밀리넷 / 카드형 / ul-li 게시판 목록
  if (candidates.length < 3) {
    const listBlocks = html.matchAll(
      /<(?:ul|div)\b[^>]*class=["'][^"']*(?:board|bbs|list|program|recruit|notice)[^"']*["'][^>]*>([\s\S]*?)<\/(?:ul|div)>/gi
    );
    for (const block of listBlocks) {
      const links = block[1].matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi);
      for (const m of links) {
        pushTitle(m[1]);
      }
      if (candidates.length >= 12) break;
    }
  }

  // 3. 상세 보기 링크(view.do, nttNo, bbsSeq 등) 기반 추출
  if (candidates.length < 3) {
    const detailLinks = html.matchAll(
      /<a\b[^>]*href=["'][^"']*(?:view\.do|Detail|nttNo|article_seq|boardSeq|seq=|bbsId)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi
    );
    for (const m of detailLinks) {
      pushTitle(m[1]);
      if (candidates.length >= 12) break;
    }
  }

  return candidates.slice(0, 12);
}

export function evaluateBoardContent(
  boardUrl: string,
  html: string,
  menuLabel: string
): { valid: boolean; score: number; sampleTitles: string[] } {
  if (!html || html.length < 400) {
    return { valid: false, score: -1, sampleTitles: [] };
  }
  if (/존재하지 않|잘못된 접근|권한이 없|페이지를 찾을 수 없/i.test(html.slice(0, 3000))) {
    return { valid: false, score: -1, sampleTitles: [] };
  }

  if (EXCLUDE_MENU_RE.test(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '')) {
    return { valid: false, score: -1, sampleTitles: [] };
  }

  // 실제 게시글이 올라오는 게시판은 목록에 작성일(날짜)이 최소 3개 이상 존재함 (정적 제도/안내 페이지 차단)
  const isFamilynetProgram =
    boardUrl.includes('familynet.or.kr') && /recruitReceipt|receipt\/list\.do/i.test(boardUrl);
  const dateMatches = html.match(/(?:202\d|20[01]\d)[./-]\s*\d{1,2}[./-]\s*\d{1,2}/g) ?? [];
  if (!isFamilynetProgram && dateMatches.length < 3) {
    return { valid: false, score: -1, sampleTitles: [] };
  }

  const titles = extractBoardPostTitles(html);
  if (titles.length === 0) {
    return { valid: false, score: -1, sampleTitles: [] };
  }

  let benefitCount = 0;
  let adminCount = 0;
  for (const title of titles) {
    if (BENEFIT_TITLE_RE.test(title)) benefitCount++;
    if (ADMIN_TITLE_RE.test(title)) adminCount++;
  }

  // 예산·결산·입찰 등 행정 서류만 가득하고 주민 혜택 글이 0건이면 제외
  if (benefitCount === 0 && adminCount > 0) {
    return { valid: false, score: -1, sampleTitles: titles.slice(0, 3) };
  }

  let score = benefitCount * 5 - adminCount * 3 + Math.min(titles.length, 6);
  for (const kw of INCLUDE_KEYWORDS) {
    if (menuLabel.includes(kw.word)) {
      score += kw.weight;
      break;
    }
  }

  if (boardUrl.includes('familynet.or.kr') && /recruitReceipt|receipt\/list\.do/i.test(boardUrl)) {
    score += 6;
  }

  return {
    valid: score > 0,
    score,
    sampleTitles: titles.slice(0, 3)
  };
}

function scoreAnchor(text: string, href: string): number {
  if (!text || text.length < 2 || text.length > 35) return 0;
  if (/^(?:더보기|바로가기)$/i.test(text) || EXCLUDE_MENU_RE.test(text)) return 0;
  if (INDIVIDUAL_POST_URL_RE.test(href)) return 0;
  if (
    href.startsWith('javascript:') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:') ||
    href.startsWith('#')
  ) {
    return 0;
  }

  let score = 0;
  for (const item of INCLUDE_KEYWORDS) {
    if (text.includes(item.word)) {
      score += item.weight;
    }
  }
  if (
    /selectBbsNttList|selectEminwonList|boardCnts|bbsArticle|saeolGosi|recruitReceipt\/list\.do|receipt\/list\.do|bbs\/.*\/list\.do|\/page\/\d+\/\d+\.tc|notice|gosi/i.test(
      href
    )
  ) {
    score += 4;
  }
  return score;
}

function refineBoardLabel(rawLabel: string, boardHtml: string, isFamilynet: boolean): string {
  if (isFamilynet) return rawLabel;
  const titleMatch = boardHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!titleMatch?.[1]) return rawLabel;

  const fullTitle = cleanText(titleMatch[1]);
  if (!fullTitle) return rawLabel;

  // ':' 형식 예: "환경과 공지사항 : 고령군"
  const colonParts = fullTitle.split(/\s*:\s*/).map((s) => s.trim()).filter(Boolean);
  if (colonParts.length >= 2 && colonParts[0].includes(rawLabel) && colonParts[0].length <= 28) {
    if (!/(?:시|군|구|청|홈)$/.test(colonParts[0])) {
      return colonParts[0];
    }
  }

  // '>' 또는 '|' 계층형 예: "... > 사회복지과 > 타기관고시공고", "공지사항 목록 | 복지·문화 | 청년 | 칠곡군"
  const isPipeReversed = fullTitle.includes('|') && !fullTitle.includes('>');
  const sep = isPipeReversed ? /\s*\|\s*/ : /\s*(?:>|&gt;)\s*/;
  let parts = fullTitle.split(sep).map((s) => s.replace(/\s*목록$/, '').trim()).filter(Boolean);
  if (isPipeReversed) parts = parts.reverse();

  const genericMenuRe = /^(?:홈|메인|열린군청|열린시정|군청실과|실과|직속기관|사업소|알림마당|소통마당|참여마당|행정정보|군정소식|시정소식|칠곡소식|고령소식|청송소식|예천소식|문경소식|.*(?:시청|군청|구청|누리집)|.*(?:시|군|구))$/;
  const meaningful = parts.filter((p) => p && !genericMenuRe.test(p) && !p.includes(rawLabel) && p.length <= 16);

  if (meaningful.length === 0) return rawLabel;

  // 바로 상위 1~2개 부서/분야명 (예: ['청년', '복지·문화'] 또는 ['사회복지과'])
  const prefixTokens = meaningful.slice(-2);
  const prefix = prefixTokens.join(' ');
  if (!prefix || rawLabel.includes(prefix)) return rawLabel;
  const combined = `${prefix} ${rawLabel}`.trim();
  return combined.length <= 32 ? combined : `${prefixTokens[prefixTokens.length - 1]} ${rawLabel}`.trim();
}

export async function discoverHelpfulBoards(
  rawUrl: string,
  options?: { maxBoards?: number; maxVerify?: number }
): Promise<DiscoveredBoard[]> {
  const maxBoards = options?.maxBoards ?? 10;
  const maxVerify = options?.maxVerify ?? 12;

  const parsedUrl = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
  const isFamilynet = parsedUrl.hostname.includes('familynet.or.kr');

  const candidateEntryUrls = isFamilynet
    ? [`${parsedUrl.origin}/center/`]
    : [parsedUrl.toString()];

  if (!isFamilynet && (parsedUrl.pathname === '/' || parsedUrl.pathname === '')) {
    candidateEntryUrls.push(
      `${parsedUrl.origin}/www/index.do`,
      `${parsedUrl.origin}/www/main.do`,
      `${parsedUrl.origin}/portal/main.do`,
      `${parsedUrl.origin}/kor/index.do`,
      `${parsedUrl.origin}/main.do`,
      `${parsedUrl.origin}/life/`
    );
  }

  const rawCandidates: Array<{ label: string; url: string; baseScore: number }> = [];
  const seenUrls = new Set<string>();
  const visitedEntries = new Set<string>();
  const portalQueue: string[] = [...candidateEntryUrls];

  if (isFamilynet) {
    const standardFamilynetBoards = [
      { label: '가족센터 공지사항', url: `${parsedUrl.origin}/center/lay1/bbs/S295T311C312/A/6/list.do`, baseScore: 16 },
      { label: '가족센터 프로그램홍보', url: `${parsedUrl.origin}/center/lay1/program/S295T322C449/receipt/list.do`, baseScore: 16 },
      { label: '가족센터 프로그램신청', url: `${parsedUrl.origin}/center/lay1/program/S295T322C451/recruitReceipt/list.do`, baseScore: 16 }
    ];
    for (const std of standardFamilynetBoards) {
      seenUrls.add(std.url);
      rawCandidates.push(std);
    }
  }

  let portalHops = 0;
  while (portalQueue.length > 0 && portalHops < 8) {
    const entryUrl = portalQueue.shift()!;
    if (visitedEntries.has(entryUrl)) continue;
    visitedEntries.add(entryUrl);
    portalHops++;

    let currentUrl = entryUrl;
    let html = '';
    try {
      html = await fetchHtmlWithFallback(currentUrl);
    } catch {
      continue;
    }

    const jsRedirect = html.match(/(?:location\.href|location\.replace)\s*(?:=|\()\s*["']([^"']+)["']/i);
    const metaRefresh = html.match(/<meta[^>]*http-equiv\s*=\s*["']?refresh["']?[^>]*content\s*=\s*["'][^"']*url\s*=\s*([^"'\s>;]+)/i);
    const redirectTarget = jsRedirect?.[1] || metaRefresh?.[1];
    if (html.length < 3000 && redirectTarget) {
      try {
        currentUrl = new URL(redirectTarget.trim(), currentUrl).toString();
        html = await fetchHtmlWithFallback(currentUrl);
      } catch {
        // 기존 HTML 유지
      }
    }

    const anchorRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let m: RegExpExecArray | null;
    while ((m = anchorRegex.exec(html)) !== null) {
      const href = m[1].trim().replace(/&amp;/g, '&');
      const rawText = cleanText(m[2]);
      const text = rawText.replace(/\s*(?:더보기|바로가기)\s*$/, '').trim() || rawText;

      let absUrl: string;
      try {
        const u = new URL(href, currentUrl);
        if (u.hostname !== parsedUrl.hostname) continue;
        absUrl = u.toString().replace(/[?&]+$/, '');

        // 대문 페이지에 '대표 누리집', '시청 홈페이지', '생활정보' 같은 2차 관문이 있으면 큐에 추가
        const nearbyText = html.length < 15000 ? cleanText(html.slice(Math.max(0, m.index - 140), m.index)) : '';
        const portalContext = `${text} ${nearbyText}`.trim();
        const isPortalGatePath = /^\/(?:ko|kr|main|open\.content\/(?:ko|lifelong))\/?$/i.test(u.pathname);
        const isPortalBlocked = /의회|문화관광|유튜브|인스타|페이스북|블로그|로그인|회원가입|입찰|분묘/i.test(portalContext);
        if (
          !isFamilynet &&
          ((PORTAL_ENTRY_RE.test(portalContext) && !isPortalBlocked) || isPortalGatePath) &&
          !visitedEntries.has(absUrl) &&
          portalQueue.length < 10
        ) {
          portalQueue.push(absUrl);
        }

        if (!u.search && (u.pathname === '/' || /\/(main|index)\.(do|jsp|html?|php|asp)$/i.test(u.pathname))) {
          continue;
        }
      } catch {
        continue;
      }

      if (seenUrls.has(absUrl)) continue;
      if (INDIVIDUAL_POST_URL_RE.test(absUrl)) continue;

      let baseScore = scoreAnchor(text, href);
      if (isFamilynet) {
        if (/\/center\/lay1\/program\/[^/]+\/(?:recruitReceipt|receipt)\/list\.do/i.test(absUrl)) {
          baseScore = Math.max(baseScore, 15);
        } else if (/\/center\/lay1\/bbs\/[^/]+\/[^/]+\/\d+\/list\.do/i.test(absUrl)) {
          if (
            EXCLUDE_MENU_RE.test(text) ||
            /상담|제안|자유|갤러리|자료실|포토|QnA|공동육아나눔터/i.test(text) ||
            /\/G\/\d+\/list\.do/i.test(absUrl)
          ) {
            continue;
          }
          baseScore = Math.max(baseScore, 12);
        }
      }

      if (baseScore <= 0) continue;
      seenUrls.add(absUrl);

      rawCandidates.push({
        label: text || (absUrl.includes('recruitReceipt') ? '프로그램안내' : '게시판'),
        url: absUrl,
        baseScore
      });
    }
  }

  rawCandidates.sort((a, b) => b.baseScore - a.baseScore);
  const toVerify = rawCandidates.slice(0, maxVerify);

  const verified: DiscoveredBoard[] = [];
  for (let i = 0; i < toVerify.length; i += 4) {
    const chunk = toVerify.slice(i, i + 4);
    const results = await Promise.all(
      chunk.map(async (cand) => {
        try {
          const boardHtml = await fetchHtmlWithFallback(cand.url);
          const evalRes = evaluateBoardContent(cand.url, boardHtml, cand.label);
          if (!evalRes.valid) return null;
          const refinedLabel = refineBoardLabel(cand.label, boardHtml, isFamilynet);
          return {
            label: refinedLabel,
            url: cand.url,
            sourceType: isFamilynet ? ('FAMILYNET' as const) : ('WEB_BOARD' as const),
            score: cand.baseScore + evalRes.score,
            sampleTitles: evalRes.sampleTitles
          };
        } catch {
          return null;
        }
      })
    );
    for (const r of results) {
      if (r) verified.push(r);
    }
  }

  verified.sort((a, b) => b.score - a.score || a.url.length - b.url.length);
  const deduped: DiscoveredBoard[] = [];
  const seenTitleKeys = new Set<string>();
  for (const board of verified) {
    const titleKey = board.sampleTitles.join('|');
    if (titleKey && seenTitleKeys.has(titleKey)) continue;
    if (titleKey) seenTitleKeys.add(titleKey);
    deduped.push(board);
    if (deduped.length >= maxBoards) break;
  }
  return deduped;
}
