// 원격(SSH·HTTPS) 접속 오류를 사람이 읽을 수 있는 안내로 바꾼다. 분류 규칙은 errors.ts 한 곳에 있다.
import { classifyGitError, hintFor, REMOTE_CODES, type GitHint } from "@/git/errors";

export type RemoteHint = GitHint;

/** 원격 접속 오류면 안내를, 아니면 null */
export function explainRemoteError(stderr: string | undefined | null): RemoteHint | null {
  if (!stderr) return null;
  const code = classifyGitError({ stderr });
  return REMOTE_CODES.has(code) ? hintFor(code, stderr) : null;
}

export const hintText = (h: RemoteHint) => `${h.title}\n${h.fix}`;
