import { checkAllAiKeys } from "./ai-key-monitor.server";

export type ExpenseCategory = "subscription" | "ai" | "domain" | "scale_wait";
export type BillingCycle = "monthly" | "yearly";

export interface StudioExpenseItem {
  id: string;
  category: ExpenseCategory;
  name: string;
  amountKrw: number;
  billingCycle: BillingCycle;
  renewalDate?: string | undefined;
  memo?: string | undefined;
  autoLinked?: boolean | undefined;
  isDefault?: boolean | undefined;
}

export interface StudioExpensesSnapshot {
  items: StudioExpenseItem[];
  monthlyTotalKrw: number;
  yearlyTotalKrw: number;
  fixedMonthlyKrw: number;
  aiMonthlyKrw: number;
  domainMonthlyKrw: number;
  freeWaitCount: number;
  updatedAt: string;
}

const DEFAULT_EXPENSE_ITEMS: StudioExpenseItem[] = [
  {
    id: "antigravity",
    category: "subscription",
    name: "안티그래비티 (Antigravity)",
    amountKrw: 29000,
    billingCycle: "monthly",
    memo: "1인 개발 AI 작업 도구 구독 (매월 13일 갱신)",
    isDefault: true,
  },
  {
    id: "gemini_api",
    category: "ai",
    name: "구글 제미나이 AI",
    amountKrw: 0,
    billingCycle: "monthly",
    memo: "AI 열쇠 3분류 감시 자동 연동",
    autoLinked: true,
    isDefault: true,
  },
  {
    id: "openai_api",
    category: "ai",
    name: "오픈AI (OpenAI / ChatGPT)",
    amountKrw: 900,
    billingCycle: "monthly",
    memo: "보조 AI / API 사용비 ($0.64 기준)",
    isDefault: true,
  },
  {
    id: "domain_teacuptarot",
    category: "domain",
    name: "teacuptarot.com (찻잔타로)",
    amountKrw: 15400,
    billingCycle: "yearly",
    renewalDate: "2027-10-27",
    memo: "Name.com 구입 ($11/년)",
    isDefault: true,
  },
  {
    id: "domain_dreamsoban",
    category: "domain",
    name: "dreamsoban.app (꿈소반)",
    amountKrw: 15400,
    billingCycle: "yearly",
    renewalDate: "2027-11-08",
    memo: "Name.com 구입 ($11/년)",
    isDefault: true,
  },
  {
    id: "domain_bambooforest",
    category: "domain",
    name: "bambooforest.app (대나무속풀이)",
    amountKrw: 15400,
    billingCycle: "yearly",
    renewalDate: "2027-11-08",
    memo: "Name.com 구입 ($11/년)",
    isDefault: true,
  },
  {
    id: "domain_wooldongne",
    category: "domain",
    name: "wooldongne.com (우리동네)",
    amountKrw: 15640,
    billingCycle: "yearly",
    renewalDate: "2027-11-26",
    memo: "Cloudflare 구입 ($11.17/년)",
    isDefault: true,
  },
  {
    id: "domain_yjstudio",
    category: "domain",
    name: "yjstudio.app (회사홈페이지)",
    amountKrw: 15400,
    billingCycle: "yearly",
    renewalDate: "2027-11-08",
    memo: "Name.com 구입 ($11/년)",
    isDefault: true,
  },
  {
    id: "wait_supabase",
    category: "scale_wait",
    name: "수파베이스 (Supabase)",
    amountKrw: 0,
    billingCycle: "monthly",
    memo: "회원·데이터 저장소 (현재 무료 플랜)",
    isDefault: true,
  },
  {
    id: "wait_cloudflare",
    category: "scale_wait",
    name: "클라우드플레어 (Cloudflare)",
    amountKrw: 0,
    billingCycle: "monthly",
    memo: "웹 호스팅·트래픽 방어 (현재 무료 플랜)",
    isDefault: true,
  },
  {
    id: "wait_expo",
    category: "scale_wait",
    name: "Expo (EAS)",
    amountKrw: 0,
    billingCycle: "monthly",
    memo: "모바일 앱 빌드·패치 (현재 무료 플랜)",
    isDefault: true,
  },
  {
    id: "wait_github",
    category: "scale_wait",
    name: "깃허브 (GitHub)",
    amountKrw: 0,
    billingCycle: "monthly",
    memo: "코드 보관·자동 배포 (현재 무료 플랜)",
    isDefault: true,
  },
  {
    id: "wait_messaging",
    category: "scale_wait",
    name: "이메일 · 알림 발송",
    amountKrw: 0,
    billingCycle: "monthly",
    memo: "회원 인증·긴급 알림 (현재 무료 한도 내)",
    isDefault: true,
  },
  {
    id: "wait_apple",
    category: "scale_wait",
    name: "애플 앱스토어 (iOS 출시 시)",
    amountKrw: 0,
    billingCycle: "yearly",
    memo: "iOS 출시 시 연회비",
    isDefault: true,
  },
];

interface PersistedExpenses {
  items: StudioExpenseItem[];
  updatedAt: string;
}

let memoryState: PersistedExpenses = {
  items: DEFAULT_EXPENSE_ITEMS.map((item) => ({ ...item })),
  updatedAt: new Date().toISOString(),
};

async function getExpensesFilePath(): Promise<string | null> {
  if (typeof process === "undefined" || typeof process.cwd !== "function") return null;
  try {
    const path = await import("node:path");
    return path.resolve(process.cwd(), ".studio-expenses.local.json");
  } catch {
    return null;
  }
}

async function readPersisted(): Promise<PersistedExpenses> {
  const filePath = await getExpensesFilePath();
  if (filePath) {
    try {
      const fs = await import("node:fs");
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as Partial<PersistedExpenses>;
        if (Array.isArray(parsed.items) && parsed.items.length > 0) {
          memoryState = {
            items: parsed.items,
            updatedAt: parsed.updatedAt || new Date().toISOString(),
          };
          return memoryState;
        }
      }
    } catch {
      // ignore read errors
    }
  }
  return memoryState;
}

async function writePersisted(next: PersistedExpenses): Promise<void> {
  memoryState = next;
  const filePath = await getExpensesFilePath();
  if (filePath) {
    try {
      const fs = await import("node:fs");
      fs.writeFileSync(filePath, JSON.stringify(next, null, 2), "utf8");
    } catch {
      // ignore write errors in read-only environments
    }
  }
}

function toMonthlyKrw(item: StudioExpenseItem): number {
  const amt = Math.max(0, Number(item.amountKrw) || 0);
  return item.billingCycle === "yearly" ? Math.round(amt / 12) : Math.round(amt);
}

async function buildSnapshot(persisted: PersistedExpenses): Promise<StudioExpensesSnapshot> {
  let geminiSpent = 0;
  try {
    const aiOverview = await checkAllAiKeys();
    geminiSpent = Math.max(0, Math.round(aiOverview.totalSpentKrw));
  } catch {
    geminiSpent = 0;
  }

  const items = persisted.items.map((item) =>
    item.autoLinked && item.id === "gemini_api" ? { ...item, amountKrw: geminiSpent } : item,
  );

  let fixedMonthlyKrw = 0;
  let aiMonthlyKrw = 0;
  let domainMonthlyKrw = 0;
  let freeWaitCount = 0;

  for (const item of items) {
    const monthly = toMonthlyKrw(item);
    if (item.category === "subscription") fixedMonthlyKrw += monthly;
    else if (item.category === "ai") aiMonthlyKrw += monthly;
    else if (item.category === "domain") domainMonthlyKrw += monthly;
    else if (item.category === "scale_wait") {
      if (monthly === 0) freeWaitCount += 1;
      else fixedMonthlyKrw += monthly;
    }
  }

  const monthlyTotalKrw = fixedMonthlyKrw + aiMonthlyKrw + domainMonthlyKrw;

  return {
    items,
    monthlyTotalKrw,
    yearlyTotalKrw: monthlyTotalKrw * 12,
    fixedMonthlyKrw,
    aiMonthlyKrw,
    domainMonthlyKrw,
    freeWaitCount,
    updatedAt: persisted.updatedAt,
  };
}

export async function getStudioExpenses(): Promise<StudioExpensesSnapshot> {
  const persisted = await readPersisted();
  return buildSnapshot(persisted);
}

export async function updateStudioExpenseItem(input: {
  id: string;
  amountKrw: number;
  billingCycle?: BillingCycle | undefined;
  renewalDate?: string | undefined;
  memo?: string | undefined;
}): Promise<StudioExpensesSnapshot> {
  const persisted = await readPersisted();
  const nextItems = persisted.items.map((item) => {
    if (item.id !== input.id || item.autoLinked) return item;
    return {
      ...item,
      amountKrw: Math.max(0, Math.round(input.amountKrw)),
      billingCycle: input.billingCycle ?? item.billingCycle,
      renewalDate: input.renewalDate !== undefined ? input.renewalDate.trim() : item.renewalDate,
      memo: input.memo !== undefined ? input.memo.trim() : item.memo,
    };
  });
  const nextState: PersistedExpenses = {
    items: nextItems,
    updatedAt: new Date().toISOString(),
  };
  await writePersisted(nextState);
  return buildSnapshot(nextState);
}

export async function addStudioExpenseItem(input: {
  category: ExpenseCategory;
  name: string;
  amountKrw: number;
  billingCycle: BillingCycle;
  renewalDate?: string | undefined;
  memo?: string | undefined;
}): Promise<StudioExpensesSnapshot> {
  const persisted = await readPersisted();
  const newItem: StudioExpenseItem = {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    category: input.category,
    name: input.name.trim(),
    amountKrw: Math.max(0, Math.round(input.amountKrw)),
    billingCycle: input.billingCycle,
    renewalDate: input.renewalDate?.trim() || "",
    memo: input.memo?.trim() || "",
    isDefault: false,
  };
  const nextState: PersistedExpenses = {
    items: [...persisted.items, newItem],
    updatedAt: new Date().toISOString(),
  };
  await writePersisted(nextState);
  return buildSnapshot(nextState);
}

export async function deleteStudioExpenseItem(id: string): Promise<StudioExpensesSnapshot> {
  const persisted = await readPersisted();
  const nextState: PersistedExpenses = {
    items: persisted.items.filter((item) => item.id !== id || item.isDefault),
    updatedAt: new Date().toISOString(),
  };
  await writePersisted(nextState);
  return buildSnapshot(nextState);
}
