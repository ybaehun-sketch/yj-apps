// 로컬 개발(vite dev) 및 Cloudflare Workers 런타임에서 서버 전용 환경변수를 process.env로 안전하게 불러오는 헬퍼
let loaded = false;

export async function ensureLocalEnvLoaded(): Promise<void> {
  if (loaded) return;
  loaded = true;
  if (typeof process === "undefined") return;

  // 1) Cloudflare Workers 런타임: Nitro lazyService가 fetch(req)에 env를 전달하지 않을 수 있으므로 cloudflare:workers에서 직접 로드
  try {
    const cfSpecifier = "cloudflare:" + "workers";
    const cfMod = (await import(/* @vite-ignore */ cfSpecifier)) as { env?: Record<string, unknown> };
    if (cfMod?.env && typeof cfMod.env === "object") {
      for (const [k, v] of Object.entries(cfMod.env)) {
        if (typeof v === "string" && !process.env[k]) {
          process.env[k] = v;
        }
      }
    }
  } catch {
    // 로컬 Node/Vite 환경에서는 cloudflare:workers 모듈이 없으므로 무시
  }

  // 2) 로컬 개발(vite dev) 환경: .env.local 로드
  if (typeof process.cwd !== "function") return;
  try {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const envPath = path.resolve(process.cwd(), ".env.local");
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.+?)\s*$/);
      if (!m) continue;
      const key = m[1];
      const val = (m[2] ?? "").replace(/^['"]|['"]$/g, "");
      if (key && val && !process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // Cloudflare Worker 등 파일시스템이 없는 환경에서는 무시
  }
}
