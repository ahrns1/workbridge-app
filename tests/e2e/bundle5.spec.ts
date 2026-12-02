// 묶음 5 행동 시험: 핵심 흐름(등록부터 리뷰까지, 클라이언트와 파트너 두 탭), 결과물 수정 요청, 완료 승인(확인 상자), 확인 기한 경과 자동 완료 승인,
// 분쟁 접수(확인 상자)와 분쟁 상세, 합의 취소(C-04) 요청과 응답, 정산 내역, 리뷰 작성과 공개와 답글과 신고, 알림 설정 저장, 알림 눌러 새 화면 도착, 금액 쉼표.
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
/** 사람이 보는 캡처(하이파이와 대조). 모양 확인용이라 시험 판정에는 쓰지 않는다. */
const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/captures/${test.info().project.name}/b5-${name}.png`, fullPage: true });
/** 별점 라디오는 화면에 보이지 않는 입력이라 감싼 별(label)을 누른다 */
const star = (page: Page, name: string, n: number) => page.locator("label.star", { has: page.getByTestId(`${name}-${n}`) }).click();
const contractOf = async (page: Page, title: string) => {
  const d = await data(page);
  const p = d.projects.find((x: { title: string }) => x.title === title);
  return d.contracts.find((c: { projectId: string }) => c.projectId === p.id);
};

/** 묶음 4 흐름: 등록, 검수, 지원, 선정, 확정, 양측 서명, 모의 결제까지. 진행 중 계약과 두 탭(클라이언트 page, 파트너)을 돌려준다. */
async function toProgress(page: Page) {
  await jump(page, "H-04-a"); // client2(오민재)
  await page.locator("#f-title").fill("묶음 5 흐름 프로젝트");
  await page.locator("#f-category").selectOption("웹 개발");
  await page.locator(".choice", { hasText: "외주" }).click();
  await press(page, "next");
  await page.locator("#f-desc").fill("묶음 5 흐름 시험용 업무 설명입니다.");
  await press(page, "next");
  await page.locator("#f-min").fill("900000");
  await page.locator("#f-period").fill("2주");
  await page.locator("#f-mode").selectOption("원격");
  await page.locator("#f-deadline").fill("2030-01-01");
  await press(page, "next");
  await press(page, "submit");
  await expect(page).toHaveURL(/submitted=1/);
  const pid = (await data(page)).projects.find((p: { title: string }) => p.title === "묶음 5 흐름 프로젝트").id;
  await panel(page, "검수");
  await page.getByTestId(`review-통과-${pid}`).click();
  const partner = await otherTab(page, "정하율", `/projects/apply/?id=${pid}`);
  await partner.locator("#a-amount").fill("850000");
  await partner.locator("#a-period").fill("2주");
  await partner.locator("#a-message").fill("지원합니다.");
  await press(partner, "submit");
  await page.goto(`/projects/applicants/?id=${pid}`);
  await page.locator('[data-testid^="view-applicant"]:visible').first().click();
  await press(page, "select");
  await press(page, "confirm-ok");
  await expect(page).toHaveURL(/contracts\/view/);
  const c = (await data(page)).contracts.find((x: { projectId: string }) => x.projectId === pid);
  await press(page, "confirm");
  await press(page, "sign");
  await partner.goto(`/contracts/view/?id=${c.id}`);
  await press(partner, "sign");
  await page.goto(`/contracts/view/?id=${c.id}`);
  await press(page, "to-pay");
  await page.locator('[data-testid="method-1"]').evaluate((n) => (n as HTMLInputElement).click());
  await press(page, "pay");
  await expect(page).toHaveURL(/contracts\/progress/);
  return { c, pid, partner };
}

test("핵심 흐름: 결과물 제출, 수정 요청, 재제출, 완료 승인, 정산, 양쪽 리뷰, 답글(탭 두 개)", async ({ page }) => {
  const { c, partner } = await toProgress(page);
  // 파트너: 결과물 제출 입력. 설명이 비면 오류, 허용하지 않는 형식의 파일은 오류
  await partner.goto(`/contracts/progress/?id=${c.id}`);
  await press(partner, "submit-deliverable");
  await shot(partner, "deliverable-form");
  await press(partner, "deliverable-send");
  await expect(vis(partner, "note-error")).toBeVisible();
  await shot(partner, "deliverable-form-error");
  await partner.getByTestId("deliverable-file").setInputFiles({ name: "실행.exe", mimeType: "application/octet-stream", buffer: Buffer.from("x") });
  await expect(vis(partner, "file-error")).toBeVisible();
  await partner.getByTestId("deliverable-file").setInputFiles({ name: "결과.zip", mimeType: "application/zip", buffer: Buffer.from("x") });
  await expect(vis(partner, "deliverable-chip")).toContainText("결과.zip");
  await partner.locator("#d-note").fill("1차 결과물입니다.");
  await press(partner, "deliverable-send");
  await expect(vis(partner, "sent-note")).toBeVisible();
  expect((await contractOf(page, "묶음 5 흐름 프로젝트")).status).toBe("완료 승인 대기");
  // 클라이언트: 알림 N-21을 눌러 결과물 확인으로
  await page.goto("/notifications/");
  await page.locator('[data-testid="notification"][data-event="N-21"]:visible').first().locator("a").click();
  await expect(page).toHaveURL(/contracts\/deliverable/);
  await expect(vis(page, "deliverable")).toContainText("1차 결과물입니다.");
  // 결과물 수정 요청(확인 상자 뒤)
  await press(page, "revise");
  await expect(vis(page, "confirm-box")).toBeVisible();
  await press(page, "confirm-back");
  expect((await contractOf(page, "묶음 5 흐름 프로젝트")).status).toBe("완료 승인 대기");
  await press(page, "revise");
  await press(page, "confirm-ok");
  await expect(page).toHaveURL(/contracts\/progress/);
  const after = await contractOf(page, "묶음 5 흐름 프로젝트");
  expect([after.status, after.revisionCount]).toEqual(["진행 중", 1]);
  expect((await data(page)).notifications.some((n: { eventId: string; targetId: string }) => n.eventId === "N-22" && n.targetId === c.id)).toBe(true);
  // 파트너: 다시 제출. 클라이언트: 결과물 확인에서 수정 요청 횟수와 최신 결과물
  await partner.goto(`/contracts/progress/?id=${c.id}`);
  await press(partner, "submit-deliverable");
  await partner.locator("#d-note").fill("2차 결과물입니다.");
  await press(partner, "deliverable-send");
  await page.goto(`/contracts/deliverable/?id=${c.id}`);
  await expect(vis(page, "revision-count")).toHaveText("요청 1회"); // 모델 TX-H20-16 "[횟수]" 치환 확인
  await expect(vis(page, "deliverable").first()).toContainText("2차 결과물입니다.");
  // 완료 승인(확인 상자) -> 진행 화면 완료 보기
  await press(page, "approve");
  await expect(vis(page, "confirm-box")).toBeVisible();
  await press(page, "confirm-back");
  await press(page, "approve");
  await press(page, "confirm-ok");
  await expect(page).toHaveURL(/contracts\/progress/);
  await expect(page.locator('[data-copy="TX-H10-19"]:visible')).toBeVisible();
  expect((await contractOf(page, "묶음 5 흐름 프로젝트")).status).toBe("완료");
  // 파트너: 정산 내역에 이 계약이 850,000원으로 보인다
  await partner.goto("/me/settlements/");
  await expect(vis(partner, "settlement").first()).toContainText("묶음 5 흐름 프로젝트");
  await expect(vis(partner, "payout").first()).toHaveText("850,000원");
  // 리뷰: 클라이언트가 먼저 쓴다(별점 없이 제출하면 오류, 후기에 전화번호가 있으면 확인 상자가 경고)
  const review = `/contracts/review/?id=${c.id}`;
  await page.goto(review);
  await press(page, "submit");
  await expect(vis(page, "error-summary")).toBeVisible();
  await shot(page, "review-error");
  await star(page, "all", 4);
  for (let i = 0; i < 4; i++) await star(page, `r${i}`, 5);
  await page.locator("#r-text").fill("연락은 010-1234-5678로 주세요.");
  await press(page, "submit");
  await expect(vis(page, "confirm-box")).toBeVisible();
  await expect(vis(page, "pii-warning")).toBeVisible();
  await shot(page, "review-confirm");
  await press(page, "confirm-ok");
  await expect(vis(page, "review-waiting")).toBeVisible();
  // 파트너가 독촉 알림(N-30)을 받고, 쓰면 양쪽이 공개된다(N-31)
  expect((await data(page)).notifications.some((n: { eventId: string; targetId: string }) => n.eventId === "N-30" && n.targetId === c.id)).toBe(true);
  await partner.goto(review);
  for (let i = 0; i < 4; i++) await star(partner, `r${i}`, 4);
  await star(partner, "all", 5);
  await partner.locator("#r-text").fill("명확하게 요청해 주셔서 수월했습니다.");
  await press(partner, "submit");
  await press(partner, "confirm-ok");
  await expect(partner).toHaveURL(/me\/reviews/);
  await expect(vis(partner, "review-text").first()).toContainText("010-1234-5678");
  // 클라이언트: 받은 리뷰에 평점 5.0점(1건), 답글 쓰기(빈 답글 오류, 한 번만)
  await page.goto("/me/reviews/");
  await expect(vis(page, "rating")).toContainText("5.0점 (1건)");
  await press(page, "reply-open");
  await press(page, "reply-send");
  await expect(vis(page, "reply-error")).toBeVisible();
  await page.locator('[data-testid="reply-box"] textarea').fill("감사합니다.");
  await press(page, "reply-send");
  await expect(vis(page, "reply")).toContainText("감사합니다.");
  await shot(page, "reviews-received");
  await expect(vis(page, "reply-open")).toHaveCount(0);
  await partner.close();
});

test("완료 승인과 수정 요청은 확인 상자를 거친다(H-20)", async ({ page }) => {
  await jump(page, "H-20-b");
  await expect(vis(page, "confirm-box")).toBeVisible();
  await press(page, "confirm-back");
  await expect(vis(page, "confirm-box")).toHaveCount(0);
  expect((await contractOf(page, "상세 페이지 배너 디자인")).status).toBe("완료 승인 대기");
  await press(page, "approve");
  await press(page, "confirm-ok");
  await expect(page).toHaveURL(/contracts\/progress/);
  const c = await contractOf(page, "상세 페이지 배너 디자인");
  expect(c.status).toBe("완료");
  const d = await data(page);
  expect(d.settlements.some((s: { contractId: string; payout: number }) => s.contractId === c.id && s.payout === 600000)).toBe(true);
  // 완료된 뒤 결과물 확인 화면을 열면(자동 승인이 아니므로) 진행 화면으로 간다
  await page.goto(`/contracts/deliverable/?id=${c.id}`);
  await expect(page).toHaveURL(/contracts\/progress/);
});

test("확인 기한이 지나면 자동 완료 승인(시각 이동), 안내만 보이고 버튼은 없다", async ({ page }) => {
  await jump(page, "H-20-a");
  const c = await contractOf(page, "상세 페이지 배너 디자인");
  await panel(page, "시각");
  await page.getByTestId("clock-7d").click();
  await page.locator(".wb-testkit-toggle").click();
  await page.goto(`/contracts/deliverable/?id=${c.id}`);
  await expect(vis(page, "auto-approved")).toBeVisible();
  await expect(vis(page, "approve")).toHaveCount(0);
  await expect(vis(page, "revise")).toHaveCount(0);
  expect((await contractOf(page, "상세 페이지 배너 디자인")).autoApproved).toBe(true);
  // 파트너는 정산 알림(N-25)을 받았다
  const d = await data(page);
  expect(d.notifications.some((n: { eventId: string; targetId: string }) => n.eventId === "N-25" && n.targetId === c.id)).toBe(true);
  // 결과물 확인은 그 계약의 클라이언트만
  const partner = await otherTab(page, "백도윤", `/contracts/deliverable/?id=${c.id}`);
  await expect(partner.getByTestId("blocked")).toContainText("클라이언트만");
  await partner.close();
});

test("분쟁 접수는 확인 상자를 거치고, 분쟁 상세가 열린다. 상대 탭에도 분쟁 안내", async ({ page }) => {
  await jump(page, "H-10-a"); // partner1, 진행 중
  await press(page, "dispute");
  await expect(vis(page, "confirm-box")).toBeVisible();
  await shot(page, "dispute-confirm");
  await press(page, "confirm-back");
  expect((await contractOf(page, "관리자 페이지 화면 개발")).status).toBe("진행 중");
  await press(page, "dispute");
  await press(page, "confirm-ok");
  await expect(page.locator('[data-copy="TX-H10-11"]:visible').first()).toBeVisible();
  await expect(vis(page, "dispute")).toHaveCount(0); // 분쟁 중에는 분쟁 접수가 없다(U-02)
  const c = await contractOf(page, "관리자 페이지 화면 개발");
  expect(c.status).toBe("분쟁");
  await press(page, "dispute-detail");
  await expect(page).toHaveURL(/contracts\/dispute/);
  await expect(vis(page, "dispute-open")).toBeVisible();
  await expect(page.locator('[data-copy="TX-H21-06"]:visible')).toBeVisible();
  const client = await otherTab(page, "한서진", `/contracts/progress/?id=${c.id}`);
  await expect(client.locator('[data-copy="TX-H10-11"]:visible').first()).toBeVisible();
  // 분쟁 상세는 계약 당사자만
  const other = await otherTab(page, "문서아", `/contracts/dispute/?id=${c.id}`);
  await expect(other.getByTestId("blocked")).toContainText("계약 당사자만");
  // 분쟁이 없는 계약의 분쟁 상세는 진행 화면으로
  await client.goto(`/contracts/dispute/?id=${(await contractOf(page, "블로그 썸네일 템플릿 제작")).id}`);
  await expect(client).toHaveURL(/contracts\/progress/);
  await client.close();
  await other.close();
});

test("합의 취소(C-04): 요청, 상대 거절, 다시 요청, 상대 동의(확인 상자)", async ({ page }) => {
  await jump(page, "H-10-a"); // partner1
  const c = await contractOf(page, "관리자 페이지 화면 개발");
  await press(page, "mutual-cancel");
  await expect(vis(page, "confirm-box")).toBeVisible();
  await press(page, "confirm-back");
  expect((await contractOf(page, "관리자 페이지 화면 개발")).mutualCancel ?? null).toBeNull();
  await press(page, "mutual-cancel");
  // 정산 비율: 숫자가 아니거나 범위를 벗어나면 보내지 않는다
  await page.locator('[data-testid="m-ratio"]:visible').fill("abc");
  await press(page, "confirm-ok");
  await expect(vis(page, "mutual-ratio-error")).toBeVisible();
  await page.locator('[data-testid="m-ratio"]:visible').fill("101");
  await press(page, "confirm-ok");
  await expect(vis(page, "mutual-ratio-error")).toBeVisible();
  expect((await contractOf(page, "관리자 페이지 화면 개발")).mutualCancel ?? null).toBeNull();
  await page.locator('[data-testid="m-ratio"]:visible').fill("60");
  await expect(vis(page, "mutual-ratio-split")).toContainText("정산 60%, 환불 40%");
  await shot(page, "mutual-ask");
  await press(page, "confirm-ok");
  await expect(vis(page, "mutual-mine")).toBeVisible();
  await expect(vis(page, "mutual-cancel")).toHaveCount(0);
  const client = await otherTab(page, "한서진", `/contracts/progress/?id=${c.id}`);
  await expect(vis(client, "mutual-theirs")).toBeVisible();
  await expect(vis(client, "mutual-ratio")).toContainText("정산 60%, 환불 40%");
  await shot(client, "mutual-theirs");
  await press(client, "mutual-refuse");
  await expect(vis(client, "mutual-theirs")).toHaveCount(0);
  expect((await contractOf(page, "관리자 페이지 화면 개발")).status).toBe("진행 중");
  // 다시 요청하고 상대가 동의한다
  await press(page, "mutual-cancel");
  await page.locator('[data-testid="m-ratio"]:visible').fill("60");
  await press(page, "confirm-ok");
  await client.reload();
  await press(client, "mutual-agree");
  await expect(vis(client, "confirm-box")).toBeVisible();
  await press(client, "confirm-ok");
  await expect(vis(client, "mutual-money")).toBeVisible();
  const after = await contractOf(page, "관리자 페이지 화면 개발");
  expect([after.status, after.cancelType]).toEqual(["계약 취소", "C-04"]);
  const d = await data(page);
  expect(d.notifications.filter((n: { eventId: string; targetId: string }) => n.eventId === "N-28" && n.targetId === c.id)).toHaveLength(2);
  // 합의한 비율(60%)대로 파트너 정산 내역에 C-04 정산이 남는다
  const amount = after.terms.amount as number;
  expect(d.settlements.filter((x: { contractId: string }) => x.contractId === c.id).map((x: { kind: string; payout: number }) => [x.kind, x.payout])).toEqual([["C-04", Math.round(amount * 0.6)]]);
  await page.goto("/me/settlements/");
  await expect(vis(page, "settlement-title").filter({ hasText: "관리자 페이지 화면 개발" })).toBeVisible();
  await shot(page, "mutual-settlement");
  await shot(client, "mutual-cancelled");
  // 취소된 계약은 리뷰를 쓸 수 있다(C-04)
  await page.goto(`/contracts/review/?id=${c.id}`);
  await expect(page.locator('[data-copy="TX-H23-03"]:visible')).toBeVisible();
  await client.close();
});

test("정산 내역: 파트너만, 완료 정산 전액과 분쟁 부분 정산", async ({ page }) => {
  await jump(page, "H-22-a"); // partner2
  await expect(vis(page, "settlement")).toHaveCount(1);
  await expect(vis(page, "payout")).toHaveText("400,000원");
  await expect(page.getByText("테스트 계좌")).toBeVisible();
  const client = await otherTab(page, "한서진", "/me/settlements/");
  await expect(client.locator('[data-copy="TX-H22-08"]:visible')).toBeVisible();
  await client.close();
  // 부분 정산(C-05, 60%): 정하율
  const p1 = await otherTab(page, "정하율", "/me/settlements/");
  // 정하율의 정산은 둘이다: 완료한 문구 교정(700,000원 전액)과 분쟁 부분 정산(1,800,000원의 60%)
  await expect(vis(p1, "settlement")).toHaveCount(2);
  await expect(vis(p1, "payout")).toHaveText(["700,000원", "1,080,000원"]);
  await p1.close();
});

test("알림 설정: 필수는 끌 수 없고, 일반과 마케팅은 바꾸면 바로 저장", async ({ page }) => {
  await jump(page, "H-26-a"); // client1: 마케팅은 동의가 없어 꺼져 있다
  const required = page.locator("#n-required");
  await expect(required).toBeDisabled();
  await expect(required).toBeChecked();
  await expect(page.locator("#n-general")).toBeChecked();
  await expect(page.locator("#n-marketing")).not.toBeChecked();
  await page.locator("label.sw", { has: page.locator("#n-general") }).click();
  await expect(vis(page, "saved")).toBeVisible();
  await page.locator("label.sw", { has: page.locator("#n-marketing") }).click();
  await page.reload();
  await expect(page.locator("#n-general")).not.toBeChecked();
  await expect(page.locator("#n-marketing")).toBeChecked();
  const me = (await data(page)).accounts.find((a: { id: string }) => a.id === "u-client1");
  expect(me.notifPrefs).toEqual({ general: false, marketing: true });
  // 알림함의 "알림 설정" 버튼으로 온다
  await page.goto("/notifications/");
  await press(page, "settings");
  await expect(page).toHaveURL(/notifications\/settings/);
});

test("알림을 눌러 새 화면으로: N-25 정산, N-29 리뷰 작성, N-31 받은 리뷰", async ({ page }) => {
  await jump(page, "H-22-a"); // partner2: 완료 계약의 N-25, N-31(양쪽 공개)
  await page.goto("/notifications/");
  await page.locator('[data-testid="notification"][data-event="N-25"]:visible').first().locator("a").click();
  await expect(page).toHaveURL(/me\/settlements/);
  await page.goto("/notifications/");
  await page.locator('[data-testid="notification"][data-event="N-31"]:visible').first().locator("a").click();
  await expect(page).toHaveURL(/me\/reviews/);
  // 클라이언트: 리뷰 기한 안의 계약의 N-29
  const client = await otherTab(page, "한서진", "/notifications/");
  await client.locator('[data-testid="notification"][data-event="N-29"]:visible').first().locator("a").click();
  await expect(client).toHaveURL(/contracts\/review/);
  await expect(client.locator('[data-copy="TX-H23-08"]:visible')).toBeVisible();
  await client.close();
});

test("받은 리뷰: 신고하면 접수 표시와 운영자 검토 대기, 리뷰 쓰기는 쓸 계약이 있을 때만", async ({ page }) => {
  await jump(page, "H-24-a"); // partner2: 받은 리뷰 하나, 쓸 계약 하나(하이파이 H-24-a는 리뷰 쓰기가 보인다)
  await expect(vis(page, "write-review")).toHaveCount(1);
  await expect(vis(page, "reply")).toBeVisible();
  await press(page, "report-review");
  await expect(vis(page, "reported")).toBeVisible();
  expect((await data(page)).reviews.some((r: { reported: boolean }) => r.reported)).toBe(true);
  // 쓸 계약이 없는 문서아는 리뷰 쓰기가 보이지 않는다
  const p3 = await otherTab(page, "문서아", "/me/reviews/");
  await expect(vis(p3, "write-review")).toHaveCount(0);
  await p3.close();
  // 정하율은 쓸 계약(랜딩 페이지 문구 교정)이 있다
  const p1 = await otherTab(page, "정하율", "/me/reviews/");
  await press(p1, "write-review");
  await expect(p1).toHaveURL(/contracts\/review/);
  await p1.close();
});

test("리뷰 작성 불가 사유(기한 경과)와 당사자가 아닌 사람", async ({ page }) => {
  await jump(page, "H-23-c");
  await expect(vis(page, "review-blocked")).toBeVisible();
  await expect(page.locator('[data-copy="TX-H23-18"]:visible')).toBeVisible();
  const url = page.url().replace(/^https?:\/\/[^/]+/, "");
  const other = await otherTab(page, "문서아", url);
  await expect(other.getByTestId("blocked")).toContainText("계약 당사자만");
  await other.close();
});

test("금액 칸은 천 단위 쉼표로 보인다(H-04 예산)", async ({ page }) => {
  await jump(page, "H-04-c");
  await expect(page.locator("#f-min")).toHaveValue("1,500,000");
  await page.locator("#f-min").fill("2500000");
  await expect(page.locator("#f-min")).toHaveValue("2,500,000");
  await page.locator("#f-min").fill("");
  await expect(page.locator("#f-min")).toHaveValue("");
});
