// 서버판 로그인 오류 표시 시험(인계 2026-12-09 결제왕복통과 2절 1번).
// Auth 토큰 요청만 가로채 응답 코드를 정한다. 원격 데이터를 바꾸지 않고 비밀번호도 쓰지 않는다(화면 첫 read만 실제 서버로 간다).
// 판정: 400은 TX-H28-07("맞지 않음"), 429와 5xx는 TX-CM-04 오류 상자. 두 상자가 함께 보이지 않는다.
import { expect, test, type Page } from "@playwright/test";

async function tryLogin(page: Page, status: number, body: unknown) {
  await page.route("**/auth/v1/token**", (r) => r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) }));
  await page.goto("/login/");
  await page.locator("#li-email").fill("client1@test.workbridge");
  await page.locator("#li-pw").fill("아무 값");
  await page.getByTestId("login-submit").click();
}

test("400은 이메일이나 비밀번호 오류로 보인다", async ({ page }) => {
  await tryLogin(page, 400, { error: "invalid_grant" });
  await expect(page.getByTestId("login-wrong")).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "요청을 처리하지 못했습니다" })).toHaveCount(0);
});

for (const status of [429, 500]) {
  test(`${status}는 서버 오류 상자(TX-CM-04)로 보이고 비밀번호 오류로 보이지 않는다`, async ({ page }) => {
    await tryLogin(page, status, { error: "x" });
    await expect(page.getByRole("alert").filter({ hasText: "요청을 처리하지 못했습니다" })).toBeVisible();
    await expect(page.getByTestId("login-wrong")).toHaveCount(0);
    await expect(page).toHaveURL(/\/login\//);
  });
}
