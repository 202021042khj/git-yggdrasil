import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "electron-vite";

// 프로세스마다 "@/" 가 자기 src 폴더를 가리킨다. 공용 타입·상수는 "@shared/".
const shared = { "@shared": resolve(import.meta.dirname, "src/shared") };

export default defineConfig({
  main: {
    resolve: { alias: { "@": resolve(import.meta.dirname, "src/main"), ...shared } },
  },
  preload: {
    resolve: { alias: shared },
  },
  renderer: {
    plugins: [react()],
    resolve: { alias: { "@": resolve(import.meta.dirname, "src/renderer/src"), ...shared } },
    // 글꼴은 작아도 data: 로 넣지 않는다 (CSP font-src 'self' 가 data: 글꼴을 막는다). 나머지는 기본(4KB 미만 인라인)
    build: { assetsInlineLimit: (file: string) => (/\.(woff2?|ttf|otf)$/i.test(file) ? false : undefined) },
  },
});
