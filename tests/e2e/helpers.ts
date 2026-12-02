import { expect, type Page } from "@playwright/test";

/** 테스트 도구 패널을 열고 탭을 고른다 */
export async function panel(page: Page, tab: "계정" | "시각" | "메일함" | "검수" | "상태" | "데이터") {
  const toggle = page.locator(".wb-testkit-toggle");
  await expect(toggle).toBeVisible();
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await page.getByRole("tab", { name: tab, exact: true }).click();
}

/** 상태 바로가기로 그림 상태를 연다. 패널은 닫는다. */
export async function jump(page: Page, id: string) {
  await page.goto("/");
  await panel(page, "상태");
  await page.getByTestId(`jump-${id}`).click();
  await page.locator(".wb-testkit-toggle").click();
}

/** 문서 가로 넘침이 없는지 */
export async function noHorizontalOverflow(page: Page) {
  const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(sw, "가로 넘침").toBeLessThanOrEqual(iw);
}
