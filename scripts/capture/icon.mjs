// 앱 아이콘 PNG 만들기: node scripts/capture/icon.mjs [svg] [out] [size]
// 기본값: build/icon.svg → build/icon.png (1024). 투명 배경을 지키려고 Quick Look 대신 Electron 으로 그린다.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const electron = require("electron");
const here = path.dirname(fileURLToPath(import.meta.url));
const [svg = "build/icon.svg", out = "build/icon.png", size = "1024"] = process.argv.slice(2);

const r = spawnSync(electron, [path.join(here, "icon-main.cjs"), svg, out, size], { stdio: "inherit" });
if (r.status !== 0) process.exit(r.status ?? 1);
console.log(`✓ ${out} (${size}px, 투명 배경)`);
