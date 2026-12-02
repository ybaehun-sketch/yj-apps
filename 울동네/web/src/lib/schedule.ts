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

/**
 * 한 줄의 텍스트에서 YYYY-MM-DD 형태의 날짜들을 추출합니다.
 * - 연도가 명시된 날짜(예: 2026. 9. 11., 2026-09-11, 2026년 9월 11일)를 우선 추출
 * - 같은 줄에 연도가 1개 이상 명시된 경우에만, 뒤따르는 월/일 표기(예: ~ 9. 15.)도 해당 연도로 보완
 */
function extractIsoDatesFromLine(line: string): string[] {
  const dates: string[] = [];
  let lastYear: number | null = null;

  // 시간(13:30) 및 전화번호(033-340-2114) 오인 방지: 4자리 연도 + 월 + 일 우선 매칭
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

  // 같은 줄에 기준 연도가 있는 경우, 연도 없는 월.일(~ 9. 15. / ~ 9월 15일)도 추출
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
 * 공고의 마감일(deadline_date) 또는 요약문 내 일정·기간 날짜가 오늘(KST)보다 지났는지 판별합니다.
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

    // 기간(~)이 있는 경우 가장 마지막 날짜를 종료일로 보고 판단
    const maxDate = extracted.reduce((latest, cur) => (cur > latest ? cur : latest), extracted[0]);
    if (maxDate < todayKst) {
      return true;
    }
  }

  return false;
}
