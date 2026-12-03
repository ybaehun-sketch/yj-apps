import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppInstallBanner } from '@/components/AppInstallBanner';
import { ApplicationChecklist } from '@/components/ApplicationChecklist';
import { DeadlineBadge } from '@/components/DeadlineBadge';
import { ShareButton } from '@/components/ShareButton';
import { SourceLinkWithInterstitial } from '@/components/SourceLinkWithInterstitial';
import { fetchPublishedPostById, fetchRelatedPublishedPosts } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await fetchPublishedPostById(id);
  const fallbackCanonical = `/posts/${encodeURIComponent(id)}`;

  if (!post) {
    return {
      title: '울동네 - 우리 동네 생활·복지·지원금 매거진',
      alternates: {
        canonical: fallbackCanonical
      }
    };
  }

  const displayTitle = post.blog_title || post.app_title;
  const summary = (post.app_summary_3lines || '').replace(/\r?\n/g, ' · ').slice(0, 140);
  const canonicalPath = `/posts/${post.id}`;

  return {
    title: `${displayTitle} | 울동네`,
    description: summary || undefined,
    alternates: {
      canonical: canonicalPath
    },
    openGraph: {
      title: displayTitle,
      description: summary || undefined,
      url: `https://wooldongne.com${canonicalPath}`,
      type: 'article'
    }
  };
}

function splitReadableSentences(text: string): string[] {
  // 마침표/물음표/느낌표 뒤(띄어쓰기 누락 포함)에서 문장을 분리해 어르신도 읽기 편한 호흡으로 줄바꿈
  const parts = text
    .split(/(?<=[다요죠니습까세네군][.!?])\s*|(?<=[!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text];
}

function renderSimpleMarkdown(md: string) {
  const lines = md.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-3" />;
    if (trimmed === '---' || trimmed === '***') {
      return <hr key={idx} className="my-8 border-[#e8eaed]" />;
    }
    if (trimmed.startsWith('### ')) {
      return (
        <h3 key={idx} className="mt-9 mb-3 text-[21px] font-bold leading-snug text-[#202124]">
          {trimmed.replace(/^###\s+/, '')}
        </h3>
      );
    }
    if (trimmed.startsWith('## ')) {
      return (
        <h2
          key={idx}
          className="mt-11 mb-4 border-b border-[#dadce0] pb-2.5 text-[23px] font-bold leading-snug text-[#202124]"
        >
          {trimmed.replace(/^##\s+/, '')}
        </h2>
      );
    }
    if (trimmed.startsWith('# ')) {
      return (
        <h2 key={idx} className="mt-10 mb-4 text-[24px] font-bold leading-snug text-[#202124]">
          {trimmed.replace(/^#\s+/, '')}
        </h2>
      );
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const clean = trimmed.replace(/^[-*]\s+(\[[ xX]\]\s*)?/, '').replace(/\*\*/g, '');
      return (
        <li
          key={idx}
          className="mb-2.5 ml-5 list-disc text-[19px] leading-[1.9] tracking-[0.01em] text-[#202124]"
        >
          {clean}
        </li>
      );
    }
    const clean = trimmed.replace(/\*\*/g, '');
    const sentences = splitReadableSentences(clean);
    return (
      <p
        key={idx}
        className="mb-4 text-[19px] leading-[1.95] tracking-[0.01em] text-[#202124]"
      >
        {sentences.map((sentence, sIdx) => (
          <span key={sIdx} className={sIdx < sentences.length - 1 ? 'mb-2 block' : 'block'}>
            {sentence}
          </span>
        ))}
      </p>
    );
  });
}

function renderSummaryRows(summaryText: string) {
  const lines = summaryText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <dl className="mt-3 divide-y divide-[#e8eaed]">
      {lines.map((line, idx) => {
        const colonIdx = line.indexOf(':');
        if (colonIdx > 0 && colonIdx <= 12) {
          const label = line.slice(0, colonIdx).replace(/^[-*•\s]+/, '').trim();
          const value = line.slice(colonIdx + 1).trim();
          return (
            <div key={idx} className="flex flex-col gap-1.5 py-3 first:pt-1 last:pb-0 sm:flex-row sm:items-baseline sm:gap-4">
              <dt className="w-24 shrink-0 text-[15px] font-bold text-[#1a73e8]">
                {label}
              </dt>
              <dd className="flex-1 text-[17px] leading-[1.7] text-[#202124] sm:text-[18px]">
                {value}
              </dd>
            </div>
          );
        }
        return (
          <div key={idx} className="py-2.5 first:pt-1 last:pb-0">
            <dd className="text-[17px] leading-[1.7] text-[#202124] sm:text-[18px]">
              {line}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export default async function PostDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post = await fetchPublishedPostById(id);

  if (!post) {
    notFound();
  }

  const displayTitle = post.blog_title || post.app_title;
  const regionLabel =
    post.region_sigungu === '전체' ? '전국 공통' : `${post.region_sido} ${post.region_sigungu}`;
  const relatedPosts = await fetchRelatedPublishedPosts({
    excludeId: post.id,
    regionSido: post.region_sido,
    limit: 4
  });

  return (
    <article className="mx-auto max-w-3xl rounded-2xl border border-[#dfe3ea] bg-[#fcfbf8] p-6 shadow-sm sm:p-8">
      <div className="mb-4">
        <Link href="/" className="text-sm font-medium text-[#1a73e8] hover:underline">
          ← 전체 목록으로 돌아가기
        </Link>
      </div>

      <header className="border-b border-[#dadce0] pb-6">
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-[#5f6368]">
          <span className="rounded bg-[#e8f0fe] px-2.5 py-0.5 text-[#1a73e8]">
            {post.region_sigungu === '전체' ? '전국 공통' : `${post.region_sido} ${post.region_sigungu}`}
          </span>
          <span>{post.category}</span>
          <span className="font-semibold">
            <DeadlineBadge deadlineDate={post.deadline_date} prefix="신청 마감:" />
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold leading-snug text-[#202124] sm:text-3xl">
          {post.blog_title || post.app_title}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-[#5f6368]">
          <span>공식 출처: {post.org_name}</span>
          <ShareButton title={displayTitle} variant="inline" />
        </div>
      </header>

      <AppInstallBanner />

      <section className="mt-8 space-y-3">
        {post.blog_content_md
          ? renderSimpleMarkdown(post.blog_content_md)
          : <p className="text-[18px] leading-[1.85] text-[#202124]">{post.app_detail_summary}</p>}
      </section>

      <section className="my-8 rounded-2xl border border-[#dfe3ea] bg-[#f8f9fa] p-5 sm:p-6">
        <div className="border-b border-[#e8eaed] pb-2.5 text-[15px] font-bold text-[#1a73e8]">
          마지막으로 확인하는 핵심 요약
        </div>
        {renderSummaryRows(post.app_summary_3lines)}
      </section>

      <ApplicationChecklist
        regionLabel={regionLabel}
        orgName={post.org_name}
        deadlineDate={post.deadline_date}
        contactPhone={post.contact_phone}
      />

      <section className="mt-8 rounded-2xl border-2 border-[#c6d6f5] bg-white p-5 shadow-sm sm:p-6">
        <div className="text-base font-bold text-[#202124]">공식 공고 원문 및 신청 확인</div>
        <p className="mt-1 text-sm leading-relaxed text-[#5f6368]">
          본 글은 {post.org_name}의 공개 공고를 바탕으로 쉽게 정리한 안내문입니다. 최종 신청과 세부 기준 확인은 공식 페이지에서 진행해 주세요.
        </p>
        <div className="mt-5 flex flex-col gap-3">
          <SourceLinkWithInterstitial sourceUrl={post.source_url} />
          <div className="flex flex-wrap justify-end">
            <ShareButton title={displayTitle} variant="button" />
          </div>
        </div>
      </section>

      <AppInstallBanner />

      {relatedPosts.length > 0 && (
        <section className="mt-10 border-t border-[#dadce0] pt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#202124]">
              함께 확인하면 좋은 다른 지원금
            </h2>
            <Link href="/" className="text-sm font-medium text-[#1a73e8] hover:underline">
              전체 보기 →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {relatedPosts.map((rel) => {
              const relRegion =
                rel.region_sigungu === '전체'
                  ? '전국 공통'
                  : `${rel.region_sido} ${rel.region_sigungu}`;
              return (
                <Link
                  key={rel.id}
                  href={`/posts/${rel.id}`}
                  className="flex flex-col justify-between rounded-xl border border-[#dfe3ea] bg-white p-4 transition hover:border-[#1a73e8] hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-medium text-[#5f6368]">
                      <span className="rounded bg-[#e8f0fe] px-2 py-0.5 text-[#1a73e8]">
                        {relRegion}
                      </span>
                      <span>{rel.category}</span>
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-[16px] font-bold leading-snug text-[#202124]">
                      {rel.blog_title || rel.app_title}
                    </h3>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-[#5f6368]">
                    <span>{rel.org_name}</span>
                    <DeadlineBadge deadlineDate={rel.deadline_date} prefix="마감:" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
}
