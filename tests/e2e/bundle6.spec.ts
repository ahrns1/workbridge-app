// 묶음 6 행동 시험(운영자 화면 H-31~H-34): 핵심 흐름(클라이언트 등록, 운영자 검수 통과, 파트너 지원부터 분쟁 접수, 운영자 분쟁 조정까지 탭 세 개),
// 등록 검수 3판정과 입력 오류와 확인 상자, 분쟁 조정 3종과 비율 입력 오류, 리뷰 신고 위반과 위반 아님, 메시지 신고 처리, 대기 목록, 운영자 이동, 운영자가 아닌 계정의 접근.
// 상태 바로가기는 예시 데이터를 다시 채운다. 그래서 바로가기를 먼저 누르고 그 뒤에 행동한다.
// 모바일 아래 고정 띠가 아래쪽 요소를 덮으므로 누를 요소는 화면 가운데로 올린다(묶음 3 방식).
import { expect, test, type Page } from "@playwright/test";
import { jump, noHorizontalOverflow, panel } from "./helpers";

const vis = (page: Page, id: string) => page.locator(`[data-testid="${id}"]:visible`);
const copyVis = (page: Page, id: string) => page.locator(`[data-copy="${id}"]:visible`).first();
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
const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/captures/${test.info().project.name}/b6-${name}.png`, fullPage: true });
const projectOf = async (page: Page, title: string) => (await data(page)).projects.find((p: { title: string }) => p.title === title);
/** 그 사용자가 받은 그 이벤트 알림 수. targetId를 주면 그 대상(계약 등)의 알림만 센다(예시 데이터에도 같은 이벤트가 있다) */
const notified = async (page: Page, userId: string, eventId: string, targetId?: string) =>
  (await data(page)).notifications.filter((n: { userId: string; eventId: string; targetId: string }) => n.userId === userId && n.eventId === eventId && (!targetId || n.targetId === targetId)).length;

test("핵심 흐름: 클라이언트 등록, 운영자 검수 통과, 파트너 지원부터 분쟁 접수, 운영자 분쟁 조정(탭 세 개)", async ({ page }) => {
  await jump(page, "H-04-a"); // client2(오민재)
  await page.locator("#f-title").fill("묶음 6 흐름 프로젝트");
  await page.locator("#f-category").selectOption("웹 개발");
  await page.locator(".choice", { hasText: "외주" }).click();
  await press(page, "next");
  await page.locator("#f-desc").fill("묶음 6 흐름 시험용 업무 설명입니다.");
  await press(page, "next");
  await page.locator("#f-min").fill("900000");
  await page.locator("#f-period").fill("2주");
  await page.locator("#f-mode").selectOption("원격");
  await page.locator("#f-deadline").fill("2030-01-01");
  await press(page, "next");
  await press(page, "submit");
  await expect(page).toHaveURL(/submitted=1/);
  const p0 = await projectOf(page, "묶음 6 흐름 프로젝트");
  expect(p0.status).toBe("검수 중");

  // 운영자 탭: 로그인하면 운영자 HOME(등록 검수 대기 목록)으로 간다. 목록에서 열어 통과
  const op = await otherTab(page, "운영자", "/");
  await expect(op).toHaveURL(/\/operator\/review\/$/);
  await expect(op.locator('[data-testid="queue-row"]', { hasText: "묶음 6 흐름 프로젝트" })).toBeVisible();
  await op.getByTestId(`open-${p0.id}`).click();
  await expect(op).toHaveURL(new RegExp(`id=${p0.id}`));
  await press(op, "pass");
  await expect(copyVis(op, "TX-H31-20")).toBeVisible();
  await expect(copyVis(op, "TX-H31-21")).toBeVisible();
  expect((await projectOf(page, "묶음 6 흐름 프로젝트")).status).toBe("모집 중");
  expect(await notified(page, "u-client2", "N-04")).toBeGreaterThan(0);

  // 파트너 지원, 선정, 확정, 양측 서명, 모의 결제
  const partner = await otherTab(page, "정하율", `/projects/apply/?id=${p0.id}`);
  await partner.locator("#a-amount").fill("850000");
  await partner.locator("#a-period").fill("2주");
  await partner.locator("#a-message").fill("지원합니다.");
  await press(partner, "submit");
  await page.goto(`/projects/applicants/?id=${p0.id}`);
  await page.locator('[data-testid^="view-applicant"]:visible').first().click();
  await press(page, "select");
  await press(page, "confirm-ok");
  await expect(page).toHaveURL(/contracts\/view/);
  const c = (await data(page)).contracts.find((x: { projectId: string }) => x.projectId === p0.id);
  await press(page, "confirm");
  await press(page, "sign");
  await partner.goto(`/contracts/view/?id=${c.id}`);
  await press(partner, "sign");
  await page.goto(`/contracts/view/?id=${c.id}`);
  await press(page, "to-pay");
  await page.locator('[data-testid="method-1"]').evaluate((n) => (n as HTMLInputElement).click());
  await press(page, "pay");
  await expect(page).toHaveURL(/contracts\/progress/);

  // 클라이언트가 분쟁 접수(확인 상자)
  await press(page, "dispute");
  await press(page, "confirm-ok");
  await expect.poll(async () => (await data(page)).contracts.find((x: { id: string }) => x.id === c.id).status).toBe("분쟁");

  // 운영자: 분쟁 대기 목록에서 열어 부분 정산 60%
  await op.goto("/operator/dispute/");
  await expect(op.locator('[data-testid="queue-row"]')).toHaveCount(2); // 예시 데이터의 분쟁 1건과 이 계약
  await op.getByTestId(`open-${c.id}`).click();
  await expect(copyVis(op, "TX-H21-03")).toBeVisible();
  await press(op, "partial");
  await op.locator("#op-ratio").fill("60");
  await expect(vis(op, "ratio-split")).toContainText("정산 60%, 환불 40%");
  await press(op, "confirm-partial");
  await expect(vis(op, "confirm-box")).toContainText("정산 60%, 환불 40%");
  await press(op, "confirm-ok");
  await expect(op).toHaveURL(/\/operator\/dispute\/$/);
  const d = await data(page);
  const after = d.contracts.find((x: { id: string }) => x.id === c.id);
  expect(after.status).toBe("계약 취소");
  expect(after.cancelType).toBe("C-05");
  expect(after.dispute.result).toMatchObject({ kind: "부분 정산", ratio: 60 });
  expect(d.settlements.at(-1)).toMatchObject({ contractId: c.id, kind: "C-05", payout: 510000 });
  expect(await notified(page, "u-client2", "N-27", c.id)).toBe(1);
  expect(await notified(page, "u-partner1", "N-27", c.id)).toBe(1);
  await shot(op, "flow-queue-after");
});

test.describe("H-31 등록 검수", () => {
  test("통과: 화면 안에서 상태가 바뀌고 안내가 보인다. 클라이언트에게 N-04", async ({ page }) => {
    await jump(page, "H-31-a");
    const p = await projectOf(page, "고객 문의 챗봇 기획");
    await expect(vis(page, "project-title")).toHaveText("고객 문의 챗봇 기획");
    await shot(page, "h31-a");
    await press(page, "pass");
    await expect(copyVis(page, "TX-H31-20")).toBeVisible();
    await expect(copyVis(page, "TX-H31-21")).toBeVisible();
    await expect(vis(page, "pass")).toHaveCount(0);
    expect((await projectOf(page, "고객 문의 챗봇 기획")).status).toBe("모집 중");
    expect(await notified(page, "u-client1", "N-04")).toBeGreaterThan(0);
    await shot(page, "h31-passed");
    // 이미 판정한 건을 다시 열면 처리했다는 안내와 대기 목록 버튼
    await page.goto(`/operator/review/?id=${p.id}`);
    await expect(vis(page, "done-note")).toBeVisible();
    await press(page, "to-queue");
    await expect(page).toHaveURL(/\/operator\/review\/$/);
    await expect(vis(page, "op-queue")).toBeVisible();
    await expect(page.getByText("대기 중인 건이 없습니다.")).toBeVisible();
  });

  test("보완 요청: 사유가 비면 오류(TX-H31-19), 사유를 쓰면 상태가 바뀌고 대기 목록으로 간다. 취소는 입력을 닫는다", async ({ page }) => {
    await jump(page, "H-31-a");
    await press(page, "supplement");
    await expect(copyVis(page, "TX-H31-12")).toBeVisible();
    await press(page, "send-supplement");
    await expect(copyVis(page, "TX-H31-19")).toBeVisible();
    expect((await projectOf(page, "고객 문의 챗봇 기획")).status).toBe("검수 중");
    await press(page, "cancel-note");
    await expect(copyVis(page, "TX-H31-09")).toBeVisible();
    await press(page, "supplement");
    await page.locator("#op-note").fill("업무 범위와 결과물을 더 자세히 적어 주십시오.");
    await press(page, "send-supplement");
    await expect(page).toHaveURL(/\/operator\/review\/$/);
    const p = await projectOf(page, "고객 문의 챗봇 기획");
    expect(p.status).toBe("보완 요청");
    expect(p.reviewNote).toBe("업무 범위와 결과물을 더 자세히 적어 주십시오.");
    expect(await notified(page, "u-client1", "N-02")).toBeGreaterThan(0);
  });

  test("반려: 사유가 비면 오류, 사유를 쓰면 확인 상자가 열리고 돌아가기는 판정하지 않는다. 확정하면 반려와 N-03", async ({ page }) => {
    await jump(page, "H-31-c");
    await press(page, "confirm-reject");
    await expect(copyVis(page, "TX-H31-19")).toBeVisible();
    await page.locator("#op-note").fill("플랫폼 이용 규칙에 맞지 않습니다.");
    await press(page, "confirm-reject");
    await expect(vis(page, "confirm-box")).toBeVisible();
    await shot(page, "h31-reject-confirm");
    await press(page, "confirm-back");
    expect((await projectOf(page, "고객 문의 챗봇 기획")).status).toBe("검수 중");
    await press(page, "confirm-reject");
    await press(page, "confirm-ok");
    await expect(page).toHaveURL(/\/operator\/review\/$/);
    const p = await projectOf(page, "고객 문의 챗봇 기획");
    expect(p.status).toBe("반려");
    expect(p.reviewNote).toBe("플랫폼 이용 규칙에 맞지 않습니다.");
    expect(await notified(page, "u-client1", "N-03")).toBeGreaterThan(0);
  });

  test("테스트 도구의 검수 승인 버튼은 그대로 남아 같은 일을 한다", async ({ page }) => {
    await jump(page, "H-31-a");
    const p = await projectOf(page, "고객 문의 챗봇 기획");
    await panel(page, "검수");
    await page.getByTestId(`review-통과-${p.id}`).click();
    expect((await projectOf(page, "고객 문의 챗봇 기획")).status).toBe("모집 중");
  });
});

test.describe("H-32 분쟁 조정", () => {
  const disputeId = async (page: Page) => {
    const d = await data(page);
    return d.contracts.find((c: { status: string }) => c.status === "분쟁").id as string;
  };

  test("계약 재개(양측 합의): 확인 상자 뒤에 진행 중으로 돌아가고 양측에 N-27", async ({ page }) => {
    await jump(page, "H-32-a");
    const id = await disputeId(page);
    await shot(page, "h32-a");
    await press(page, "resume");
    await expect(vis(page, "confirm-box")).toBeVisible();
    await press(page, "confirm-back");
    expect((await data(page)).contracts.find((c: { id: string }) => c.id === id).status).toBe("분쟁");
    await press(page, "resume");
    await press(page, "confirm-ok");
    await expect(page).toHaveURL(/\/operator\/dispute\/$/);
    await expect(page.getByText("대기 중인 건이 없습니다.")).toBeVisible();
    const c = (await data(page)).contracts.find((x: { id: string }) => x.id === id);
    expect(c.status).toBe("진행 중");
    expect(c.dispute.result.kind).toBe("재개");
    expect(await notified(page, "u-client1", "N-27", id)).toBe(1);
    expect(await notified(page, "u-partner3", "N-27", id)).toBe(1);
  });

  test("전액 환불: 확인 상자 뒤에 계약 취소 C-06과 프로젝트 취소", async ({ page }) => {
    await jump(page, "H-32-a");
    const id = await disputeId(page);
    await press(page, "refund");
    await expect(vis(page, "confirm-box")).toContainText("전액 환불");
    await press(page, "confirm-ok");
    await expect(page).toHaveURL(/\/operator\/dispute\/$/);
    const d = await data(page);
    const c = d.contracts.find((x: { id: string }) => x.id === id);
    expect(c.status).toBe("계약 취소");
    expect(c.cancelType).toBe("C-06");
    expect(d.projects.find((p: { id: string }) => p.id === c.projectId).status).toBe("프로젝트 취소");
    expect(d.settlements.some((s: { contractId: string }) => s.contractId === id)).toBe(false);
  });

  test("부분 정산: 비율이 비었거나 범위 밖이면 오류(TX-H32-16), 취소는 입력을 닫는다", async ({ page }) => {
    await jump(page, "H-32-b");
    for (const bad of ["", "0", "100", "abc", "5.5"]) {
      await page.locator("#op-ratio").fill(bad);
      await press(page, "confirm-partial");
      await expect(copyVis(page, "TX-H32-16"), `비율 "${bad}"`).toBeVisible();
    }
    await expect(vis(page, "confirm-box")).toHaveCount(0);
    await shot(page, "h32-b-error");
    await press(page, "cancel-ratio");
    await expect(copyVis(page, "TX-H32-08")).toBeVisible();
    await press(page, "partial");
    await page.locator("#op-ratio").fill("30");
    await press(page, "confirm-partial");
    await press(page, "confirm-ok");
    const d = await data(page);
    const c = d.contracts.find((x: { status: string; cancelType: string; dispute?: { result?: { ratio?: number } } }) => x.status === "계약 취소" && x.cancelType === "C-05" && x.dispute?.result?.ratio === 30);
    expect(c).toBeTruthy();
    expect(d.settlements.at(-1)).toMatchObject({ contractId: c.id, kind: "C-05" });
  });

  test("합의 취소로 끝난 계약은 조정할 것이 없다는 안내와 대기 목록 버튼만 보인다", async ({ page }) => {
    await jump(page, "H-32-c");
    await expect(copyVis(page, "TX-H32-17")).toBeVisible();
    await expect(vis(page, "resume")).toHaveCount(0);
    await expect(copyVis(page, "TX-H32-05")).toHaveCount(0);
    await shot(page, "h32-c");
    await press(page, "to-queue");
    await expect(page).toHaveURL(/\/operator\/dispute\/$/);
  });
});

test.describe("H-33 리뷰 신고 검토", () => {
  test("위반: 확인 상자 뒤에 리뷰를 가리고 화면에 가림 안내가 보인다. 받은 리뷰에서도 가려진다", async ({ page }) => {
    await jump(page, "H-33-a");
    await expect(vis(page, "review-text")).toBeVisible();
    await shot(page, "h33-a");
    await press(page, "hide");
    await expect(vis(page, "confirm-box")).toBeVisible();
    await press(page, "confirm-back");
    await expect(vis(page, "review-text")).toBeVisible();
    await press(page, "hide");
    await press(page, "confirm-ok");
    await expect(copyVis(page, "TX-H33-05")).toBeVisible();
    await expect(copyVis(page, "TX-H24-08")).toBeVisible();
    await shot(page, "h33-b");
    const d = await data(page);
    expect(d.reviews.filter((r: { hidden: boolean }) => r.hidden)).toHaveLength(1);
    await press(page, "to-queue");
    await expect(page.getByText("대기 중인 건이 없습니다.")).toBeVisible();
  });

  test("위반 아님: 리뷰를 유지하고 안내만 보인다", async ({ page }) => {
    await jump(page, "H-33-a");
    await press(page, "keep");
    await expect(copyVis(page, "TX-H33-06")).toBeVisible();
    await expect(vis(page, "review-text")).toBeVisible();
    const d = await data(page);
    expect(d.reviews.some((r: { hidden: boolean }) => r.hidden)).toBe(false);
    expect(d.reviews.some((r: { reported: boolean }) => r.reported)).toBe(false);
  });
});

test.describe("H-34 메시지 신고 검토", () => {
  test("처리 결과 기록: 확인 상자 뒤에 처리 기록이 남고 대기 목록에서 빠진다. 메시지는 그대로", async ({ page }) => {
    await jump(page, "H-34-a");
    await expect(vis(page, "direct-warning")).toBeVisible();
    await expect(vis(page, "reported-message")).toContainText("010-1234-5678");
    await shot(page, "h34-a");
    await press(page, "record");
    await expect(vis(page, "confirm-box")).toBeVisible();
    await press(page, "confirm-back");
    await press(page, "record");
    await press(page, "confirm-ok");
    await expect(page).toHaveURL(/\/operator\/message-report\/$/);
    await expect(page.getByText("대기 중인 건이 없습니다.")).toBeVisible();
    const m = (await data(page)).messages.find((x: { body: string }) => x.body.includes("010-1234-5678"));
    expect(m.reported).toBe(false);
    expect(m.handled.by).toBe("u-operator");
  });

  test("대화방에서 신고한 메시지가 대기 목록에 나타난다(클라이언트 탭에서 신고, 운영자 탭에서 확인)", async ({ page }) => {
    await jump(page, "H-19-b"); // client1이 직거래 경고가 붙은 메시지를 본다
    await press(page, "report-message");
    const op = await otherTab(page, "운영자", "/operator/message-report/");
    await expect(op.locator('[data-testid="queue-row"]')).toHaveCount(1);
    await op.locator('[data-testid^="open-"]').click();
    await expect(vis(op, "direct-warning")).toBeVisible();
  });
});

test.describe("운영자 이동과 접근", () => {
  test("운영자 헤더: 메뉴 4개로 화면 사이를 오가고, 현재 메뉴가 표시된다. 로고는 운영자 HOME", async ({ page }, info) => {
    await jump(page, "H-31-a");
    if (info.project.name === "mo") {
      await page.locator('button[data-copy="TX-GH-05"]:visible').click();
      await expect(page.locator('.mfull [data-copy="TX-OP-03"]')).toBeVisible();
      await page.locator('.mfull [data-copy="TX-OP-03"]').click();
    } else {
      await expect(page.locator('.gn [data-copy="TX-OP-02"]')).toHaveAttribute("aria-current", "page");
      await page.locator('.gn [data-copy="TX-OP-03"]').click();
      await expect(page.locator('.gn [data-copy="TX-OP-03"]')).toHaveAttribute("aria-current", "page");
    }
    await expect(page).toHaveURL(/\/operator\/dispute\/$/);
    await expect(page.getByTestId("op-queue")).toBeVisible();
    await page.locator('a.logo').click();
    await expect(page).toHaveURL(/\/operator\/review\/$/);
    await shot(page, "queue-review");
    await noHorizontalOverflow(page);
  });

  test("운영자가 HOME을 열면 운영자 HOME으로 간다. 로그인 화면에서 운영자로 로그인해도 같다", async ({ page }) => {
    await jump(page, "H-31-a");
    await page.goto("/");
    await expect(page).toHaveURL(/\/operator\/review\/$/);
    if (page.viewportSize()!.width < 768) {
      await page.locator('button[data-copy="TX-GH-05"]:visible').click();
      await press(page, "logout-mo");
    } else {
      await press(page, "logout");
    }
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/login/");
    await page.getByRole("button", { name: /운영자/ }).first().click();
    await expect(page).toHaveURL(/\/operator\/review\/$/);
  });

  for (const path of ["/operator/review/", "/operator/dispute/", "/operator/review-report/", "/operator/message-report/"]) {
    test(`운영자가 아닌 계정은 ${path}에서 TX-OP-07과 HOME으로 가기를 본다`, async ({ page }) => {
      await jump(page, "H-01-b"); // client1
      await page.goto(path);
      await expect(copyVis(page, "TX-OP-07")).toBeVisible();
      await expect(copyVis(page, "TX-CM-10")).toBeVisible();
      await expect(vis(page, "op-queue")).toHaveCount(0);
      await shot(page, `denied-${path.split("/")[2]}`);
    });
  }

  test("파트너도 운영자 주소를 열 수 없다. 로그아웃 상태는 로그인 유도 화면으로 간다", async ({ page }) => {
    await jump(page, "H-02-a"); // partner1
    await page.goto("/operator/dispute/?id=아무거나");
    await expect(copyVis(page, "TX-OP-07")).toBeVisible();
    await jump(page, "H-14-a"); // 로그아웃
    await page.goto("/operator/review/");
    await expect(page).toHaveURL(/login-required/);
  });

  test("없는 기록 ID는 공통 오류 안내를 보인다", async ({ page }) => {
    await jump(page, "H-31-a");
    for (const path of ["/operator/review/?id=없음", "/operator/dispute/?id=없음", "/operator/review-report/?id=없음", "/operator/message-report/?id=없음"]) {
      await page.goto(path);
      await expect(copyVis(page, "TX-CM-04")).toBeVisible();
    }
  });

  test("대기 목록: 건수와 열기. 모든 대기 목록에 가로 넘침이 없다", async ({ page }) => {
    await jump(page, "H-32-a");
    for (const path of ["/operator/review/", "/operator/dispute/", "/operator/review-report/", "/operator/message-report/"]) {
      await page.goto(path);
      await expect(vis(page, "queue-count")).toBeVisible();
      await noHorizontalOverflow(page);
    }
    await page.goto("/operator/dispute/");
    await expect(vis(page, "queue-count")).toHaveText("대기 1건");
    await shot(page, "queue-dispute");
  });
});
