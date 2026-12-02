# 개발 노트

예전 README 의 개발자용 내용입니다. 사용자용 소개는 [README.ko.md](../README.ko.md) · [README.md](../README.md).

## 실행

```bash
npm install
npm run dev      # 개발 (화면 HMR)
npm start        # 빌드 후 실행
npm test         # 단위·통합 테스트 (main·renderer)
npm run e2e      # 실제 앱 화면 E2E (Playwright)
npm run typecheck
npm run lint     # Biome
npm run dist:mac # 배포용 .dmg (docs/RELEASE.md)
```

처음 실행하면 저장소 폴더를 고르는 화면이 뜹니다(⌘O). 마지막으로 연 저장소는 다음 실행 때 자동으로 열립니다.

## 지금 단계: 5단계 + P3 완료

실제로 실행되는 조작:
- 기본: 커밋 메시지 수정, stage / unstage, 변경 버리기, 커밋·경로만 커밋·amend, 체크아웃 안 한 브랜치에 바로 커밋 (커밋한 변경은 Staged 에서 빠지고 작업 폴더엔 그대로 남음), 과거 커밋에 staged 변경 합치기(fixup, 뒤 커밋은 메모리에서 다시 올림), checkout, 새 브랜치, 브랜치 삭제
- 원격: 원격 추가·주소 변경·삭제, URL 로 clone (⌘⇧O), fetch, pull (체크아웃 안 한 브랜치도: 받은 뒤 앞으로 감기, 갈라졌으면 merge/rebase 를 메모리에서 계산 · 충돌이면 거절), push (원격이 없으면 주소를 물어 origin 추가)
- 히스토리: cherry-pick, 커밋 옮기기, 줄기 rebase, merge, 커밋 합치기·순서 변경·제거, revert, reset (mixed·soft·hard), 브랜치 포인터 옮기기
- 되돌리기(⌘Z) · 다시 실행(⇧⌘Z): 앱에서 한 조작 중 브랜치 위치를 바꾼 것을 하나씩 되돌림 (커밋류는 변경을 Staged 로 남김). stage·변경 버리기·stash 는 되돌릴 수 없음

- 커밋 서명: `commit.gpgsign` · `gpg.format` · `user.signingkey` 를 git 이 합친 값으로 읽고, 켜져 있으면 앱이 만드는 모든 `commit-tree` 에 `-S` 를 붙임 (`src/main/git/sign.ts` 의 `commitTree` 한 곳. 버리는 임시 커밋은 서명 안 함). 서명 실패면 ref 를 바꾸기 전에 오류. 상세 창은 고른 커밋 하나만 `%G?` 로 서명 상태를 읽고, 설정 창에서 확인 후 `git config --local commit.gpgsign` 으로 저장소에만 켜고 끔 (전역 설정·키·암호는 건드리지 않음)
- git bisect: 그래프 오른쪽 클릭 "bisect: 여기가 나쁨/좋음" 으로 `git bisect start` + 첫 표시 (추적 중인 파일에 변경이 있으면 거절). good·bad 가 다 모이면 git 이 가운데 커밋을 체크아웃하고, 배너에서 좋음/나쁨/건너뛰기(`git bisect good|bad|skip`) · 남은 단계(`rev-list --bisect-vars`) 를 보여 줌. 상태는 `opState.ts` 의 `readBisectState` 가 `.git/BISECT_START` · `refs/bisect/*` 에서 읽으므로 터미널에서 시작한 bisect 도 배너가 뜸. 찾으면 첫 나쁜 커밋을 고르고, 끝내기(`git bisect reset`) 로 시작 전 브랜치로 돌아감. **bisect 는 HEAD 만 옮기므로 ⌘Z 기록에 남지 않고, 진행 중에는 ⌘Z · 다시 실행을 거절함 — 빠져나오는 길은 reset** (`src/main/git/ops/bisectOps.ts`)
- 패치 내보내기 · 적용: 커밋(여러 개 고르면 오래된 것부터) 오른쪽 클릭 "패치로 저장… / 패치로 복사" 는 커밋마다 `git format-patch -1 --stdout --binary` 를 이어 붙인 mbox, 작업 영역 오른쪽 클릭은 `git diff HEAD` / `git diff --cached`. 파일 메뉴 "패치 적용…" 은 메일 형식(format-patch · mbox)이면 `git am --3way` (커밋이 생겨 ⌘Z 가능, 충돌이면 `.git/rebase-apply/applying` 을 보고 kind `am` 배너 → `git am --continue|--skip|--abort`, 충돌 없이 실패하면 `am --abort` 로 원래대로), 그냥 diff 면 `git apply --check` 후 `git apply` (안 맞으면 `--3way`, 그래도 안 되면 아무것도 안 바꾸고 오류). git apply 는 작업 영역만 바뀌어 ⌘Z 대상 아님 (`git apply -R` 안내). **파일 경로는 main 의 저장·열기 창에서만 받는다**: `patch:save` · `patch:copy` · `patch:apply` IPC 가 창을 띄우고, `repo:run` 으로 온 `patchExport` · `patchApply` 는 거절 (`src/main/git/ops/patchOps.ts`, `src/main/ipc/repoIpc.ts`)
- .gitignore 편집: 작업 영역 파일 오른쪽 클릭. 추적 안 하는 파일(`WorkingState.untracked`)은 "이 파일 무시 / `*.ext` 모두 무시 / 폴더 무시 / 나만 무시" → `ignoreAdd` (패턴은 `src/shared/ignore.ts` 가 glob 특수 문자·끝 공백을 escape 하고 `/` 로 고정, 파일이 없으면 만들고 끝 줄바꿈을 맞추고 같은 줄은 건너뜀). 추적 중인 파일은 "추적 멈추고 무시" → `untrackIgnore` (`git rm --cached` + `.gitignore`, 삭제로 stage 된다는 경고). ".gitignore 편집…" 창(`IgnoreSection`)은 `query:ignoreRead` · `query:ignoreMatches` (`git ls-files -o|-c -i --exclude=<패턴>`) · `query:ignoreWhy` (`git check-ignore -v --no-index`). 파일만 바꾸는 조작이라 `ctx.fileUndo` 에 전후 내용(+ index 에서 뺀 mode·oid)을 남기고, ⌘Z 는 이전 내용을 되쓰고 `git update-index --add --cacheinfo` 로 index 를 되살린다. 경로·패턴·대상은 main 에서 검사 (절대 경로 · `..` · `.git/` · 줄바꿈 · 심볼릭 링크 거절) (`src/main/git/ops/ignoreOps.ts`)
- git hook: `src/main/git/hooks.ts`. hook 폴더는 `git rev-parse --git-path hooks` (core.hooksPath 따름). `git commit` · `git push` 는 git 이 hook 을 돌리고, 실패하면 `withHooks` 가 설치된 hook 이름을 오류에 붙여 안내(hint)를 띄움. `commit-tree` 로 만드는 사용자 커밋은 앱이 직접 돌림: 다른 브랜치에 커밋 = pre-commit + commit-msg, 과거 커밋 fixup = pre-commit, 과거 커밋 메시지 수정 · 커밋 정리(reword/squash 메시지) = commit-msg (임시 파일에 쓰고 hook 이 고친 메시지를 씀). hook 실패면 ref 를 바꾸기 전에 `m.hookFailed` + hook 출력. 버리는 임시 커밋(ygg pending/empty)은 hook 없음. 커밋 정리를 실제 `rebase -i` 로 할 때 todo 의 `exec git commit --amend --no-verify` 는 메시지를 미리 확인했으므로 유지. 저장소별 건너뛰기는 `git config --local yggdrasil.skipHooks` (`setSkipHooks`), 켜면 commit · push 에 `--no-verify`. 설정 창은 `query:hooks` 로 설치된 hook · 실행 권한 · core.hooksPath(husky) 표시

히스토리 조작은 `git merge-tree` + `commit-tree` 로 작업 폴더를 건드리지 않고 계산합니다.
그래서 체크아웃하지 않은 브랜치에도 rebase·cherry-pick·merge 가 되고, **충돌이 나면 아무것도 바꾸지 않고** 충돌 파일을 알려 줍니다.
현재 브랜치가 바뀌면 `git reset --keep` 으로 작업 영역을 맞춥니다 (로컬 변경은 보존, 겹치면 git 이 거절).
조작 전 브랜치 위치는 `refs/yggdrasil/backup/` 에도 남습니다.

충돌 (4단계):
- 현재 브랜치의 cherry-pick · rebase · merge · revert · pull 은 충돌 지점에서 멈추고 배너와 해결 패널을 띄움
- 체크아웃하지 않은 브랜치에서 충돌이 나면 아무것도 바꾸지 않고 "체크아웃하고 진행할까요?" 를 물음
- 파일마다 A 쪽(--ours) · B 쪽(--theirs) · 직접 편집(에디터로 열고, 충돌 표시를 정리하면 해결로 표시), 패널에 실제 충돌 내용
- 계속 · 건너뛰기 · 중단을 실제 git 으로 실행. 터미널에서 시작해 멈춘 작업도 열면 그대로 이어서 해결 가능

큰 저장소 (5단계):
- merge 후 지워진 브랜치의 커밋(이름 없는 레인)은 가로 구간이 겹치지 않으면 같은 줄을 나눠 씀 (예: 커밋 1,601개 · 레인 301개 → 8줄)
- 처음엔 최근 커밋 400개, 캔버스 왼쪽 아래 "이전 커밋 더 불러오기" 로 400개씩 추가 (보던 자리 유지)
- 레인 이름은 가로로 스크롤해도 왼쪽에 고정
- 이름표를 끌 때 화면에 보이는 커밋에만 라벨을 붙이고, 조작 계산은 라벨에 닿을 때 (드래그 시작 14초 → 80ms)

아직 안 되는 것:
- 커밋을 merge 커밋 너머로 옮기기 · merge 커밋을 앞 커밋에 합치기 (어느 쪽 변경이 어디로 갈지 모호해 거절. merge 커밋은 merge 로 다시 만들어 줄기 정리 · rebase · 옮기기 · 과거 커밋 fixup 은 됨)

인증: 시스템의 git 자격 증명 도우미와 SSH 에이전트를 그대로 씁니다. 비밀번호 입력이 필요하면 멈추지 않고 실패로 알립니다.

## git 실패 원인 안내

- 원인 코드는 `src/shared/gitErrors.ts` (`GIT_ERROR_CODES`, 최소 버전 `MIN_GIT_VERSION` = 2.38, 코드별 복사용 명령). 문구는 i18n 의 `ge.<코드>.title · desc · fix`.
- 분류는 `src/main/git/errors.ts` 의 `classifyGitError({ spawnCode, exitCode, stderr, timedOut })` 한 곳. `remoteErrors.ts` 와 `execute.ts` 의 안내(hint)도 이 규칙을 쓴다. 새 원인은 `RULES` 에 정규식을 더하고 `tests/main/gitErrors.test.ts` 표에 stderr 표본을 넣는다.
- `src/main/git/health.ts`: `gitHealth()` (git --version — 없음 · Xcode 라이선스 · 명령어 도구 · 낡은 버전), `findRepo()` ("저장소 아님" 과 "git 실패" 구분). `readRepo` 는 `NOT_A_REPO` 일 때만 `notGit`, 그 밖의 실패는 `error: { code, detail, path }`.
- 화면: `shell/GitErrorSection` (원인 · 해결 방법 · 복사할 명령 · git 원문 · 다시 시도 · 다른 폴더). 시작 화면도 git 점검이 실패하면 이 화면을 보여 준다. 전역 설정 변경(safe.directory)이나 index.lock 삭제는 앱이 하지 않고 명령만 보여 준다.

## GitHub 연동

- 상단 **GitHub 로그인** → 브라우저에서 코드 입력·승인 (Device Flow, OAuth App `Ov23liCTALlDkudn2YA3`, 권한 `repo read:user`)
- 토큰은 OS 키체인 기반 암호화(Electron `safeStorage`)로 앱 데이터 폴더에 저장, 만료되는 토큰이면 refresh token 으로 자동 갱신
- 로그인하면 github.com HTTPS 원격의 fetch / pull / push / clone 에 토큰을 자동으로 씀 (명령 인자가 아니라 환경 변수로만 전달, 다른 호스트에는 주지 않음)
- 시작 화면 **내 GitHub 저장소에서 clone**, 원격 섹션 **GitHub 에 새 저장소로 올리기**, 브랜치 이름표 오른쪽 클릭 **GitHub PR 만들기**
- P3: 태그(달기·옮기기·삭제·push), 변경 덩어리 단위 stage/unstage, 커밋 나누기, 브랜치 없이 커밋 체크아웃, upstream 연결, 원격 브랜치 삭제, ⌘K 찾기, 파일 히스토리·blame
- 다시 실행(⌘⇧Z), 앱 안 충돌 편집기(구간별 A/B/둘 다 고르기), 줄 단위 stage, diff 좌우 비교·공백 무시·전체 보기·이미지 전후 보기, 그래프 필터(브랜치 숨김·작성자·기간)
- PR 목록 (리뷰 결정·검사 결과 표시, 브라우저에서 열기, `pr/<번호>` 브랜치로 받아 체크아웃)
- 원격 오류 안내: SSH 키·호스트 키·주소·인증·권한 문제를 원인과 해결 방법으로 보여 줌. SSH 는 암호·호스트 키를 묻느라 멈추지 않게 BatchMode 로 실행 (core.sshCommand 를 정해 두었으면 그대로 사용)
- GitHub 밖 HTTPS 호스트(GitLab·Bitbucket·사내 서버) 로그인: 인증이 필요하면 사용자 이름·토큰을 받아 git 자격 증명 도우미(macOS 키체인 등)에 저장하고 다시 시도. 앱은 토큰을 따로 보관하지 않음
- 여러 커밋 선택: ⌘ 클릭(하나씩)·Shift 클릭(같은 브랜치 범위)으로 고른 뒤 다른 브랜치 이름표에 끌거나 오른쪽 클릭하면 오래된 것부터 한꺼번에 cherry-pick
- 커밋 정리(interactive rebase): 브랜치 이름표 오른쪽 클릭 → 순서 바꾸기·메시지 수정·합치기(squash/fixup)·빼기를 한 창에서 정하고 미리 본 뒤 실행. 체크아웃 없이 처리하고, 충돌이 나면 현재 브랜치에서는 실제 rebase -i 로 멈춰 해결
- 서브모듈(상태·받기·열기), worktree(목록·다른 폴더에 체크아웃·열기·지우기, 다른 폴더가 쓰는 브랜치 표시), Git LFS 파일 표시와 미설치 안내
- 예전 커밋 찾기(reflog): HEAD 기록과 앱 백업을 보여 주고, 어느 브랜치에서도 닿지 않는 커밋을 표시. 새 브랜치로 살리기·현재 브랜치에 복사·그 커밋으로 되돌리기(reset --keep)
- 설정 (⌘,): 언어(시스템·한국어·English), 화면 색(시스템·밝게·어둡게), 글자 크기, 외부 에디터 명령, 자동 fetch, pull 방식, 켤 때 마지막 저장소 열기
- 그래프 확대 (30–200%): ⌃ 휠 · 트랙패드 핀치(Chromium 은 ctrlKey 붙은 `wheel` 로 보낸다)는 포인터 자리를 지키며 확대, ⌘+ · ⌘− · ⌘0 (보기 메뉴), 캔버스 오른쪽 아래 배율 버튼(누르면 100%). 그래프는 원래 좌표(`viewBox`)로 그리고 SVG 화면 크기만 배율만큼 바꾸므로 hit test · `getBoundingClientRect` · 드래그 라벨 · 메뉴 위치는 변환 없이 맞고, 그래프 좌표로 옮기는 것(레인 이름 고정 = `scrollLeft / 배율`, 최소 폭 = 화면 폭 / 배율, 미리보기 겹침)만 나눈다. 계산은 `src/renderer/src/model/zoom.ts`, DOM 쪽은 `canvasUtils.ts`. 배율은 저장소 경로별로 localStorage(`ygg-graph-zoom`)에 기억. **기본 viewMenu 의 ⌘+ · ⌘− · ⌘0 (화면 전체 확대)은 그래프 확대로 바꿨다** — 화면 전체 크기는 설정의 글자 크기(`setZoomFactor`) 하나로만 정하고, 다른 곳의 ⌃ 휠은 막고, 핀치 visual zoom 은 `setVisualZoomLevelLimits(1, 1)` 로 끈다
- 키보드만으로 사용: 그래프 화살표 탐색, Enter 고르기, Space 여러 개, Shift+F10 메뉴 (docs/ARCHITECTURE.md 의 접근성 표)
- 다른 OAuth App 으로 시험하려면 `YGG_GH_CLIENT_ID` 환경 변수로 Client ID 를 바꿀 수 있음

## 구조

자세한 내용은 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```
src/main      git 실행·조작·GitHub·IPC
src/preload   화면에 노출하는 API (gitApi, ghApi)
src/renderer  화면 (store · sections · interactions · model)
src/shared    공용 타입
tests/        Vitest 통합 테스트
```

## 점검용 실행

화면 오류를 모으고 캡처를 남긴 뒤 종료합니다. 점검 실행은 임시 프로필을 써서 실제 설정·최근 목록·로그인을 건드리지 않습니다.

```bash
npm run build
YGG_SMOKE=/path/to/repo YGG_SHOT=/tmp/shot.png npx electron .
# 화면에서 시나리오 실행: YGG_EVAL=/path/to/scenario.js 를 함께 주면 결과를 같이 출력
# 화면 언어 지정: YGG_LANG=en (또는 ko)
```


## 화면 자료 캡처 (`scripts/capture/`)

README · 랜딩 페이지에 쓰는 스크린샷을 다시 찍는 도구입니다. 장면마다 임시 HOME · 전역 git 설정(`GIT_CONFIG_GLOBAL`, `GIT_CONFIG_NOSYSTEM`) · 앱 프로필(`YGG_PROFILE`)을 새로 만들고, 고정된 작성자 · 날짜로 데모 저장소(acme-web: main · feature/login · feature/search · release/1.0 · 태그 · merge · origin 추적 브랜치 · stash · stage 된/안 된 변경)를 만든 뒤, Electron 프로세스를 하나씩 띄워 찍습니다. 실제 키체인 · 설정 · git 설정은 건드리지 않습니다.

```bash
npm run capture:shots        # 빌드 후 영어 · 밝은 테마 → .capture-out/en/
npm run capture:shots:ko     # 한국어 → .capture-out/ko/
npm run capture:demo         # 영어 시연 영상 → .capture-out/en/demo.mp4 · poster.png · demo.gif (ffmpeg 필요, gifski 있으면 GIF 에 사용)
npm run build && node scripts/capture/shots.mjs en .capture-out/en --theme dark --only drag,menu
# CAPTURE_DATE=2026-12-01 로 기준 날짜를 고정하면 다른 날 찍어도 해시 · "1 week ago" 가 같다 (없으면 오늘)
```

- 장면: `overview` · `dark`(항상 어두운 테마) · `drag` · `menu` · `result` · `diff` · `conflict` · `rebase` · `search` — README 의 `docs/assets/<lang>/*.jpg` 이름과 같습니다.
- 창은 1280×800, 2배율(`--force-device-scale-factor=2`)로 찍고, 기능이 보이는 요소의 사각형(`getBoundingClientRect`)에 여백을 두어 16:10 으로 자른 뒤 1600×1000 PNG + JPG(품질 85)로 남깁니다. 좌표를 손으로 적지 않으므로 레이아웃이 바뀌어도 따라갑니다.
- 영어 캡처는 화면에 남은 한글을 `report.json` 의 `hangul` 에 적습니다.
- `.capture-out/` 은 git 에 올리지 않습니다. 결과를 확인한 뒤 `docs/assets/<lang>/` · 랜딩 `public/media/<lang>/` 로 옮깁니다.
- `overview` · `dark` 는 확대를 72% 아래로 줄이지 않고 HEAD(오른쪽 끝)에 맞춰 스크롤합니다(왼쪽 끝은 잘릴 수 있음).
- 시연 영상(`demo.mjs`): 커밋 고르기 → `test(login): add form tests` 를 release/1.0 이름표로 끌기(놓을 곳 · 미리보기 · 명령 말풍선) → 메뉴에서 Copy(cherry-pick) → 활동 기록 → ⌘Z 되돌리기 → ⌘K 검색. 포인터는 부드러운 곡선으로 움직이고 페이지 안에 커서를 그립니다. 화면은 CDP `Page.startScreencast` 로 이어서 받고, 받은 시각대로 30fps 로 맞춰 ffmpeg 로 묶습니다(H.264 · yuv420p · faststart · 1600 너비, GIF 880 너비 · 12fps). ffmpeg 가 없으면 프레임(`demo-frames/`)과 묶는 명령만 남깁니다. 카메라: 돌리는 동안 포인터 자리와 확대 구간(`cam(배율, 대상)`: 커밋 고르기 1.6 · 끌기와 메뉴 1.8 따라가기 · 활동 기록 1.7 · ⌘Z 1.0 · ⌘K 1.5)을 시각과 함께 적고, 출력 눈금마다 임계 감쇠 스프링(약 0.7s)으로 배율 · 가운데를 옮겨 원본(2560×1600)을 16:10 으로 잘라 1600×1000 으로 줄입니다(Electron `nativeImage`). 따라가기는 데드존으로 떨림을 막고 창 밖으로 나가지 않게 막습니다. 처음 · 끝은 1.0, 포스터는 확대 전 첫 프레임. `--no-camera` 는 예전처럼 창 전체. `--keep-frames` 로 프레임을 남기고, 결과 수치는 `demo-report.json` 에 적습니다.
- 창이 화면보다 크면 맞추지 못하고 멈춥니다(작은 화면에서는 `lib.mjs` 의 `WIN` 을 줄입니다).
