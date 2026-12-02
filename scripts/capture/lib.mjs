// 화면 자료 캡처 공용 도구: 따로 된 환경 · 데모 저장소 · 앱 띄우기 · 요소 기준 자르기 · 저장
// 실제 키체인·전역 git 설정·앱 설정은 건드리지 않는다 (HOME · git 설정 · 앱 프로필을 모두 임시 폴더로)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import pw from "@playwright/test";

const { _electron: electron } = pw;

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
/** 창 크기(CSS px)와 결과 그림 크기(16:10). 2배율로 찍은 뒤 이 크기로 맞춘다 */
export const WIN = { width: 1280, height: 800 }; // 작은 노트북 화면에도 들어가는 크기 (창이 화면보다 크면 줄어든다)
export const OUT = { width: 1600, height: 1000 };
const RATIO = OUT.width / OUT.height;

/** 따로 된 임시 환경: HOME · 전역 git 설정 · 앱 프로필 */
export function makeEnv({ lang, theme }) {
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ygg-capture-")));
  const home = path.join(tmp, "home");
  const profile = path.join(tmp, "profile");
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(profile, { recursive: true });
  const gitconfig = path.join(home, ".gitconfig");
  fs.writeFileSync(gitconfig, "[user]\n\tname = Mina Park\n\temail = mina@example.com\n[commit]\n\tgpgsign = false\n[tag]\n\tgpgsign = false\n[init]\n\tdefaultBranch = main\n[core]\n\tautocrlf = false\n");
  fs.writeFileSync(path.join(profile, "settings.json"), JSON.stringify({ language: lang, theme, zoom: 1, autoFetchMinutes: 0, reopenLast: false }));
  const env = {
    ...process.env,
    HOME: home,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: gitconfig,
    GIT_TERMINAL_PROMPT: "0",
    YGG_PROFILE: profile,
    YGG_LANG: lang,
    LANG: lang === "ko" ? "ko_KR.UTF-8" : "en_US.UTF-8",
  };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  return { tmp, home, profile, env };
}

// ---------- 데모 저장소 ----------
/** 날짜: CAPTURE_DATE(YYYY-MM-DD) 가 있으면 그날, 없으면 오늘 0시(UTC) 기준. 같은 날 다시 찍으면 같은 결과 */
function baseTime() {
  const d = process.env.CAPTURE_DATE ? new Date(`${process.env.CAPTURE_DATE}T00:00:00Z`) : new Date();
  d.setUTCHours(0, 0, 0, 0);
  return Math.floor(d.getTime() / 1000);
}

const AUTHORS = { mina: ["Mina Park", "mina@example.com"], leo: ["Leo Chen", "leo@example.com"], sara: ["Sara Kim", "sara@example.com"] };

/** 파일 내용 */
const F = {
  pkg: (v) => `{\n  "name": "acme-web",\n  "version": "${v}",\n  "private": true,\n  "scripts": { "dev": "vite", "build": "vite build" }\n}\n`,
  readme: "# acme-web\n\nMarketing site for Acme.\n",
  app0: `import { Header } from "./Header";\nimport { Footer } from "./Footer";\n\nexport function App() {\n  return (\n    <main>\n      <Header />\n      <section className="cards">\n        <article className="card">\n          <h2>Fast</h2>\n          <p>Ships in days, not weeks.</p>\n        </article>\n        <article className="card">\n          <h2>Simple</h2>\n          <p>One config file.</p>\n        </article>\n      </section>\n      <Footer />\n    </main>\n  );\n}\n`,
  app1: `import { useState } from "react";\nimport { Header } from "./Header";\nimport { Footer } from "./Footer";\n\nexport function App() {\n  const [dark, setDark] = useState(false);\n  return (\n    <main className={dark ? "dark" : ""}>\n      <Header onToggleTheme={() => setDark(!dark)} />\n      <section className="cards">\n        <article className="card">\n          <h2>Fast</h2>\n          <p>Ships in days, not weeks.</p>\n        </article>\n        <article className="card">\n          <h2>Simple</h2>\n          <p>One config file.</p>\n        </article>\n      </section>\n      <Footer />\n    </main>\n  );\n}\n`,
  app2: `import { useState } from "react";\nimport { Card } from "./Card";\nimport { Header } from "./Header";\nimport { Footer } from "./Footer";\n\nconst FEATURES = [\n  { title: "Fast", body: "Ships fast." },\n  { title: "Simple", body: "One file." },\n  { title: "Safe", body: "Undo it." },\n];\n\nexport function App() {\n  const [dark, setDark] = useState(false);\n  return (\n    <main className={dark ? "dark" : ""}>\n      <Header onToggleTheme={() => setDark(!dark)} />\n      <section className="cards">\n        {FEATURES.map((f) => <Card key={f.title} {...f} />)}\n      </section>\n      <Footer />\n    </main>\n  );\n}\n`,
  app3: `import { useState } from "react";\nimport { Card } from "./Card";\nimport { Header } from "./Header";\nimport { Footer } from "./Footer";\nimport { track } from "./analytics";\n\nconst FEATURES = [\n  { title: "Fast", body: "Ships fast." },\n  { title: "Simple", body: "One file." },\n  { title: "Safe", body: "Undo it." },\n];\n\nexport function App() {\n  const [dark, setDark] = useState(false);\n  const toggle = () => { setDark(!dark); track("theme", { dark: !dark }); };\n  return (\n    <main className={dark ? "dark" : ""}>\n      <Header onToggleTheme={toggle} />\n      <section className="cards">\n        {FEATURES.map((f) => <Card key={f.title} {...f} />)}\n      </section>\n      <Footer />\n    </main>\n  );\n}\n`,
  card: `export function Card({ title, body }: { title: string; body: string }) {\n  return (\n    <article className="card">\n      <h2>{title}</h2>\n      <p>{body}</p>\n    </article>\n  );\n}\n`,
  header0: `export function Header() {\n  return <header className="top">Acme</header>;\n}\n`,
  header1: `export function Header({ onToggleTheme }: { onToggleTheme?: () => void }) {\n  return (\n    <header className="top">\n      <a href="/">Acme</a>\n      <nav>\n        <a href="/pricing">Pricing</a>\n        <a href="/docs">Docs</a>\n      </nav>\n      {onToggleTheme && <button onClick={onToggleTheme}>Theme</button>}\n    </header>\n  );\n}\n`,
  headerWip: `export function Header({ onToggleTheme }: { onToggleTheme?: () => void }) {\n  return (\n    <header className="top sticky">\n      <a href="/">Acme</a>\n      <nav>\n        <a href="/pricing">Pricing</a>\n        <a href="/docs">Docs</a>\n        <a href="/blog">Blog</a>\n      </nav>\n      {onToggleTheme && <button onClick={onToggleTheme}>Theme</button>}\n    </header>\n  );\n}\n`,
  footer0: `export function Footer() {\n  return (\n    <footer>\n      <p>© Acme</p>\n    </footer>\n  );\n}\n`,
  footerMain: `export function Footer() {\n  return (\n    <footer>\n      <p>© Acme · <a href="/terms">Terms</a></p>\n    </footer>\n  );\n}\n`,
  footerRel: `export function Footer() {\n  return (\n    <footer>\n      <p>© {new Date().getFullYear()} Acme</p>\n    </footer>\n  );\n}\n`,
  css0: `body { font-family: system-ui; margin: 0; }\n.cards { display: grid; gap: 16px; }\n`,
  css1: `body { font-family: system-ui; margin: 0; }\n.cards { display: grid; gap: 16px; }\n.dark { background: #111; color: #eee; }\n`,
  css2: `body { font-family: system-ui; margin: 0; }\n.cards { display: grid; gap: 16px; }\n.dark { background: #111; color: #eee; }\n@media (max-width: 600px) { .cards { gap: 8px; padding: 0 12px; } }\n`,
  login1: `export function Login() {\n  return (\n    <form className="login">\n      <input name="email" type="email" placeholder="Email" />\n      <input name="password" type="password" placeholder="Password" />\n      <button>Sign in</button>\n    </form>\n  );\n}\n`,
  login2: `const EMAIL = /^[^@\\s]+@[^@\\s]+$/;\n\nexport function Login() {\n  const onSubmit = (e) => {\n    const email = new FormData(e.currentTarget).get("email");\n    if (!EMAIL.test(String(email))) { e.preventDefault(); alert("Invalid email"); }\n  };\n  return (\n    <form className="login" onSubmit={onSubmit}>\n      <input name="email" type="email" placeholder="Email" />\n      <input name="password" type="password" placeholder="Password" />\n      <button>Sign in</button>\n    </form>\n  );\n}\n`,
  loginTest: `import { render } from "@testing-library/react";\nimport { Login } from "./Login";\n\ntest("renders the form", () => {\n  const { getByPlaceholderText } = render(<Login />);\n  expect(getByPlaceholderText("Email")).toBeTruthy();\n});\n`,
  profile1: `export function Avatar({ src }: { src: string }) {\n  return <img className="avatar" src={src} alt="" />;\n}\n`,
  profile2: `export function Profile({ name }: { name: string }) {\n  return <section className="profile"><h2>{name}</h2></section>;\n}\n`,
  search1: `export function SearchBox({ onSearch }: { onSearch: (q: string) => void }) {\n  return <input type="search" placeholder="Search" onChange={(e) => onSearch(e.target.value)} />;\n}\n`,
  search2: `import { useMemo } from "react";\n\nfunction debounce(fn, ms) {\n  let t;\n  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };\n}\n\nexport function SearchBox({ onSearch }: { onSearch: (q: string) => void }) {\n  const run = useMemo(() => debounce(onSearch, 200), [onSearch]);\n  return <input type="search" placeholder="Search" onChange={(e) => run(e.target.value)} />;\n}\n`,
  contributing: "# Contributing\n\n1. Fork and branch from `main`.\n2. Run `npm test` before opening a PR.\n",
  analytics: `export function track(event: string, props: Record<string, unknown> = {}) {\n  navigator.sendBeacon?.("/api/events", JSON.stringify({ event, props }));\n}\n`,
};

/**
 * 데모 저장소 (acme-web) 를 만든다. 작성자·날짜가 고정이라 같은 날 다시 만들면 같은 해시가 나온다.
 * main · feature/login · feature/search · release/1.0 · 태그 v0.1.0/v0.2.0 · merge 커밋 ·
 * origin(로컬 bare) 원격 추적 브랜치 · stash · (dirty 이면) stage 된/안 된 변경
 */
export function makeDemoRepo(tmp, env, { dirty = true } = {}) {
  const repo = path.join(tmp, "acme-web");
  const origin = path.join(tmp, "origin.git");
  fs.mkdirSync(repo);
  const t0 = baseTime() - 12 * 86400;
  let step = 0;
  const git = (...args) => execFileSync("git", args, { cwd: repo, env: gitEnv(), encoding: "utf8" }).trim();
  const when = () => `${t0 + step * 5 * 3600 + 9 * 3600} +0000`;
  let who = AUTHORS.mina;
  const gitEnv = () => ({ ...env, GIT_AUTHOR_NAME: who[0], GIT_AUTHOR_EMAIL: who[1], GIT_COMMITTER_NAME: who[0], GIT_COMMITTER_EMAIL: who[1], GIT_AUTHOR_DATE: when(), GIT_COMMITTER_DATE: when() });
  const write = (files) => {
    for (const [f, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true });
      fs.writeFileSync(path.join(repo, f), text);
    }
  };
  const commit = (msg, files, author = "mina") => {
    step++;
    who = AUTHORS[author];
    write(files);
    git("add", "-A");
    git("commit", "-q", "-m", msg);
  };

  git("init", "-q", "-b", "main");
  commit("chore: initial project scaffold", { "package.json": F.pkg("0.1.0"), "README.md": F.readme, "src/App.tsx": F.app0, "src/Header.tsx": F.header0, "src/Footer.tsx": F.footer0, "src/styles.css": F.css0 });
  commit("feat: add header navigation", { "src/Header.tsx": F.header1 }, "leo");
  commit("feat: dark mode toggle", { "src/App.tsx": F.app1, "src/styles.css": F.css1 });
  step++; who = AUTHORS.mina;
  git("tag", "-a", "v0.1.0", "-m", "First preview");
  git("branch", "release/1.0");
  commit("refactor: extract Card component", { "src/Card.tsx": F.card, "src/App.tsx": F.app2 }, "sara");
  git("branch", "feature/login");
  git("branch", "feature/profile");
  commit("fix: card spacing on mobile", { "src/styles.css": F.css2 }, "leo");
  git("branch", "feature/search");

  git("switch", "-q", "feature/profile");
  commit("feat(profile): avatar component", { "src/Avatar.tsx": F.profile1 }, "sara");
  commit("feat(profile): profile page", { "src/Profile.tsx": F.profile2 }, "sara");
  git("switch", "-q", "main");
  step++; who = AUTHORS.mina;
  git("merge", "-q", "--no-ff", "-m", "Merge branch 'feature/profile'", "feature/profile");
  git("branch", "-q", "-D", "feature/profile");
  step++;
  git("tag", "-a", "v0.2.0", "-m", "Profiles");

  git("switch", "-q", "feature/login");
  commit("feat(login): add login form", { "src/Login.tsx": F.login1 }, "leo");
  commit("fix(login): validate email", { "src/Login.tsx": F.login2 }, "leo");

  git("switch", "-q", "release/1.0");
  commit("chore(release): bump version to 1.0.0", { "package.json": F.pkg("1.0.0") });
  commit("fix: show year in footer", { "src/Footer.tsx": F.footerRel });

  git("switch", "-q", "feature/search");
  commit("feat(search): add search box", { "src/SearchBox.tsx": F.search1 }, "sara");
  commit("feat(search): debounce input", { "src/SearchBox.tsx": F.search2 }, "sara");

  git("switch", "-q", "main");
  commit("docs: add contributing guide", { "CONTRIBUTING.md": F.contributing });

  // 원격: 로컬 bare 저장소. main · feature/login · release/1.0 을 올려 두고, 이후 커밋으로 ↑1 을 만든다
  execFileSync("git", ["init", "-q", "--bare", origin], { env, encoding: "utf8" });
  git("remote", "add", "origin", origin);
  git("push", "-q", "-u", "origin", "main", "feature/login", "release/1.0");
  git("push", "-q", "origin", "v0.1.0", "v0.2.0");

  commit("feat: footer links", { "src/Footer.tsx": F.footerMain });
  git("switch", "-q", "feature/login");
  commit("test(login): add form tests", { "src/Login.test.tsx": F.loginTest }, "leo");
  git("switch", "-q", "main");

  // stash 하나
  step++;
  write({ "src/Header.tsx": F.headerWip });
  git("stash", "push", "-q", "-m", "wip: sticky header");

  if (dirty) {
    write({ "src/analytics.ts": F.analytics });
    git("add", "src/analytics.ts");
    write({ "src/App.tsx": F.app3 });
  }
  return { repo, git };
}

// ---------- 앱 ----------
/** 빌드된 앱(out/)을 2배율·고정 창 크기로 띄우고 저장소를 연다. 찍을 때마다 새 프로세스 하나 */
export async function launchApp({ env, repo, theme = "light" }) {
  const app = await electron.launch({
    cwd: ROOT,
    args: [".", "--force-device-scale-factor=2"],
    env,
    timeout: 60_000,
  });
  const page = await app.firstWindow();
  // Playwright 는 기본으로 밝은 색 모드를 흉내 낸다. 설정의 테마와 맞춰 둔다
  await page.emulateMedia({ colorScheme: theme });
  await app.evaluate(({ BrowserWindow }, s) => {
    const w = BrowserWindow.getAllWindows()[0];
    w.setContentSize(s.width, s.height);
    w.center();
  }, WIN);
  await page.waitForFunction((s) => innerWidth === s.width && innerHeight === s.height, WIN, { timeout: 10_000 })
    .catch(() => { throw new Error(`창을 ${WIN.width}x${WIN.height} 로 맞추지 못함 (화면이 작은지 확인)`); });
  await page.waitForFunction(() => !!globalThis.__yggDebug, null, { timeout: 30_000 });
  await page.evaluate((dir) => globalThis.__yggDebug.openRepo(dir), repo);
  await page.waitForFunction(() => document.querySelectorAll("#graph .node").length > 5, null, { timeout: 30_000 });
  await settle(page);
  return { app, page };
}

/** 그림이 다 그려질 때까지: 글꼴 · 두 프레임 · 잠깐 */
export async function settle(page, ms = 300) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  await page.waitForTimeout(ms);
}

/**
 * 그래프가 캔버스에 들어오게 확대 비율을 줄인다. min: 이보다 작게는 줄이지 않는다(글자가 너무 작아지지 않게).
 * anchor "head": 다 안 들어오면 HEAD(오른쪽 끝)가 보이게 오른쪽 · HEAD 높이에 맞춘다 (왼쪽 끝은 잘려도 된다)
 */
export async function fitGraph(page, { min = 0.3, anchor = "left" } = {}) {
  for (let i = 0; i < 3; i++) {
    const z = await page.evaluate((min) => {
      const w = document.getElementById("canvas-wrap"), b = w.getBoundingClientRect();
      let right = 0;
      for (const el of document.querySelectorAll("#graph .node, #graph .ref, #graph text")) right = Math.max(right, el.getBoundingClientRect().right - b.left + w.scrollLeft);
      const cur = globalThis.__yggDebug.store.ui.graphZoom;
      const next = Math.max(min, Math.min(1, cur * (w.clientWidth - 24) / right));
      if (Math.abs(next - cur) > 0.01) globalThis.__yggDebug.store.update({ graphZoom: next });
      return next;
    }, min);
    await settle(page, 200);
    if (z >= 1) break;
  }
  await page.evaluate((anchor) => {
    const w = document.getElementById("canvas-wrap");
    if (anchor !== "head") { w.scrollLeft = 0; return; }
    const b = w.getBoundingClientRect();
    let right = 0;
    for (const el of document.querySelectorAll("#graph .node, #graph .ref, #graph text")) right = Math.max(right, el.getBoundingClientRect().right - b.left + w.scrollLeft);
    w.scrollLeft = Math.max(0, right + 24 - w.clientWidth);
    const head = document.querySelector("#graph .ref.head");
    if (head) {
      const h = head.getBoundingClientRect();
      w.scrollTop = Math.max(0, h.top - b.top + w.scrollTop - w.clientHeight * 0.35);
    }
  }, anchor);
  await settle(page);
}
/** 마우스를 창 구석으로 치워 hover 흔적을 없앤다 */
export async function parkMouse(page) {
  await page.mouse.move(WIN.width - 2, WIN.height - 2);
}

/** 선택자들의 보이는 요소 사각형 합 (CSS px). 없는 것은 건너뛴다 */
export async function unionRect(page, selectors) {
  return page.evaluate((sels) => {
    let box = null;
    for (const sel of sels) {
      for (const el of document.querySelectorAll(sel)) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        box = box
          ? { x1: Math.min(box.x1, r.left), y1: Math.min(box.y1, r.top), x2: Math.max(box.x2, r.right), y2: Math.max(box.y2, r.bottom) }
          : { x1: r.left, y1: r.top, x2: r.right, y2: r.bottom };
      }
    }
    return box && { x: box.x1, y: box.y1, width: box.x2 - box.x1, height: box.y2 - box.y1 };
  }, selectors);
}

/** 사각형을 여백을 두고 16:10 으로 넓힌 뒤 창 안으로 맞춘다. within: 이 사각형 밖으로는 넓히지 않는다 */
export function fitBox(box, { pad = 24, min = { width: 800, height: 500 }, within, top = false } = {}) {
  const lim = within ?? { x: 0, y: 0, width: WIN.width, height: WIN.height };
  let w = Math.max(box.width + pad * 2, min.width);
  let h = Math.max(box.height + pad * 2, min.height);
  if (w / h < RATIO) w = h * RATIO; else h = w / RATIO;
  if (w > lim.width) { w = lim.width; h = w / RATIO; }
  if (h > lim.height) { h = lim.height; w = h * RATIO; }
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  let x = Math.min(Math.max(cx - w / 2, lim.x), lim.x + lim.width - w);
  // top: 긴 패널(diff 등)은 가운데가 아니라 머리부터 보이게
  let y = Math.min(Math.max(top ? box.y - pad : cy - h / 2, lim.y), lim.y + lim.height - h);
  x = Math.max(lim.x, Math.round(x)); y = Math.max(lim.y, Math.round(y));
  return { x, y, width: Math.min(Math.round(w), Math.floor(lim.x + lim.width - x)), height: Math.min(Math.round(h), Math.floor(lim.y + lim.height - y)) };
}

/** clip(CSS px) 을 2배율로 찍고 OUT 크기로 맞춰 PNG 를 쓴다. jpg 이면 같은 이름의 JPG(품질 85)도 */
export async function shoot(app, page, file, clip, { jpg = true } = {}) {
  const raw = await page.screenshot({ clip: clip ?? { x: 0, y: 0, ...WIN }, scale: "device", animations: "disabled", caret: "hide" });
  const out = await app.evaluate(({ nativeImage }, { b64, size, jpg }) => {
    let img = nativeImage.createFromBuffer(Buffer.from(b64, "base64"), { scaleFactor: 1 });
    const s = img.getSize();
    if (s.width !== size.width || s.height !== size.height) img = img.resize({ ...size, quality: "best" });
    return { png: img.toPNG().toString("base64"), jpg: jpg ? img.toJPEG(85).toString("base64") : null, raw: s };
  }, { b64: raw.toString("base64"), size: OUT, jpg });
  fs.writeFileSync(`${file}.png`, Buffer.from(out.png, "base64"));
  if (out.jpg) fs.writeFileSync(`${file}.jpg`, Buffer.from(out.jpg, "base64"));
  return out.raw;
}

/** 실제 마우스로 끌기 시작해 target 위에서 멈춘다 (놓지 않음) */
export async function dragHold(page, from, to) {
  const a = await page.locator(from).first().boundingBox();
  const b = await page.locator(to).first().boundingBox();
  if (!a || !b) throw new Error(`끌 대상을 찾지 못함: ${!a ? from : to}`);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 + 10, { steps: 5 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 20 });
  await page.waitForTimeout(400);
}

/** 화면에 남은 한글 (영어 캡처 점검용) */
export async function leftoverHangul(page, sel = "body") {
  return page.evaluate((s) => {
    const el = document.querySelector(s);
    const text = el ? el.innerText : "";
    return [...new Set(text.match(/[가-힣]+/g) ?? [])];
  }, sel);
}

/** 찍기 직전 공통 정리: 스크롤바 숨기기 · 임시 폴더 경로를 보기 좋은 경로로 */
export async function tidy(page, tmp) {
  await page.addStyleTag({ content: "::-webkit-scrollbar { display: none !important; } * { scrollbar-width: none !important; }" });
  await page.evaluate((prefix) => {
    const fix = (v) => v.split(prefix).join("~/projects");
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.nodeValue.includes(prefix)) n.nodeValue = fix(n.nodeValue);
    for (const el of document.querySelectorAll("[title]")) if (el.title.includes(prefix)) el.title = fix(el.title);
  }, tmp);
}

/** 자르는 틀 경계에 걸려 반쯤 잘리는 이름표 · 놓을 곳 알약 · 커밋 제목은 숨긴다 (완전히 안 · 밖인 것은 그대로) */
export async function hideCut(page, clip, selectors = ["#v2-layer > *", "#graph .ref", "#graph [data-drag]", "#graph text", "#graph .lane-tag", "#ghost-graph .ref", "#ghost-graph text", "#ghost-graph .lane-tag"]) {
  return page.evaluate(({ c, sels }) => {
    let n = 0;
    for (const el of document.querySelectorAll(sels.join(","))) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const inside = r.left >= c.x && r.top >= c.y && r.right <= c.x + c.width && r.bottom <= c.y + c.height;
      const outside = r.right <= c.x || r.left >= c.x + c.width || r.bottom <= c.y || r.top >= c.y + c.height;
      if (!inside && !outside) { el.style.visibility = "hidden"; n++; }
    }
    return n;
  }, { c: clip, sels: selectors });
}
