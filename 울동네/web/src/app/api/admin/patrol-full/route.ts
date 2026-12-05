import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';

interface PatrolSummary {
  checkedTargets?: number;
  successCount?: number;
  createdPosts?: number;
  failedCount?: number;
}

interface PatrolJobState {
  status: 'idle' | 'running' | 'completed' | 'failed';
  startedAt?: string;
  finishedAt?: string;
  progressText?: string;
  done?: number;
  total?: number;
  createdPosts?: number;
  summary?: PatrolSummary;
  error?: string;
}

const GLOBAL_KEY = '__yjUldongneWebManualPatrolState';
const PATROL_TIMEOUT_MS = 60 * 60 * 1000;

function getGlobalState(): PatrolJobState {
  const g = globalThis as Record<string, unknown>;
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = { status: 'idle' } satisfies PatrolJobState;
  }
  return g[GLOBAL_KEY] as PatrolJobState;
}

function setGlobalState(next: PatrolJobState): PatrolJobState {
  const g = globalThis as Record<string, unknown>;
  g[GLOBAL_KEY] = next;
  return next;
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
  const cleanStderr = (stderr || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-2)
    .join(' ');
  if (errorMsg?.includes('ETIMEDOUT') || errorMsg?.includes('timed out')) {
    return '순찰 실행 시간이 제한 시간(15분)을 초과해 중단되었습니다.';
  }
  if (cleanStderr) {
    return `수동 순찰 실행 중 오류가 발생했습니다: ${cleanStderr.slice(0, 140)}`;
  }
  return '수동 순찰 실행 중 오류가 발생했습니다. 순찰 로그를 확인해 주세요.';
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
  }
  return NextResponse.json({ ok: true, state: { ...getGlobalState() } });
}

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
  }

  // 로컬(내 컴퓨터) Node.js 환경에서만 직접 통합 순찰 스크립트 실행
  const workerDir = path.resolve(process.cwd(), '..', 'worker');
  const scriptPath = path.join(workerDir, 'scripts', 'run-full-patrol.mjs');
  if (!fs.existsSync(scriptPath)) {
    return NextResponse.json(
      { error: '로컬 순찰 스크립트를 찾을 수 없습니다. 내 컴퓨터(미리보기) 환경에서 실행해 주세요.' },
      { status: 400 }
    );
  }

  const current = getGlobalState();
  if (current.status === 'running') {
    return NextResponse.json({ ok: true, mode: 'async', state: { ...current } });
  }

  try {
    // Cloudflare Workers 빌드 번들링 시 node:child_process 정적 포함 방지
    const dynamicRequire = eval('require') as NodeRequire;
    const { spawn } = dynamicRequire('node:child_process') as typeof import('node:child_process');

    const initialState = setGlobalState({
      status: 'running',
      startedAt: new Date().toISOString(),
      progressText: '전국 순찰을 준비하고 있습니다...',
      done: 0,
      total: 0,
      createdPosts: 0
    });

    const child = spawn(process.execPath, [scriptPath, '--force'], {
      cwd: workerDir,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let stdoutBuffer = '';
    let stderrBuffer = '';
    let timedOut = false;

    const killTimer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
    }, PATROL_TIMEOUT_MS);

    child.stdout?.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      stdoutBuffer += text;
      if (stdoutBuffer.length > 200_000) {
        stdoutBuffer = stdoutBuffer.slice(-100_000);
      }

      const totalMatch = text.match(/대상\s+(\d+)곳/);
      const progressMatch = text.match(/진행 현황:\s*(\d+)\/(\d+)\s*\(새글=(\d+)/);
      const retryMatch = text.match(/\[통합 순찰 2차 재확인\]\s*지연·오류\s*(\d+)곳/);
      const state = getGlobalState();
      if (state.status !== 'running') return;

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

    child.stderr?.on('data', (chunk: Buffer) => {
      stderrBuffer += chunk.toString('utf8');
      if (stderrBuffer.length > 20_000) {
        stderrBuffer = stderrBuffer.slice(-10_000);
      }
    });

    child.on('error', (err) => {
      clearTimeout(killTimer);
      setGlobalState({
        ...getGlobalState(),
        status: 'failed',
        finishedAt: new Date().toISOString(),
        error: formatErrorDetail(err.message, stderrBuffer)
      });
    });

    child.on('close', (code) => {
      clearTimeout(killTimer);
      const prev = getGlobalState();
      if (code === 0 && !timedOut) {
        const summary = parseSummary(stdoutBuffer);
        setGlobalState({
          ...prev,
          status: 'completed',
          finishedAt: new Date().toISOString(),
          summary,
          progressText: '수동 순찰이 완료되었습니다.'
        });
      } else {
        setGlobalState({
          ...prev,
          status: 'failed',
          finishedAt: new Date().toISOString(),
          error: timedOut
            ? '순찰 실행 시간이 제한 시간(60분)을 초과해 중단되었습니다.'
            : formatErrorDetail(`exit code ${code}`, stderrBuffer)
        });
      }
    });

    return NextResponse.json({
      ok: true,
      mode: 'async',
      state: initialState
    });
  } catch {
    return NextResponse.json(
      { error: '클라우드 실서버에서는 로컬 수동 순찰을 실행할 수 없습니다. 내 컴퓨터 검수실에서 실행해 주세요.' },
      { status: 501 }
    );
  }
}
