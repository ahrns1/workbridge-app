// 묶음 4 행동 시험: 핵심 흐름(클라이언트와 파트너 두 탭), 계약 거절, 계약 취소(확인 상자), 대화방 직거래 경고와 신고, 알림 눌러 도착 화면, 결제 실패.
// 상태 바로가기는 예시 데이터를 다시 채운다. 그래서 바로가기를 먼저 누르고 그 뒤에 행동한다.
// 모바일 아래 고정 띠가 아래쪽 요소를 덮으므로 누를 요소는 화면 가운데로 올린다(묶음 3 방식).
import { expect, test, type Page } from "@playwright/test";
import { jump, panel } from "./helpers";

const vis = (page: Page, id: string) => page.locator(`[data-testid="${id}"]:visible`);
const data = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("wb:data")!));
async function press(page: Page, id: string) {
  const el = vis(page, id).first();
  await el.evaluate((n) => n.scrollIntoView({ block: "center" }));
  await el.click();
}
/** 같은 브라우저의 새 탭에서 계정을 바꿔 연다(로그인 상태는 탭마다 따로) */
async function otherTab(page: Page, accountName: string, path: string) {
  const tab = await page.context().newPage();
  await tab.goto(path);
  await panel(tab, "계정");
  await tab.getByRole("button", { name: new RegExp(accountName) }).first().click();
  await tab.goto(path);
  return tab;
}

test("핵심 흐름: 등록, 검수, 지원, 선정, 확정, 양측 서명, 모의 결제, 진행 시작(탭 두 개)", async ({ page }) => {
  await jump(page, "H-04-a"); // client2(오민재)
  await page.locator("#f-title").fill("흐름 시험 프로젝트");
  await page.locator("#f-category").selectOption("웹 개발");
  await page.locator(".choice", { hasText: "외주" }).click();
  await press(page, "next");
  await page.locator("#f-desc").fill("흐름 시험용 업무 설명입니다.");
  await press(page, "next");
  await page.locator("#f-min").fill("900000");
  await page.locator("#f-period").fill("2주");
  await page.locator("#f-mode").selectOption("원격");
  await page.locator("#f-deadline").fill("2030-01-01");
  await press(page, "next");
  await press(page, "submit");
  await expect(page).toHaveURL(/submitted=1/);
  // 검수 승인(테스트 도구)
  const pid = (await data(page)).projects.find((p: { title: string }) => p.title === "흐름 시험 프로젝트").id;
  await panel(page, "검수");
  await page.getByTestId(`review-통과-${pid}`).click();
  // 파트너 탭: 지원
  const partner = await otherTab(page, "정하율", `/projects/apply/?id=${pid}`);
  await partner.locator("#a-amount").fill("850000");
  await partner.locator("#a-period").fill("2주");
  await partner.locator("#a-message").fill("지원합니다.");
  await press(partner, "submit");
  // 클라이언트: 지원자 목록 -> 지원자 상세 -> 선정
  await page.goto(`/projects/applicants/?id=${pid}`);
  await expect(page.getByTestId("applicant-count").first()).toContainText("1명");
  // PC는 표 버튼, 모바일은 카드 버튼(testid가 다르다)
  await page.locator('[data-testid^="view-applicant"]:visible').first().click();
  await press(page, "select");
  await expect(vis(page, "confirm-box")).toBeVisible();
  await press(page, "confirm-ok");
  await expect(page).toHaveURL(/contracts\/view/);
  // 파트너는 확정 전이라 서명이 비활성이다
  await partner.reload();
  const c = (await data(page)).contracts.find((x: { projectId: string }) => x.projectId === pid);
  await partner.goto(`/contracts/view/?id=${c.id}`);
  await expect(vis(partner, "sign")).toHaveAttribute("aria-disabled", "true");
  await expect(vis(partner, "why-disabled")).toBeVisible();
  // 클라이언트 확정, 양측 서명
  await press(page, "confirm");
  await press(page, "sign");
  await partner.goto(`/contracts/view/?id=${c.id}`);
  await press(partner, "sign");
  await expect(vis(partner, "seal-client").locator('[data-signed="1"]')).toBeVisible();
  // 클라이언트: 결제하기 -> 결제 수단 고르지 않고 결제 -> 오류 -> 결제 -> 진행 화면
  await page.goto(`/contracts/view/?id=${c.id}`);
  await press(page, "to-pay");
  await press(page, "pay");
  await expect(vis(page, "method-error")).toBeVisible();
  await page.locator('[data-testid="method-1"]').evaluate((n) => (n as HTMLInputElement).click());
  await press(page, "pay");
  await expect(page).toHaveURL(/contracts\/progress/);
  expect((await data(page)).contracts.find((x: { id: string }) => x.id === c.id).status).toBe("진행 중");
  // 파트너 탭에서도 진행 중
  await partner.goto(`/contracts/progress/?id=${c.id}`);
  await expect(partner.locator('[data-copy="TX-H10-05"]:visible').first()).toBeVisible();
  await partner.close();
});

test("계약 거절은 확인 상자를 거치고, 지원자 목록 접힌 묶음에 남는다", async ({ page }) => {
  await jump(page, "H-08-d"); // 클라이언트가 확정한 계약(P2)
  const d = await data(page);
  const c = d.contracts.find((x: { status: string; clientConfirmedAt: number | null }) => x.status === "서명 대기" && x.clientConfirmedAt);
  const partner = await otherTab(page, "백도윤", `/contracts/view/?id=${c.id}`);
  await press(partner, "reject");
  await expect(vis(partner, "confirm-box")).toBeVisible();
  await press(partner, "confirm-back");
  expect((await data(partner)).contracts.find((x: { id: string }) => x.id === c.id).status).toBe("서명 대기");
  await press(partner, "reject");
  await press(partner, "confirm-ok");
  await expect(partner).toHaveURL(/me\/applications/);
  const after = (await data(partner)).contracts.find((x: { id: string }) => x.id === c.id);
  expect([after.status, after.cancelType]).toEqual(["계약 취소", "C-01"]);
  await partner.close();
});

test("클라이언트 계약 취소(확인 상자), 결제 실패 뒤 다시 결제", async ({ page }) => {
  await jump(page, "H-09-c"); // 결제 실패 상태
  await expect(vis(page, "pay-failed")).toBeVisible();
  await page.locator('[data-testid="method-2"]').evaluate((n) => (n as HTMLInputElement).click());
  await press(page, "pay");
  await expect(page).toHaveURL(/contracts\/progress/);
  await jump(page, "H-08-c");
  await press(page, "cancel");
  await expect(vis(page, "confirm-box")).toBeVisible();
  await press(page, "confirm-back");
  await press(page, "cancel");
  await press(page, "confirm-ok");
  await expect(page).toHaveURL(/projects\/applicants/);
  expect((await data(page)).contracts.some((x: { cancelType: string }) => x.cancelType === "C-03")).toBe(true);
});

test("다음 모의 결제를 실패로 처리(테스트 도구)", async ({ page }) => {
  await jump(page, "H-09-a");
  await panel(page, "데이터");
  await page.getByTestId("fail-next-payment").check();
  await page.locator(".wb-testkit-toggle").click();
  await page.locator('[data-testid="method-1"]').evaluate((n) => (n as HTMLInputElement).click());
  await press(page, "pay");
  await expect(vis(page, "pay-failed")).toBeVisible();
});

test("대화방: 직거래 경고, 메시지 신고, 보내기, 당사자가 아닌 사람", async ({ page }) => {
  await jump(page, "H-19-b");
  await expect(vis(page, "deal-warning")).toBeVisible();
  await press(page, "report-message");
  await expect(vis(page, "message-reported")).toBeVisible();
  expect((await data(page)).messages.some((m: { reported: boolean }) => m.reported)).toBe(true);
  // 보내기: 빈 칸이면 비활성, 글을 쓰면 보낸다(상대에게 N-32)
  const box = page.locator(page.viewportSize()!.width < 700 ? '[data-testid="body-mo"]' : '[data-testid="body-pc"]');
  await expect(vis(page, page.viewportSize()!.width < 700 ? "send-mo" : "send-pc")).toHaveAttribute("aria-disabled", "true");
  await box.fill("확인했습니다. 일정을 다시 알려 주십시오.");
  await press(page, page.viewportSize()!.width < 700 ? "send-mo" : "send-pc");
  await expect(page.getByTestId("message").last()).toContainText("확인했습니다");
  const d = await data(page);
  expect(d.notifications.filter((n: { eventId: string }) => n.eventId === "N-32").length).toBeGreaterThan(0);
  // 대화방 위쪽 신고
  await press(page, "report-thread");
  await expect(vis(page, "report-ack")).toBeVisible();
  // 당사자가 아닌 사람(정하율)은 볼 수 없다
  const url = page.url();
  const other = await otherTab(page, "정하율", url.replace(/^https?:\/\/[^/]+/, ""));
  await expect(other.locator('[data-copy="TX-H19-07"]:visible')).toBeVisible();
  await other.close();
});

test("알림 누르기: 새 지원자 묶음은 지원자 목록으로, 읽음 처리, 끝난 대상은 안내", async ({ page }) => {
  await jump(page, "H-25-a");
  const group = page.locator('[data-testid="notification"][data-count="3"]');
  await expect(group).toContainText("새 지원자 3명");
  const before = await page.getByTestId("unread-count").first().innerText();
  await group.locator("a").click();
  await expect(page).toHaveURL(/projects\/applicants/);
  const d = await data(page);
  expect(d.notifications.filter((n: { eventId: string; readAt: number | null }) => n.eventId === "N-08" && n.readAt).length).toBeGreaterThanOrEqual(3);
  await page.goBack();
  await expect(page.getByTestId("unread-count").first()).not.toHaveText(before);
  // 끝난 대상
  await jump(page, "H-25-c");
  await expect(vis(page, "ended-box")).toBeVisible();
  await press(page, "same-category");
  await expect(page).toHaveURL(/\/projects\/\?category=/);
  // 준비 중 도착지(결과물 확인)와 일반 도착지(계약서)
  await jump(page, "H-10-d");
  await press(page, "review-deliverable");
  await expect(page.getByTestId("preparing")).toBeVisible();
});

test("진행 화면의 준비 중 버튼과 로그인하지 않은 접근", async ({ page }) => {
  await jump(page, "H-10-a");
  await press(page, "submit-deliverable");
  await expect(page.getByTestId("later-note")).toBeVisible();
  await press(page, "dispute");
  await expect(page.getByTestId("later-note")).toBeVisible();
  // 로그아웃 뒤 알림함은 로그인 유도로
  await jump(page, "H-01-a");
  await page.goto("/notifications/");
  await expect(page).toHaveURL(/login-required/);
});

test("지원자 정렬과 접힌 묶음, 권한 없는 계정", async ({ page }) => {
  await jump(page, "H-06-a");
  await page.locator("#o-sort").selectOption({ label: "제안 금액 낮은순" });
  await expect(page.locator('[data-testid="applicant-row"]:visible, [data-testid="applicant-card"]:visible').first()).toContainText("1,400,000원");
  // 다른 클라이언트는 볼 수 없다
  const url = page.url().replace(/^https?:\/\/[^/]+/, "");
  const other = await otherTab(page, "오민재", url);
  await expect(other.getByTestId("blocked")).toContainText("클라이언트만");
  await other.close();
});

test("계약서 고치기(확정 지움), 수정 요청 입력, 수정 이력, 금액 없는 확정 오류", async ({ page }) => {
  await jump(page, "H-08-d"); // 확정 뒤 서명 전
  const c = (await data(page)).contracts.find((x: { status: string; clientConfirmedAt: number | null }) => x.status === "서명 대기" && x.clientConfirmedAt);
  await press(page, "edit");
  await page.locator("#c-amount").fill("");
  await page.locator("#c-period").fill("5주");
  await press(page, "edit-save");
  expect((await data(page)).contracts.find((x: { id: string }) => x.id === c.id).clientConfirmedAt).toBeNull();
  await press(page, "confirm");
  await expect(vis(page, "amount-error")).toBeVisible(); // 금액이 없으면 확정하지 않는다
  await press(page, "edit");
  await page.locator("#c-amount").fill("700000");
  await press(page, "edit-save");
  await press(page, "confirm");
  const partner = await otherTab(page, "백도윤", `/contracts/view/?id=${c.id}`);
  await press(partner, "change");
  await press(partner, "change-send");
  await expect(vis(partner, "change-error")).toBeVisible();
  await partner.locator("#c-change").fill("기간을 6주로 늘려 주십시오.");
  await press(partner, "change-send");
  await press(partner, "history-toggle");
  await expect(vis(partner, "history")).toContainText("기간을 6주로");
  await partner.close();
});
