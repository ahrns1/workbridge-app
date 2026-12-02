// 묶음 2 행동 시험: 가입(이메일, 소셜, 계정 연결), 로그인과 복귀 의도(O-07), 비밀번호 찾기와 재설정.
// 상태 바로가기는 예시 데이터를 다시 채운다. 그래서 가입 시험은 바로가기를 먼저 누르고 그 뒤에 가입한다(묶음 1 사전 부검).
import { expect, test, type Page } from "@playwright/test";
import { jump, panel } from "./helpers";

const copy = (id: string) => `[data-copy="${id}"]:visible`;
const NEW = "new@test.workbridge";
const PW = "abcd1234";

/** 테스트 메일함에서 가장 최근 메일의 링크를 연다 */
async function openLatestMail(page: Page) {
  await panel(page, "메일함");
  const href = await page.locator('.wb-testkit-list a[data-testid^="mail-"]').first().getAttribute("href");
  await page.locator(".wb-testkit-toggle").click();
  await page.goto(href!);
}

/** 이메일 가입을 인증 메일까지 진행한다 */
async function emailSignup(page: Page, email = NEW) {
  await page.locator("#su-email").fill(email);
  await page.locator("#su-pw").fill(PW);
  await page.getByTestId("signup-submit").click();
  await expect(page.getByTestId("mail-sent")).toBeVisible();
}

/** 남은 가입 단계를 마친다 */
async function finishSteps(page: Page, role: "클라이언트" | "파트너", name = "새 회원") {
  await expect(page.getByTestId("steps-submit")).toBeDisabled();
  await expect(page.getByTestId("terms-help")).toBeVisible();
  await page.getByTestId("terms").check();
  await page.locator(".choice", { hasText: `${role}:` }).click();
  await page.locator("#st-name").fill(name);
  if (role === "파트너") await page.locator("#st-cat").selectOption("디자인");
  await page.getByTestId("steps-submit").click();
}

test("로그인 유도에서 가입하고 역할이 맞으면 원래 화면으로 간다(H-27 가입하기, 01 예외 8행)", async ({ page }) => {
  await jump(page, "H-27-a"); // next=B-01(프로젝트 등록하기)
  await page.getByTestId("lr-signup").click();
  await expect(page).toHaveURL(/\/signup\/\?next=B-01/);
  // 비밀번호 규칙은 입력하는 동안 바로 확인한다
  await page.locator("#su-pw").fill("abc");
  await expect(page.locator(copy("TX-H14-12"))).toBeVisible();
  await emailSignup(page);
  await openLatestMail(page);
  await expect(page.getByTestId("signup-email")).toContainText(NEW);
  await finishSteps(page, "클라이언트");
  await expect(page).toHaveURL(/\/projects\/new\/\?step=1/);
  // 새 계정과 약관 기록, N-01
  const acc = await page.evaluate((e) => JSON.parse(localStorage.getItem("wb:data")!).accounts.find((a: { email: string }) => a.email === e), NEW);
  expect(acc).toMatchObject({ role: "client", emailVerified: true, consent: { marketing: false } });
});

test("고른 역할이 원래 행동과 다르면 가입 완료 화면(H-15-b)", async ({ page }) => {
  await jump(page, "H-27-a");
  await page.getByTestId("lr-signup").click();
  await emailSignup(page);
  await openLatestMail(page);
  await finishSteps(page, "파트너");
  await expect(page).toHaveURL(/\/signup\/done\//);
  await expect(page.locator(copy("TX-H15-05"))).toBeVisible();
  await expect(page.getByTestId("done-primary")).toHaveAttribute("data-copy", "TX-H15-04");
  // 쓴 인증 링크를 다시 열면 로그인 화면(이메일 채움)
  await page.locator(".wb-testkit-toggle").click();
  await page.getByRole("tab", { name: "계정", exact: true }).click();
  await page.getByRole("button", { name: "로그아웃" }).click();
  await page.locator(".wb-testkit-toggle").click();
  await openLatestMail(page);
  await expect(page).toHaveURL(/\/login\/\?next=B-01&email=/); // 복귀 의도는 메일에 남아 이어진다
  await expect(page.locator("#li-email")).toHaveValue(NEW);
});

test("이미 가입한 이메일은 바로 오류와 로그인, 비밀번호 찾기(H-14-b)", async ({ page }) => {
  await jump(page, "H-14-a");
  await page.locator("#su-email").fill("partner1@test.workbridge");
  await expect(page.locator(copy("TX-H14-09"))).toBeVisible();
  await page.getByTestId("signup-submit").click();
  await expect(page.getByTestId("mail-sent")).toHaveCount(0);
  await page.locator(copy("TX-H14-10")).click();
  await expect(page.locator("#li-email")).toHaveValue("partner1@test.workbridge");
});

test("인증 메일 다시 보내기: 간격 안이면 안내, 만료 링크는 H-14-c에서 다시 받는다", async ({ page }) => {
  await jump(page, "H-14-c");
  await expect(page).toHaveURL(/expired=/);
  await page.getByTestId("resend").click();
  await expect(page.getByTestId("mail-sent")).toBeVisible();
  await page.getByTestId("resend").click();
  await expect(page.locator(copy("TX-H29-10"))).toBeVisible();
  // 새 메일의 링크는 유효하다
  await openLatestMail(page);
  await expect(page.getByTestId("steps-submit")).toBeVisible();
});

test("소셜 가입: 새 이메일은 남은 단계, 같은 이메일은 계정 연결 질문(H-14-d)", async ({ page }) => {
  await jump(page, "H-14-a");
  await page.getByTestId("social-signup").click();
  await page.locator("#so-email").fill("bad");
  await page.getByTestId("social-continue").click();
  await expect(page.locator(copy("TX-H29-06"))).toBeVisible();
  await page.locator("#so-email").fill("social@test.workbridge");
  await page.getByTestId("social-continue").click();
  await finishSteps(page, "클라이언트", "소셜 회원");
  await expect(page).toHaveURL(/\/signup\/done\//);
  await expect(page.getByTestId("role-chip")).toHaveText("클라이언트");

  await jump(page, "H-14-a");
  await page.getByTestId("social-signup").click();
  await page.locator("#so-email").fill("client1@test.workbridge");
  await page.getByTestId("social-continue").click();
  await expect(page.getByTestId("link-question")).toBeVisible();
  await page.getByTestId("link-no").click();
  await expect(page.getByTestId("link-question")).toHaveCount(0);
  await page.goto("/signup/?link=client1@test.workbridge");
  await page.getByTestId("link-yes").click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(copy("TX-GH-03")).first()).toBeAttached();
  const linked = await page.evaluate(() => JSON.parse(localStorage.getItem("wb:data")!).accounts.find((a: { id: string }) => a.id === "u-client1").socialLinked);
  expect(linked).toBe(true);
});

test("로그인: 맞지 않으면 TX-H28-07, 맞으면 복귀 의도의 화면(O-07)", async ({ page }) => {
  await jump(page, "H-27-a");
  await page.goto("/login-required/?next=B-02");
  await page.getByTestId("lr-login").click();
  await expect(page).toHaveURL(/\/login\/\?next=B-02/);
  await page.locator("#li-email").fill("nobody@test.workbridge");
  await page.locator("#li-pw").fill("x");
  await page.getByTestId("login-submit").click();
  await expect(page.getByTestId("login-wrong")).toBeVisible();
  await page.locator("#li-email").fill("partner1@test.workbridge");
  await page.getByTestId("login-submit").click();
  await expect(page).toHaveURL(/\/projects\/$/);
});

test("허용 목록 밖의 복귀 의도는 버리고 HOME, 로그인한 사람이 계정 화면을 열면 HOME(B2-4)", async ({ page }) => {
  await jump(page, "H-28-a");
  await page.goto("/login/?next=https://example.com");
  await page.getByTestId("test-login-client1").click();
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
  await page.goto("/signup/");
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
});

test("비회원이 상세에서 지원하기를 누르고 로그인하면 그 상세로 돌아온다(H-03-e, HD-06 A)", async ({ page }) => {
  await jump(page, "H-03-e");
  // 바로가기는 누른 뒤 화면 이동이 끝나기 전에 돌아온다. 이동이 끝난 주소를 조건으로 기다린 뒤에 돌아올 주소를 잡는다
  // (2026-12-02 묶음 5 실행에서 PC 병렬 실행 중 홈 주소("/")를 잡아 한 번 실패했다. 앱 결함이 아니라 시험의 기다림 부족이었다)
  await expect(page).toHaveURL(/\/projects\/view\/\?id=p-/);
  const detail = page.url();
  await page.locator('[data-testid="act-지원하기"]:visible').first().click();
  await expect(page).toHaveURL(/\/login-required\/\?next=p-/);
  await page.getByTestId("lr-login").click();
  await page.getByTestId("test-login-partner1").click();
  await expect(page).toHaveURL(detail);
});

test("비밀번호 찾기에서 재설정까지(H-29, H-30), 쓴 링크는 H-30-c", async ({ page }) => {
  await jump(page, "H-29-a");
  await page.locator("#fg-email").fill("bad");
  await page.getByTestId("reset-submit").click();
  await expect(page.locator(copy("TX-H29-06"))).toBeVisible();
  await page.locator("#fg-email").fill("client1@test.workbridge");
  await page.getByTestId("reset-submit").click();
  await expect(page.getByTestId("reset-sent")).toBeVisible();
  await page.getByTestId("reset-resend").click();
  await expect(page.locator(copy("TX-H29-10"))).toBeVisible();
  await page.getByTestId("reset-other").click();
  await expect(page.locator("#fg-email")).toHaveValue("client1@test.workbridge");

  await openLatestMail(page);
  await page.locator("#rs-p1").fill("short");
  await expect(page.locator(copy("TX-H14-12"))).toBeVisible();
  await page.locator("#rs-p1").fill(PW);
  await page.locator("#rs-p2").fill("abcd9999");
  await expect(page.locator(copy("TX-H30-06"))).toBeVisible();
  await page.locator("#rs-p2").fill(PW);
  await page.getByTestId("reset-change").click();
  await expect(page.getByTestId("reset-done")).toBeVisible();
  await openLatestMail(page);
  await expect(page.getByTestId("reset-expired")).toBeVisible();
});

test("없는 계정으로 비밀번호 찾기를 해도 같은 안내(01 비밀번호 찾기 절 단계 2행)", async ({ page }) => {
  await jump(page, "H-29-a");
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem("wb:data")!).mails.length);
  await page.locator("#fg-email").fill("nobody@test.workbridge");
  await page.getByTestId("reset-submit").click();
  await expect(page.locator(copy("TX-H29-07"))).toBeVisible();
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem("wb:data")!).mails.length);
  expect(after).toBe(before);
});

test("같은 링크를 두 탭에 열고 한 탭에서 가입하면 다른 탭은 로그인 화면으로 가고 계정은 하나(검수 2026-12-02)", async ({ page, context }) => {
  await jump(page, "H-14-a");
  await emailSignup(page);
  await openLatestMail(page);
  const tabB = await context.newPage();
  await tabB.goto(page.url()); // 같은 링크를 둘째 탭에서 미리 연다
  await expect(tabB.getByTestId("steps-submit")).toBeVisible();
  await finishSteps(page, "클라이언트", "첫째 탭");
  await expect(page).toHaveURL(/\/signup\/done\//);
  // 둘째 탭은 저장소 변경을 받아 쓴 링크로 판정하고 로그인 화면으로 간다(가입을 다시 할 수 없다)
  await expect(tabB).toHaveURL(/\/login\/\?email=/);
  const n = await page.evaluate((e) => JSON.parse(localStorage.getItem("wb:data")!).accounts.filter((a: { email: string }) => a.email === e).length, NEW);
  expect(n).toBe(1);
});
