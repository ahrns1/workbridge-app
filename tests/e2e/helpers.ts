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

/**
 * 모바일 고정 줄(.mbar, sticky bottom 0)이 내용을 가리지 않는지(03 문서 2.7절 고정 줄 실측을 흐름 시험에 넣음, 2026-12-03 사용자 결정).
 * 맨 아래까지 스크롤한 뒤 (1) 고정 줄이 화면 안에 있고 (2) 본문(main) 끝이 고정 줄 위에서 끝나는지 본다. 고정 줄이 없으면 0을 돌려준다.
 */
export async function fixedBarClear(page: Page): Promise<number> {
  const bars = page.locator(".mbar:visible");
  if ((await bars.count()) === 0) return 0;
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const m = await page.evaluate(() => {
    const bar = [...document.querySelectorAll<HTMLElement>(".mbar")].find((e) => e.getClientRects().length > 0)!.getBoundingClientRect();
    const main = document.querySelector("main")!.getBoundingClientRect();
    return { barTop: bar.top, barBottom: bar.bottom, mainBottom: main.bottom, vh: window.innerHeight };
  });
  expect(m.barBottom, "고정 줄이 화면 아래 밖").toBeLessThanOrEqual(m.vh + 1);
  expect(m.mainBottom, "본문 끝이 고정 줄 뒤에 가려짐").toBeLessThanOrEqual(m.barTop + 1);
  return 1;
}
