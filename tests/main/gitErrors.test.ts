// git 실패 원인 분류 · 저장소 열기에서 "저장소 아님" 과 "git 실패" 구분 · git 상태 점검(--version)
// 가짜 git(PATH 앞에 둔 셸 스크립트)으로 Xcode 라이선스 · git 없음 · 낡은 버전을 흉내 낸다. 실제 전역 설정은 건드리지 않는다.
import { afterAll, afterEach, beforeAll, test } from "vitest";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { classifyGitError, explainGitError } from "@/git/errors";
import { explainRemoteError } from "@/git/remoteErrors";
import { findRepo, gitHealth, resetGitHealth } from "@/git/health";
import { readRepo } from "@/git/readRepo";
import { compareVersion, GIT_ERROR_CODES, gitErrorCommands, parseGitVersion } from "@shared/gitErrors";
import { en } from "@shared/i18n/en";
import { ko } from "@shared/i18n/ko";

const XCODE_LICENSE = "You have not agreed to the Xcode license agreements. You must agree to both license agreements below in order to use Xcode.\nPlease run 'sudo xcodebuild -license' to accept the license agreements.";
const DUBIOUS = "fatal: detected dubious ownership in repository at '/Volumes/ext/repo'\nTo add an exception for this directory, call:\n\n\tgit config --global --add safe.directory /Volumes/ext/repo";

test("stderr 표본 → 원인 코드", () => {
  const cases: Array<[string, string, number?]> = [
    [XCODE_LICENSE, "XCODE_LICENSE", 69],
    ["You have not agreed to the Xcode and Apple SDKs license. You must agree to the license below in order to use Xcode.", "XCODE_LICENSE", 69],
    ["xcrun: error: invalid active developer path (/Library/Developer/CommandLineTools), missing xcrun at: /Library/Developer/CommandLineTools/usr/bin/xcrun", "XCODE_CLT_MISSING", 1],
    ["xcode-select: note: No developer tools were found, requesting install.", "XCODE_CLT_MISSING", 1],
    [DUBIOUS, "DUBIOUS_OWNERSHIP", 128],
    ["fatal: not a git repository (or any of the parent directories): .git", "NOT_A_REPO", 128],
    ["fatal: not a git repository: /tmp/x/.git/worktrees/gone", "REPO_CORRUPT", 128],
    ["error: object file .git/objects/ab/cdef is empty\nfatal: loose object abcdef (stored in .git/objects/ab/cdef) is corrupt", "REPO_CORRUPT", 128],
    ["error: bad signature 0x00000000\nfatal: index file corrupt", "REPO_CORRUPT", 128],
    ["fatal: bad config line 3 in file .git/config", "BAD_CONFIG", 128],
    ["fatal: Unable to create '/r/.git/index.lock': File exists.\n\nAnother git process seems to be running in this repository", "INDEX_LOCKED", 128],
    ["fatal: cannot open '.git/FETCH_HEAD': Permission denied", "PERMISSION_DENIED", 128],
    ["error: unable to write file x: No space left on device", "DISK_FULL", 128],
    ["git@github.com: Permission denied (publickey).\nfatal: Could not read from remote repository.", "SSH_KEY", 128],
    ["Host key verification failed.", "HOST_KEY_UNKNOWN", 128],
    ["@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @\nHost key verification failed.", "HOST_KEY_CHANGED", 128],
    ["ssh: Could not resolve hostname gihtub.com: nodename nor servname provided", "DNS", 128],
    ["ssh: connect to host github.com port 22: Connection refused", "CONNECT", 128],
    ["fatal: could not read Username for 'https://github.com': terminal prompts disabled", "HTTPS_AUTH", 128],
    ["remote: Repository not found.", "REMOTE_NOT_FOUND", 128],
    ["remote: Permission to a/b.git denied to kim.\nfatal: unable to access '...': The requested URL returned error: 403", "REMOTE_DENIED", 128],
    ["husky - pre-commit hook exited with code 1 (error)", "HOOK_FAILED", 1],
    ["error: gpg failed to sign the data", "SIGN_FAILED", 128],
    ["error: pathspec 'x' did not match any file(s) known to git", "UNKNOWN", 1],
  ];
  for (const [stderr, code, exitCode] of cases) assert.equal(classifyGitError({ stderr, exitCode }), code, stderr);
  assert.equal(classifyGitError({ spawnCode: "ENOENT" }), "GIT_NOT_FOUND");
  assert.equal(classifyGitError({ stderr: "", timedOut: true }), "TIMEOUT");
  assert.equal(classifyGitError({ stderr: "", exitCode: 69 }), "XCODE_LICENSE", "macOS git 의 69 종료 코드");
});

test("안내: 원격은 예전 문구 그대로, 저장소 문제는 ge.*, 모르는 오류는 없음", () => {
  assert.match(explainRemoteError("ssh: Could not resolve hostname gihtub.com: x")!.title, /gihtub\.com/);
  assert.equal(explainRemoteError(DUBIOUS), null, "원격 안내는 원격 오류에만");
  assert.match(explainGitError(DUBIOUS)!.title, /다른 사용자 소유/);
  assert.match(explainGitError("fatal: Unable to create '/r/.git/index.lock': File exists.")!.title, /잠가/);
  assert.equal(explainGitError("error: pathspec 'x' did not match"), null);
});

test("코드마다 ko · en 문구가 있고, 명령에 경로가 따옴표로 들어간다", () => {
  for (const c of GIT_ERROR_CODES) for (const part of ["title", "desc", "fix"]) {
    const k = `ge.${c}.${part}` as keyof typeof ko;
    assert.ok(typeof ko[k] === "string" && typeof en[k] === "string", k);
  }
  assert.deepEqual(gitErrorCommands("XCODE_LICENSE", "/x"), ["sudo xcodebuild -license accept"]);
  assert.deepEqual(gitErrorCommands("DUBIOUS_OWNERSHIP", "/Volumes/my disk/r"), ['git config --global --add safe.directory "/Volumes/my disk/r"']);
  assert.ok(gitErrorCommands("INDEX_LOCKED", "/r").some((c) => c === 'rm "/r/.git/index.lock"'));
  assert.equal(compareVersion("2.37.9", "2.38.0") < 0, true);
  assert.equal(compareVersion("2.38", "2.38.0"), 0);
  assert.equal(parseGitVersion("git version 2.39.5 (Apple Git-154)\n"), "2.39.5");
});

// ---- 실제 git · 가짜 git 으로 저장소 열기 ----
let tmp: string;
const saved: Record<string, string | undefined> = {};
const ENV_KEYS = ["HOME", "PATH", "GIT_CONFIG_NOSYSTEM", "GIT_CONFIG_GLOBAL", "XDG_CONFIG_HOME"];

beforeAll(() => {
  tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ygg-err-")));
  for (const k of ENV_KEYS) saved[k] = process.env[k];
  process.env.HOME = tmp;
  process.env.XDG_CONFIG_HOME = path.join(tmp, ".config");
  process.env.GIT_CONFIG_NOSYSTEM = "1";
  process.env.GIT_CONFIG_GLOBAL = "/dev/null";
});
afterEach(() => { process.env.PATH = saved.PATH; resetGitHealth(); });
afterAll(() => {
  for (const k of ENV_KEYS) if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k];
  fs.rmSync(tmp, { recursive: true, force: true });
});

/** PATH 맨 앞에 가짜 git 을 둔다 */
function fakeGit(name: string, script: string): void {
  const bin = path.join(tmp, `bin-${name}`);
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(bin, "git"), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  process.env.PATH = `${bin}:${saved.PATH}`;
}

test("저장소가 아닌 폴더는 notGit, 저장소는 그대로 읽는다", async () => {
  const plain = path.join(tmp, "plain");
  fs.mkdirSync(plain);
  const s = await readRepo(plain);
  assert.equal(s.notGit, true);
  assert.equal(s.error, undefined);

  const repo = path.join(tmp, "repo");
  execFileSync("git", ["init", "-q", "-b", "main", repo]);
  const r = await readRepo(repo);
  assert.equal(r.notGit, undefined);
  assert.equal(r.error, undefined);
  assert.equal(r.root, repo);
});

test(".git 이 없는 곳을 가리키면 '저장소 아님' 이 아니라 손상 오류", async () => {
  const broken = path.join(tmp, "broken");
  fs.mkdirSync(broken);
  fs.writeFileSync(path.join(broken, ".git"), `gitdir: ${path.join(tmp, "gone")}\n`);
  const s = await readRepo(broken);
  assert.notEqual(s.notGit, true);
  assert.equal(s.error?.code, "REPO_CORRUPT");
  assert.equal(s.error?.path, broken);
  // 문구는 git 버전 · OS 마다 다르다 (macOS: "not a git repository: (null)") — git 이 남긴 메시지가 있기만 하면 된다
  assert.ok((s.error?.detail ?? "").length > 0, `stderr: ${s.error?.detail}`);
});

test("Xcode 라이선스로 git 이 실패하면 모든 폴더가 오류 상태 (notGit 아님)", async () => {
  fakeGit("xcode", `echo "${XCODE_LICENSE.replace(/\n/g, " ")}" >&2\nexit 69`);
  const h = await gitHealth(true);
  assert.equal(h.ok, false);
  assert.equal(h.error?.code, "XCODE_LICENSE");
  const plain = path.join(tmp, "plain2");
  fs.mkdirSync(plain);
  const s = await readRepo(plain);
  assert.notEqual(s.notGit, true);
  assert.equal(s.error?.code, "XCODE_LICENSE");
  assert.match(s.error?.detail ?? "", /Xcode license/);
});

test("rev-parse 만 실패해도 원인을 가린다 (dubious ownership)", async () => {
  fakeGit("dubious", `[ "$1" = "--version" ] && { echo "git version 2.45.0"; exit 0; }\necho "${DUBIOUS.split("\n")[0]}" >&2\nexit 128`);
  const found = await findRepo(tmp);
  assert.ok("error" in found && found.error.code === "DUBIOUS_OWNERSHIP");
});

test("git 이 없으면 GIT_NOT_FOUND, 낡은 git 은 GIT_TOO_OLD", async () => {
  const empty = path.join(tmp, "empty-bin");
  fs.mkdirSync(empty, { recursive: true });
  process.env.PATH = empty;
  assert.equal((await gitHealth(true)).error?.code, "GIT_NOT_FOUND");

  fakeGit("old", 'echo "git version 2.20.1"');
  const h = await gitHealth(true);
  assert.equal(h.error?.code, "GIT_TOO_OLD");
  assert.equal(h.error?.version, "2.20.1");
});

test("정상 git 은 통과하고 결과를 기억한다", async () => {
  const h = await gitHealth(true);
  assert.equal(h.ok, true);
  assert.ok(compareVersion(h.version ?? "0", "2.38.0") >= 0);
});
