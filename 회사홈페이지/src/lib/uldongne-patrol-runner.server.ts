import fs from "node:fs";
import path from "node:path";
import { execFile, spawn } from "node:child_process";

export interface PatrolSummary {
  checkedTargets?: number;
  successCount?: number;
  createdPosts?: number;
  failedCount?: number;
}

export interface PatrolJobState {
  status: "idle" | "running" | "completed" | "failed";
  startedAt?: string;
  finishedAt?: string;
  progressText?: string;
  done?: number;
  total?: number;
  createdPosts?: number;
  summary?: PatrolSummary;
  error?: string;
}

const GLOBAL_KEY = "__yjUldongneManualPatrolState";

function getGlobalState(): PatrolJobState {
  const g = globalThis as Record<string, unknown>;
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = { status: "idle" } satisfies PatrolJobState;
  }
  return g[GLOBAL_KEY] as PatrolJobState;
}

function setGlobalState(next: PatrolJobState): PatrolJobState {
  const g = globalThis as Record<string, unknown>;
  g[GLOBAL_KEY] = next;
  return next;
}

function resolveWorkerDir(): string | null {
  const candidates = [
    path.resolve(process.cwd(), "..", "울동네", "worker"),
    "D:\\projects\\yj-apps\\울동네\\worker",
    "C:\\dev\\yj-apps\\울동네\\worker",
  ];
  return (
    candidates.find((dir) => fs.existsSync(path.join(dir, "scripts", "run-full-patrol.mjs"))) ??
    null
  );
}

function buildIsolatedChildEnv(): NodeJS.ProcessEnv {
  // 회사홈페이지의 환경변수가 울동네(.dev.vars)의 접속 주소를 덮어쓰지 않도록 분리
  const childEnv = { ...process.env };
  delete childEnv["SUPABASE_URL"];
  delete childEnv["SUPABASE_SERVICE_ROLE_KEY"];
  delete childEnv["SUPABASE_ANON_KEY"];
  delete childEnv["GEMINI_API_KEY"];
  return childEnv;
}

function parseSummary(stdout: string): PatrolSummary {
  const match = stdout.match(/\[울동네 통합 순찰 완료\]\s*(\{.*\})/);
  if (!match?.[1]) return {};
  try {
    return JSON.parse(match[1]) as PatrolSummary;
  } catch {
    return {};
  }
}

function formatErrorDetail(errorMsg?: string, stderr?: string): string {
  const cleanStderr = (stderr || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-2)
    .join(" ");
  if (errorMsg?.includes("ETIMEDOUT") || errorMsg?.includes("timed out")) {
    return "순찰 실행 시간이 제한 시간(15분)을 초과해 중단되었습니다.";
  }
  if (cleanStderr) {
    return `수동 순찰 실행 중 오류가 발생했습니다: ${cleanStderr.slice(0, 140)}`;
  }
  return "수동 순찰 실행 중 오류가 발생했습니다. 울동네 순찰 설정과 연결 상태를 확인해 주세요.";
}

export function getUldongneManualPatrolStatus(): PatrolJobState {
  return { ...getGlobalState() };
}

export async function startUldongneManualPatrol(params?: {
  targetId?: string | undefined;
  sigungu?: string | undefined;
}): Promise<
  | { ok: true; mode: "sync"; summary: PatrolSummary }
  | { ok: true; mode: "async"; state: PatrolJobState }
  | { ok: false; error: string }
> {
  const workerDir = resolveWorkerDir();
  if (!workerDir) {
    return {
      ok: false,
      error: "로컬 울동네 순찰 스크립트를 찾을 수 없습니다. 내 컴퓨터에서 실행해 주세요.",
    };
  }

  const scriptPath = path.join(workerDir, "scripts", "run-full-patrol.mjs");
  const args: string[] = ["--force"];
  if (params?.targetId) {
    args.push("--target-id", params.targetId);
  } else if (params?.sigungu) {
    args.push("--sigungu", params.sigungu);
  }

  const childEnv = buildIsolatedChildEnv();

  // 단일 기관 재순찰은 빠르게 끝나므로 동기 실행 후 즉시 결과 반환
  if (params?.targetId) {
    console.log("[울동네 단일 재순찰 시작]", scriptPath, args.join(" "));
    const result = await new Promise<{
      ok: boolean;
      stdout: string;
      stderr: string;
      errorMsg?: string | undefined;
    }>((resolve) => {
      execFile(
        process.execPath,
        [scriptPath, ...args],
        {
          cwd: workerDir,
          env: childEnv,
          timeout: 120_000,
          maxBuffer: 1024 * 1024 * 4,
          windowsHide: true,
        },
        (error, stdout, stderr) => {
          resolve({
            ok: !error,
            stdout: stdout || "",
            stderr: stderr || "",
            errorMsg: error?.message,
          });
        },
      );
    });

    if (!result.ok) {
      console.error("[울동네 단일 재순찰 실패]", result.errorMsg, result.stderr);
      return {
        ok: false,
        error: formatErrorDetail(result.errorMsg, result.stderr),
      };
    }

    return { ok: true, mode: "sync", summary: parseSummary(result.stdout) };
  }

  // 전체 수동 순찰은 시간이 오래 걸리므로 백그라운드에서 실행하고 상태만 폴링
  const current = getGlobalState();
  if (current.status === "running") {
    return { ok: true, mode: "async", state: { ...current } };
  }

  console.log("[울동네 전체 수동 순찰 백그라운드 시작]", scriptPath, args.join(" "));
  const initialState: PatrolJobState = setGlobalState({
    status: "running",
    startedAt: new Date().toISOString(),
    progressText: "전국 순찰 준비 중...",
    done: 0,
    total: 0,
    createdPosts: 0,
  });

  const child = spawn(process.execPath, [scriptPath, ...args], {
    cwd: workerDir,
    env: childEnv,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stdoutBuffer = "";
  let stderrBuffer = "";
  let timedOut = false;

  const killTimer = setTimeout(() => {
    timedOut = true;
    child.kill("SIGTERM");
  }, 15 * 60 * 1000);

  child.stdout?.on("data", (chunk: Buffer) => {
    const text = chunk.toString("utf8");
    stdoutBuffer += text;
    if (stdoutBuffer.length > 200_000) {
      stdoutBuffer = stdoutBuffer.slice(-100_000);
    }

    const totalMatch = text.match(/대상\s+(\d+)곳/);
    const progressMatch = text.match(/진행 현황:\s*(\d+)\/(\d+)\s*\(새글=(\d+)/);
    const retryMatch = text.match(/\[통합 순찰 2차 재확인\]\s*지연·오류\s*(\d+)곳/);
    const state = getGlobalState();
    if (state.status !== "running") return;

    if (totalMatch?.[1]) {
      state.total = Number(totalMatch[1]);
      state.progressText = `전체 ${state.total}곳 순찰을 시작했습니다...`;
    }
    if (progressMatch) {
      state.done = Number(progressMatch[1]);
      state.total = Number(progressMatch[2]);
      state.createdPosts = Number(progressMatch[3]);
      state.progressText = `순찰 진행 중: ${state.done}/${state.total}곳 (새 글 ${state.createdPosts}건)`;
    }
    if (retryMatch?.[1]) {
      state.progressText = `지연·오류 ${retryMatch[1]}곳 2차 재확인 중...`;
    }
  });

  child.stderr?.on("data", (chunk: Buffer) => {
    stderrBuffer += chunk.toString("utf8");
    if (stderrBuffer.length > 20_000) {
      stderrBuffer = stderrBuffer.slice(-10_000);
    }
  });

  child.on("error", (err) => {
    clearTimeout(killTimer);
    console.error("[울동네 전체 수동 순찰 실행 오류]", err);
    setGlobalState({
      ...getGlobalState(),
      status: "failed",
      finishedAt: new Date().toISOString(),
      error: formatErrorDetail(err.message, stderrBuffer),
    });
  });

  child.on("close", (code) => {
    clearTimeout(killTimer);
    const prev = getGlobalState();
    if (code === 0 && !timedOut) {
      const summary = parseSummary(stdoutBuffer);
      console.log("[울동네 전체 수동 순찰 완료]", summary);
      setGlobalState({
        ...prev,
        status: "completed",
        finishedAt: new Date().toISOString(),
        summary,
        progressText: "수동 순찰이 완료되었습니다.",
      });
    } else {
      console.error("[울동네 전체 수동 순찰 실패]", { code, timedOut, stderrBuffer });
      setGlobalState({
        ...prev,
        status: "failed",
        finishedAt: new Date().toISOString(),
        error: timedOut
          ? "순찰 실행 시간이 제한 시간(15분)을 초과해 중단되었습니다."
          : formatErrorDetail(`exit code ${code}`, stderrBuffer),
      });
    }
  });

  return { ok: true, mode: "async", state: initialState };
}
