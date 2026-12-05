const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

/**
 * 지자체 사이트 응답 지연에 대비해 브라우저 헤더와 타임아웃을 적용한 안전한 fetch
 */
export async function fetchWithTimeout(
  url: string,
  timeoutMs = 30000,
  init: RequestInit = {}
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers = new Headers(init.headers);
    if (!headers.has('User-Agent')) {
      headers.set('User-Agent', DEFAULT_USER_AGENT);
    }
    if (!headers.has('Accept')) {
      headers.set('Accept', 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8');
    }
    if (!headers.has('Accept-Language')) {
      headers.set('Accept-Language', 'ko-KR,ko;q=0.9,en;q=0.8');
    }

    return await fetch(url, {
      ...init,
      headers,
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * SHA-256 16진수 해시 생성 (페이지 변경 감지 및 external_id 생성용)
 */
export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  const bytes = Array.from(new Uint8Array(digest));
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * HTML에서 본문 컨테이너(<main>, #contents 등)가 있으면 그 시작점부터 잘라
 * 좌측/상단 메뉴가 글자 수 제한(maxChars)을 먼저 차지하지 않도록 함
 */
function narrowToMainContent(html: string): string {
  const priorityPatterns = [
    /<(?:ul|div|section)\b[^>]*\bclass=["'][^"']*\b(?:board_type_wrap|list_type)\b[^"']*["'][^>]*>/i,
    /<table\b[^>]*\bclass=["'][^"']*\btstyle_list\b[^"']*["'][^>]*>/i,
    /<main\b[^>]*>/i,
    /<(?:div|section|article)\b[^>]*\bid=["'][^"']*\b(?:contents?|sub_?contents?|main_?contents?|body_?content)\b[^"']*["'][^>]*>/i,
    /<(?:div|section|article)\b[^>]*\bclass=["'][^"']*\b(?:program--contents|sub_?contents?|main_?contents?|body_?content)\b[^"']*["'][^>]*>/i,
    /<(?:div|section|article)\b[^>]*\bclass=["'](?![^"']*modal-content)[^"']*\bcontents?\b[^"']*["'][^>]*>/i,
  ];
  for (const pattern of priorityPatterns) {
    const mainMatch = html.match(pattern);
    if (mainMatch && mainMatch.index !== undefined) {
      const sliced = html.slice(mainMatch.index);
      if (sliced.length >= 300) {
        return sliced;
      }
    }
  }
  return html;
}

/**
 * HTML에서 불필요한 태그(script/style/header/footer/nav/aside)를 제거하고 순수 텍스트와 링크만 정제
 */
export function extractCleanTextFromHtml(html: string, baseUrl: string, maxChars = 3000): string {
  let scopedHtml = narrowToMainContent(html);
  if (baseUrl.includes('korea.kr')) {
    scopedHtml = scopedHtml.replace(/<span\b[^>]*class=["'][^"']*\blead\b[^"']*["'][^>]*>[\s\S]*?<\/span>/gi, ' ');
  }
  if (baseUrl.includes('mogef.go.kr')) {
    const lastTbodyIdx = scopedHtml.lastIndexOf('<tbody');
    if (lastTbodyIdx > 0) {
      scopedHtml = scopedHtml.slice(lastTbodyIdx);
    }
  }
  let cleaned = scopedHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ');

  // <a> 태그의 href를 텍스트 옆에 보존해 1차 AI가 detail_url을 추출할 수 있도록 함
  cleaned = cleaned.replace(
    /<a\b([^>]*)>([\s\S]*?)<\/a>/gi,
    (_match, attrs: string, inner: string) => {
      const text = inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const hrefMatch = attrs.match(/\bhref=["']([^"']+)["']/i);
      const href = hrefMatch ? hrefMatch[1] : '#';

      // 속초시청 게시판 등 href="#nolink" + data-key / data-seq 형태 지원
      if ((href === '#nolink' || href === '#') && baseUrl.includes('sokcho.go.kr') && text) {
        const keyMatch = attrs.match(/\bdata-key=["'](\d+)["']/i);
        if (keyMatch && baseUrl.includes('/sokchonews/notification')) {
          const u = new URL(baseUrl);
          return ` ${text} [URL:${u.origin}${u.pathname}?notAncmtMgtNo=${keyMatch[1]}] `;
        }
        const seqMatch = attrs.match(/\bdata-seq=["'](\d+)["']/i);
        if (seqMatch) {
          const u = new URL(baseUrl);
          return ` ${text} [URL:${u.origin}${u.pathname}?articleSeq=${seqMatch[1]}] `;
        }
      }

      // 양양군청 게시판 등 href="#a" + onclick="pf_readForm('번호')" 형태 지원
      if (href.startsWith('#') && baseUrl.includes('yangyang.go.kr') && text) {
        const readMatch = attrs.match(/\bonclick=["'][^"']*pf_readForm\(\s*['"]?(\d+)['"]?\s*\)/i);
        if (readMatch) {
          const u = new URL(baseUrl);
          return ` ${text} [URL:${u.origin}${u.pathname}?mode=readForm&articleSeq=${readMatch[1]}] `;
        }
      }

      // 여성가족부 게시판 fn_selectView('bbtSn') 형태 지원
      if (baseUrl.includes('mogef.go.kr') && text) {
        const viewMatch = `${href} ${attrs}`.match(/fn_selectView\(\s*['"]?(\d+)['"]?\s*\)/i);
        if (viewMatch) {
          const u = new URL(baseUrl);
          const detailPath = u.pathname.replace(/\.do$/i, 'd.do');
          const sep = u.search ? `${u.search}&` : '?';
          return ` ${text} [URL:${u.origin}${detailPath}${sep}bbtSn=${viewMatch[1]}] `;
        }
      }

      // 홍성군청 게시판 등 href="#view" + onclick="fn_search_detail('ID')" 형태 지원
      if (href.startsWith('#') && baseUrl.includes('hongseong.go.kr') && text) {
        const detailMatch = attrs.match(/\bonclick=["'][^"']*fn_search_detail\(\s*['"]?([A-Za-z0-9_-]+)['"]?\s*\)/i);
        if (detailMatch) {
          const u = new URL(baseUrl);
          const viewPath = u.pathname.replace(/\/list\.do$/i, '/view.do');
          return ` ${text} [URL:${u.origin}${viewPath}?nttId=${detailMatch[1]}] `;
        }
      }

      // 상주시청 축제·행사 카드형 목록 등 href="javascript:;" + onclick="festivalList.view('ID')" 형태 지원
      if (baseUrl.includes('sangju.go.kr') && text) {
        const festivalMatch = attrs.match(/\bonclick=["'][^"']*festivalList\.view\(\s*['"]?(\d+)['"]?\s*\)/i);
        if (festivalMatch) {
          const u = new URL(baseUrl);
          return ` ${text} [URL:${u.origin}${u.pathname}#fstvlNo=${festivalMatch[1]}] `;
        }
      }

      if (!text || href.startsWith('javascript:') || href.startsWith('#')) {
        return text ? ` ${text} ` : ' ';
      }
      const absUrl = toAbsoluteUrl(href, baseUrl);
      return ` ${text} [URL:${absUrl}] `;
    }
  );

  // 나머지 HTML 태그 제거 및 공백 정리
  cleaned = cleaned
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.slice(0, maxChars);
}

/**
 * 게시판 본문에서 공고 제목 + [URL:...] 쌍만 추려 해시 지문을 생성 (조회수·날짜·방문자수 변동으로 인한 불필요한 AI 재호출 방지)
 */
export function buildBoardListFingerprint(cleanListText: string): string {
  const matches = cleanListText.match(/[^\s[\]]+(?:\s+[^\s[\]]+){0,15}\s+\[URL:[^\]]+\]/g);
  if (matches && matches.length >= 2) {
    return matches.join('\n');
  }
  return cleanListText;
}

/**
 * 상세 페이지 HTML에서 본문 텍스트만 추출 (링크 마커 없이 순수 가독 텍스트)
 */
export function extractDetailBodyText(html: string, maxChars = 5000): string {
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.slice(0, maxChars);
}

export function toAbsoluteUrl(href: string, baseUrl: string): string {
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return href;
  }
}

/**
 * JSON 문자열 내부의 이스케이프되지 않은 제어문자를 안전하게 보정
 */
function sanitizeJsonControlChars(input: string): string {
  let out = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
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
      if (ch === '\n') {
        out += '\\n';
        continue;
      }
      if (ch === '\r') {
        out += '\\r';
        continue;
      }
      if (ch === '\t') {
        out += '\\t';
        continue;
      }
      const code = ch.charCodeAt(0);
      if (code < 0x20) {
        continue;
      }
    }
    out += ch;
  }

  return out;
}

/**
 * LLM 응답에서 마크다운 코드 펜스를 제거하고 안전하게 JSON 파싱
 */
export function parseJsonFromLlm<T>(rawText: string): T {
  const trimmed = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    return JSON.parse(sanitizeJsonControlChars(trimmed)) as T;
  }
}

/**
 * 첨부파일(.hwp, .hwpx, .pdf) 안내 위주 공고인지 판별하는 휴리스틱
 */
export function detectAttachmentOnlyNotice(detailHtml: string, bodyText: string): boolean {
  const hasAttachmentExt = /\.(hwp|hwpx|pdf)\b/i.test(detailHtml);
  const hasShortBody = bodyText.length < 180;
  const mentionsSeeAttachment = /첨부파일\s*(참고|참조|확인)|붙임\s*(문서|파일|참조)/i.test(bodyText);
  return hasAttachmentExt && (hasShortBody || mentionsSeeAttachment);
}

const SUSPICIOUS_BOARD_KEYWORDS =
  /운동장|체육시설|체육관|사용료|수영장|캠핑장|주차장|장례식장|화장장|오시는길|찾아오시는|조직도|청사안내|자유게시판|주민자치센터/;

const ERROR_PAGE_PATTERNS =
  /페이지를\s*찾을\s*수\s*없|존재하지\s*않는\s*페이지|잘못된\s*접근|요청하신\s*페이지|404\s*error|not\s*found|서비스\s*점검\s*중/i;

function stripTagsQuick(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 수집 대상 웹 게시판이 실제 공지·고시·소식 페이지가 맞는지 자가 검증
 * (엉뚱한 시설/자유게시판/메인페이지/오류페이지 오연결 방지)
 */
export function validateBoardPageHtml(
  html: string,
  targetUrl: string,
  orgName: string
): { ok: boolean; reason?: string } {
  try {
    const parsedUrl = new URL(targetUrl);
    const pathname = parsedUrl.pathname;
    const hasBoardQueryParam = /(menu_id|menuid|menuUid|boardUid|menuCd|menucd|boardId|bbsNo|bbsId|bcIdx|mid|key|page_id|p|c|mnNo|ptIdx|contentUid)=/i.test(
      parsedUrl.search
    );
    if (
      !hasBoardQueryParam &&
      (pathname === '/' || /\/(main|index)\.(do|jsp|html?|php|asp)$/i.test(pathname))
    ) {
      return { ok: false, reason: '기관 첫 화면(메인 페이지)으로 연결됨' };
    }
  } catch {
    return { ok: false, reason: '잘못된 형식의 주소' };
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTagsQuick(titleMatch[1]) : '';

  const headings: string[] = [];
  const hRegex = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi;
  let m: RegExpExecArray | null;
  while ((m = hRegex.exec(html)) !== null && headings.length < 5) {
    const t = stripTagsQuick(m[1]);
    if (t && t.length < 80) headings.push(t);
  }
  const combinedTitleAndHeadings = `${title} ${headings.join(' ')}`.trim();

  const bodySample = stripTagsQuick(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  ).slice(0, 800);

  if (ERROR_PAGE_PATTERNS.test(title) || ERROR_PAGE_PATTERNS.test(bodySample)) {
    return { ok: false, reason: '존재하지 않거나 오류 페이지로 연결됨' };
  }

  const suspiciousMatch = title.match(SUSPICIOUS_BOARD_KEYWORDS);
  if (suspiciousMatch && !orgName.includes(suspiciousMatch[0])) {
    return {
      ok: false,
      reason: `엉뚱한 페이지(${title.slice(0, 40) || suspiciousMatch[0]})로 연결됨`
    };
  }

  const hasStructuredTitle = /[-|>|\/]/.test(title);
  if (hasStructuredTitle) {
    if (orgName.includes('고시공고') && !/고시|공고|입찰|입법/.test(combinedTitleAndHeadings)) {
      return {
        ok: false,
        reason: `고시공고가 아닌 페이지(${title.slice(0, 40)})로 연결됨`
      };
    }
    if (
      orgName.includes('공지사항') &&
      !/공지|알림|새소식|소식|뉴스|안내|게시판/.test(combinedTitleAndHeadings)
    ) {
      return {
        ok: false,
        reason: `공지사항이 아닌 페이지(${title.slice(0, 40)})로 연결됨`
      };
    }
  }

  return { ok: true };
}

/**
 * 가족센터 프로그램홍보(/receipt/list.do) 목록 HTML에서 '접수중' 카드만 추출
 * - 접수마감/완료 카드는 제외하여 마감된 행사 수집 및 불필요한 AI 호출 방지
 */
export function filterFamilynetOngoingProgramsHtml(html: string): {
  filteredHtml: string;
  totalCards: number;
  ongoingCards: number;
} {
  const listMarker = '<div class="program_list">';
  const listIdx = html.indexOf(listMarker);
  if (listIdx === -1) {
    return { filteredHtml: html, totalCards: 0, ongoingCards: 0 };
  }

  const section = html.slice(listIdx);
  const cards: string[] = [];
  let cursor = 0;

  while (true) {
    const start = section.indexOf('<li class="clearfix"', cursor);
    if (start === -1) break;

    let depth = 0;
    let pos = start;
    let end = -1;

    while (pos < section.length) {
      const nextOpen = section.indexOf('<li', pos);
      const nextClose = section.indexOf('</li>', pos);
      if (nextClose === -1) break;

      if (nextOpen !== -1 && nextOpen < nextClose) {
        depth++;
        pos = nextOpen + 3;
      } else {
        depth--;
        pos = nextClose + 5;
        if (depth === 0) {
          end = pos;
          break;
        }
      }
    }

    if (end === -1) break;
    cards.push(section.slice(start, end));
    cursor = end;
  }

  if (cards.length === 0) {
    return { filteredHtml: html, totalCards: 0, ongoingCards: 0 };
  }

  const ongoing = cards.filter((card) => {
    const text = stripTagsQuick(card);
    return text.includes('접수중') && !text.includes('접수마감');
  });

  return {
    filteredHtml: `<ul>${ongoing.join('\n')}</ul>`,
    totalCards: cards.length,
    ongoingCards: ongoing.length
  };
}

/**
 * 한국 표준시(KST) 기준 오늘 날짜 (YYYY-MM-DD)
 */
export function getTodayKst(): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function toIsoDate(year: number, month: number, day: number): string | null {
  if (year < 2000 || year > 2100) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function extractIsoDatesFromLine(line: string): string[] {
  const dates: string[] = [];
  let lastYear: number | null = null;

  const fullDateRegex = /(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?/g;
  const fullMatches: Array<{ index: number; end: number; year: number; iso: string }> = [];

  let m: RegExpExecArray | null;
  while ((m = fullDateRegex.exec(line)) !== null) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const iso = toIsoDate(year, month, day);
    if (iso) {
      lastYear = year;
      dates.push(iso);
      fullMatches.push({
        index: m.index,
        end: m.index + m[0].length,
        year,
        iso
      });
    }
  }

  if (lastYear !== null) {
    const shortDateRegex = /(?:~|-|부터|까지|\s)\s*(\d{1,2})\s*(?:[./]|월\s*)\s*(\d{1,2})\s*일?(?!\s*:)/g;
    while ((m = shortDateRegex.exec(line)) !== null) {
      const startIdx = m.index;
      const overlapsFull = fullMatches.some((fm) => startIdx >= fm.index && startIdx < fm.end);
      if (overlapsFull) continue;

      const month = Number(m[1]);
      const day = Number(m[2]);
      const iso = toIsoDate(lastYear, month, day);
      if (iso) {
        dates.push(iso);
      }
    }
  }

  return dates;
}

const SCHEDULE_LINE_PREFIX_REGEX =
  /^\s*(?:[-•*]\s*)?(?:일정|일시|기간|접수|접수기간|모집|모집기간|신청|신청기간|마감|마감일|행사일|운영기간)\s*[:：]/;

const EXPLICIT_CLOSED_TITLE_REGEX = /[\[【(]\s*(?:접수|모집|신청)?\s*(?:마감|종료)\s*[\]】)]/;

/**
 * 공고의 마감일 또는 요약문 내 일정·기간 날짜가 오늘(KST)보다 지났는지 판별합니다.
 */
export function isPostScheduleExpired(
  post: {
    deadline_date?: string | null;
    app_title?: string | null;
    blog_title?: string | null;
    app_summary_3lines?: string | null;
  },
  todayKst: string = getTodayKst()
): boolean {
  if (
    post.deadline_date &&
    /^\d{4}-\d{2}-\d{2}$/.test(post.deadline_date) &&
    post.deadline_date < todayKst
  ) {
    return true;
  }

  const titleText = `${post.app_title ?? ''} ${post.blog_title ?? ''}`.trim();
  if (titleText && EXPLICIT_CLOSED_TITLE_REGEX.test(titleText)) {
    return true;
  }

  const summary = post.app_summary_3lines ?? '';
  if (!summary.trim()) return false;

  const lines = summary.split(/\r?\n/);
  for (const line of lines) {
    const isScheduleLine =
      SCHEDULE_LINE_PREFIX_REGEX.test(line) ||
      /(?:접수마감|모집마감|신청마감|진행종료)/.test(line);

    if (!isScheduleLine) continue;
    if (/(?:상시|연중|수시|미정|추후)/.test(line)) continue;

    const extracted = extractIsoDatesFromLine(line);
    if (extracted.length === 0) continue;

    const maxDate = extracted.reduce((latest, cur) => (cur > latest ? cur : latest), extracted[0]);
    if (maxDate < todayKst) {
      return true;
    }
  }

  return false;
}

const VOLATILE_QUERY_PARAMS = new Set([
  'page',
  'pageindex',
  'cpage',
  'curpage',
  'searchkeyword',
  'searchwrd',
  'searchcnd',
  'searchtype',
  'recordcountperpage'
]);

/**
 * 중복 비교를 위해 URL의 프로토콜/끝슬래시/휘발성 페이지 파라미터를 정규화합니다.
 */
export function normalizeUrlForDedup(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    parsed.protocol = 'https:';
    parsed.hash = '';
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (VOLATILE_QUERY_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    const entries = Array.from(parsed.searchParams.entries()).sort(([a], [b]) => a.localeCompare(b));
    parsed.search = '';
    for (const [k, v] of entries) {
      parsed.searchParams.append(k, v);
    }
    return parsed.toString().replace(/\/+$/, '').toLowerCase();
  } catch {
    return trimmed.replace(/^http:\/\//i, 'https://').replace(/\/+$/, '').toLowerCase();
  }
}

/**
 * 중복 비교를 위해 공고 제목의 공백과 특수문자를 제거해 정규화합니다.
 */
export function normalizeTitleForDedup(title: string): string {
  return (title || '')
    .replace(/\s+/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();
}

/**
 * 게시판 목록 최상단 영역에 직전 수집 최신 제목이 그대로 있고 그 위에 새 링크가 없으면 true (1차 AI 호출 생략용)
 */
export function hasNoNewNoticeAboveLastTitle(cleanListText: string, lastItemTitle: string | null): boolean {
  const normalizedLast = normalizeTitleForDedup(lastItemTitle ?? '');
  if (normalizedLast.length < 4) return false;

  const lines = cleanListText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const matchIndex = lines.findIndex((line) => normalizeTitleForDedup(line).includes(normalizedLast));
  if (matchIndex < 0) return false;
  if (matchIndex === 0) return true;

  const linesAbove = lines.slice(0, matchIndex);
  const hasNonNoticeUrlAbove = linesAbove.some(
    (line) => line.includes('[URL:') && !/(?:^|\s)\[?(?:공지|필독|고정)\]?/.test(line)
  );
  return !hasNonNoticeUrlAbove;
}
