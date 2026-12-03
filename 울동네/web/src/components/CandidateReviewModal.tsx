'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CrawlTarget, CrawlTargetCandidate } from '@/lib/types';

interface CandidateReviewModalProps {
  open: boolean;
  onClose: () => void;
  onApprovedTargets: (addedTargets?: CrawlTarget[]) => void;
  onRevertedTargetIds?: (removedIds?: string[]) => void;
}

type StatusFilter = 'pending' | 'approved' | 'rejected' | 'all';
type TypeFilter = 'ALL' | 'FAMILYNET' | 'WEB_BOARD';

export function CandidateReviewModal({
  open,
  onClose,
  onApprovedTargets,
  onRevertedTargetIds
}: CandidateReviewModalProps) {
  const [candidates, setCandidates] = useState<CrawlTargetCandidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [sidoFilter, setSidoFilter] = useState<string>('ALL');
  const [hideAlreadyRegistered, setHideAlreadyRegistered] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState('');

  async function loadCandidates() {
    setLoading(true);
    setNotice('');
    try {
      const res = await fetch('/api/admin/candidates', { cache: 'no-store' });
      const data = (await res.json()) as {
        ok?: boolean;
        candidates?: CrawlTargetCandidate[];
        error?: string;
      };
      if (!res.ok || !data.candidates) {
        setNotice(data.error ?? '후보 목록을 불러오지 못했습니다.');
      } else {
        setCandidates(data.candidates);
      }
    } catch {
      setNotice('네트워크 오류로 후보 목록을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) {
      loadCandidates();
      setSelectedIds(new Set());
    }
  }, [open]);

  const sidos = useMemo(() => {
    const set = new Set<string>();
    for (const c of candidates) {
      if (c.region_sido) set.add(c.region_sido);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ko'));
  }, [candidates]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const c of candidates) {
      if (c.status === 'pending') pending++;
      else if (c.status === 'approved') approved++;
      else rejected++;
    }
    return { pending, approved, rejected, total: candidates.length };
  }, [candidates]);

  const filtered = useMemo(() => {
    return candidates
      .filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (typeFilter !== 'ALL' && c.source_type !== typeFilter) return false;
        if (sidoFilter !== 'ALL' && c.region_sido !== sidoFilter) return false;
        if (hideAlreadyRegistered && statusFilter === 'pending' && c.already_registered) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.benefit_score - a.benefit_score);
  }, [candidates, statusFilter, typeFilter, sidoFilter, hideAlreadyRegistered]);

  if (!open) return null;

  async function handleAction(
    action: 'approve' | 'approve_bulk' | 'reject' | 'reset',
    ids: string[]
  ) {
    if (ids.length === 0) return;
    setBusyIds(new Set(ids));
    setNotice('');
    try {
      const res = await fetch('/api/admin/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ids, id: ids[0] })
      });
      const data = (await res.json()) as {
        ok?: boolean;
        approvedCount?: number;
        skippedDuplicateCount?: number;
        approvedTargets?: CrawlTarget[];
        removedTargetIds?: string[];
        candidates?: CrawlTargetCandidate[];
        error?: string;
      };
      if (!res.ok) {
        setNotice(data.error ?? '처리 중 오류가 발생했습니다.');
        return;
      }
      if (data.candidates) {
        setCandidates(data.candidates);
      }
      if (action === 'approve' || action === 'approve_bulk') {
        const added = data.approvedCount ?? 0;
        const dup = data.skippedDuplicateCount ?? 0;
        setNotice(
          dup > 0
            ? `${added}곳을 정식 순찰지역에 등록했습니다. (이미 등록된 ${dup}곳은 중복 제외)`
            : `${added}곳을 정식 순찰지역에 등록했습니다.`
        );
        setSelectedIds((prev) => {
          const next = new Set(prev);
          for (const id of ids) next.delete(id);
          return next;
        });
        onApprovedTargets(data.approvedTargets);
      } else if (action === 'reject') {
        setNotice(`${ids.length}곳을 후보에서 제외했습니다.`);
      } else if (action === 'reset') {
        const removed = data.removedTargetIds ?? [];
        if (removed.length > 0) {
          setNotice('정식 순찰지역에서 제외하고 검수 대기 목록으로 되돌렸습니다.');
          onRevertedTargetIds?.(removed);
        } else {
          setNotice('검수 대기 목록으로 되돌렸습니다.');
        }
      }
    } catch {
      setNotice('요청 처리 중 네트워크 오류가 발생했습니다.');
    } finally {
      setBusyIds(new Set());
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAllVisible() {
    const visibleIds = filtered.map((c) => c.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        for (const id of visibleIds) next.delete(id);
      } else {
        for (const id of visibleIds) next.add(id);
      }
      return next;
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#dadce0] bg-white shadow-2xl">
        {/* 헤더 */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dadce0] bg-[#f8f9fa] px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#202124]">
              자동수집 후보 순찰지역 검수
            </h2>
            <p className="mt-0.5 text-xs text-[#5f6368]">
              자동 탐색기가 주민 혜택 글이 있는 알짜 게시판만 미리 찾아 모아둔 보관함입니다. 바로가기로 확인 후 체크하시면 정식 순찰지역으로 등록됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#dadce0] bg-white px-3 py-1.5 text-xs font-semibold text-[#5f6368] hover:bg-[#f1f3f4]"
          >
            닫기
          </button>
        </div>

        {/* 필터 바 */}
        <div className="space-y-3 border-b border-[#dadce0] bg-white px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'pending', label: `검수 대기 ${counts.pending}` },
                { key: 'approved', label: `정식 등록됨 ${counts.approved}` },
                { key: 'rejected', label: `제외됨 ${counts.rejected}` },
                { key: 'all', label: `전체 ${counts.total}` }
              ] as Array<{ key: StatusFilter; label: string }>
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setStatusFilter(item.key)}
                className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                  statusFilter === item.key
                    ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8]'
                    : 'border-[#dadce0] bg-white text-[#5f6368] hover:bg-[#f8f9fa]'
                }`}
              >
                {item.label}
              </button>
            ))}

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                className="rounded-lg border border-[#dadce0] bg-white px-2.5 py-1 text-xs text-[#202124]"
              >
                <option value="ALL">전체 기관</option>
                <option value="FAMILYNET">가족센터</option>
                <option value="WEB_BOARD">시·군·구청</option>
              </select>

              <select
                value={sidoFilter}
                onChange={(e) => setSidoFilter(e.target.value)}
                className="rounded-lg border border-[#dadce0] bg-white px-2.5 py-1 text-xs text-[#202124]"
              >
                <option value="ALL">전체 시·도</option>
                {sidos.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-4 text-xs text-[#5f6368]">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={hideAlreadyRegistered}
                  onChange={(e) => setHideAlreadyRegistered(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#1a73e8]"
                />
                <span>이미 정식 등록된 주소 숨기기</span>
              </label>

              {filtered.length > 0 && statusFilter === 'pending' && (
                <button
                  type="button"
                  onClick={toggleSelectAllVisible}
                  className="font-semibold text-[#1a73e8] hover:underline"
                >
                  현재 목록 전체 선택/해제 ({filtered.length}곳)
                </button>
              )}
            </div>

            {selectedIds.size > 0 && (
              <button
                type="button"
                disabled={busyIds.size > 0}
                onClick={() => handleAction('approve_bulk', Array.from(selectedIds))}
                className="rounded-full bg-[#1a73e8] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1557b0] disabled:opacity-50"
              >
                선택한 {selectedIds.size}곳 일괄 정식 등록
              </button>
            )}
          </div>

          {notice && (
            <div className="rounded-lg border border-[#d2e3fc] bg-[#f8fbff] px-3 py-2 text-xs font-medium text-[#1a73e8]">
              {notice}
            </div>
          )}
        </div>

        {/* 목록 */}
        <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#f8f9fa] p-5">
          {loading ? (
            <div className="py-12 text-center text-sm text-[#5f6368]">
              후보 목록을 불러오는 중입니다...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-[#dadce0] bg-white py-12 text-center text-sm text-[#5f6368]">
              조건에 맞는 후보 게시판이 없습니다.
            </div>
          ) : (
            filtered.map((cand) => {
              const isBusy = busyIds.has(cand.id);
              const isChecked = selectedIds.has(cand.id);
              return (
                <div
                  key={cand.id}
                  className="rounded-xl border border-[#dadce0] bg-white p-4 transition hover:border-[#1a73e8]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {cand.status === 'pending' && (
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelect(cand.id)}
                          className="mt-1 h-4 w-4 cursor-pointer accent-[#1a73e8]"
                        />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#202124]">
                            {cand.region_sido} {cand.region_sigungu}
                          </span>
                          <span className="text-sm font-semibold text-[#1a73e8]">
                            {cand.org_name}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              cand.source_type === 'FAMILYNET'
                                ? 'bg-[#f3e8fd] text-[#7627bb]'
                                : 'bg-[#e8f0fe] text-[#1a73e8]'
                            }`}
                          >
                            {cand.source_type === 'FAMILYNET' ? '가족센터' : '시·군·구청'}
                          </span>
                          {cand.already_registered && (
                            <span className="rounded-full bg-[#e6f4ea] px-2 py-0.5 text-[11px] font-semibold text-[#137333]">
                              정식 등록됨
                            </span>
                          )}
                        </div>

                        {cand.sample_titles.length > 0 && (
                          <ul className="mt-2 space-y-1 text-xs text-[#3c4043]">
                            {cand.sample_titles.map((title, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="text-[#1a73e8]">•</span>
                                <span>{title}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <a
                        href={cand.target_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-[#dadce0] bg-white px-3 py-1.5 text-xs font-semibold text-[#202124] hover:bg-[#f1f3f4]"
                      >
                        바로가기 ↗
                      </a>

                      {cand.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleAction('approve', [cand.id])}
                            className="rounded-lg bg-[#1a73e8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1557b0] disabled:opacity-50"
                          >
                            정식 등록
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleAction('reject', [cand.id])}
                            className="rounded-lg border border-[#dadce0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5f6368] hover:bg-[#fce8e6] hover:text-[#c5221f] disabled:opacity-50"
                          >
                            제외
                          </button>
                        </>
                      )}

                      {(cand.status === 'rejected' || cand.status === 'approved') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAction('reset', [cand.id])}
                          className="rounded-lg border border-[#dadce0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5f6368] hover:bg-[#f1f3f4] disabled:opacity-50"
                        >
                          {cand.status === 'approved' ? '검수 대기로 되돌리기' : '대기로 복구'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
