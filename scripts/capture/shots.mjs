#!/usr/bin/env node
// README · 랜딩 페이지용 화면 자료를 찍는다 (먼저 npm run build)
//   node scripts/capture/shots.mjs <en|ko> <outDir> [--theme light|dark] [--only drag,menu]
// 찍을 때마다 새 임시 환경 · 새 데모 저장소 · 새 Electron 프로세스 하나 (한 프로세스를 다시 쓰면 멈춘 적이 있다)
// 그림은 기능이 보이는 요소의 사각형을 기준으로 잘라 16:10 · 1600×1000 PNG (+ JPG 품질 85) 로 남긴다
import fs from "node:fs";
import path from "node:path";
import { dragHold, fitBox, fitGraph, hideCut, tidy, launchApp, leftoverHangul, makeDemoRepo, makeEnv, parkMouse, settle, shoot, unionRect, WIN } from "./lib.mjs";

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const theme = flag("--theme") ?? "light";
const only = flag("--only")?.split(",");
const [lang, outArg] = args;
if (!["en", "ko"].includes(lang) || !outArg || !["light", "dark"].includes(theme)) {
  console.error("사용법: node scripts/capture/shots.mjs <en|ko> <outDir> [--theme light|dark] [--only drag,menu]");
  process.exit(2);
}
const outDir = path.resolve(outArg);
fs.mkdirSync(outDir, { recursive: true });

const MOD = process.platform === "darwin" ? "Meta" : "Control";
/** 제목이 정확히 같은 커밋 (stash 커밋 메시지에도 제목이 들어가 --grep 은 쓰지 않는다) */
const sha = (git, subject) => {
  const hit = git("log", "--branches", "--format=%H %s").split("\n").find((l) => l.slice(41) === subject);
  if (!hit) throw new Error(`커밋을 찾지 못함: ${subject}`);
  return hit.slice(0, 40);
};
const node = (id) => `#graph .node[data-id="${id}"]`;
const label = (b) => `#graph [data-drag="label"][data-branch="${b}"]`;
/** 상세 패널을 넓혀 diff · 충돌 편집기가 잘리지 않게 (찍을 때만) */
const WIDE_DETAIL = ".main { grid-template-columns: 260px minmax(0, 1fr) 760px !important; }";
/** 그래프만 보는 장면: 옆 패널을 숨겨 캔버스를 창 너비로 (찍을 때만) */
const GRAPH_ONLY = ".main { grid-template-columns: 0 minmax(0, 1fr) 0 !important; } .main > aside, .footer { visibility: hidden; }";
const rectOf = (page, sel) => unionRect(page, [sel]);

/** 끌어서 release/1.0 위에 멈춘 상태 */
async function holdOnRelease({ page, git }, graphOnly = true) {
  if (graphOnly) { await page.addStyleTag({ content: GRAPH_ONLY }); await settle(page); }
  await dragHold(page, node(sha(git, "test(login): add form tests")), label("release/1.0"));
  await page.locator("#tip:not(.hidden)").waitFor({ timeout: 10_000 });
}

/** 놓은 뒤 메뉴가 뜬 상태 */
async function dropOnRelease(ctx, graphOnly = true) {
  await holdOnRelease(ctx, graphOnly);
  await ctx.page.mouse.up();
  await ctx.page.locator("#v2-menu").waitFor({ state: "visible", timeout: 10_000 });
  await settle(ctx.page);
}

/** 이름 → { theme?, dirty?, run(ctx) → clip|null } */
const SHOTS = {
  overview: {
    async run({ page, git }) {
      await page.locator(node(sha(git, "feat: footer links"))).click();
      await fitGraph(page, { min: 0.72, anchor: "head" });
      await parkMouse(page);
      return null;
    },
  },
  dark: {
    theme: "dark",
    async run(ctx) { return SHOTS.overview.run(ctx); },
  },
  drag: {
    async run(ctx) {
      await holdOnRelease(ctx);
      await settle(ctx.page, 500);
      const box = await unionRect(ctx.page, ["#tip", "#ghost", label("release/1.0"), node(sha(ctx.git, "test(login): add form tests")), ".drop-hover", "#v2-layer .on"]);
      const clip = fitBox(box, { pad: 40 });
      await hideCut(ctx.page, clip);
      return clip;
    },
  },
  menu: {
    async run(ctx) {
      await dropOnRelease(ctx);
      const box = await unionRect(ctx.page, ["#v2-menu", label("release/1.0"), node(sha(ctx.git, "test(login): add form tests"))]);
      const clip = fitBox(box, { pad: 32 });
      await hideCut(ctx.page, clip);
      return clip;
    },
  },
  result: {
    async run(ctx) {
      // 옆 목록은 숨기고 그래프 + 활동 기록(실행한 git 명령)을 넓게
      await ctx.page.addStyleTag({ content: ".main { grid-template-columns: 0 minmax(0, 1fr) 380px !important; } .main > aside.sidebar { visibility: hidden; }" });
      await settle(ctx.page);
      await fitGraph(ctx.page);
      await dropOnRelease(ctx, false);
      await ctx.page.locator("#v2-menu [role=menuitem]", { hasText: lang === "en" ? /Copy to/ : /복사/ }).first().click();
      await ctx.page.waitForFunction(() => !document.body.classList.contains("busy"));
      await ctx.page.locator("#log li").first().waitFor({ timeout: 10_000 });
      await parkMouse(ctx.page);
      await settle(ctx.page, 600);
      return null; // 창 전체 (옆 목록을 숨겨 그래프와 활동 기록이 넓게)
    },
  },
  diff: {
    async run({ page, git }) {
      await page.addStyleTag({ content: WIDE_DETAIL });
      await page.locator(node(sha(git, "refactor: extract Card component"))).click();
      await page.locator(".detail .file-link", { hasText: "src/App.tsx" }).click();
      await page.locator(".detail .diff .seg button").nth(1).click();
      await page.locator(".detail table.split").waitFor();
      // 파일 머리(경로 · 탭)부터 위에 오도록 상세 패널을 스크롤
      await page.evaluate(() => document.querySelector(".detail .file-view")?.scrollIntoView({ block: "start" }));
      await parkMouse(page);
      await settle(page);
      const box = await unionRect(page, [".detail .file-view"]);
      return fitBox(box, { pad: 12, within: await rectOf(page, "aside.detail"), top: true });
    },
  },
  conflict: {
    dirty: false,
    async run({ page }) {
      await page.addStyleTag({ content: WIDE_DETAIL });
      await page.evaluate(() => globalThis.__yggDebug.run({ op: "merge", args: ["release/1.0", "main"], summary: "merge release/1.0" }));
      await page.locator("#op-banner").waitFor({ state: "visible" });
      await page.locator('[data-cf="src/Footer.tsx"]').click();
      await page.locator(".ce-conflict").first().waitFor();
      await parkMouse(page);
      await settle(page);
      const box = await unionRect(page, [".detail .conflict-box"]);
      return fitBox(box, { pad: 8, within: await rectOf(page, "aside.detail"), top: true });
    },
  },
  rebase: {
    async run({ page }) {
      await page.evaluate(() => globalThis.__yggDebug.contextItems({ kind: "label", branch: "feature/login" }).find((i) => i.cmd?.startsWith("git rebase -i")).onPick());
      await page.locator("#rebase-list li").first().waitFor();
      await page.evaluate(() => document.activeElement?.blur()); // 처음 초점 테두리를 지운다
      await parkMouse(page);
      await settle(page);
      return fitBox(await rectOf(page, "#rebase"), { pad: 32 });
    },
  },
  search: {
    async run({ page }) {
      await page.locator("#canvas-wrap").click({ position: { x: 20, y: WIN.height - 220 } });
      await page.keyboard.press(`${MOD}+k`);
      await page.locator("#search-input").fill("login");
      await page.locator("#search .sr").first().waitFor();
      await parkMouse(page);
      await settle(page);
      return fitBox(await rectOf(page, "#search"), { pad: 32 });
    },
  },
};

const names = only ?? Object.keys(SHOTS);
const report = [];
let failed = 0;
for (const name of names) {
  const shot = SHOTS[name];
  if (!shot) { console.error(`모르는 장면: ${name}`); failed++; continue; }
  const env = makeEnv({ lang, theme: shot.theme ?? theme });
  const { repo, git } = makeDemoRepo(env.tmp, env.env, { dirty: shot.dirty ?? true });
  let app;
  try {
    const r = await launchApp({ env: env.env, repo, theme: shot.theme ?? theme });
    await tidy(r.page, env.tmp);
    app = r.app;
    const clip = await shot.run({ app, page: r.page, repo, git });
    const raw = await shoot(app, r.page, path.join(outDir, name), clip);
    const hangul = lang === "en" ? await leftoverHangul(r.page) : [];
    report.push({ name, clip: clip ?? "full", raw: `${raw.width}x${raw.height}`, hangul });
    console.log(`✓ ${name}  ${clip ? `${clip.width}x${clip.height}@${clip.x},${clip.y}` : "full"}  raw ${raw.width}x${raw.height}${hangul.length ? `  한글 남음: ${hangul.join(" ")}` : ""}`);
  } catch (e) {
    failed++;
    console.error(`✗ ${name}: ${e.message}`);
  } finally {
    await app?.close().catch(() => {});
    fs.rmSync(env.tmp, { recursive: true, force: true });
  }
}
fs.writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 2));
process.exit(failed ? 1 : 0);
