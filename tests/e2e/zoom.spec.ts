// 그래프 확대: ⌃ 휠로 배율이 바뀌고(사이드바는 그대로), 확대한 상태에서도 끌어 놓기가 맞는 곳에 닿고, 저장소마다 기억한다
import { expect, test } from "@playwright/test";
import { close, dragTo, git, launch } from "./app";

test("⌃ 휠로 그래프만 확대하고, 확대한 상태에서 끌어 놓기 · 배율 표시 · 100% 되돌리기", async () => {
  const c = await launch();
  const { page, repo } = c;
  try {
    const reset = page.locator("#graph-zoom-reset");
    await expect(reset).toHaveText("100%");
    const sidebarBefore = await page.locator(".tree").first().boundingBox();
    const f1 = git(repo, "rev-parse", "feat~1");
    const node = page.locator(`#graph .node[data-id="${f1}"]`);
    const before = (await node.boundingBox())!;

    // 노드 위에서 ⌃ 휠 위로 → 커지고, 포인터 아래 노드는 가로로 거의 제자리
    const cx = before.x + before.width / 2, cy = before.y + before.height / 2;
    await page.mouse.move(cx, cy);
    await page.keyboard.down("Control");
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -100);
    await page.keyboard.up("Control");
    await expect.poll(async () => Number((await reset.textContent())!.replace("%", ""))).toBeGreaterThan(130);
    const after = (await node.boundingBox())!;
    expect(after.width).toBeGreaterThan(before.width * 1.3);
    expect(Math.abs(after.x + after.width / 2 - cx)).toBeLessThan(6);
    // (세로는 작은 시험 저장소의 그래프가 화면보다 낮아 스크롤할 곳이 없으므로 위에 붙어 있다)
    expect(await page.locator(".tree").first().boundingBox()).toEqual(sidebarBefore);

    // 줄이기 (75% 안팎) 뒤에도 끌어 놓기는 맞는 이름표에 닿는다
    await page.mouse.move(cx, cy);
    await page.keyboard.down("Control");
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 100);
    await page.keyboard.up("Control");
    await expect.poll(async () => Number((await reset.textContent())!.replace("%", ""))).toBeLessThan(90);
    // 저장소별로 기억한다 (localStorage, 저장소 경로 → 배율)
    await expect.poll(() => page.evaluate((root) => JSON.parse(localStorage.getItem("ygg-graph-zoom") || "{}")[root] ?? null, repo)).toBeLessThan(0.9);
    await dragTo(page, `#graph .node[data-id="${f1}"]`, '#graph [data-drag="label"][data-branch="main"]');
    const menu = page.locator("#v2-menu");
    await expect(menu).toBeVisible();
    await menu.getByRole("menuitem", { name: /main 브랜치에 복사/ }).click();
    await expect.poll(() => git(repo, "log", "-1", "--format=%s", "main")).toBe("f1 기능");

    // 배율 표시를 누르면 100%
    await expect(page.locator("body")).not.toHaveClass(/busy/);
    await reset.click();
    await expect(reset).toHaveText("100%");
  } finally {
    await close(c);
  }
});
