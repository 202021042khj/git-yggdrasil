// 그래프 확대: 범위 맞추기 · 휠/핀치 → 배율 · 포인터 자리를 지키는 스크롤 · 좌표 변환 (순수 함수)

export const ZOOM_MIN = 0.3;
export const ZOOM_MAX = 2;
/** 키보드·버튼 한 번에 바뀌는 비율 */
export const ZOOM_STEP = 1.2;
/** 휠 deltaY 1px 당 배율 변화 (지수). 핀치는 작은 delta 가 잦아 부드럽고, 마우스 휠 한 칸(≈100px)은 약 18% */
const WHEEL_RATE = 0.002;
/** 한 이벤트에서 반영하는 deltaY 최대값 (빠르게 굴려도 한 번에 너무 크게 바뀌지 않게) */
const WHEEL_MAX = 100;
/** WheelEvent.deltaMode: 0 픽셀 · 1 줄 · 2 쪽 */
const LINE_PX = 16, PAGE_PX = 400;

/** 범위 안으로 (잘못된 값은 1) */
export const clampZoom = (z: number): number => (Number.isFinite(z) ? Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) : 1);

/** 화면에 보이는 백분율 */
export const zoomPercent = (z: number): number => Math.round(z * 100);

/** 휠(⌃ 휠 · 트랙패드 핀치) 한 번 → 새 배율. 위로(deltaY<0) 굴리거나 벌리면 커진다 */
export function zoomFromWheel(z: number, deltaY: number, deltaMode = 0): number {
  const px = deltaY * (deltaMode === 1 ? LINE_PX : deltaMode === 2 ? PAGE_PX : 1);
  const d = Math.max(-WHEEL_MAX, Math.min(WHEEL_MAX, px));
  return clampZoom(z * Math.exp(-d * WHEEL_RATE));
}

/** 키보드·버튼: in 은 키우고 out 은 줄이고 reset 은 100%. 100% 근처를 지나면 100% 에 멈춘다 */
export function stepZoom(z: number, dir: "in" | "out" | "reset"): number {
  if (dir === "reset") return 1;
  const next = clampZoom(dir === "in" ? z * ZOOM_STEP : z / ZOOM_STEP);
  if ((z < 1 && next > 1) || (z > 1 && next < 1)) return 1;
  return Math.round(next * 100) / 100;
}

/** 화면(스크롤 상자) 좌표 → 그래프 좌표. offset: 스크롤 상자 왼쪽(위) 에서 포인터까지 */
export const toContent = (offset: number, scroll: number, z: number): number => (offset + scroll) / z;

/** 그래프 좌표 → 스크롤 상자 기준 화면 좌표 */
export const toScreen = (content: number, scroll: number, z: number): number => content * z - scroll;

/** 배율이 바뀐 뒤에도 offset 자리(포인터·핀치 지점) 아래의 그래프 점이 그대로 있도록 하는 새 스크롤 값 */
export const anchoredScroll = (scroll: number, offset: number, from: number, to: number): number =>
  Math.max(0, toContent(offset, scroll, from) * to - offset);

/** 저장소별 배율 기록 (localStorage 에서 읽은 값) 을 정리한다. 이상한 항목은 버린다 */
export function parseZoomMap(raw: string | null): Record<string, number> {
  let v: unknown;
  try { v = JSON.parse(raw || "{}"); } catch { return {}; }
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out: Record<string, number> = {};
  for (const [k, z] of Object.entries(v)) if (typeof z === "number" && Number.isFinite(z)) out[k] = clampZoom(z);
  return out;
}

/** 저장소 하나의 배율을 넣고 (100% 면 뺀다), 최근 limit 개만 남긴다 */
export function withRepoZoom(map: Record<string, number>, root: string, z: number, limit = 50): Record<string, number> {
  const { [root]: _, ...rest } = map;
  const z2 = Math.round(clampZoom(z) * 100) / 100;
  const entries = Object.entries(rest);
  if (z2 !== 1) entries.push([root, z2]);
  return Object.fromEntries(entries.slice(-limit));
}
