// 그래프 확대 계산: 범위 · 휠/핀치 배율 · 포인터 자리를 지키는 스크롤 · 좌표 변환 · 저장소별 기록
import { test } from "vitest";
import assert from "node:assert/strict";
import { anchoredScroll, clampZoom, parseZoomMap, stepZoom, toContent, toScreen, withRepoZoom, zoomFromWheel, ZOOM_MAX, ZOOM_MIN } from "@/model/zoom";

test("배율은 0.3 ~ 2 안으로, 잘못된 값은 1", () => {
  assert.equal(clampZoom(0.1), ZOOM_MIN);
  assert.equal(clampZoom(5), ZOOM_MAX);
  assert.equal(clampZoom(0.75), 0.75);
  assert.equal(clampZoom(Number.NaN), 1);
});

test("휠: 위로 굴리면 커지고 아래로 굴리면 작아진다. 핀치(작은 delta)는 조금씩, 휠 한 칸은 적당히", () => {
  assert.ok(zoomFromWheel(1, -100) > 1);
  assert.ok(zoomFromWheel(1, 100) < 1);
  const pinch = zoomFromWheel(1, -2);
  assert.ok(pinch > 1 && pinch < 1.01);
  const notch = zoomFromWheel(1, -100);
  assert.ok(notch > 1.15 && notch < 1.3);
  // 줄 단위(deltaMode 1)는 픽셀로 바꾸고, 아주 큰 delta 도 한 번에 한 칸 정도만
  assert.equal(zoomFromWheel(1, -3, 1), zoomFromWheel(1, -48));
  assert.equal(zoomFromWheel(1, -5000), zoomFromWheel(1, -100));
  assert.equal(zoomFromWheel(1.99, -100), ZOOM_MAX);
  assert.equal(zoomFromWheel(0.31, 100), ZOOM_MIN);
});

test("키보드 단계: 크게 · 작게 · 100%, 100% 를 건너뛰지 않는다", () => {
  assert.equal(stepZoom(1, "in"), 1.2);
  assert.equal(stepZoom(1.2, "out"), 1);
  assert.equal(stepZoom(0.9, "in"), 1);
  assert.equal(stepZoom(1.1, "out"), 1);
  assert.equal(stepZoom(0.5, "reset"), 1);
  assert.equal(stepZoom(2, "in"), 2);
  assert.equal(stepZoom(0.3, "out"), 0.3);
});

test("좌표 변환: 화면 ↔ 그래프는 서로 되돌린다", () => {
  assert.equal(toContent(100, 200, 0.5), 600);
  assert.equal(toScreen(600, 200, 0.5), 100);
  assert.equal(toScreen(toContent(37, 410, 1.7), 410, 1.7), 37);
});

test("포인터 자리 고정: 배율이 바뀐 뒤에도 포인터 아래 그래프 점이 같은 화면 자리에 있다", () => {
  const offset = 300, scroll = 500;
  const before = toContent(offset, scroll, 1);
  const next = anchoredScroll(scroll, offset, 1, 1.5);
  assert.equal(next, 900);
  assert.equal(toContent(offset, next, 1.5), before);
  // 줄일 때 0 보다 앞으로는 가지 않는다
  assert.equal(anchoredScroll(10, 50, 1, 0.3), 0);
});

test("저장소별 기록: 이상한 값은 버리고, 100% 는 빼고, 범위로 맞춘다", () => {
  assert.deepEqual(parseZoomMap("not json"), {});
  assert.deepEqual(parseZoomMap("[1]"), {});
  assert.deepEqual(parseZoomMap(JSON.stringify({ "/a": 0.5, "/b": "x", "/c": 9 })), { "/a": 0.5, "/c": 2 });
  let m = withRepoZoom({}, "/a", 0.754);
  assert.deepEqual(m, { "/a": 0.75 });
  m = withRepoZoom(m, "/a", 1);
  assert.deepEqual(m, {});
  m = withRepoZoom(withRepoZoom(withRepoZoom({}, "/a", 0.5), "/b", 0.6), "/c", 0.7, 2);
  assert.deepEqual(Object.keys(m), ["/b", "/c"]);
});
