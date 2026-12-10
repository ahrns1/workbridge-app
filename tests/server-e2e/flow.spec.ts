// 서버 모드 PC 흐름 시험 1개(인계 2026-12-09 2절 2번): 등록, 검수, 지원, 선정, 확정, 양측 서명, 토스 결제창 열림.
// 세 계정(client1, partner1, operator)은 Playwright 컨텍스트 셋으로 로그인한다(설계 14절 6). 로그인은 화면으로, ID 찾기와 상태 확인만 api read를 쓴다.
// 토스 테스트 결제창 안의 카드 인증은 실제 카드사 화면(vbv.shinhancard.com 등)으로 넘어가므로 자동화하지 않는다.
// 이 시험은 결제창이 서버가 정한 금액으로 열리는 데까지 보고, 승인 성공 왕복은 사용자 확인으로 나눈다.
import { expect, test, type Browser, type Page } from "@playwright/test";

const BASE = "https://fwjpgvivgiwwhdumkanw.supabase.co";
const KEY = process.env.WB_ANON_KEY ?? "";
const PW = process.env.WB_TEST_PASSWORD ?? "";
const H = { apikey: KEY, "content-type": "application/json", origin: "http://localhost:3000" };
const TITLE = "서버 흐름 시험 프로젝트";

async function token(email: string) {
  const r = await fetch(`${BASE}/auth/v1/token?grant_type=password`, { method: "POST", headers: H, body: JSON.stringify({ email, password: PW }) });
  const j = await r.json();
  if (!j.access_token) throw new Error(`로그인 실패 ${email}`);
  return j.access_token as string;
}
async function api(tok: string, body: Record<string, unknown>) {
  const r = await fetch(`${BASE}/functions/v1/api`, { method: "POST", headers: { ...H, authorization: `Bearer ${tok}` }, body: JSON.stringify(body) });
  return r.json();
}
const vis = (page: Page, id: string) => page.locator(`[data-testid="${id}"]:visible`);
async function press(page: Page, id: string) {
  const el = vis(page, id).first();
  await el.evaluate((n) => n.scrollIntoView({ block: "center" }));
  await el.click();
}
/** 새 컨텍스트에서 화면으로 로그인한다 */
async function signIn(browser: Browser, who: string) {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/login/");
  await page.locator("#li-email").fill(`${who}@test.workbridge`);
  await page.locator("#li-pw").fill(PW);
  // 실패 원인을 남긴다: Auth 응답 코드(429 횟수 제한은 화면에 TX-CM-04 오류 상자로 보인다, login-errors.spec.ts)
  page.on("response", (r) => { if (r.url().includes("/auth/v1/token") && r.status() !== 200) console.log(`Auth 응답 ${r.status()} (${who})`); });
  await page.getByTestId("login-submit").click();
  await expect(page).not.toHaveURL(/\/login\//, { timeout: 20_000 });
  return page;
}

test.beforeAll(() => {
  if (!KEY || !PW) throw new Error("WB_ANON_KEY와 WB_TEST_PASSWORD 환경변수가 필요합니다");
});

test("서버판 핵심 흐름: 등록, 검수, 지원, 선정, 확정, 양측 서명, 토스 결제창(금액은 서버)", async ({ browser }) => {
  const op = await token("operator@test.workbridge");
  const reset = await api(op, { op: "exec", name: "resetData", args: { set: "모집 중 0개" }, requestKey: crypto.randomUUID() });
  expect(reset.ok, `resetData ${reset.code}`).toBe(true);

  // 클라이언트: 등록 3단계와 제출
  const client = await signIn(browser, "client1");
  await client.goto("/projects/new/?step=1");
  await client.locator("#f-title").fill(TITLE);
  await client.locator("#f-category").selectOption("웹 개발");
  await client.locator(".choice", { hasText: "외주" }).click();
  await press(client, "next");
  await client.locator("#f-desc").fill("서버 흐름 시험용 업무 설명입니다.");
  await press(client, "next");
  await client.locator("#f-min").fill("900000");
  await client.locator("#f-period").fill("2주");
  await client.locator("#f-mode").selectOption("원격");
  await client.locator("#f-deadline").fill("2030-01-01");
  await press(client, "next");
  await press(client, "submit");
  await expect(client).toHaveURL(/submitted=1/, { timeout: 20_000 });
  const ct = await token("client1@test.workbridge");
  const read1 = await api(ct, { op: "read" });
  const pid = read1.db.projects.find((p: { title: string }) => p.title === TITLE)?.id as string;
  expect(pid, "등록한 프로젝트가 서버에 있음").toBeTruthy();

  // 운영자: 검수 통과
  const operator = await signIn(browser, "operator");
  await operator.goto(`/operator/review/?id=${pid}`);
  await press(operator, "pass");
  await expect(vis(operator, "passed-note")).toBeVisible({ timeout: 20_000 });

  // 파트너: 지원
  const partner = await signIn(browser, "partner1");
  await partner.goto(`/projects/apply/?id=${pid}`);
  await partner.locator("#a-amount").fill("850000");
  await partner.locator("#a-period").fill("2주");
  await partner.locator("#a-message").fill("지원합니다.");
  await press(partner, "submit");
  await expect(partner.getByText("지원서를 제출했습니다.")).toBeVisible({ timeout: 20_000 });

  // 클라이언트: 지원자 목록(폴링으로 1명이 보인다) -> 선정 -> 계약서
  await client.goto(`/projects/applicants/?id=${pid}`);
  await expect(client.getByTestId("applicant-count").first()).toContainText("1명", { timeout: 20_000 });
  await client.locator('[data-testid^="view-applicant"]:visible').first().click();
  await press(client, "select");
  await expect(vis(client, "confirm-box")).toBeVisible();
  await press(client, "confirm-ok");
  await expect(client).toHaveURL(/contracts\/view\/\?id=/, { timeout: 20_000 });
  const cid = new URL(client.url()).searchParams.get("id")!;

  // 파트너는 확정 전이라 서명이 비활성
  await partner.goto(`/contracts/view/?id=${cid}`);
  await expect(vis(partner, "sign")).toHaveAttribute("aria-disabled", "true", { timeout: 20_000 });
  // 클라이언트 확정과 서명, 파트너 서명
  await press(client, "confirm");
  await expect(vis(client, "sign")).not.toHaveAttribute("aria-disabled", "true", { timeout: 20_000 });
  await press(client, "sign");
  await expect(vis(client, "seal-client").locator('[data-signed="1"]')).toBeVisible({ timeout: 20_000 });
  await partner.reload();
  await expect(vis(partner, "sign")).not.toHaveAttribute("aria-disabled", "true", { timeout: 20_000 });
  await press(partner, "sign");
  await expect(vis(partner, "seal-partner").locator('[data-signed="1"]')).toBeVisible({ timeout: 20_000 });

  const read2 = await api(ct, { op: "read" });
  const contract = read2.db.contracts.find((x: { id: string }) => x.id === cid);
  expect(contract.status).toBe("결제 대기");

  // 클라이언트: 결제하기 -> 토스 테스트 결제창(서버가 정한 금액과 주문명)
  await client.goto(`/contracts/view/?id=${cid}`);
  await press(client, "to-pay");
  await expect(client).toHaveURL(/contracts\/pay/);
  await expect(client.getByTestId("pay-test-notice")).toHaveText("테스트 결제창입니다. 실제 돈이 나가지 않습니다."); // 결정 6
  await press(client, "pay");
  const toss = client.frameLocator('iframe[src*="tosspayments.com"]');
  await expect(toss.getByText(`워크브릿지 계약 ${cid}`)).toBeVisible({ timeout: 30_000 });
  await expect(toss.getByText(`${contract.terms.amount.toLocaleString("ko-KR")}원`).first()).toBeVisible();
  await expect(toss.getByText("실제 결제가 안되는 테스트입니다")).toBeVisible();

  // 결제창을 연 것만으로 계약은 바뀌지 않는다(승인은 결제창 복귀 뒤 payConfirm만)
  const read3 = await api(ct, { op: "read" });
  expect(read3.db.contracts.find((x: { id: string }) => x.id === cid).status).toBe("결제 대기");
  for (const p of [client, partner, operator]) await p.context().close();
});

test("서버판 안내: 상단 띠 글, 가입 화면 대신 시험 계정 안내, 세션 만료 뒤 다시 로그인 안내", async ({ browser }) => {
  const guest = await (await browser.newContext()).newPage();
  await guest.goto("/");
  await expect(guest.getByTestId("test-banner")).toHaveText("수업 시연용 테스트판입니다. 실제 결제와 정산이 일어나지 않습니다.");
  for (const path of ["/signup/", "/signup/social/?mode=signup", "/signup/verify/", "/signup/done/"]) {
    await guest.goto(path);
    await expect(guest.getByTestId("server-signup"), path).toBeVisible();
  }
  await guest.getByTestId("server-signup-login").click();
  await expect(guest).toHaveURL(/\/login\//);
  await guest.context().close();

  // 세션 만료: 저장된 토큰을 만료로 바꾸고 갱신 토큰을 망가뜨린 뒤 다음 서버 호출(폴링 3초)을 기다린다
  const client = await signIn(browser, "client1");
  await client.goto("/projects/");
  await expect(client.getByTestId("session-expired")).toHaveCount(0);
  const changed = await client.evaluate(() => {
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i)!;
      const v = sessionStorage.getItem(k) ?? "";
      if (!v.includes("refresh_token")) continue;
      const a = JSON.parse(v);
      sessionStorage.setItem(k, JSON.stringify({ ...a, expires_at: 0, refresh_token: "broken" }));
      return true;
    }
    return false;
  });
  expect(changed, "세션 저장 항목 찾음").toBe(true);
  await expect(client.getByTestId("session-expired")).toBeVisible({ timeout: 20_000 });
  await client.getByTestId("session-expired-login").click();
  await expect(client).toHaveURL(/\/login\/\?next=/);
  await client.context().close();

  // 운영자 검수 대기: 미반영 주문이 없으면 목록 상자를 그리지 않는다. 화면은 오류를 삼키므로 같은 op를 직접 불러 성공과 0건을 본다
  const pend = await api(await token("operator@test.workbridge"), { op: "payPending" });
  expect(pend.ok, `payPending ${pend.code}`).toBe(true);
  expect(pend.orders).toHaveLength(0);
  const operator = await signIn(browser, "operator");
  await operator.goto("/operator/review/");
  await expect(operator.locator('[data-copy="TX-H31-01"]').first()).toBeVisible({ timeout: 20_000 });
  await expect(operator.getByTestId("pending-orders")).toHaveCount(0);
  await operator.context().close();
});
