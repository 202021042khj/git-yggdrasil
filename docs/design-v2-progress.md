# 디자인 v2 코드 적용 진행 기록

세션이 끊기면 이 문서를 보고 이어서 진행한다. 서브에이전트에게 한 단계씩 맡기고, 메인 세션이 결과를 확인한다. 커밋은 하지 않는다 (사용자가 직접, 영어 커밋 메시지).

- 설계 원본: Figma `J4G2E1mwhtdXEKeJm7ivtf` 의 `v2 · Foundations` · `v2 · App Components` · `v2 · App Screens` · `v2 · Landing`
- 안내: [docs/design/v2-handoff.md](design/v2-handoff.md), 토큰 초안: `docs/design/tokens.v2.css` (앱), `git-yggdrasil-landing-fe/docs/design/tokens.v2.css` (랜딩)

| 단계 | 저장소 | 내용 | 상태 | 메모 |
|---|---|---|---|---|
| A1 | 앱 | 토큰 교체, 떠 있는 판 테두리 · 포커스 색, Pretendard | 완료 | tokens.css v2 교체, 2px 굵은 테두리 → 1px line + 모서리 r-sm/r-md, 포커스 → --focus. 글꼴은 pretendard · @fontsource-variable/jetbrains-mono 로컬 번들(Google Fonts 링크 제거, CSP font-src 'self'). 로고 글자 Pretendard 800. 어둡게 accent-on-accent-bg 대비(4.4:1) 때문에 브랜치 head · push 버튼 글자는 --focus. typecheck · lint · test · e2e 통과 |
| L1 | 랜딩 | 토큰 · 글꼴 교체, 공통(헤더 · 푸터 · 버튼) | 완료 | globals.css 를 Landing v2 토큰으로 교체, Pretendard 1.3.9 하나로 (Playfair · Noto Serif 제거), 헤더 · 푸터 · 언어 선택 · 알약 버튼 v2, 포커스 2px --focus, 공통 라벨에서 대문자 mono 제거 |
| L2 | 랜딩 | 홈 히어로 (가운데 제목, 등고선 + 마우스 스포트라이트) | 완료 | 가운데 제목(900 · clamp 36→104px) · 알약 버튼 · 16px 둥근 영상 틀, 등고선 SVG(public/media/contours.svg) + useHeroSpotlight(lerp 0.18, 터치 · 움직임 줄이기에서 끔), 연필 나무 제거. 고정 스크롤 복원(새 디자인 위): ≥1024px · 마우스 · 움직임 줄이기 아님에서 무대 sticky 720px, 제목 · 버튼 0→280px 흐려짐 · 영상 틀 40→680px 아래에서 올라오며 0.72→1 배(useHeroPin · HERO_PIN) |
| L3 | 랜딩 | 홈 나머지 섹션 (기능 · 설치 전 확인 · 소식 · 도움 띠) | 완료 | 기능: 도형 · 번호 표시 제거, 16px 회색 판 안 10px 둥근 스크린샷, 제목 32 Bold · 본문 17. 확인: surface 띠 2×2 + 둥근 체크. 소식: 1px 선 · 알약 버전 태그 · "→" 제거. 도움 띠: 가운데 정렬 + 알약 버튼(outlineInk 추가, paper 제거). 홈 상단바는 맨 위에서 투명(useScrolled), 모바일 상단바 3px 선 정리 |
| L4 | 랜딩 | 다운로드 페이지 | 완료 | 머리: 버전 알약 · 가운데 72 Black 제목 · 브랜드 점 감지 한 줄. 카드: 16px 둥근 surface + 추천은 2px 브랜드 선 · 알약, 파일 줄 12px (추천 brand-field + primary, 나머지 bg-muted + 테두리 버튼). Linux 넓은 카드, Releases 링크는 브랜드 글자. 처음 열기: surface 띠 · 32px 둥근 번호 배지 · 회색 버튼 칩, CommandChip 8px 잉크 상자. Shape · eyebrow 삭제 |
| L5 | 랜딩 | 문서 페이지 | 완료 | 3단 레이아웃(목차 · 본문 · 소주제 레일, 스크롤 위치 표시), v2 본문 타이포 · kbd · 코드 · 알림, 3px 선 제거. 시연 영상 테두리도 정리 |

### 화면 자료 다시 찍기 (영어 먼저)

| 단계 | 내용 | 상태 | 메모 |
|---|---|---|---|
| C1 | 저장소 안 캡처 도구(`scripts/capture/`) + 기능별로 잘라 낸 영어 스크린샷 | 완료 | `npm run capture:shots` → `.capture-out/en/` (git 제외). 장면마다 임시 환경 · 고정 데모 저장소 · Electron 하나, 요소 사각형 기준 16:10 자르기, 1600×1000 PNG+JPG 9장(overview · dark · drag · menu · result · diff · conflict · rebase · search). 경계에 반쯤 걸리는 이름표 · 알약은 숨김, 스크롤바 숨김, 경로는 `~/projects/acme-web` 로, 개요는 그래프 전체가 들어오게 확대 조정. 사용법은 DEVELOPMENT.md |
| C2 | 영어 시연 영상(mp4 · 포스터) + README GIF | 완료 | `npm run capture:demo` → demo.mp4 0.6MB · demo.gif 0.7MB (gifski) · poster 1600×1000, 22초 30fps (CDP 연속 녹화). 전체 화면 샷은 그래프 72% · HEAD 기준 |
| C3 | 랜딩(`public/media/en`) · README(`docs/assets/en`)에 반영 | 완료 | 랜딩 public/media/en (shot-* 5장 · demo.mp4 · poster) + SHOT/영상 크기 1600×1000, README docs/assets/en (jpg 9장 · demo.gif). 한국어 자료도 같은 방식으로 반영(랜딩 public/media, README docs/assets/ko). 메뉴 제목 대문자 변환 제거 후 메뉴 · 영상 다시 찍음 |

## 이어서 할 때
- "진행 중" 이나 첫 "대기" 단계부터.
- 앱 단계 끝: `npm run typecheck · lint · test · e2e`. 랜딩 단계 끝: `npm run typecheck · lint · build`.
