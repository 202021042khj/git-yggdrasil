# 디자인 v2 적용 안내

Figma(`J4G2E1mwhtdXEKeJm7ivtf`)의 v2 페이지를 코드에 옮길 때 보는 문서다. 아직 코드에는 연결하지 않았다.

| Figma 페이지 | 내용 |
|---|---|
| `v2 · Foundations` | 팔레트(primary 페트롤·틸 10단계, secondary, gray, 의미 색), 토큰 라이트/다크, 글자, 모서리, 그림자, 움직임 규칙 |
| `v2 · App Components` | 기존 앱 컴포넌트 42개를 복제해 변수 컬렉션 `App v2` 에 묶음 (이름 = CSS 변수) |
| `v2 · App Screens` | 기존 앱 화면 6장 (메인 라이트·다크, 끌기, 메뉴, 시작, 대화상자) 을 v2 컴포넌트로 교체 |
| `v2 · Landing` | 랜딩 홈 · 다운로드 · 문서 새 디자인 (각각 라이트·다크) + 히어로 스포트라이트 구현 규칙 |

변수 컬렉션: `v2 · Primitives`(색 단계) · `App v2`(앱, Light/Dark) · `Landing v2`(랜딩, Light/Dark). 각 변수의 Web 코드 문법이 `var(--…)` 로 들어 있다.

## 앱: 토큰 교체 + 작은 CSS 수정

1. `docs/design/tokens.v2.css` 내용으로 `src/renderer/src/styles/tokens.css` 를 바꾼다. 변수 이름이 같아서 대부분 이걸로 끝난다.
2. 떠 있는 판의 굵은 테두리를 1px 로 (v2 는 테두리 대신 그림자로 띄운다).
   - `components/ui/Menu.css:24`, `components/ui/Dropdown.css:23`, `components/ui/Dialog.css:44` 의 `border: 2px solid var(--line-strong)` → `1px solid var(--line)`
   - 포커스용 `border: 2px solid var(--accent)` 는 그대로 두되 색만 `var(--focus)` 로.
3. 글꼴: `pretendard` npm 패키지를 넣고 `styles/base.css` 에서 `pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css` 를 불러온다.
4. 상단바 로고 글자(`TopbarSection.css:24`, `--font-brand`)는 Pretendard 로 바뀐다. 이탤릭 세리프 로고를 지킬지는 따로 정한다.

## 랜딩: 새 디자인 (토큰만으로는 안 됨)

내용(글 · 사진 · 섹션 순서)은 그대로, 화면은 새로 만든다.

- 토큰: `Landing v2` 컬렉션 이름 그대로 `app/globals.css` 의 `:root` 를 다시 쓴다 (`--bg-page`, `--text-primary`, `--btn-primary-bg`, `--contour`, `--contour-glow` …).
- 글꼴: Playfair · Noto Serif KR → Pretendard 하나 (제목 Black/ExtraBold, 자간 -3%). 코드만 JetBrains Mono.
- 히어로: 가운데 큰 제목 + 버튼 2개, 아래 시연 영상. 연필 나무 그림은 빠지고 등고선 배경이 대신한다.
- 스포트라이트: Figma `Spec · Hero spotlight` 메모 참고 (같은 등고선 SVG 두 장 + `mask-image: radial-gradient(...)`, 터치 · 움직임 줄이기에서는 끔).
- 없앤 장식: `01 — FEATURES` 같은 대문자 라벨, `01 / 05` 번호, 원 · 네모 · 세모 표시, 버튼 뒤 `▶`.
- 버튼은 알약 모양(`border-radius: 999px`), primary 600 바탕 + 흰 글자.
