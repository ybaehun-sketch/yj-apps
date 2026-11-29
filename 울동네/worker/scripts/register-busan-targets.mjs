import fs from 'node:fs';
import path from 'node:path';

const devVarsPath = path.resolve('worker', '.dev.vars');
const content = fs.readFileSync(devVarsPath, 'utf8');
let url = '', key = '';
for (const line of content.split(/\r?\n/)) {
  const m1 = line.match(/^SUPABASE_URL=["']?([^"'\s]+)/);
  if (m1) url = m1[1];
  const m2 = line.match(/^SUPABASE_SERVICE_ROLE_KEY=["']?([^"'\s]+)/);
  if (m2) key = m2[1];
}

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': 'application/json'
};

// 1. 부산 16개 구·군 기본 정보
const busanDistricts = [
  { name: '강서구', code: '26440', familySub: 'bsgangseo' },
  { name: '금정구', code: '26410', familySub: 'geumjeong' },
  { name: '기장군', code: '26710', familySub: 'gijang' },
  { name: '남구', code: '26290', familySub: 'bsnamgu' },
  { name: '동구', code: '26170', familySub: 'bsdonggu' },
  { name: '동래구', code: '26260', familySub: 'dongraegu' },
  { name: '부산진구', code: '26230', familySub: 'busanjin' },
  { name: '북구', code: '26320', familySub: 'bsbukgu' },
  { name: '사상구', code: '26530', familySub: 'sasang' },
  { name: '사하구', code: '26380', familySub: 'saha' },
  { name: '서구', code: '26140', familySub: 'bsseogu' },
  { name: '수영구', code: '26500', familySub: 'suyeong' },
  { name: '연제구', code: '26470', familySub: 'yeonje' },
  { name: '영도구', code: '26200', familySub: 'yeongdo' },
  { name: '중구', code: '26110', familySub: 'bsjunggu' },
  { name: '해운대구', code: '26350', familySub: 'haeundae' }
];

// 2. 구청 새소식 & 타기관소식 매핑
const districtBoards = {
  강서구: {
    news: 'https://www.bsgangseo.go.kr/portal/board/post/list.do?bcIdx=500&mid=0501010000',
    other: 'https://www.bsgangseo.go.kr/portal/board/post/list.do?bcIdx=502&mid=0501030000'
  },
  금정구: {
    news: 'https://www.geumjeong.go.kr/board/list.geumj?boardId=BBS_0000004&menuCd=DOM_000000124002001000',
    other: 'https://www.geumjeong.go.kr/board/list.geumj?boardId=BBS_0000010&menuCd=DOM_000000124002007000'
  },
  기장군: {
    news: 'https://www.gijang.go.kr/board/list.gijang?boardId=BBS_0000127&menuCd=DOM_000000704001000000',
    other: 'https://www.gijang.go.kr/index.gijang?menuCd=DOM_000000202001001000'
  },
  남구: {
    news: 'https://www.bsnamgu.go.kr/board/list.namgu?boardId=BBS_0000001',
    other: 'https://www.bsnamgu.go.kr/board/list.namgu?boardId=BBS_0000030'
  },
  동구: {
    news: 'https://www.bsdonggu.go.kr/board/list.donggu?boardId=BBS_0000001',
    other: 'https://www.bsdonggu.go.kr/board/list.donggu?boardId=BBS_0000002'
  },
  동래구: {
    news: 'https://www.dongnae.go.kr/board/list.dongnae?boardId=BBS_0000001',
    other: 'https://www.dongnae.go.kr/board/list.dongnae?boardId=BBS_0000003'
  },
  부산진구: {
    news: 'https://www.busanjin.go.kr/board/list.busanjin?boardId=BBS_0000009&menuCd=DOM_000000110001001000',
    other: 'https://www.busanjin.go.kr/board/list.busanjin?boardId=BBS_0000010'
  },
  북구: {
    news: 'https://www.bsbukgu.go.kr/board/list.bsbukgu?boardId=BBS_0000023&menuCd=DOM_000000105001001000',
    other: 'https://www.bsbukgu.go.kr/board/list.bsbukgu?boardId=BBS_0000027&menuCd=DOM_000000105001008000'
  },
  사상구: {
    news: 'https://www.sasang.go.kr/board/list.sasang?boardId=BBS_0000001&menuCd=DOM_000000104008001000',
    other: 'https://www.sasang.go.kr/news/index.sasang?cpath='
  },
  사하구: {
    news: 'https://www.saha.go.kr/portal/bbs/list.do?ptIdx=22&mId=0301010000',
    other: 'https://www.saha.go.kr/portal/bbs/list.do?ptIdx=23&mId=0301020000'
  },
  서구: {
    news: 'https://www.bsseogu.go.kr/board/list.bsseogu?boardId=BBS_0000002',
    other: 'https://www.bsseogu.go.kr/board/list.bsseogu?boardId=BBS_0000003'
  },
  수영구: {
    news: 'https://www.suyeong.go.kr/board/list.suyeong?boardId=BBS_0000001&menuCd=DOM_000000103001001000',
    other: 'https://www.suyeong.go.kr/index.suyeong?menuCd=DOM_000000103001002001'
  },
  연제구: {
    news: 'https://www.yeonje.go.kr/portal/bbs/list.do?ptIdx=10&mId=0201010000',
    other: 'https://www.yeonje.go.kr/portal/bbs/list.do?ptIdx=11&mId=0201020000'
  },
  영도구: {
    news: 'https://www.yeongdo.go.kr/00000/00007/00008.web',
    other: 'https://www.yeongdo.go.kr/00000/00007/00019.web'
  },
  중구: {
    news: 'https://www.bsjunggu.go.kr/board/list.junggu?boardId=BBS_0000001',
    other: 'https://www.bsjunggu.go.kr/board/list.junggu?boardId=BBS_0000002'
  },
  해운대구: {
    news: 'https://www.haeundae.go.kr/board/list.do?boardId=BBS_0000092&menuCd=DOM_000000102001001000',
    other: 'https://www.haeundae.go.kr/index.do?menuCd=DOM_000000102001002000'
  }
};

// 3. 기존 등록 타겟 조회
const existingRes = await fetch(`${url}/rest/v1/uldongne_crawl_targets?region_sido=eq.${encodeURIComponent('부산광역시')}&limit=300`, { headers });
const existingRows = await existingRes.json();
const existingMap = new Map();
for (const r of existingRows) {
  existingMap.set(r.target_url, r);
}

const targetsToInsert = [];

for (const dist of busanDistricts) {
  // 1) 가족센터 공지사항
  const famNoticeUrl = `https://${dist.familySub}.familynet.or.kr/center/lay1/bbs/S295T311C312/A/6/list.do`;
  if (!existingMap.has(famNoticeUrl)) {
    targetsToInsert.push({
      region_sido: '부산광역시',
      region_sigungu: dist.name,
      region_code: dist.code,
      org_name: `${dist.name}가족센터 공지사항`,
      source_type: 'FAMILYNET',
      target_url: famNoticeUrl,
      status: 'active'
    });
  }

  // 2) 가족센터 프로그램홍보
  const famProgUrl = `https://${dist.familySub}.familynet.or.kr/center/lay1/program/S295T322C449/receipt/list.do`;
  if (!existingMap.has(famProgUrl)) {
    targetsToInsert.push({
      region_sido: '부산광역시',
      region_sigungu: dist.name,
      region_code: dist.code,
      org_name: `${dist.name}가족센터 프로그램홍보`,
      source_type: 'FAMILYNET',
      target_url: famProgUrl,
      status: 'active'
    });
  }

  // 3) 구청 새소식
  const boardInfo = districtBoards[dist.name];
  if (boardInfo?.news && !existingMap.has(boardInfo.news)) {
    targetsToInsert.push({
      region_sido: '부산광역시',
      region_sigungu: dist.name,
      region_code: dist.code,
      org_name: `${dist.name} 새소식`,
      source_type: 'WEB_BOARD',
      target_url: boardInfo.news,
      status: 'active'
    });
  }

  // 4) 구청 타기관소식
  if (boardInfo?.other && !existingMap.has(boardInfo.other)) {
    targetsToInsert.push({
      region_sido: '부산광역시',
      region_sigungu: dist.name,
      region_code: dist.code,
      org_name: `${dist.name} 타기관소식`,
      source_type: 'WEB_BOARD',
      target_url: boardInfo.other,
      status: 'active'
    });
  }
}

console.log(`[부산광역시 신규 등록 대상] 총 ${targetsToInsert.length}곳 (기존 등록: ${existingRows.length}곳)`);

if (targetsToInsert.length > 0) {
  const insertRes = await fetch(`${url}/rest/v1/uldongne_crawl_targets`, {
    method: 'POST',
    headers: {
      ...headers,
      Prefer: 'return=representation'
    },
    body: JSON.stringify(targetsToInsert)
  });

  if (!insertRes.ok) {
    console.error('등록 실패:', insertRes.status, await insertRes.text());
  } else {
    const inserted = await insertRes.json();
    console.log(`✅ [등록 완료] ${inserted.length}곳 신규 적재 성공!`);
    for (const item of inserted) {
      console.log(`  + [${item.region_sigungu}] ${item.org_name} (${item.source_type})`);
    }
  }
}
