import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import crypto from 'crypto';

const execFileAsync = promisify(execFile);

const vars = {};
for (const line of fs.readFileSync('d:/projects/비밀키/울동네/worker/.dev.vars', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) vars[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}

const SUPABASE_URL = vars.SUPABASE_URL.replace(/\/$/, '');
const SERVICE_KEY = vars.SUPABASE_SERVICE_ROLE_KEY;
const SB_HEADERS = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`
};

const INCLUDE_KEYWORDS = [
  { word: '타기관소식', weight: 10 },
  { word: '유관기관', weight: 10 },
  { word: '새소식', weight: 10 },
  { word: '공지사항', weight: 10 },
  { word: '프로그램홍보', weight: 10 },
  { word: '프로그램 홍보', weight: 10 },
  { word: '프로그램안내', weight: 10 },
  { word: '프로그램 안내', weight: 10 },
  { word: '프로그램신청', weight: 10 },
  { word: '프로그램 신청', weight: 10 },
  { word: '시정소식', weight: 9 },
  { word: '군정소식', weight: 9 },
  { word: '구정소식', weight: 9 },
  { word: '알림마당', weight: 8 },
  { word: '고시공고', weight: 6 },
  { word: '고시·공고', weight: 6 },
  { word: '고시/공고', weight: 6 },
  { word: '교육·문화', weight: 6 },
  { word: '교육문화', weight: 6 },
  { word: '복지', weight: 6 },
  { word: '일자리', weight: 6 },
  { word: '지원', weight: 5 },
  { word: '모집', weight: 5 },
  { word: '소식', weight: 4 },
  { word: '공고', weight: 3 },
  { word: '행사', weight: 3 }
];

const EXCLUDE_MENU_RE =
  /로그인|회원가입|오시는길|찾아오시는|조직도|청사안내|인사말|연혁|개인정보|사이트맵|이메일|저작권|의회|운동장|체육관|사용료|주차|화장장|장례|자유게시판|질문|Q&A|FAQ|갤러리|포토|사진|동영상|유튜브|인스타|페이스북|블로그|더보기|바로가기|입찰|분묘|수의계약|문화관광|연간일정|캘린더|달력|설문|만족도|공동육아나눔터/i;

const ADMIN_TITLE_RE =
  /세입|세출|결산|추경|추가경정|업무추진비|정관|운영규정|운영위원회|감사결과|입찰|수의계약|용역|공사|물품구매|인사발령|공시송달|과태료|체납|주정차|분묘|불법광고|압류/i;

const BENEFIT_TITLE_RE =
  /지원|모집|신청|접수|교육|강좌|특강|체험|캠프|상담|나눔|행사|축제|프로그램|장학|바우처|수당|돌봄|부모|가족|아동|청소년|청년|어르신|다문화|소상공인|일자리|건강|무료|안내|선착순|할인|혜택|취업|창업/i;

const NAV_NOISE_RE =
  /^(더보기|목록|이전|다음|처음|끝|검색|로그인|회원가입|홈|공지사항|새소식|전체|닫기|확인|취소|바로가기|첨부파일|다운로드|인쇄)$/i;

const INDIVIDUAL_POST_URL_RE =
  /(?:view\.do|selectBbsNttView|BoardView|boardView|bbsView|Detail\.do|[?&](?:nttNo|nttId|article_seq|articleSeq|boardSeq|bbsSeq|ntatcSeq|pst_sn|bIdx|wr_id|contentId)=|[?&](?:act|mode|cmd)=view\b|[?&]seq=\d+)/i;

function cleanText(raw) {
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

async function fetchHtmlWithFallback(targetUrl) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8'
      }
    });
    clearTimeout(timer);
    if (res.ok) return await res.text();
    if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('HTTP 5')) throw err;
  }

  const curlBin = process.platform === 'win32' ? 'curl.exe' : 'curl';
  const { stdout } = await execFileAsync(
    curlBin,
    ['-s', '-L', '-k', '--max-time', '10', '-A', 'Mozilla/5.0', targetUrl],
    { maxBuffer: 4 * 1024 * 1024 }
  );
  if (!stdout || stdout.trim().length < 50) throw new Error('Empty');
  return stdout;
}

function extractBoardPostTitles(html) {
  const candidates = [];
  const seen = new Set();
  const pushTitle = (raw) => {
    const t = cleanText(raw);
    if (t.length < 6 || t.length > 110) return;
    if (NAV_NOISE_RE.test(t)) return;
    if (/^\d{4}[-./]\d{1,2}[-./]\d{1,2}$/.test(t)) return;
    if (/^(공지|새글|NEW|첨부|번호|제목|작성자|등록일|조회)$/i.test(t)) return;
    if (seen.has(t)) return;
    seen.add(t);
    candidates.push(t);
  };

  const tbodyMatch = html.match(/<tbody[\s\S]*?<\/tbody>/gi);
  if (tbodyMatch) {
    for (const tbody of tbodyMatch) {
      for (const m of tbody.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) pushTitle(m[1]);
      if (candidates.length === 0) {
        for (const m of tbody.matchAll(/<td\b[^>]*class=["'][^"']*(?:subject|title|tit|left)[^"']*["'][^>]*>([\s\S]*?)<\/td>/gi)) {
          pushTitle(m[1]);
        }
      }
    }
  }

  if (candidates.length < 3) {
    for (const block of html.matchAll(/<(?:ul|div)\b[^>]*class=["'][^"']*(?:board|bbs|list|program|recruit|notice)[^"']*["'][^>]*>([\s\S]*?)<\/(?:ul|div)>/gi)) {
      for (const m of block[1].matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) pushTitle(m[1]);
      if (candidates.length >= 12) break;
    }
  }

  if (candidates.length < 3) {
    for (const m of html.matchAll(/<a\b[^>]*href=["'][^"']*(?:view\.do|Detail|nttNo|article_seq|boardSeq|seq=|bbsId)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      pushTitle(m[1]);
      if (candidates.length >= 12) break;
    }
  }

  return candidates.slice(0, 12);
}

function evaluateBoardContent(boardUrl, html, menuLabel) {
  if (!html || html.length < 400) return { valid: false, score: -1, sampleTitles: [] };
  if (/존재하지 않|잘못된 접근|권한이 없|페이지를 찾을 수 없/i.test(html.slice(0, 3000))) {
    return { valid: false, score: -1, sampleTitles: [] };
  }
  const titles = extractBoardPostTitles(html);
  if (titles.length === 0) return { valid: false, score: -1, sampleTitles: [] };

  let benefitCount = 0;
  let adminCount = 0;
  for (const t of titles) {
    if (BENEFIT_TITLE_RE.test(t)) benefitCount++;
    if (ADMIN_TITLE_RE.test(t)) adminCount++;
  }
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
  return { valid: score > 0, score, sampleTitles: titles.slice(0, 3) };
}

function scoreAnchor(text, href) {
  if (!text || text.length < 2 || text.length > 35) return 0;
  if (EXCLUDE_MENU_RE.test(text)) return 0;
  if (INDIVIDUAL_POST_URL_RE.test(href)) return 0;
  if (href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) {
    return 0;
  }
  let score = 0;
  for (const item of INCLUDE_KEYWORDS) {
    if (text.includes(item.word)) score += item.weight;
  }
  if (/selectBbsNttList|selectEminwonList|boardCnts|bbsArticle|saeolGosi|recruitReceipt\/list\.do|receipt\/list\.do|bbs\/.*\/list\.do|notice|gosi/i.test(href)) {
    score += 4;
  }
  return score;
}

async function discoverForOrigin(origin, isFamilynet) {
  const parsedUrl = new URL(origin);
  const entryUrls = isFamilynet
    ? [`${origin}/center/`]
    : [origin, `${origin}/www/index.do`, `${origin}/portal/main.do`, `${origin}/kor/index.do`, `${origin}/main.do`];

  const rawCandidates = [];
  const seenUrls = new Set();

  for (const entryUrl of entryUrls) {
    let currentUrl = entryUrl;
    let html = '';
    try {
      html = await fetchHtmlWithFallback(currentUrl);
    } catch {
      continue;
    }

    const jsRedirect = html.match(/(?:location\.href|location\.replace)\s*(?:=|\()\s*["']([^"']+)["']/i);
    if (html.length < 3000 && jsRedirect?.[1]) {
      try {
        currentUrl = new URL(jsRedirect[1], currentUrl).toString();
        html = await fetchHtmlWithFallback(currentUrl);
      } catch {}
    }

    const anchorRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = anchorRegex.exec(html)) !== null) {
      const href = m[1].trim().replace(/&amp;/g, '&');
      const text = cleanText(m[2]);
      let absUrl;
      try {
        const u = new URL(href, currentUrl);
        if (u.hostname !== parsedUrl.hostname) continue;
        if (!u.search && (u.pathname === '/' || /\/(main|index)\.(do|jsp|html?|php|asp)$/i.test(u.pathname))) {
          continue;
        }
        absUrl = u.toString().replace(/&+$/, '');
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
          if (/자유|갤러리|자료실|포토|QnA|공동육아나눔터/i.test(text)) continue;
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
    if (rawCandidates.length >= 4) break;
  }

  rawCandidates.sort((a, b) => b.baseScore - a.baseScore);
  const toVerify = rawCandidates.slice(0, 8);
  const verified = [];

  for (let i = 0; i < toVerify.length; i += 4) {
    const chunk = toVerify.slice(i, i + 4);
    const res = await Promise.all(
      chunk.map(async (c) => {
        try {
          const bHtml = await fetchHtmlWithFallback(c.url);
          const ev = evaluateBoardContent(c.url, bHtml, c.label);
          if (!ev.valid) return null;
          return {
            label: c.label,
            url: c.url,
            score: c.baseScore + ev.score,
            sampleTitles: ev.sampleTitles
          };
        } catch {
          return null;
        }
      })
    );
    for (const item of res) if (item) verified.push(item);
  }

  verified.sort((a, b) => b.score - a.score || a.url.length - b.url.length);
  const deduped = [];
  const seenTitleKeys = new Set();
  for (const board of verified) {
    const titleKey = (board.sampleTitles || []).join('|');
    if (titleKey && seenTitleKeys.has(titleKey)) continue;
    if (titleKey) seenTitleKeys.add(titleKey);
    deduped.push(board);
    if (deduped.length >= 3) break;
  }
  return deduped;
}

function normalizeUrlKey(url) {
  return url.trim().replace(/^http:\/\//i, 'https://').replace(/\/+$/, '');
}

async function main() {
  const targetsRes = await fetch(
    `${SUPABASE_URL}/rest/v1/uldongne_crawl_targets?select=region_sido,region_sigungu,region_code,org_name,source_type,target_url&limit=2000`,
    { headers: SB_HEADERS }
  );
  const targets = await targetsRes.json();
  const existingUrls = new Set(targets.map((t) => normalizeUrlKey(t.target_url)));

  // 기존 후보 불러오기 (approved/rejected 상태 보존용)
  let prevMap = new Map();
  try {
    const prevRes = await fetch(`${SUPABASE_URL}/storage/v1/object/uldongne-candidates/candidates.json`, {
      headers: SB_HEADERS
    });
    if (prevRes.ok) {
      const prev = await prevRes.json();
      if (Array.isArray(prev)) {
        for (const p of prev) prevMap.set(normalizeUrlKey(p.target_url), p);
      }
    }
  } catch {}

  const originsMap = new Map();
  for (const t of targets) {
    if (t.source_type !== 'WEB_BOARD' && t.source_type !== 'FAMILYNET') continue;
    try {
      const origin = new URL(t.target_url).origin;
      const isFam = origin.includes('familynet.or.kr');
      const key = `${t.region_code}|${origin}`;
      if (!originsMap.has(key)) {
        originsMap.set(key, {
          region_sido: t.region_sido,
          region_sigungu: t.region_sigungu,
          region_code: t.region_code,
          origin,
          isFamilynet: isFam
        });
      }
    } catch {}
  }

  const jobs = Array.from(originsMap.values());
  console.log(`Total unique origins to scan: ${jobs.length}`);

  const results = [];
  const nowIso = new Date().toISOString();

  for (let i = 0; i < jobs.length; i += 10) {
    const batch = jobs.slice(i, i + 10);
    const batchRes = await Promise.all(
      batch.map(async (job) => {
        const boards = await discoverForOrigin(job.origin, job.isFamilynet).catch(() => []);
        return boards.map((b) => {
          const norm = normalizeUrlKey(b.url);
          const prev = prevMap.get(norm);
          const orgName = job.isFamilynet
            ? `${job.region_sigungu}가족센터 ${b.label}`
            : `${job.region_sigungu} ${b.label}`;
          return {
            id: prev?.id ?? crypto.createHash('md5').update(norm).digest('hex').slice(0, 16),
            region_sido: job.region_sido,
            region_sigungu: job.region_sigungu,
            region_code: job.region_code,
            org_name: orgName,
            source_type: job.isFamilynet ? 'FAMILYNET' : 'WEB_BOARD',
            target_url: b.url,
            sample_titles: b.sampleTitles,
            benefit_score: b.score,
            status: prev?.status ?? 'pending',
            already_registered: existingUrls.has(norm),
            discovered_at: nowIso
          };
        });
      })
    );
    for (const arr of batchRes) results.push(...arr);
    if ((i + 10) % 50 === 0 || i + 10 >= jobs.length) {
      console.log(`Progress: ${Math.min(i + 10, jobs.length)} / ${jobs.length}, found boards: ${results.length}`);
    }
  }

  // URL 중복 제거
  const dedup = new Map();
  for (const r of results) {
    const k = normalizeUrlKey(r.target_url);
    if (!dedup.has(k) || dedup.get(k).benefit_score < r.benefit_score) {
      dedup.set(k, r);
    }
  }
  const finalList = Array.from(dedup.values());

  const saveRes = await fetch(`${SUPABASE_URL}/storage/v1/object/uldongne-candidates/candidates.json`, {
    method: 'POST',
    headers: {
      ...SB_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'x-upsert': 'true'
    },
    body: JSON.stringify(finalList)
  });
  console.log('Saved candidates.json:', saveRes.status, 'total:', finalList.length);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
