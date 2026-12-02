// 앱 아이콘 그리기 (Electron 메인 프로세스): build/icon.svg 를 투명 배경 1024×1024 PNG 로.
// 실행은 scripts/capture/icon.mjs 가 한다. 바탕이 투명해야 Dock 에서 둥근 사각형 바깥이 비어 보인다.
const { app, BrowserWindow } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

const [svgPath, outPath, sizeArg] = process.argv.slice(-3);
const size = Number(sizeArg) || 1024;

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const svg = fs.readFileSync(path.resolve(svgPath), "utf8");
  const win = new BrowserWindow({
    width: size,
    height: size,
    show: false,
    transparent: true,
    frame: false,
    backgroundColor: "#00000000",
    webPreferences: { offscreen: true },
  });
  const html = `<!doctype html><html><head><style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style></head><body>${svg}</body></html>`;
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  // 첫 그리기가 끝날 때까지 잠깐 기다린다
  await new Promise((r) => setTimeout(r, 300));
  const img = await win.webContents.capturePage({ x: 0, y: 0, width: size, height: size });
  fs.writeFileSync(path.resolve(outPath), img.resize({ width: size, height: size }).toPNG());
  app.quit();
});
