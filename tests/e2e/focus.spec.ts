// 첫 오류 칸 포커스(G-13, 2026-12-02 대조 2.11 검수 반영): 상태 바로가기는 시험 도구 버튼을 눌러 포커스를 옮기므로 캡처로는 볼 수 없다. 여기서 단언한다.
import { expect, test } from "@playwright/test";
import { jump, panel } from "./helpers";

test("H-05 지원서 제출을 비운 채 누르면 첫 오류 칸(예상 기간)으로 포커스", async ({ page }) => {
  await jump(page, "H-05-a");
  await page.getByRole("button", { name: "지원서 제출" }).first().click();
  await expect(page.locator("#a-period")).toBeFocused();
});

test("H-09-c 결제 실패면 결제 수단(첫 선택지)으로 포커스", async ({ page }) => {
  await page.goto("/");
  await panel(page, "상태");
  await page.getByTestId("jump-H-09-c").click();
  await expect(page.locator('main input[type="radio"]').first()).toBeFocused();
});
