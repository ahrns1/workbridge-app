// 서버 모드 가결제 시험(설계 09 7절, 14절 5). 사용: node tests/server/pay.mjs <공개키> <시험 비밀번호>
// 토스 결제창은 사람이 브라우저에서 열어야 하므로 여기서는 승인 성공을 만들지 못한다.
// 이 시험이 보는 것: 준비 권한과 금액, 같은 준비 주문 재사용, 금액 위조 거부, 실패 복귀와 새로고침, 운영자 목록, 브라우저 결제 명령 거부.
// TOSS_SECRET_KEY가 없으면 승인 호출은 PAY_CONFIG로 끝나고 주문은 그대로 "준비"여야 한다.
const [, , KEY, PW] = process.argv;
const BASE = "https://fwjpgvivgiwwhdumkanw.supabase.co";
const H = { apikey: KEY, "content-type": "application/json", origin: "http://localhost:3000" };
async function login(email) {
  const r = await fetch(`${BASE}/auth/v1/token?grant_type=password`, { method: "POST", headers: H, body: JSON.stringify({ email, password: PW }) });
  const j = await r.json(); if (!j.access_token) throw new Error(`로그인 실패 ${email}`); return j.access_token;
}
async function call(tok, body) {
  const r = await fetch(`${BASE}/functions/v1/api`, { method: "POST", headers: { ...H, authorization: `Bearer ${tok}` }, body: JSON.stringify(body) });
  return r.json();
}
const ok = (j, what) => { if (!j.ok) throw new Error(`${what} 실패: ${j.code} ${j.message ?? ""}`); return j; };
let fails = 0;
const check = (cond, what, detail = "") => { console.log(`${cond ? "통과" : "실패"} | ${what}${detail ? ` | ${detail}` : ""}`); if (!cond) fails++; };
const T = {}; for (const k of ["client1", "partner1", "operator"]) T[k] = await login(`${k}@test.workbridge`);
const run = (who, name, args) => call(T[who], { op: "exec", name, args, requestKey: crypto.randomUUID() });

// 결제 대기 계약 하나 만들기(slice.mjs와 같은 순서)
ok(await call(T.operator, { op: "exec", name: "resetData", args: { set: "모집 중 0개" } }), "resetData");
const input = { title: "결제 시험 프로젝트", category: "웹 개발", workType: "외주", description: "설명", skills: ["React"], fileNames: [], budget: { kind: "fixed", min: 1000 }, period: "2주", workMode: "원격", recruitDeadline: "2026-12-30" };
const pid = ok(await run("client1", "saveAndSubmitProject", { input }), "등록").result;
ok(await run("operator", "reviewProject", { projectId: pid, decision: "통과", note: "" }), "검수");
const aid = ok(await run("partner1", "submitApplication", { projectId: pid, input: { proposedAmount: 1000, period: "2주", message: "지원" } }), "지원").result;
const cid = ok(await run("client1", "selectApplicant", { applicationId: aid }), "선정").result;
ok(await run("client1", "confirmContract", { contractId: cid }), "계약 확정");
ok(await run("partner1", "signContract", { contractId: cid }), "파트너 서명");
const signed = ok(await run("client1", "signContract", { contractId: cid }), "클라이언트 서명");
const contract = signed.db.contracts.find((x) => x.id === cid);
check(contract.status === "결제 대기", "계약이 결제 대기", contract.status);

// 1 준비
const pp = await call(T.partner1, { op: "payPrepare", contractId: cid });
check(!pp.ok && pp.code === "FORBIDDEN", "파트너의 결제 준비 거부", pp.code);
const p1 = ok(await call(T.client1, { op: "payPrepare", contractId: cid }), "결제 준비");
check(p1.amount === contract.terms.amount && /^wb-/.test(p1.orderId), "금액은 계약 조건", `${p1.amount}`);
const p2 = ok(await call(T.client1, { op: "payPrepare", contractId: cid }), "결제 준비 2");
check(p2.orderId === p1.orderId, "준비 주문 재사용(하나만)");

// 브라우저가 결제 명령을 직접 보내면 거부(d3347b7)
const direct = await run("client1", "payContract", { contractId: cid, result: "성공" });
check(!direct.ok, "브라우저 결제 명령 거부", direct.code);

// 3 승인: 금액 위조 거부
const bad = await call(T.client1, { op: "payConfirm", orderId: p1.orderId, paymentKey: "fake_key_000", amount: p1.amount + 1 });
check(!bad.ok && bad.code === "INVALID", "금액 위조 거부", bad.code);
// 승인: 키 설정 여부 확인(가짜 결제 키). 키가 없으면 PAY_CONFIG, 주문은 준비 유지
const cf = await call(T.client1, { op: "payConfirm", orderId: p1.orderId, paymentKey: "fake_key_000", amount: p1.amount });
const keySet = !(cf.code === "PAY_CONFIG");
console.log("토스 시크릿 키:", keySet ? "있음" : "없음(PAY_CONFIG)");
if (!keySet) {
  const again = ok(await call(T.client1, { op: "payPrepare", contractId: cid }), "결제 준비 3");
  check(again.orderId === p1.orderId, "설정 오류 뒤 주문은 준비 유지");
} else {
  // 가짜 결제 키는 토스가 거절한다 -> 실패 반영(N-19)
  check(cf.ok && cf.result === "실패", "가짜 결제 키는 실패", `${cf.code ?? cf.result}`);
}

// 4 실패 복귀 (키가 있어 위에서 이미 실패로 끝났으면 새 주문으로)
const target = keySet ? ok(await call(T.client1, { op: "payPrepare", contractId: cid }), "새 준비") : p1;
const n19 = (db) => db.notifications.filter((n) => n.eventId === "N-19" && n.targetId === cid).length;
const before = n19(ok(await call(T.client1, { op: "read" }), "읽기").db);
const f1 = ok(await call(T.client1, { op: "payFail", orderId: target.orderId }), "실패 복귀");
check(f1.result === "실패" && n19(f1.db) === before + 1, "실패 복귀 N-19 한 번", `${before} -> ${n19(f1.db)}`);
check(f1.db.contracts.find((x) => x.id === cid).status === "결제 대기", "실패 뒤 결제 대기 유지");
const f2 = ok(await call(T.client1, { op: "payFail", orderId: target.orderId }), "실패 복귀 새로고침");
check(n19(f2.db) === before + 1, "새로고침은 알림을 더하지 않음", `${n19(f2.db)}`);
const cf2 = ok(await call(T.client1, { op: "payConfirm", orderId: target.orderId, paymentKey: "fake_key_000", amount: target.amount }), "실패 주문 승인 시도");
check(cf2.result === "실패", "실패 주문은 승인하지 않음");
const p3 = ok(await call(T.client1, { op: "payPrepare", contractId: cid }), "다시 준비");
check(p3.orderId !== target.orderId, "실패 뒤 새 주문 번호");

// 운영자 목록
const pend1 = await call(T.client1, { op: "payPending" });
check(!pend1.ok && pend1.code === "FORBIDDEN", "클라이언트는 미반영 목록 못 봄", pend1.code);
const pend2 = ok(await call(T.operator, { op: "payPending" }), "운영자 미반영 목록");
check(Array.isArray(pend2.orders), "운영자 미반영 목록", `${pend2.orders.length}건`);

// 없는 주문
const nf = await call(T.client1, { op: "payFail", orderId: "wb-no-such-order" });
check(!nf.ok && nf.code === "NOT_FOUND", "없는 주문", nf.code);

console.log(fails === 0 ? "결과: 모두 통과" : `결과: 실패 ${fails}건`);
process.exit(fails === 0 ? 0 : 1);
