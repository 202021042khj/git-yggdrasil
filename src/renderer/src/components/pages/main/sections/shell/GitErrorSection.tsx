import "./WelcomeSection.css";
import "./GitErrorSection.css";

import { useEffect, useRef, useState } from "react";

import { open } from "@/app/repoSession";
import { toast } from "@/components/ui/toastUtils";
import { gitErrorView } from "@/components/pages/main/sections/shell/gitErrorUtils";
import { t } from "@shared/i18n/i18n";
import type { RepoError } from "@shared/types/repo";

interface GitErrorSectionProps {
  error: RepoError;
  /** 다시 시도: 저장소를 다시 열거나 git 점검을 다시 한다. 아직 실패면 false */
  onRetry: () => Promise<boolean>;
}

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast(t("gerr.copied"));
  } catch {
    toast(t("gerr.copyFailed"));
  }
};

/**
 * git 이 실패해 폴더를 열지 못했을 때 (Xcode 라이선스 · safe.directory · 권한 · 손상 …): 원인 · 해결 방법 · 복사할 명령 · git 원문.
 * 전역 설정을 바꾸거나 lock 파일을 지우는 일은 앱이 하지 않고 명령만 보여 준다.
 */
const GitErrorSection = ({ error, onRetry }: GitErrorSectionProps) => {
  const [busy, setBusy] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const view = gitErrorView(error);

  // 화면이 뜨면 (부르는 쪽이 원인마다 key 를 바꾼다) 제목으로 초점을 옮겨 화면 읽기 프로그램이 바로 읽게 한다
  useEffect(() => { titleRef.current?.focus(); }, []);

  const handleRetry = async () => {
    setBusy(true);
    try {
      if (!(await onRetry())) toast(t("gerr.stillFailing"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div id="git-error" className="welcome" role="dialog" aria-modal="true" aria-labelledby="git-error-title" aria-describedby="git-error-desc" data-code={error.code}>
      <div className="welcome-card git-error-card">
        <div role="alert" className="git-error-head">
          <svg className="git-error-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
          <h1 id="git-error-title" ref={titleRef} tabIndex={-1} className="init-title">{view.title}</h1>
        </div>
        {error.path && !view.env && <p className="r-path">{error.path}</p>}
        <p id="git-error-desc" className="git-error-desc">{view.desc}</p>
        {view.version && <p className="git-error-version">{view.version}</p>}
        <p className="git-error-fix">{view.fix}</p>
        {view.commands.length > 0 && (
          <div className="git-error-cmds">
            <h2>{t("gerr.commands")}</h2>
            <ul>
              {view.commands.map((cmd) => (
                <li key={cmd} className="git-error-cmd">
                  <code>{cmd}</code>
                  <button type="button" className="git-error-copy" aria-label={`${t("gerr.copy")}: ${cmd}`} onClick={() => void copy(cmd)}>{t("gerr.copy")}</button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {error.detail && (
          <details className="git-error-raw">
            <summary>{t("gerr.raw")}</summary>
            <pre>{error.detail}</pre>
          </details>
        )}
        <button type="button" id="git-error-retry" className="commit-btn" disabled={busy} onClick={() => void handleRetry()}>{t("gerr.retry")}</button>
        <button type="button" id="git-error-other" className="clone-btn" disabled={busy} onClick={() => void open(window.gitApi.pick())}>{t("gerr.other")}</button>
      </div>
    </div>
  );
};

export default GitErrorSection;
