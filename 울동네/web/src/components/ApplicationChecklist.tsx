'use client';

import { useState } from 'react';

interface ApplicationChecklistProps {
  regionLabel: string;
  orgName: string;
  deadlineDate?: string | null;
  contactPhone?: string | null;
}

export function ApplicationChecklist({
  regionLabel,
  orgName,
  deadlineDate,
  contactPhone,
}: ApplicationChecklistProps) {
  const items = [
    {
      id: 'region',
      label: `${regionLabel} 거주 요건 또는 신청 자격을 확인했어요`,
      hint: '주민등록상 거주지나 소득·연령 기준에 해당되는지 본문을 다시 한번 살펴보세요.',
    },
    {
      id: 'deadline',
      label: deadlineDate
        ? `신청 마감일(${deadlineDate}) 전인지 확인했어요`
        : '현재 접수 기간이 남아있는지 확인했어요',
      hint: '마감일 당일은 방문·접수가 몰리니 최소 2~3일 여유를 두고 신청하시는 게 안전합니다.',
    },
    {
      id: 'docs',
      label: '신분증과 필요한 구비 서류를 미리 메모해 두었어요',
      hint: '주민센터나 기관 방문 전, 필요한 서류가 빠짐없이 챙겨졌는지 확인해 주세요.',
    },
    {
      id: 'call',
      label: contactPhone
        ? `궁금한 점은 방문 전 담당처(${contactPhone})에 먼저 문의할 거예요`
        : `${orgName} 안내 번호로 접수 가능 여부를 확인해 볼 거예요`,
      hint: '오전 시간대는 전화 연결이 어려울 수 있으니 오후 시간대에 문의하시는 편이 수월합니다.',
    },
  ];

  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const checkedCount = items.filter((item) => checked[item.id]).length;

  function toggle(id: string) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section className="my-8 rounded-2xl border border-[#dfe3ea] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eaed] pb-3">
        <div>
          <h2 className="text-[19px] font-bold text-[#202124]">
            신청 전 3초 준비물 체크표
          </h2>
          <p className="mt-0.5 text-sm text-[#5f6368]">
            헛걸음하지 않도록 하나씩 눌러 확인해 보세요.
          </p>
        </div>
        <span className="rounded-full bg-[#e8f0fe] px-3 py-1 text-xs font-bold text-[#1a73e8]">
          {checkedCount} / {items.length} 확인
        </span>
      </div>

      <ul className="mt-4 space-y-3">
        {items.map((item) => {
          const isChecked = Boolean(checked[item.id]);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => toggle(item.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  isChecked
                    ? 'border-[#1a73e8] bg-[#f4f8ff]'
                    : 'border-[#e8eaed] bg-[#fcfbf8] hover:border-[#c6d6f5]'
                }`}
              >
                <span className="mt-0.5 shrink-0">
                  {isChecked ? (
                    <svg className="h-5 w-5 text-[#1a73e8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="4" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5 text-[#80868b]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="4" />
                    </svg>
                  )}
                </span>
                <div className="flex-1">
                  <p
                    className={`text-[16px] font-semibold leading-snug ${
                      isChecked ? 'text-[#1a73e8] line-through' : 'text-[#202124]'
                    }`}
                  >
                    {item.label}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#5f6368]">
                    {item.hint}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      {checkedCount === items.length && (
        <div className="mt-4 rounded-xl bg-[#e6f4ea] px-4 py-3 text-sm font-semibold text-[#137333]">
          모든 확인을 마치셨습니다! 아래 공식 공고 원문 버튼을 눌러 신청을 이어가 보세요.
        </div>
      )}
    </section>
  );
}
