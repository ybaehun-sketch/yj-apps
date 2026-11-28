'use client';

import { useState } from 'react';

interface ShareButtonProps {
  title: string;
  variant?: 'inline' | 'button';
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ?? 'h-4 w-4'}
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}

export function ShareButton({ title, variant = 'button' }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    if (typeof window === 'undefined') return;
    const url = window.location.href;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: `[울동네] ${title}`,
          url
        });
        return;
      } catch {
        // 사용자가 공유 창을 닫았거나 실패한 경우 아래 클립보드 복사 시도
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // 클립보드 접근 불가 시 무시
      }
    }
  }

  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={() => void handleShare()}
        title="공유하기"
        aria-label="공유하기"
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium text-[#1a73e8] transition hover:bg-[#e8f0fe]"
      >
        <ShareIcon className="h-4 w-4" />
        <span>{copied ? '링크 복사됨 ✓' : '공유하기'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      title="공유하기"
      aria-label="공유하기"
      className="inline-flex items-center gap-2 rounded-lg border border-[#dadce0] bg-white px-4 py-2.5 text-sm font-semibold text-[#202124] transition hover:bg-[#f8f9fa]"
    >
      <ShareIcon className="h-4 w-4 text-[#1a73e8]" />
      <span>{copied ? '링크 복사됨 ✓' : '공유하기'}</span>
    </button>
  );
}

export function CopyLinkButton() {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (typeof window === 'undefined') return;
    const url = window.location.href;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 클립보드 접근 불가 시 무시
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      title="링크 복사"
      aria-label="링크 복사"
      className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
        copied
          ? 'border-[#137333] bg-[#e6f4ea] text-[#137333]'
          : 'border-[#dadce0] bg-white text-[#202124] hover:bg-[#f8f9fa]'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`h-4 w-4 ${copied ? 'text-[#137333]' : 'text-[#1a73e8]'}`}
        aria-hidden="true"
      >
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
      <span>{copied ? '복사 완료 ✓' : '링크 복사'}</span>
    </button>
  );
}
