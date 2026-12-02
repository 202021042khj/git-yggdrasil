// git 을 쓸 수 있는지 (설치 · Xcode 라이선스 · 버전) 와, 폴더를 저장소로 열 수 있는지 원인까지 가린다
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gitProbe } from "@/git/cli";
import { classifyGitError } from "@/git/errors";
import { compareVersion, MIN_GIT_VERSION, parseGitVersion } from "@shared/gitErrors";
import type { GitHealth, RepoError } from "@shared/types/repo";

let cached: GitHealth | null = null;

/** git --version 으로 git 을 실행할 수 있는지 본다. 성공하면 기억하고, 실패는 매번 다시 본다 (사용자가 고쳤을 수 있다) */
export async function gitHealth(force = false): Promise<GitHealth> {
  if (cached && !force) return cached;
  const r = await gitProbe(os.homedir(), ["--version"], { timeout: 15000 });
  const version = r.code === 0 ? parseGitVersion(r.stdout) : null;
  let health: GitHealth;
  if (r.code !== 0 || !version) {
    const code = classifyGitError({ spawnCode: r.spawnCode, exitCode: r.code, stderr: r.stderr, timedOut: r.timedOut });
    health = { ok: false, version: null, error: { code: code === "NOT_A_REPO" ? "UNKNOWN" : code, detail: r.stderr || r.stdout.trim(), path: "" } };
  } else if (compareVersion(version, MIN_GIT_VERSION) < 0) {
    health = { ok: false, version, error: { code: "GIT_TOO_OLD", detail: r.stdout.trim(), path: "", version } };
  } else health = { ok: true, version };
  cached = health.ok ? health : null;
  return health;
}

/** 테스트용: 기억한 결과를 버린다 */
export const resetGitHealth = (): void => { cached = null; };

export type RepoLocation = { root: string } | { notGit: true } | { error: RepoError };

/** 폴더가 속한 저장소의 맨 위를 찾는다. "저장소가 아님" 과 "git 이 실패함" 을 구분한다 */
export async function findRepo(dir: string): Promise<RepoLocation> {
  const health = await gitHealth();
  if (health.error) return { error: { ...health.error, path: dir } };
  const r = await gitProbe(dir, ["rev-parse", "--show-toplevel"]);
  if (r.code === 0 && r.stdout.trim()) return { root: r.stdout.trim() };
  let code = classifyGitError({ spawnCode: r.spawnCode, exitCode: r.code, stderr: r.stderr, timedOut: r.timedOut });
  // 폴더에 .git(폴더나 gitdir 파일)이 있는데 git 이 못 연다면 문구와 상관없이 손상된 저장소다.
  // (gitdir 이 없는 곳을 가리킬 때 git 버전 · OS 마다 오류 문구가 달라 문구만으로는 못 가른다)
  if ((code === "NOT_A_REPO" || code === "UNKNOWN") && fs.existsSync(path.join(dir, ".git"))) code = "REPO_CORRUPT";
  if (code === "NOT_A_REPO") return { notGit: true };
  // git 은 방금 실행됐으니 여기서의 ENOENT 는 폴더(cwd)가 사라진 것
  if (code === "GIT_NOT_FOUND") return { error: { code: "UNKNOWN", detail: r.stderr || `ENOENT: ${dir}`, path: path.resolve(dir) } };
  return { error: { code, detail: r.stderr, path: path.resolve(dir) } };
}
