// 서버 모드 세로 조각과 동시 쓰기 시험(설계 09 9절). 사용: node tests/server/slice.mjs <공개키> <시험 비밀번호>. 비밀번호는 supabase/.env.secrets.local의 TEST_PASSWORD(Git 제외)
const [, , KEY, PW] = process.argv;
const BASE = "https://fwjpgvivgiwwhdumkanw.supabase.co";
const H = { apikey: KEY, "content-type": "application/json", origin: "http://localhost:3000" };
async function login(email) {
  const r = await fetch(`${BASE}/auth/v1/token?grant_type=password`, { method: "POST", headers: H, body: JSON.stringify({ email, password: PW }) });
  const j = await r.json(); if (!j.access_token) throw new Error(`로그인 실패 ${email}: ${JSON.stringify(j).slice(0, 120)}`); return j.access_token;
}
async function call(tok, body) {
  const r = await fetch(`${BASE}/functions/v1/api`, { method: "POST", headers: { ...H, authorization: `Bearer ${tok}` }, body: JSON.stringify(body) });
  return r.json();
}
const ok = (j, what) => { if (!j.ok) throw new Error(`${what} 실패: ${j.code} ${j.message ?? ""}`); return j; };
const T = {}; for (const k of ["client1", "partner1", "partner2", "operator"]) T[k] = await login(`${k}@test.workbridge`);
const run = (who, name, args, requestKey) => call(T[who], { op: "exec", name, args, requestKey });
const rk = () => crypto.randomUUID();

const r0 = ok(await call(T.operator, { op: "exec", name: "resetData", args: { set: "모집 중 0개" } }), "resetData");
console.log("초기화 v", r0.version);
const input = { title: "서버 시험 프로젝트", category: "웹 개발", workType: "외주", description: "설명", skills: ["React"], fileNames: [], budget: { kind: "fixed", min: 1000 }, period: "2주", workMode: "원격", recruitDeadline: "2026-12-30" };
const pid = ok(await run("client1", "saveAndSubmitProject", { input }, rk()), "등록").result;
ok(await run("operator", "reviewProject", { projectId: pid, decision: "통과", note: "" }, rk()), "검수");
const appKey = rk();
const aid = ok(await run("partner1", "submitApplication", { projectId: pid, input: { proposedAmount: 1000, period: "2주", message: "지원" } }, appKey), "지원").result;
const again = ok(await run("partner1", "submitApplication", { projectId: pid, input: { proposedAmount: 1000, period: "2주", message: "지원" } }, appKey), "지원 재시도");
const cid = ok(await run("client1", "selectApplicant", { applicationId: aid }, rk()), "선정").result;
ok(await run("client1", "confirmContract", { contractId: cid }, rk()), "계약 확정");
ok(await run("partner1", "signContract", { contractId: cid }, rk()), "파트너 서명");
const signed = ok(await run("client1", "signContract", { contractId: cid }, rk()), "클라이언트 서명");
const c = signed.db.contracts.find((x) => x.id === cid);
console.log("세로 조각: 계약 상태", c.status, "| 재시도 같은 지원서", again.result === aid, "| 지원서 수", signed.db.applications.filter((a) => a.projectId === pid).length);
const pay = await run("client1", "payContract", { contractId: cid, result: "성공" }, rk());
console.log("브라우저의 결제 명령:", pay.ok ? "통과(문제)" : `거부 ${pay.code}`);
const p2 = ok(await call(T.partner2, { op: "read" }), "partner2 읽기");
console.log("남의 계약 보임(partner2):", p2.db.contracts.some((x) => x.id === cid), "| partner2 actor", p2.actor);
const fake = await call(KEY, { op: "exec", name: "sendMessage", args: { thread: `contract:${cid}`, body: "x" } });
console.log("손님 쓰기:", fake.ok ? "통과(문제)" : `거부 ${fake.code}`);

// 동시 쓰기: 두 계정이 10건씩 동시에(즐겨찾기 토글 대신 대화 보내기로 기록 수를 센다)
const t0 = Date.now();
const jobs = [];
for (let i = 0; i < 10; i++) {
  jobs.push(run("client1", "sendMessage", { thread: `contract:${cid}`, body: `c${i}` }, rk()));
  jobs.push(run("partner1", "sendMessage", { thread: `contract:${cid}`, body: `p${i}` }, rk()));
}
for (let i = 0; i < 10; i++) jobs.push(call(T.partner2, { op: "read" }));
const res = await Promise.all(jobs);
const fails = res.filter((j) => !j.ok);
const fin = ok(await call(T.operator, { op: "read" }), "운영자 읽기");
const sent = fin.db.messages.filter((m) => m.thread === `contract:${cid}` && /^[cp]\d$/.test(m.body)).length;
console.log("동시 쓰기 20건 + 읽기 10: 실패", fails.length, fails.map((f) => f.code).join(","), "| 남은 메시지", sent, "| 걸린 시간", Date.now() - t0, "ms");
