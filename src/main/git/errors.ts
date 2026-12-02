// git 실패 원인 분류: (실행 오류 코드, 종료 코드, stderr) → GitErrorCode, 그리고 사람이 읽을 안내.
// git·ssh 의 영어 오류 문구(LC_ALL=C)를 본다. 원격 안내(remoteErrors.ts)와 hook·서명 안내도 여기 규칙을 쓴다.
import { t } from "@shared/i18n/i18n";
import type { GitErrorCode } from "@shared/gitErrors";

export interface GitFailure {
  /** 실행 자체가 실패한 경우의 오류 코드 (ENOENT · EACCES …) */
  spawnCode?: string | null;
  exitCode?: number | null;
  stderr?: string | null;
  /** 시간 초과로 멈췄는지 */
  timedOut?: boolean;
}

export interface GitHint {
  /** 한 줄 원인 */
  title: string;
  /** 해결 방법 (여러 줄 가능) */
  fix: string;
}

/** 위에서부터 처음 맞는 규칙. 환경(Xcode 등) → 원격 → 저장소 순서: 앞쪽이 더 구체적이다 */
const RULES: Array<[GitErrorCode, RegExp]> = [
  ["XCODE_LICENSE", /not agreed to the Xcode|xcodebuild -license/i],
  ["XCODE_CLT_MISSING", /invalid active developer path|No developer tools were found|requires the command line developer tools/i],
  ["DUBIOUS_OWNERSHIP", /detected dubious ownership|safe\.directory/],
  ["SSH_KEY", /Permission denied \(publickey/],
  ["HOST_KEY_CHANGED", /REMOTE HOST IDENTIFICATION HAS CHANGED/],
  ["HOST_KEY_UNKNOWN", /Host key verification failed/],
  ["DNS", /Could not resolve hostname|Could not resolve host/],
  ["CONNECT", /Connection (refused|timed out)|Operation timed out|timed out after|Timed out, stopped|시간 초과/],
  ["HTTPS_AUTH", /could not read Username|terminal prompts disabled|Authentication failed|Invalid username or password/],
  ["REMOTE_NOT_FOUND", /Repository not found|does not appear to be a git repository|returned error: 404/],
  ["REMOTE_DENIED", /Permission to .* denied|returned error: 403/],
  ["HOOK_FAILED", /hook (?:declined|failed)|pre-commit hook|commit-msg hook|pre-push hook|husky - /i],
  ["SIGN_FAILED", /gpg failed to sign|failed to sign|signing failed|error: (?:gpg|ssh-keygen)|Couldn't (?:load|find) (?:public )?key/i],
  ["DISK_FULL", /No space left on device|ENOSPC|Disk quota exceeded/i],
  ["INDEX_LOCKED", /index\.lock'?: File exists|Unable to create '[^']*\.lock'|Another git process seems to be running/i],
  ["BAD_CONFIG", /bad config (?:line|variable|value|file)|bad numeric config value|bad boolean config value/i],
  ["NOT_A_REPO", /not a git repository \(or any|not a git repository$/m],
  ["REPO_CORRUPT", /bad object|is corrupt|corrupt (?:loose|pack|object|index)|index file (?:smaller than expected|corrupt)|bad signature 0x|invalid gitfile format|not a git repository: |unable to read tree|bad tree object|unknown repository format|fatal: bad (?:revision|default revision) 'HEAD'/i],
  ["PERMISSION_DENIED", /Permission denied|EACCES|Operation not permitted/],
];

/** 이 코드의 규칙만 따로 본다 (다른 규칙보다 먼저 볼 때: 예 hook 출력) */
export const matchesCode = (code: GitErrorCode, text: string): boolean => RULES.some(([c, re]) => c === code && re.test(text));

/** 실패 하나를 원인 코드로. 모르는 오류는 UNKNOWN */
export function classifyGitError({ spawnCode, exitCode, stderr, timedOut }: GitFailure): GitErrorCode {
  if (spawnCode === "ENOENT") return "GIT_NOT_FOUND";
  if (spawnCode === "EACCES" && !stderr) return "PERMISSION_DENIED";
  const text = stderr || "";
  if (timedOut && !/not agreed to the Xcode/i.test(text)) return "TIMEOUT";
  for (const [code, re] of RULES) if (re.test(text)) return code;
  // macOS 의 /usr/bin/git 은 Xcode 문제면 69(EX_UNAVAILABLE)로 끝난다
  if (exitCode === 69) return "XCODE_LICENSE";
  return "UNKNOWN";
}

const host = (stderr: string) => /(?:resolve hostname|resolve host:?) ?([\w.-]+)?/.exec(stderr)?.[1];

/** 원격 접속 코드의 안내 (예전 remoteErrors 문구 그대로) */
function remoteHint(code: GitErrorCode, stderr: string): GitHint | null {
  switch (code) {
    case "SSH_KEY": return { title: t("re.sshKey.title"), fix: t("re.sshKey.fix") };
    case "HOST_KEY_CHANGED": return { title: t("re.hostChanged.title"), fix: t("re.hostChanged.fix") };
    case "HOST_KEY_UNKNOWN": return { title: t("re.hostUnknown.title"), fix: t("re.hostUnknown.fix") };
    case "DNS": return { title: t("re.dns.title", { host: host(stderr) ?? null }), fix: t("re.dns.fix") };
    case "CONNECT": return { title: t("re.connect.title"), fix: t("re.connect.fix") };
    case "HTTPS_AUTH": return { title: t("re.https.title"), fix: /github\.com/.test(stderr) ? t("re.https.fixGithub") : t("re.https.fixOther") };
    case "REMOTE_NOT_FOUND": return { title: t("re.notFound.title"), fix: t("re.notFound.fix") };
    case "REMOTE_DENIED": return { title: t("re.denied.title"), fix: t("re.denied.fix") };
    default: return null;
  }
}

export const REMOTE_CODES: ReadonlySet<GitErrorCode> = new Set(["SSH_KEY", "HOST_KEY_CHANGED", "HOST_KEY_UNKNOWN", "DNS", "CONNECT", "HTTPS_AUTH", "REMOTE_NOT_FOUND", "REMOTE_DENIED"]);

/** 코드별 안내. 원격 코드는 기존 re.* 문구, hook·서명은 m.*Hint, 나머지는 ge.<코드> */
export function hintFor(code: GitErrorCode, stderr = ""): GitHint {
  const remote = remoteHint(code, stderr);
  if (remote) return remote;
  if (code === "HOOK_FAILED") return { title: t("m.hookHint.title"), fix: t("m.hookHint.fix") };
  if (code === "SIGN_FAILED") return { title: t("m.signHint.title"), fix: t("m.signHint.fix") };
  return { title: t(`ge.${code}.title`), fix: t(`ge.${code}.fix`) };
}

/** 조작 실패에 붙일 안내: 원인을 알 수 있는 경우만 (UNKNOWN · NOT_A_REPO 는 null) */
export function explainGitError(failure: GitFailure | string | null | undefined): GitHint | null {
  if (!failure) return null;
  const f = typeof failure === "string" ? { stderr: failure } : failure;
  const code = classifyGitError(f);
  return code === "UNKNOWN" || code === "NOT_A_REPO" ? null : hintFor(code, f.stderr || "");
}
