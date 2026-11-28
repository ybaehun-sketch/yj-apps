import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, CreditCard, Globe, Pencil, Plus, Sparkles, Trash2, TrendingUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  hubAddStudioExpenseItem,
  hubDeleteStudioExpenseItem,
  hubGetStudioExpenses,
  hubUpdateStudioExpenseItem,
} from "@/lib/admin-hub.functions";
import type { BillingCycle, ExpenseCategory, StudioExpenseItem } from "@/lib/studio-expenses.server";

function formatMonthlyEquivalent(item: StudioExpenseItem): number {
  return item.billingCycle === "yearly" ? Math.round(item.amountKrw / 12) : item.amountKrw;
}

export function StudioExpensesCard() {
  const getFn = useServerFn(hubGetStudioExpenses);
  const updateFn = useServerFn(hubUpdateStudioExpenseItem);
  const addFn = useServerFn(hubAddStudioExpenseItem);
  const deleteFn = useServerFn(hubDeleteStudioExpenseItem);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["studio-expenses"],
    queryFn: () => getFn(),
    refetchOnWindowFocus: false,
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editRenewal, setEditRenewal] = useState("");
  const [editCycle, setEditCycle] = useState<BillingCycle>("monthly");

  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<ExpenseCategory>("subscription");
  const [newAmount, setNewAmount] = useState("");
  const [newCycle, setNewCycle] = useState<BillingCycle>("monthly");
  const [newMemo, setNewMemo] = useState("");

  const updateMut = useMutation({
    mutationFn: (payload: { id: string; amountKrw: number; billingCycle: BillingCycle; renewalDate?: string }) =>
      updateFn({ data: payload }),
    onSuccess: (next) => {
      qc.setQueryData(["studio-expenses"], next);
      setEditingId(null);
      toast.success("운영비 항목을 저장했습니다.");
    },
    onError: () => toast.error("저장에 실패했습니다."),
  });

  const addMut = useMutation({
    mutationFn: (payload: {
      category: ExpenseCategory;
      name: string;
      amountKrw: number;
      billingCycle: BillingCycle;
      memo?: string;
    }) => addFn({ data: payload }),
    onSuccess: (next) => {
      qc.setQueryData(["studio-expenses"], next);
      setShowAddForm(false);
      setNewName("");
      setNewAmount("");
      setNewMemo("");
      toast.success("새 운영비 항목을 추가했습니다.");
    },
    onError: () => toast.error("항목 추가에 실패했습니다."),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: (next) => {
      qc.setQueryData(["studio-expenses"], next);
      toast.success("항목을 삭제했습니다.");
    },
    onError: () => toast.error("삭제에 실패했습니다."),
  });

  const startEdit = (item: StudioExpenseItem) => {
    setEditingId(item.id);
    setEditAmount(String(item.amountKrw));
    setEditRenewal(item.renewalDate ?? "");
    setEditCycle(item.billingCycle);
  };

  const saveEdit = (item: StudioExpenseItem) => {
    const parsed = Number(editAmount.replace(/,/g, ""));
    if (!Number.isFinite(parsed) || parsed < 0) {
      toast.error("올바른 금액(원)을 입력해 주세요.");
      return;
    }
    updateMut.mutate({
      id: item.id,
      amountKrw: parsed,
      billingCycle: editCycle,
      renewalDate: editRenewal,
    });
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error("항목 이름을 입력해 주세요.");
      return;
    }
    const parsed = Number((newAmount || "0").replace(/,/g, ""));
    if (!Number.isFinite(parsed) || parsed < 0) {
      toast.error("올바른 금액(원)을 입력해 주세요.");
      return;
    }
    addMut.mutate({
      category: newCategory,
      name: newName.trim(),
      amountKrw: parsed,
      billingCycle: newCycle,
      memo: newMemo.trim(),
    });
  };

  const items = data?.items ?? [];
  const coreItems = items.filter((i) => i.category === "subscription" || i.category === "ai");
  const domainItems = items.filter((i) => i.category === "domain");
  const waitItems = items.filter((i) => i.category === "scale_wait");

  const renderItemRow = (item: StudioExpenseItem) => {
    const isEditing = editingId === item.id;
    const monthlyEq = formatMonthlyEquivalent(item);

    return (
      <div
        key={item.id}
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-slate-900">{item.name}</span>
            {item.autoLinked && (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                자동 연동
              </span>
            )}
            {item.category === "scale_wait" && item.amountKrw === 0 && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                현재 무료
              </span>
            )}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            {item.memo || (item.billingCycle === "yearly" ? "연간 결제" : "월간 결제")}
            {item.renewalDate ? ` · 갱신일 ${item.renewalDate}` : ""}
          </div>
        </div>

        {isEditing ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={editCycle}
              onChange={(e) => setEditCycle(e.target.value as BillingCycle)}
              className="h-7 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700"
            >
              <option value="monthly">월간</option>
              <option value="yearly">연간</option>
            </select>
            <Input
              type="number"
              min={0}
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
              placeholder="금액(원)"
              className="h-7 w-28 text-right text-xs"
              autoFocus
            />
            {item.category === "domain" && (
              <Input
                type="text"
                value={editRenewal}
                onChange={(e) => setEditRenewal(e.target.value)}
                placeholder="만료일(예: 2027-05)"
                className="h-7 w-32 text-xs"
              />
            )}
            <Button
              type="button"
              size="sm"
              className="h-7 px-2 text-xs"
              disabled={updateMut.isPending}
              onClick={() => saveEdit(item)}
            >
              <Check className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-1.5 text-xs"
              onClick={() => setEditingId(null)}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="text-right">
              <div className="font-semibold tabular-nums text-slate-900">
                {item.amountKrw.toLocaleString()}원
                <span className="ml-1 text-[11px] font-normal text-slate-400">
                  /{item.billingCycle === "yearly" ? "년" : "월"}
                </span>
              </div>
              {item.billingCycle === "yearly" && item.amountKrw > 0 && (
                <div className="text-[10px] tabular-nums text-slate-400">
                  월 환산 약 {monthlyEq.toLocaleString()}원
                </div>
              )}
            </div>
            {!item.autoLinked && (
              <button
                type="button"
                onClick={() => startEdit(item)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                title="금액·주기 수정"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {!item.isDefault && (
              <button
                type="button"
                onClick={() => deleteMut.mutate(item.id)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                title="항목 삭제"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">스튜디오 운영비 · 구독 · 인프라 지출 현황</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            고정 구독, AI 사용비, 웹 도메인(연 비용 자동 월 환산), 향후 확장 대기 항목을 한눈에 관리합니다.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowAddForm((v) => !v)}
          className="h-8 gap-1.5 bg-white text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          항목 추가
        </Button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="mb-5 grid grid-cols-1 gap-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 sm:grid-cols-6"
        >
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as ExpenseCategory)}
            className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700"
          >
            <option value="subscription">고정 구독</option>
            <option value="ai">AI 사용비</option>
            <option value="domain">웹 도메인</option>
            <option value="scale_wait">확장 대기</option>
          </select>
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="서비스명"
            className="h-8 text-xs sm:col-span-2"
          />
          <div className="flex gap-1.5">
            <Input
              type="number"
              min={0}
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder="금액(원)"
              className="h-8 text-xs"
            />
            <select
              value={newCycle}
              onChange={(e) => setNewCycle(e.target.value as BillingCycle)}
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700"
            >
              <option value="monthly">월간</option>
              <option value="yearly">연간</option>
            </select>
          </div>
          <Input
            value={newMemo}
            onChange={(e) => setNewMemo(e.target.value)}
            placeholder="메모 (선택)"
            className="h-8 text-xs"
          />
          <div className="flex gap-1.5">
            <Button type="submit" size="sm" className="h-8 flex-1 text-xs" disabled={addMut.isPending}>
              추가
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-xs"
              onClick={() => setShowAddForm(false)}
            >
              취소
            </Button>
          </div>
        </form>
      )}

      {/* 상단 합계 요약 */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5">
          <div className="text-[11px] font-medium text-blue-700">이번 달 총 운영비 (월 환산)</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-blue-700">
            {(data?.monthlyTotalKrw ?? 0).toLocaleString()}원
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            연간 환산 약 {(data?.yearlyTotalKrw ?? 0).toLocaleString()}원
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="text-[11px] font-medium text-slate-500">고정 구독 (월간)</div>
          <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">
            {(data?.fixedMonthlyKrw ?? 0).toLocaleString()}원
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="text-[11px] font-medium text-slate-500">AI 사용비 (이번 달)</div>
          <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">
            {(data?.aiMonthlyKrw ?? 0).toLocaleString()}원
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="text-[11px] font-medium text-slate-500">웹 도메인 (월 환산)</div>
          <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">
            {(data?.domainMonthlyKrw ?? 0).toLocaleString()}원
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="py-6 text-center text-xs text-slate-400">운영비 현황을 불러오고 있습니다...</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* 1. 고정 구독 · AI 사용비 */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <CreditCard className="h-3.5 w-3.5 text-blue-600" />
              <span>고정 구독 · AI 사용비</span>
            </div>
            <div className="space-y-2">{coreItems.map(renderItemRow)}</div>
          </div>

          {/* 2. 웹 도메인 1년 사용비 */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Globe className="h-3.5 w-3.5 text-blue-600" />
              <span>웹 도메인 5곳 (연 비용 → 월 환산)</span>
            </div>
            <div className="space-y-2">{domainItems.map(renderItemRow)}</div>
          </div>

          {/* 3. 향후 확장 대기 (현재 무료 0원) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span className="inline-flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                <span>확장 대기 인프라 (사용자 증가 시)</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-normal text-slate-400">
                <Sparkles className="h-3 w-3" />
                무료 {data?.freeWaitCount ?? 0}건
              </span>
            </div>
            <div className="space-y-2">{waitItems.map(renderItemRow)}</div>
          </div>
        </div>
      )}
    </section>
  );
}
