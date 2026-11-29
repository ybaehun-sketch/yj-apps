export interface LocalizedPostContent {
  title: string;
  description: string;
  body: string;
}

export interface MultilangBundle {
  en?: LocalizedPostContent | undefined;
  ja?: LocalizedPostContent | undefined;
  zhTW?: LocalizedPostContent | undefined;
  updatedAt: string;
}

const LOCAL_FILE_NAME = ".blog-multilang.local.json";

let memoryStore: Record<string, MultilangBundle> = {};

async function getStoreFilePath(): Promise<string | null> {
  try {
    const path = await import("node:path");
    return path.join(process.cwd(), LOCAL_FILE_NAME);
  } catch {
    return null;
  }
}

async function readStore(): Promise<Record<string, MultilangBundle>> {
  const filePath = await getStoreFilePath();
  if (!filePath) return memoryStore;

  try {
    const fs = await import("node:fs");
    if (fs.existsSync(filePath)) {
      memoryStore = JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<string, MultilangBundle>;
    }
  } catch {
    // ignore in read-only environments
  }
  return memoryStore;
}

async function writeStore(next: Record<string, MultilangBundle>): Promise<void> {
  memoryStore = next;
  const filePath = await getStoreFilePath();
  if (!filePath) return;

  try {
    const fs = await import("node:fs");
    fs.writeFileSync(filePath, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // ignore in read-only environments
  }
}

function makeKey(appKey: string, postKey: string): string {
  return `${appKey}::${postKey.trim().toLowerCase()}`;
}

export async function getMultilangBundle(appKey: string, postKey: string): Promise<MultilangBundle | null> {
  if (!postKey.trim()) return null;
  const store = await readStore();
  return store[makeKey(appKey, postKey)] ?? null;
}

export async function saveMultilangBundle(
  appKey: string,
  postKey: string,
  bundle: Omit<MultilangBundle, "updatedAt">,
): Promise<MultilangBundle> {
  const store = await readStore();
  const nextBundle: MultilangBundle = {
    ...(bundle.en?.title || bundle.en?.body ? { en: bundle.en } : {}),
    ...(bundle.ja?.title || bundle.ja?.body ? { ja: bundle.ja } : {}),
    ...(bundle.zhTW?.title || bundle.zhTW?.body ? { zhTW: bundle.zhTW } : {}),
    updatedAt: new Date().toISOString(),
  };
  store[makeKey(appKey, postKey)] = nextBundle;
  await writeStore(store);
  return nextBundle;
}
