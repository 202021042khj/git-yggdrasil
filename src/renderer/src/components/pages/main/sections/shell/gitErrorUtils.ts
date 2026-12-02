// git 실패 안내 화면의 내용 고르기와, 시작 화면에서 쓰는 git 상태 점검 (git --version)
import { createStore } from "@/lib/createStore";
import { ENV_ERROR_CODES, gitErrorCommands, MIN_GIT_VERSION } from "@shared/gitErrors";
import { t } from "@shared/i18n/i18n";
import type { RepoError } from "@shared/types/repo";

export interface GitErrorView {
  title: string;
  desc: string;
  fix: string;
  /** 터미널에서 실행할 명령 (복사용). 앱이 대신 실행하지 않는다 */
  commands: string[];
  /** GIT_TOO_OLD 일 때 "지금 버전 · 필요한 버전" */
  version: string | null;
  /** git 자체를 못 쓰는 문제 (폴더를 바꿔도 소용없다) */
  env: boolean;
}

/** 오류 코드 → 화면에 보일 문구와 명령 */
export function gitErrorView(error: RepoError): GitErrorView {
  const c = error.code;
  return {
    title: t(`ge.${c}.title`),
    desc: t(`ge.${c}.desc`),
    fix: t(`ge.${c}.fix`),
    commands: gitErrorCommands(c, error.path || "."),
    version: c === "GIT_TOO_OLD" && error.version ? t("gerr.version", { version: error.version, min: MIN_GIT_VERSION }) : null,
    env: ENV_ERROR_CODES.has(c),
  };
}

/** 저장소를 열기 전에 알아낸 git 실행 문제 (없으면 null). 시작 화면이 대신 오류 안내를 보여 준다 */
export const healthStore = createStore<RepoError | null>(null);

/** git --version 점검. 문제가 있으면 healthStore 에 넣고, 해결됐으면 비운다. 고쳐졌는지 돌려준다 */
export async function checkGitHealth(force = false): Promise<boolean> {
  try {
    const h = await window.gitApi.health(force);
    healthStore.set(h.error ?? null);
    return h.ok;
  } catch {
    return true; // 점검 자체가 실패하면 막지 않는다 (저장소를 열 때 다시 가려진다)
  }
}
