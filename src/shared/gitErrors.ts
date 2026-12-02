// git 실패 원인 코드 (main 이 분류하고 화면이 코드별 안내를 고른다). 문구는 i18n 의 ge.<코드>.title · desc · fix.

export const GIT_ERROR_CODES = [
  // git 자체를 못 쓰는 경우 (어느 폴더를 열어도 같다)
  "GIT_NOT_FOUND", "XCODE_LICENSE", "XCODE_CLT_MISSING", "GIT_TOO_OLD",
  // 이 폴더 · 저장소 문제
  "DUBIOUS_OWNERSHIP", "NOT_A_REPO", "PERMISSION_DENIED", "INDEX_LOCKED", "REPO_CORRUPT", "BAD_CONFIG", "TIMEOUT", "DISK_FULL",
  // 원격 접속
  "SSH_KEY", "HOST_KEY_UNKNOWN", "HOST_KEY_CHANGED", "DNS", "CONNECT", "HTTPS_AUTH", "REMOTE_NOT_FOUND", "REMOTE_DENIED",
  // 조작 중
  "HOOK_FAILED", "SIGN_FAILED",
  "UNKNOWN",
] as const;

export type GitErrorCode = (typeof GIT_ERROR_CODES)[number];

/** 앱이 쓰는 git 기능(merge-tree --write-tree 등)이 들어온 최소 버전 */
export const MIN_GIT_VERSION = "2.38.0";

/** git 이 아예 실행되지 않거나 너무 낡은 경우: 저장소와 무관하게 앱 전체가 막힌다 */
export const ENV_ERROR_CODES: ReadonlySet<GitErrorCode> = new Set(["GIT_NOT_FOUND", "XCODE_LICENSE", "XCODE_CLT_MISSING", "GIT_TOO_OLD"]);

/** "1.2.3" 끼리 비교: a < b 면 음수 */
export function compareVersion(a: string, b: string): number {
  const pa = a.split(".").map((n) => Number.parseInt(n, 10) || 0), pb = b.split(".").map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** `git version 2.39.5 (Apple Git-154)` → "2.39.5" */
export const parseGitVersion = (out: string): string | null => /git version (\d+(?:\.\d+){1,3})/.exec(out)?.[1] ?? null;

/** 코드별로 터미널에서 그대로 실행할 명령 (화면이 복사 버튼과 함께 보여 준다). 앱이 대신 실행하지는 않는다 */
export function gitErrorCommands(code: GitErrorCode, path: string): string[] {
  const q = `"${path.replace(/(["\\$`])/g, "\\$1")}"`;
  switch (code) {
    case "XCODE_LICENSE": return ["sudo xcodebuild -license accept"];
    case "XCODE_CLT_MISSING": return ["xcode-select --install"];
    case "GIT_NOT_FOUND": return ["xcode-select --install", "brew install git"];
    case "GIT_TOO_OLD": return ["brew install git", "git --version"];
    case "DUBIOUS_OWNERSHIP": return [`git config --global --add safe.directory ${q}`];
    case "INDEX_LOCKED": return ["ps aux | grep -i '[g]it '", `rm ${q.slice(0, -1)}/.git/index.lock"`];
    case "PERMISSION_DENIED": return [`ls -ld ${q} ${q.slice(0, -1)}/.git"`];
    case "REPO_CORRUPT": return [`git -C ${q} fsck --full`];
    case "BAD_CONFIG": return [`git -C ${q} config --list --show-origin`];
    case "DISK_FULL": return ["df -h"];
    default: return [];
  }
}
