// 묶음 3 행동 시험: 프로젝트 등록 3단계와 제출, 입력 오류, 이어 쓰기 질문, 지원서 제출과 임시 저장, 지원 취소(확인 상자), 관심 저장과 해제, 두 탭 흐름.
// 상태 바로가기는 예시 데이터를 다시 채운다. 그래서 바로가기를 먼저 누르고 그 뒤에 행동한다.
import { expect, test, type Page } from "@playwright/test";
import { jump, panel } from "./helpers";

const vis = (page: Page, id: string) => page.locator(`[data-testid="${id}"]:visible`);
const copy = (id: string) => `[data-copy="${id}"]:visible`;
const data = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("wb:data")!));

async function fillStep1(page: Page, title: string) {
  await page.locator("#f-title").fill(title);
  await page.locator("#f-category").selectOption("디자인");
  await page.locator(".choice", { hasText: "외주" }).click();
}

test("등록 3단계, 미리보기, 제출까지(H-04, H-16)", async ({ page }) => {
  await jump(page, "H-04-a");
  await fillStep1(page, "새 로고 제작");
  await vis(page, "next").click();
  await expect(page).toHaveURL(/step=2/);
  await page.locator("#f-desc").fill("로고 시안 3개를 만들어 주십시오.");
  await page.locator("#f-skills").fill("Figma, 일러스트");
  await page.getByTestId("file-input").setInputFiles({ name: "참고.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") });
  await expect(page.getByTestId("file-chip")).toContainText("참고.pdf");
  await page.getByTestId("file-input").setInputFiles({ name: "나쁨.exe", mimeType: "application/octet-stream", buffer: Buffer.from("x") });
  await expect(page.locator(copy("TX-H04-31"))).toBeVisible();
  await page.getByTestId("example-toggle").click();
  await expect(page.getByTestId("example")).toBeVisible();
  await vis(page, "next").click();
  await expect(page).toHaveURL(/step=3/);
  // 3단계: 마감일이 오늘 뒤가 아니면 오류
  await page.locator("#f-min").fill("700000");
  await page.locator("#f-period").fill("3주");
  await page.locator("#f-mode").selectOption("원격");
  await page.locator("#f-deadline").fill("2020-01-01");
  await vis(page, "next").click();
  await expect(page.locator(copy("TX-H04-30"))).toBeVisible();
  await expect(page.locator("#f-deadline")).toBeFocused();
  await page.locator("#f-deadline").fill("2030-01-01");
  await vis(page, "next").click();
  await expect(page).toHaveURL(/preview=1/);
  await expect(page.getByTestId("preview-title")).toHaveText("새 로고 제작");
  await expect(page.locator(copy("TX-H04-17"))).toBeVisible();
  // 이전은 3단계로, 다시 미리보기로
  await vis(page, "prev").click();
  await expect(page.locator("#f-period")).toHaveValue("3주");
  await vis(page, "next").click();
  await vis(page, "submit").click();
  await expect(page).toHaveURL(/\/me\/projects\/\?submitted=1/);
  await expect(page.locator(copy("TX-H04-35"))).toBeVisible();
  const p = (await data(page)).projects.find((x: { title: string }) => x.title === "새 로고 제작");
  expect(p).toMatchObject({ status: "검수 중", skills: ["Figma", "일러스트"], fileNames: ["참고.pdf"], budget: { kind: "fixed", min: 700000 } });
  await expect(page.getByTestId("my-project").first()).toContainText("새 로고 제작");
});

test("1단계 입력 오류와 연락처 경고(H-04-d)", async ({ page }) => {
  await jump(page, "H-04-a");
  await vis(page, "next").click();
  await expect(page.getByTestId("error-summary")).toContainText("3개");
  await expect(page.locator("#f-title")).toBeFocused();
  for (const id of ["TX-H04-29", "TX-H04-37", "TX-H04-38"]) await expect(page.locator(copy(id))).toBeVisible();
  // 입력이 없는 채로는 임시 저장 기록을 만들지 않는다
  expect((await data(page)).projects.filter((x: { clientId: string; status: string }) => x.clientId === "u-client2" && x.status === "임시 저장").length).toBe(0);
  // 연락처가 든 글은 미리보기에서 경고
  await fillStep1(page, "연락처 시험");
  await vis(page, "next").click();
  await page.locator("#f-desc").fill("문의는 010-1234-5678로 주십시오.");
  await vis(page, "next").click();
  await page.locator("#f-period").fill("1주");
  await page.locator("#f-mode").selectOption("원격");
  await page.locator("#f-deadline").fill("2030-01-01");
  await vis(page, "next").click();
  await expect(page.getByTestId("deal-warning")).toBeVisible();
});

test("이어 쓰기 질문: 이어서 쓰기, 새로 쓰기는 확인 상자(H-04)", async ({ page }) => {
  await jump(page, "H-01-b"); // client1에게는 임시 저장 "회사 소개서 PDF 디자인"이 있다
  await page.goto("/projects/new/?step=1");
  await expect(page.getByTestId("resume-ask")).toBeVisible();
  await page.getByTestId("resume").click();
  await expect(page.locator("#f-title")).toHaveValue("회사 소개서 PDF 디자인");
  await page.goto("/projects/new/?step=1");
  await page.getByTestId("fresh").click();
  await expect(page.locator(copy("TX-H09-17"))).toBeVisible();
  await page.getByTestId("fresh-back").click();
  await expect(page.getByTestId("resume")).toBeVisible();
  await page.getByTestId("fresh").click();
  await page.getByTestId("fresh-ok").click();
  await expect(page.locator("#f-title")).toHaveValue("");
  expect((await data(page)).projects.find((x: { title: string }) => x.title === "회사 소개서 PDF 디자인")).toBeUndefined();
});

test("모집 중 프로젝트 수정은 저장하지 않고 제출 때 반영, 핵심 조건이면 지원자에게 N-05(H-03 수정)", async ({ page }) => {
  await jump(page, "H-03-a"); // client1, 쇼핑몰 상품 상세 페이지 개편(지원자 2명)
  await vis(page, "act-수정").click();
  await expect(page.getByTestId("edit-note")).toBeVisible();
  await expect(page.locator("#f-title")).toHaveValue("쇼핑몰 상품 상세 페이지 개편");
  await page.locator("#f-title").fill("쇼핑몰 상세 개편 2차");
  await vis(page, "next").click();
  await vis(page, "next").click();
  await page.locator("#f-period").fill("9주");
  await vis(page, "next").click();
  await vis(page, "submit").click();
  await expect(page.getByTestId("project-title")).toHaveText("쇼핑몰 상세 개편 2차");
  const d = await data(page);
  expect(d.notifications.filter((n: { eventId: string }) => n.eventId === "N-05").length).toBe(2);
});

test("보완 요청 프로젝트는 사유를 보이고 다시 제출한다(H-03 보완하기)", async ({ page }) => {
  await jump(page, "H-16-a");
  await page.getByTestId("my-project").filter({ hasText: "이벤트 페이지 퍼블리싱" }).click();
  await vis(page, "act-보완하기").click();
  await expect(page.getByTestId("review-note")).toContainText("업무 범위와 결과물");
  // 보완 요청 프로젝트는 모든 단계가 채워져 있으므로 다음을 눌러 미리보기까지 간다(단계 이름 링크는 PC에만 있다)
  await vis(page, "next").click();
  await vis(page, "next").click();
  await vis(page, "next").click();
  await vis(page, "submit").click();
  await expect(page).toHaveURL(/submitted=1/);
  expect((await data(page)).projects.find((x: { title: string }) => x.title === "이벤트 페이지 퍼블리싱").status).toBe("검수 중");
});

test("내 프로젝트 필터와 임시 저장 행(H-16)", async ({ page }, info) => {
  await jump(page, "H-16-a");
  const mobile = info.project.name === "mo";
  const rows = page.getByTestId("my-project");
  const total = await rows.count();
  if (mobile) await page.getByTestId("chip-반려").click();
  else await page.locator(".choice", { hasText: "반려" }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("반려 시안 프로젝트");
  if (mobile) await page.getByTestId("chip-all").click();
  else await page.locator(".choice", { hasText: "전체" }).click();
  await expect(rows).toHaveCount(total);
  await rows.filter({ hasText: "회사 소개서 PDF 디자인" }).click();
  await expect(page).toHaveURL(/\/projects\/new\/\?step=1&id=/);
});

test("지원서 작성, 임시 저장, 제출(H-05, H-18)", async ({ page }) => {
  await jump(page, "H-05-a");
  await vis(page, "submit").click();
  await expect(page.getByTestId("error-summary")).toContainText("2개");
  await expect(page.locator(copy("TX-H05-14"))).toBeVisible();
  await page.locator("#a-period").fill("3주");
  await page.locator("#a-message").fill("경험이 있습니다.");
  await expect(page.getByTestId("counter")).toHaveText("9/1000자");
  // 임시 저장: 다시 열면 채워져 있다
  await page.waitForTimeout(700);
  await page.reload();
  await expect(page.locator("#a-message")).toHaveValue("경험이 있습니다.");
  await page.locator("#a-amount").fill("900000");
  // 새 지원서는 포트폴리오를 고르지 않은 상태다(2026-12-02 사용자 결정). 고르기, 해제, 다시 고르기가 동작한다.
  // 모바일은 아래 고정 띠가 화면 아래쪽을 덮으므로 사람이 하듯 화면 가운데로 올린 뒤 누른다
  await expect(page.getByTestId("portfolio").first()).not.toBeChecked();
  const choice = page.locator(".choice", { hasText: "포트폴리오.pdf" });
  await choice.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await choice.click();
  await expect(page.getByTestId("portfolio").first()).toBeChecked();
  await choice.click();
  await expect(page.getByTestId("portfolio").first()).not.toBeChecked();
  await choice.click();
  await expect(page.getByTestId("portfolio").first()).toBeChecked();
  await vis(page, "submit").click();
  await expect(page.locator(copy("TX-H05-17"))).toBeVisible();
  const app = (await data(page)).applications.find((a: { message: string }) => a.message === "경험이 있습니다.");
  expect(app).toMatchObject({ status: "제출됨", proposedAmount: 900000, period: "3주", portfolioNames: ["정하율 포트폴리오.pdf"] });
  await page.getByTestId("to-applications").click();
  await expect(page.locator(copy("TX-H18-04")).first()).toBeVisible();
  // 이미 지원한 프로젝트의 지원서 작성 주소는 프로젝트 상세로 보낸다(03 예외 2행)
  await page.goto(`/projects/apply/?id=${app.projectId}`);
  await expect(page).toHaveURL(/\/projects\/view\//);
});

test("권한: 클라이언트는 지원서와 관심 목록을 못 열고, 파트너는 등록과 내 프로젝트를 못 연다", async ({ page }) => {
  await jump(page, "H-03-a"); // client1
  const id = (await data(page)).projects.find((p: { status: string }) => p.status === "모집 중").id;
  await page.goto(`/projects/apply/?id=${id}`);
  await expect(page.locator(copy("TX-CM-05"))).toBeVisible();
  await page.goto("/me/favorites/");
  await expect(page.locator(copy("TX-CM-05"))).toBeVisible();
  await jump(page, "H-03-c"); // partner2
  await page.goto("/me/projects/");
  await expect(page.locator(copy("TX-CM-06"))).toBeVisible();
  await page.goto("/projects/new/?step=1");
  await expect(page).toHaveURL(/notice=K-01/);
  await jump(page, "H-01-a"); // 로그아웃
  await page.goto("/projects/new/?step=1");
  await expect(page).toHaveURL(/login-required\/\?next=B-01/);
});

test("지원 취소는 확인 상자를 거친다(H-18)", async ({ page }) => {
  await jump(page, "H-18-a");
  const row = page.getByTestId("app-row").filter({ hasText: "예약 관리 대시보드 개발" });
  await vis(page, "withdraw").first().click();
  await expect(page.getByTestId("confirm-box")).toBeVisible();
  await page.getByTestId("confirm-back").click();
  await expect(page.getByTestId("confirm-box")).toHaveCount(0);
  await expect(row).toHaveAttribute("data-status", "제출됨");
  await row.getByTestId("withdraw").click();
  await page.getByTestId("confirm-ok").click();
  await expect(row).toHaveAttribute("data-status", "지원 취소");
  await expect(row.getByTestId("withdraw")).toHaveCount(0);
  // 클라이언트에게 N-09
  expect((await data(page)).notifications.some((n: { eventId: string }) => n.eventId === "N-09")).toBe(true);
});

test("관심 저장과 해제(H-03, H-17)", async ({ page }) => {
  await jump(page, "H-03-c"); // partner2, 모집 중, 저장 전
  await vis(page, "act-관심 프로젝트로 저장").click();
  await expect(page.locator(copy("TX-CM-02"))).toBeVisible();
  await page.goto("/me/favorites/");
  await expect(page.getByTestId("fav")).toHaveCount(1);
  await expect(page.getByTestId("fav")).toContainText("예약 관리 대시보드 개발");
  await page.locator('[data-testid^="unsave-"]').click();
  await expect(page.getByTestId("fav")).toHaveCount(0);
  await expect(page.locator(copy("TX-H17-04"))).toBeVisible();
  await page.getByTestId("to-find").click();
  await expect(page).toHaveURL(/\/projects\//);
});

test("두 탭: 파트너가 지원하면 클라이언트 탭의 지원자 수가 새로고침 없이 바뀐다", async ({ page, context }) => {
  await jump(page, "H-16-a"); // client1 탭
  // client1 소유 "모바일 앱 첫 화면 디자인"(지원자 0명)에 partner1이 다른 탭에서 지원한다
  const target = page.getByTestId("my-project").filter({ hasText: "모바일 앱 첫 화면 디자인" });
  await expect(target).toContainText(/지원자\s*0/);
  const id = (await data(page)).projects.find((p: { title: string }) => p.title === "모바일 앱 첫 화면 디자인").id;
  const b = await context.newPage();
  await b.goto("/");
  await panel(b, "계정");
  await b.getByTestId("login-u-partner1").click();
  await b.locator(".wb-testkit-toggle").click();
  await b.goto(`/projects/apply/?id=${id}`);
  await b.locator("#a-period").fill("2주");
  await b.locator("#a-message").fill("두 탭 시험 지원입니다.");
  await vis(b, "submit").click();
  await expect(b.locator(copy("TX-H05-17"))).toBeVisible();
  await expect(target).toContainText(/지원자\s*1/);
});
