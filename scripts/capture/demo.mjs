#!/usr/bin/env node
// README · 랜딩용 시연 영상을 찍는다 (먼저 npm run build)
//   node scripts/capture/demo.mjs <en|ko> <outDir> [--theme light|dark] [--keep-frames]
//   --no-camera: 카메라(확대 · 따라가기) 없이 창 전체를 그대로
// 결과: demo.mp4 (H.264 · yuv420p · faststart · 1600 너비 · 소리 없음) · poster.png (1600×1000) · demo.gif (880 너비)
// 화면은 장면마다 찍지 않고 Chromium 화면 중계(CDP Page.startScreencast)로 이어서 받은 뒤, 받은 시각대로 일정한 fps 로 맞춰 ffmpeg 로 묶는다
// ffmpeg 가 없으면 프레임 · 목록만 남기고 묶는 명령을 알려 준다. GIF 는 gifski 가 있으면 그것으로, 없으면 ffmpeg palettegen
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fitGraph, launchApp, leftoverHangul, makeDemoRepo, makeEnv, OUT, settle, tidy, WIN } from "./lib.mjs";

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const keepFrames = args.includes("--keep-frames") && !!args.splice(args.indexOf("--keep-frames"), 1);
const theme = flag("--theme") ?? "light";
const camera = !(args.includes("--no-camera") && !!args.splice(args.indexOf("--no-camera"), 1));
const [lang, outArg] = args;
if (!["en", "ko"].includes(lang) || !outArg || !["light", "dark"].includes(theme)) {
  console.error("사용법: node scripts/capture/demo.mjs <en|ko> <outDir> [--theme light|dark] [--keep-frames] [--no-camera]");
  process.exit(2);
}
const outDir = path.resolve(outArg);
const framesDir = path.join(outDir, "demo-frames");
fs.rmSync(framesDir, { recursive: true, force: true });
fs.mkdirSync(framesDir, { recursive: true });

const FPS = 30;
const GIF = { width: 880, fps: 12 };
const MOD = process.platform === "darwin" ? "Meta" : "Control";
const which = (bin) => { try { return execFileSync("which", [bin], { encoding: "utf8" }).trim() || null; } catch { return null; } };
const FFMPEG = process.env.FFMPEG ?? which("ffmpeg");
const GIFSKI = process.env.GIFSKI ?? which("gifski");

const sha = (git, subject) => {
  const hit = git("log", "--branches", "--format=%H %s").split("\n").find((l) => l.slice(41) === subject);
  if (!hit) throw new Error(`커밋을 찾지 못함: ${subject}`);
  return hit.slice(0, 40);
};
const node = (id) => `#graph .node[data-id="${id}"]`;
const label = (b) => `#graph [data-drag="label"][data-branch="${b}"]`;

// ---------- 사람 손 같은 포인터 · 카메라 기록 ----------
let cursor = { x: WIN.width - 40, y: WIN.height - 40 };
// 화면 중계 프레임의 metadata.timestamp 와 같은 눈금(초, epoch)으로 남긴다
const now = () => Date.now() / 1000;
const track = [{ t: 0, ...cursor }]; // 포인터 자리 (CSS px)
const shots = [{ t: 0, zoom: 1, at: null }]; // 카메라 구간: at = "cursor"(따라가기) | {x,y}(고정) | null(가운데)
/** 지금부터 카메라를 zoom 배로, at 을 보도록 (다음 cam 까지) */
const cam = (zoom, at = null) => shots.push({ t: now(), zoom, at });
async function moveTo(page, x, y) {
  await page.mouse.move(x, y);
  track.push({ t: now(), x, y });
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** 지금 자리에서 to 까지 살짝 휜 곡선으로, 처음 · 끝은 느리게. 한 걸음마다 한 프레임쯤 쉰다 */
async function glide(page, to, { ms } = {}) {
  const from = cursor;
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const dur = ms ?? Math.min(1100, Math.max(350, dist * 1.6));
  const steps = Math.max(8, Math.round(dur / 16));
  // 곡선: 진행 방향의 수직으로 거리의 6% 만큼 휘게
  const nx = -(to.y - from.y) / (dist || 1), ny = (to.x - from.x) / (dist || 1);
  const bend = dist * 0.06;
  for (let i = 1; i <= steps; i++) {
    const t = ease(i / steps);
    const arc = Math.sin(Math.PI * t) * bend;
    await moveTo(page, from.x + (to.x - from.x) * t + nx * arc, from.y + (to.y - from.y) * t + ny * arc);
    await page.waitForTimeout(dur / steps);
  }
  cursor = { ...to };
}
async function center(page, sel) {
  const b = await page.locator(sel).first().boundingBox();
  if (!b) throw new Error(`찾지 못함: ${sel}`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
const pause = (page, ms) => page.waitForTimeout(ms);

// 화면에 마우스 포인터가 찍히지 않으므로 페이지 안에 그린다 (찍을 때만)
const CURSOR_JS = () => {
  const c = document.createElement("div");
  c.id = "demo-cursor";
  c.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 2 L4 19 L8.5 14.8 L11.6 21.6 L14.4 20.4 L11.3 13.7 L17.5 13.5 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  Object.assign(c.style, { position: "fixed", left: "0", top: "0", zIndex: "2147483647", pointerEvents: "none", transform: "translate(-100px,-100px)", transition: "none" });
  document.documentElement.appendChild(c);
  const at = (e) => { c.style.transform = `translate(${e.clientX - 4}px,${e.clientY - 2}px)`; };
  addEventListener("pointermove", at, true);
  addEventListener("pointerdown", (e) => { at(e); c.firstChild.style.transform = "scale(0.88)"; }, true);
  addEventListener("pointerup", (e) => { at(e); c.firstChild.style.transform = ""; }, true);
};

// ---------- 이야기 ----------
async function story({ page, git, mark }) {
  const test = node(sha(git, "test(login): add form tests"));
  // 1. 둘러보기: 커밋 몇 개 위를 지나 하나를 고른다 → 상세 패널이 바뀐다
  await pause(page, 900);
  await glide(page, await center(page, node(sha(git, "feat: footer links"))));
  await pause(page, 300);
  cam(1.6, "cursor"); // 커밋 고르기: 그래프 쪽으로 다가간다
  await glide(page, await center(page, node(sha(git, "fix(login): validate email"))));
  await pause(page, 250);
  await page.mouse.down(); await page.mouse.up();
  await pause(page, 1300);
  // 2. "test(login): add form tests" 를 release/1.0 이름표로 끌기
  await glide(page, await center(page, test));
  await pause(page, 350);
  cam(1.6, "cursor"); // 끌기 · 놓을 곳 · 메뉴: 더 가까이 따라간다 (1.8 이면 메뉴 셋째 줄이 잘림)
  await page.mouse.down();
  await glide(page, { x: cursor.x + 18, y: cursor.y + 10 }, { ms: 180 }); // 끌기 시작 문턱
  await pause(page, 500); // 놓을 곳 알약이 뜬다
  const target = await center(page, label("release/1.0"));
  await glide(page, target, { ms: 1400 });
  await page.locator("#tip:not(.hidden)").waitFor({ timeout: 10_000 });
  await pause(page, 1500); // 미리보기 + 명령 말풍선
  await page.mouse.up();
  await page.locator("#v2-menu").waitFor({ state: "visible", timeout: 10_000 });
  await pause(page, 900);
  // 3. 메뉴에서 "Copy to release/1.0" (cherry-pick)
  const item = page.locator("#v2-menu [role=menuitem]", { hasText: lang === "en" ? /Copy to/ : /복사/ }).first();
  const ib = await item.boundingBox();
  await glide(page, { x: ib.x + Math.min(90, ib.width / 2), y: ib.y + ib.height / 2 }, { ms: 650 });
  await pause(page, 500);
  await page.mouse.down(); await page.mouse.up();
  await page.waitForFunction(() => !document.body.classList.contains("busy"));
  await page.locator("#log li").first().waitFor({ timeout: 10_000 });
  // 활동 기록 쪽으로 눈길
  cam(1.0);
  await pause(page, 500);
  const logAt = await center(page, "#log li");
  cam(1.7, logAt);
  await glide(page, logAt, { ms: 900 });
  await pause(page, 1800);
  // 4. ⌘Z 로 되돌리기 (입력란 밖에서) — 그래프 전체가 바뀌는 걸 보이게 물러난다
  cam(1.0);
  await glide(page, { x: (await center(page, "#canvas-wrap")).x, y: WIN.height - 150 }, { ms: 700 });
  await pause(page, 300);
  const before = await page.evaluate(() => document.querySelectorAll("#log li").length);
  await page.keyboard.press(`${MOD}+z`);
  await page.waitForFunction((n) => document.querySelectorAll("#log li").length !== n && !document.body.classList.contains("busy"), before, { timeout: 10_000 }).catch(() => {});
  await pause(page, 1800);
  // 5. ⌘K 검색 잠깐
  await page.keyboard.press(`${MOD}+k`);
  await page.locator("#search-input").waitFor();
  const sp = await center(page, "#search-input");
  cam(1.5, { x: sp.x, y: sp.y + 130 }); // 입력란 + 결과 몇 줄
  await pause(page, 300);
  await page.keyboard.type("login", { delay: 120 });
  await page.locator("#search .sr").first().waitFor();
  await pause(page, 1600);
  await page.keyboard.press("Escape");
  cam(1.0);
  await pause(page, 1300);
  mark("end");
}

// ---------- 카메라 ----------
// 출력 눈금마다 확대 배율 · 가운데를 임계 감쇠 스프링으로 부드럽게 옮긴다 (넘치지 않음, 약 0.7s 에 거의 도착)
// 따라가기 구간은 포인터가 화면 가운데 상자(데드존)를 벗어날 때만 목표를 옮겨 떨지 않게 한다
const SPRING = { zoom: 9, pan: 7 }; // 각진동수 ω (클수록 빠름)
function cameraPath(seq) {
  const W = WIN.width, H = WIN.height, dt = 1 / FPS;
  const spring = (s, target, w) => { // 임계 감쇠: x'' = -2ωx' - ω²(x - target)
    const a = -2 * w * s.v - w * w * (s.x - target);
    s.v += a * dt; s.x += s.v * dt;
  };
  const z = { x: 1, v: 0 }, cx = { x: W / 2, v: 0 }, cy = { x: H / 2, v: 0 };
  let goal = { x: W / 2, y: H / 2 }, ti = 0, si = 0;
  return seq.map(({ t }) => {
    while (ti + 1 < track.length && track[ti + 1].t <= t) ti++;
    while (si + 1 < shots.length && shots[si + 1].t <= t) si++;
    const shot = shots[si], p = track[ti];
    if (shot.at === "cursor") {
      // 데드존: 지금 보이는 너비 · 높이의 ±22% 안이면 그대로
      const dzx = (W / z.x) * 0.22, dzy = (H / z.x) * 0.22;
      if (p.x > goal.x + dzx) goal.x = p.x - dzx; else if (p.x < goal.x - dzx) goal.x = p.x + dzx;
      if (p.y > goal.y + dzy) goal.y = p.y - dzy; else if (p.y < goal.y - dzy) goal.y = p.y + dzy;
    } else goal = shot.at ? { ...shot.at } : { x: W / 2, y: H / 2 };
    spring(z, shot.zoom, SPRING.zoom);
    spring(cx, goal.x, SPRING.pan);
    spring(cy, goal.y, SPRING.pan);
    const zoom = Math.max(1, z.x), w = W / zoom, h = H / zoom; // 16:10 그대로
    const x = Math.min(Math.max(cx.x - w / 2, 0), W - w), y = Math.min(Math.max(cy.x - h / 2, 0), H - h);
    return { x: x / W, y: y / H, w: w / W, h: h / H, zoom }; // 원본 대비 비율
  });
}
/** 눈금마다 원본(2배율) 프레임을 잘라 OUT 크기 JPG 로 다시 쓴다 — Electron nativeImage 로 (새 의존성 없이) */
async function renderCamera(app, seq) {
  const path0 = cameraPath(seq);
  const dir = path.join(framesDir, "cam");
  fs.mkdirSync(dir);
  const jobs = seq.map(({ file }, k) => ({ file, out: path.join(dir, `c${String(k).padStart(5, "0")}.jpg`), r: path0[k] }));
  for (let i = 0; i < jobs.length; i += 60) {
    const outs = await app.evaluate(({ nativeImage }, { jobs, size }) => jobs.map(({ file, r }) => {
        const img = nativeImage.createFromPath(file);
        const s = img.getSize();
        const rect = { x: Math.round(r.x * s.width), y: Math.round(r.y * s.height), width: Math.round(r.w * s.width), height: Math.round(r.h * s.height) };
        rect.width = Math.min(rect.width, s.width - rect.x); rect.height = Math.min(rect.height, s.height - rect.y);
        return img.crop(rect).resize({ ...size, quality: "best" }).toJPEG(92).toString("base64");
      }), { jobs: jobs.slice(i, i + 60), size: OUT });
    outs.forEach((b64, k) => fs.writeFileSync(jobs[i + k].out, Buffer.from(b64, "base64")));
  }
  jobs.forEach((j, k) => { seq[k] = { ...seq[k], file: j.out }; });
  const zooms = path0.map((r) => r.zoom);
  console.log(`카메라: 최대 ${Math.max(...zooms).toFixed(2)}배 · 확대된 눈금 ${(zooms.filter((v) => v > 1.02).length / zooms.length * 100).toFixed(0)}%`);
}

// ---------- 찍기 ----------
const env = makeEnv({ lang, theme });
const { repo, git } = makeDemoRepo(env.tmp, env.env);
let app;
const frames = []; // { file, t }
let seq = []; // 출력 눈금마다 { file, t }
let stats;
let posterAt = null;
let failed = false;
try {
  const r = await launchApp({ env: env.env, repo, theme });
  app = r.app;
  const page = r.page;
  await tidy(page, env.tmp);
  await page.evaluate(CURSOR_JS);
  await fitGraph(page, { min: 0.8, anchor: "head" });
  await moveTo(page, cursor.x, cursor.y);
  await settle(page, 500);

  const cdp = await page.context().newCDPSession(page);
  let n = 0;
  cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
    const file = path.join(framesDir, `f${String(n++).padStart(5, "0")}.jpg`);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    frames.push({ file, t: metadata.timestamp });
    await cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, maxWidth: WIN.width * 2, maxHeight: WIN.height * 2, everyNthFrame: 1 });
  // 화면이 멈춰 있으면 프레임이 오지 않으니 첫 프레임을 기다린다
  for (let i = 0; i < 50 && !frames.length; i++) await pause(page, 50);
  posterAt = frames.length - 1;
  await story({ page, git, mark: () => {} });
  const storyEnd = now();
  await cdp.send("Page.stopScreencast");
  await pause(page, 200);
  const hangul = lang === "en" ? await leftoverHangul(page) : [];
  if (hangul.length) console.warn(`한글 남음: ${hangul.join(" ")}`);

  // 포스터: 첫 프레임을 OUT 크기 PNG 로
  const poster = await app.evaluate(({ nativeImage }, { file, size }) => nativeImage.createFromPath(file).resize({ ...size, quality: "best" }).toPNG().toString("base64"), { file: frames[Math.max(0, posterAt)].file, size: OUT });
  fs.writeFileSync(path.join(outDir, "poster.png"), Buffer.from(poster, "base64"));

  // ---------- 일정한 fps 로 맞추기 ----------
  // 화면 중계는 바뀔 때만 프레임을 보낸다. FPS 눈금마다 그때까지 받은 마지막 프레임을 쓰고, 새 프레임이 온 눈금 비율을 잰다
  // 끝에서 화면이 멈춰 프레임이 안 와도 이야기 끝(카메라가 물러나는 시간)까지는 채운다
  const t0 = frames[0].t, t1 = Math.max(frames.at(-1).t + 0.5, storyEnd);
  const ticks = Math.ceil((t1 - t0) * FPS);
  let j = 0, changed = 0, prev = -1;
  seq = [];
  for (let k = 0; k < ticks; k++) {
    const at = t0 + k / FPS;
    while (j + 1 < frames.length && frames[j + 1].t <= at) j++;
    if (j !== prev) changed++;
    prev = j;
    seq.push({ file: frames[j].file, t: at });
  }
  stats = { frames: frames.length, duration: +(ticks / FPS).toFixed(2), fps: FPS, changedRatio: +(changed / ticks).toFixed(3), sourceFps: +(frames.length / (t1 - t0)).toFixed(1) };
  if (camera) await renderCamera(app, seq);
} catch (e) {
  failed = true;
  console.error(`✗ demo: ${e.message}`);
} finally {
  await app?.close().catch(() => {});
  fs.rmSync(env.tmp, { recursive: true, force: true });
}
if (failed || seq.length < 2) process.exit(1);

const list = path.join(framesDir, "list.txt");
fs.writeFileSync(list, seq.map(({ file: f }) => `file '${f}'\nduration ${1 / FPS}`).join("\n") + `\nfile '${seq.at(-1).file}'\n`);
console.log(`프레임 ${stats.frames}장 · ${stats.duration}s · ${FPS}fps · 바뀐 눈금 ${(stats.changedRatio * 100).toFixed(1)}% · 받은 평균 ${stats.sourceFps}fps`);

const mp4 = path.join(outDir, "demo.mp4"), gif = path.join(outDir, "demo.gif");
const mp4Args = ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-vf", `fps=${FPS},scale=${OUT.width}:-2:flags=lanczos`, "-c:v", "libx264", "-preset", "slow", "-crf", camera ? "28" : "26", "-tune", "animation", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", mp4];
if (!FFMPEG) {
  console.warn("ffmpeg 가 없어 영상을 묶지 못했다. 설치 후 아래로 묶는다 (프레임은 남겨 둠):");
  console.warn(`  ffmpeg ${mp4Args.map((a) => (/[ ,:']/.test(a) ? `"${a}"` : a)).join(" ")}`);
  fs.writeFileSync(path.join(outDir, "demo-report.json"), JSON.stringify({ ...stats, encoded: false }, null, 2));
  process.exit(1);
}
execFileSync(FFMPEG, mp4Args);
if (GIFSKI) {
  const gifFrames = path.join(framesDir, "gif");
  fs.mkdirSync(gifFrames);
  execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-i", mp4, "-vf", `fps=${GIF.fps},scale=${GIF.width}:-1:flags=lanczos`, path.join(gifFrames, "g%05d.png")]);
  const pngs = fs.readdirSync(gifFrames).sort().map((f) => path.join(gifFrames, f));
  execFileSync(GIFSKI, ["--quiet", "--fps", String(GIF.fps), "--width", String(GIF.width), "--quality", camera ? "60" : "80", "-o", gif, ...pngs]);
} else {
  execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-i", mp4, "-filter_complex", `fps=${GIF.fps},scale=${GIF.width}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`, gif]);
}
const size = (f) => +(fs.statSync(f).size / 1024 / 1024).toFixed(2);
const report = { ...stats, encoded: true, mp4MB: size(mp4), gifMB: size(gif), gifTool: GIFSKI ? "gifski" : "ffmpeg" };
fs.writeFileSync(path.join(outDir, "demo-report.json"), JSON.stringify(report, null, 2));
console.log(`✓ demo.mp4 ${report.mp4MB}MB · demo.gif ${report.gifMB}MB (${report.gifTool}) · poster.png`);
if (!keepFrames) fs.rmSync(framesDir, { recursive: true, force: true });
