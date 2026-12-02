// 묶음 1 행동 시험: 버튼 이동(screens.yaml flow_actions H-01~H-03, H-11, H-13)과 상태 변경.
import { expect, test } from "@playwright/test";
import { jump } from "./helpers";

const copy = (id: string) => `[data-copy="${id}"]:visible`;

test("비회원이 프로젝트 등록하기를 누르면 로그인 유도로 간다(H-01-a 8번)", async ({ page }) => {
  await jump(page, "H-01-a");
  await page.getByTestId("home-register").click();
  await expect(page).toHaveURL(/\/login-required\/\?next=B-01/);
});

test("파트너가 프로젝트 등록하기를 누르면 안내 띠 K-01, 닫으면 사라진다(H-01-b, H-01-c)", async ({ page }) => {
  await jump(page, "H-01-b");
  await page.goto("/"); // 기본 세트 그대로, 계정만 바꾼다
  await page.locator(".wb-testkit-toggle").click();
  await page.getByRole("tab", { name: "계정", exact: true }).click();
  await page.getByTestId("login-u-partner1").click();
  await page.locator(".wb-testkit-toggle").click();
  await page.getByTestId("home-register").click();
  await expect(page.getByTestId("notice-K-01")).toBeVisible();
  await page.locator(copy("TX-CM-07")).click();
  await expect(page.getByTestId("notice-K-01")).toHaveCount(0);
});

test("검색 결과가 없으면 빈 화면, 필터 초기화로 목록이 돌아온다(H-02-b)", async ({ page }) => {
  await jump(page, "H-02-b");
  await expect(page.locator(copy("TX-H02-20"))).toBeVisible();
  await page.getByTestId("reset-empty").click();
  await expect(page.getByTestId("count")).toHaveText("모집 중 프로젝트 5개");
  await expect(page.getByTestId("pcard")).toHaveCount(5);
});

test("검색어로 찾고 카드를 누르면 상세가 열린다(H-02-a 5번, 7번)", async ({ page }) => {
  await jump(page, "H-02-a");
  await page.locator("#q").fill("대시보드");
  await page.getByTestId("search").click();
  await expect(page.getByTestId("pcard")).toHaveCount(1);
  await page.getByTestId("pcard").click();
  await expect(page.getByTestId("project-title")).toHaveText("예약 관리 대시보드 개발");
});

test("클라이언트가 모집 마감을 누르면 확인 상자 뒤 상태가 바뀐다(H-03-a 8번, B1-4)", async ({ page }, info) => {
  await jump(page, "H-03-a");
  await page.locator('[data-testid="act-모집 마감"]:visible').click();
  // 확인 상자(CP-10): 돌아가기를 누르면 아무것도 바뀌지 않는다
  await expect(page.getByTestId("confirm-box")).toBeVisible();
  await expect(page.locator('.badge[data-status="모집 중"]')).toBeVisible();
  await page.getByTestId("confirm-back").click();
  await expect(page.getByTestId("confirm-box")).toHaveCount(0);
  await expect(page.locator('.badge[data-status="모집 중"]')).toBeVisible();
  await page.locator('[data-testid="act-모집 마감"]:visible').click();
  await expect(page.getByTestId("confirm-ok")).toHaveText("모집 마감 확정");
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("confirm-box")).toHaveCount(0);
  await expect(page.locator('.badge[data-status="모집 마감"]')).toBeVisible();
  // 모집 마감 상태의 버튼: 지원자 목록, 프로젝트 취소(00 6절)
  await expect(page.locator(copy("TX-H03-23")).first()).toBeVisible();
  await expect(page.locator(copy("TX-H03-24"))).toHaveCount(0);
  test.info().annotations.push({ type: "폭", description: info.project.name });
});

test("파트너가 관심 프로젝트로 저장하면 저장됨이 보이고 기록에 남는다(H-03-c 2번)", async ({ page }) => {
  await jump(page, "H-03-c");
  await page.locator('[data-testid="act-관심 프로젝트로 저장"]:visible').first().click();
  await expect(page.locator(copy("TX-CM-02")).first()).toBeVisible();
  const fav = await page.evaluate(() => JSON.parse(localStorage.getItem("wb:data")!).favorites);
  expect(fav).toContainEqual(expect.objectContaining({ partnerId: "u-partner2" }));
});

test("비회원이 지원하기를 누르면 로그인 유도로 가고 복귀 의도는 프로젝트 ID다(H-03-e 1번)", async ({ page }) => {
  await jump(page, "H-03-e");
  await page.locator('[data-testid="act-지원하기"]:visible').first().click();
  await expect(page).toHaveURL(/\/login-required\/\?next=p-/);
});

test("다른 클라이언트가 지원하기를 누르면 안내 띠(TX-H03-36)", async ({ page }) => {
  await jump(page, "H-03-c"); // 예약 관리 대시보드 개발: 주인은 client2라서 client1로 바꾼다
  await page.locator(".wb-testkit-toggle").click();
  await page.getByRole("tab", { name: "계정", exact: true }).click();
  await page.getByTestId("login-u-client1").click();
  await page.locator(".wb-testkit-toggle").click();
  await page.locator('[data-testid="act-지원하기"]:visible').first().click();
  await expect(page.getByTestId("band-other-client")).toBeVisible();
});

test("모집이 끝난 상세에서 같은 분야 더 보기는 분야 필터를 건 찾기를 연다(H-03-f 2번)", async ({ page }) => {
  await jump(page, "H-03-f");
  await page.locator(copy("TX-H03-38")).click();
  await expect(page).toHaveURL(/\/projects\/\?category=/);
  await expect(page.getByTestId("count")).toHaveText("모집 중 프로젝트 3개");
});

test("이용 방법 탭을 바꾸면 파트너 단계가 보인다(H-11-a)", async ({ page }) => {
  await jump(page, "H-11-a");
  await page.getByRole("tab", { name: "파트너" }).click();
  await expect(page.locator(copy("LD-L-04-4"))).toBeVisible();
  await expect(page.locator(".steps4 .st")).toHaveCount(4);
});

test("자주 묻는 질문: 첫 항목만 열리고 누르면 열고 닫는다(H-13-a)", async ({ page }) => {
  await jump(page, "H-13-a");
  const acc = page.locator("details.acc");
  await expect(acc.nth(0)).toHaveAttribute("open", "");
  await expect(acc.nth(1)).not.toHaveAttribute("open", "");
  await acc.nth(1).locator("summary").click();
  await expect(acc.nth(1)).toHaveAttribute("open", "");
});

test("주소의 프로젝트가 없으면 안내와 HOME으로 가기(개발 참고 6절)", async ({ page }) => {
  await page.goto("/projects/view/?id=p-없음");
  await expect(page.getByTestId("blocked")).toBeVisible();
  await expect(page.locator(copy("TX-CM-10"))).toBeVisible();
});

test("로그인 상태 메뉴: 내 메뉴를 펼치고 로그아웃하면 HOME 비로그인 헤더(H-01-b 7번)", async ({ page }, info) => {
  test.skip(info.project.name === "mo", "PC 내 메뉴");
  await jump(page, "H-01-b");
  await page.locator(copy("TX-GH-04")).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page.getByTestId("logout").click();
  await expect(page.locator(copy("LD-L-01-7"))).toBeVisible();
});

test("모바일 메뉴: 비회원은 HOME 메뉴 5개와 로그인(landing L-01 mobile)", async ({ page }, info) => {
  test.skip(info.project.name === "pc", "모바일 메뉴");
  await jump(page, "H-01-a");
  await page.locator(copy("TX-GH-05")).click();
  await expect(page.locator(".mfull .mi")).toHaveCount(6);
});

test("주 버튼은 하이파이 그림대로: H-03-a 지원자 목록, H-03-b 결제하기", async ({ page }) => {
  await jump(page, "H-03-a");
  await expect(page.locator(".btn.p:visible").first()).toHaveAttribute("data-copy", "TX-H03-23");
  await jump(page, "H-03-b");
  await expect(page.locator(".btn.p:visible").first()).toHaveAttribute("data-copy", "TX-H03-26");
});

test("다른 탭이 먼저 상태를 바꿨으면 오류 문구와 다시 불러오기(screens.yaml H-03 서버 오류)", async ({ page }) => {
  await jump(page, "H-03-a");
  // 다른 탭이 이 프로젝트를 이미 모집 마감으로 바꾼 상황: 저장소만 바꾸고 화면은 그대로 둔다
  await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem("wb:data")!);
    const p = db.projects.find((x: { title: string }) => x.title === "쇼핑몰 상품 상세 페이지 개편");
    p.status = "모집 마감";
    localStorage.setItem("wb:data", JSON.stringify(db));
  });
  await page.locator('[data-testid="act-모집 마감"]:visible').click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("detail-error")).toBeVisible();
  await expect(page.locator('[data-copy="TX-CM-01"]:visible')).toBeVisible();
});

test("결제 전 계약 취소는 확인 상자(TX-H09-15) 뒤 실행되고 프로젝트는 모집 마감으로 돌아간다(H-03-b, B1-4)", async ({ page }) => {
  await jump(page, "H-03-b");
  await page.locator('[data-testid="act-계약 취소"]:visible').click();
  await page.getByTestId("confirm-back").click();
  await expect(page.getByTestId("confirm-box")).toHaveCount(0);
  await expect(page.locator('.badge[data-status="계약 중"]')).toBeVisible();
  await page.locator('[data-testid="act-계약 취소"]:visible').click();
  const box = page.getByTestId("confirm-box");
  await expect(box.locator('[data-copy="TX-H09-15"]')).toBeVisible();
  await expect(page.getByTestId("confirm-ok")).toHaveAttribute("data-copy", "TX-H09-16");
  await expect(page.getByTestId("confirm-ok")).toHaveClass(/\bd\b/);
  await page.getByTestId("confirm-ok").click();
  await expect(page.locator('.badge[data-status="모집 마감"]')).toBeVisible();
});

test("프로젝트 취소는 위험 확인 상자 뒤 실행된다(H-03-a, B1-4)", async ({ page }) => {
  await jump(page, "H-03-a");
  // 열린 상자에서 다른 위험 버튼을 누르면 상자 내용이 바뀐다
  await page.locator('[data-testid="act-모집 마감"]:visible').click();
  await page.locator('[data-testid="act-프로젝트 취소"]:visible').click();
  await expect(page.getByTestId("confirm-ok")).toHaveText("프로젝트 취소 확정");
  // Esc로 닫으면 아무것도 바뀌지 않는다
  await page.getByTestId("confirm-box").press("Escape");
  await expect(page.getByTestId("confirm-box")).toHaveCount(0);
  await expect(page.locator('.badge[data-status="모집 중"]')).toBeVisible();
  await page.locator('[data-testid="act-프로젝트 취소"]:visible').click();
  await expect(page.locator('.badge[data-status="모집 중"]')).toBeVisible();
  await page.getByTestId("confirm-ok").click();
  await expect(page.locator('.badge[data-status="프로젝트 취소"]')).toBeVisible();
});
