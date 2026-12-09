"use client";
// 테스트 도구 패널(개발 참고 7절). 기능 6개: 계정 전환, 시각 이동, 테스트 메일함, 검수 처리, 상태 바로가기, 예시 데이터.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DRAWN_STATES } from "@/copy/model.gen";
import * as E from "@/domain/engine";
import { TEST_VALUES_LABEL } from "@/domain/testValues";
import { ROUTES, withBase } from "@/app/routes";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { TEST_ACCOUNTS, type SeedSet } from "@/data/seed";
import { JUMPS, createFresh, type Jump } from "./jumps";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
type Tab = "계정" | "시각" | "메일함" | "검수" | "상태" | "데이터";

export function TestPanel() {
  const { db, me, ready } = useDb();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("계정");
  const [note, setNote] = useState("");
  if (!ready || !db) return null;
  // 서버판은 운영자만 시험 도구를 쓴다(설계 13절 노랑 3). 계정 전환과 상태 바로가기는 비밀번호가 필요해 브라우저판만
  const serverMode = R.backendKind() === "supabase";
  if (serverMode && me?.role !== "operator") return null;
  const tabs: Tab[] = serverMode ? ["시각", "메일함", "검수", "데이터"] : ["계정", "시각", "메일함", "검수", "상태", "데이터"];
  const shown: Tab = tabs.includes(tab) ? tab : tabs[0];

  return (
    <div className="wb-testkit" data-testid="testkit">
      <button type="button" className="wb-testkit-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        테스트 도구{me ? `: ${me.name}` : ": 로그아웃"}
      </button>
      {open && (
        <div className="wb-testkit-panel" role="dialog" aria-label="테스트 도구">
          <div className="wb-testkit-tabs" role="tablist">
            {tabs.map((x) => (
              <button key={x} type="button" role="tab" aria-selected={shown === x} onClick={() => setTab(x)}>{x}</button>
            ))}
          </div>

          {shown === "계정" && (
            <ul className="wb-testkit-list">
              {db.accounts.map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => R.loginAs(a.id)} aria-pressed={me?.id === a.id} data-testid={`login-${a.id}`}>
                    {a.name} ({a.role === "client" ? "클라이언트" : a.role === "partner" ? "파트너" : "운영자"})
                  </button>
                </li>
              ))}
              <li><button type="button" onClick={() => R.logout()}>로그아웃</button></li>
            </ul>
          )}

          {shown === "시각" && (
            <div>
              <p>지금 시각: {new Date(R.now()).toLocaleString("ko-KR")}</p>
              <div className="wb-testkit-row">
                <button type="button" onClick={() => void R.clock({ ms: HOUR })}>1시간 앞당김</button>
                <button type="button" onClick={() => void R.clock({ ms: DAY })}>1일 앞당김</button>
                <button type="button" onClick={() => void R.clock({ ms: 7 * DAY })} data-testid="clock-7d">7일 앞당김</button>
                <button type="button" onClick={() => void R.clock({ reset: true })}>원래대로</button>
              </div>
              <p className="wb-testkit-cap">원래대로는 시각만 되돌립니다. 지난 기한으로 바뀐 상태는 그대로 남습니다.</p>
            </div>
          )}

          {shown === "메일함" && (
            <ul className="wb-testkit-list">
              {db.mails.length === 0 && <li>받은 메일이 없습니다.</li>}
              {[...db.mails].reverse().map((m) => {
                const st = E.mailState(db, m.token, m.kind, R.now());
                const href = m.kind === "인증 메일" ? ROUTES.signupSteps({ token: m.token }) : ROUTES.passwordReset({ token: m.token });
                return <li key={m.id}><a href={withBase(href)} data-testid={`mail-${m.token}`}>{m.kind}: {m.to}{st === "유효" ? "" : ` (${st})`}</a></li>;
              })}
            </ul>
          )}

          {shown === "검수" && (
            <div>
              <label className="wb-testkit-cap" htmlFor="tk-note">보완 요청과 반려 사유</label>
              <input id="tk-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="사유를 입력하십시오" />
              <ul className="wb-testkit-list">
                {db.projects.filter((p) => p.status === "검수 중").length === 0 && <li>검수 중인 프로젝트가 없습니다.</li>}
                {db.projects.filter((p) => p.status === "검수 중").map((p) => (
                  <li key={p.id}>
                    <span>{p.title}</span>
                    {(["통과", "보완 요청", "반려"] as const).map((d) => (
                      <button key={d} type="button" data-testid={`review-${d}-${p.id}`}
                        onClick={() => void R.exec("testReviewProject", { projectId: p.id, decision: d, note: note || "사유를 확인하십시오." })}>{d}</button>
                    ))}
                  </li>
                ))}
              </ul>
              <p className="wb-testkit-cap">운영자 등록 검수 화면(H-31)과 같은 일을 합니다. 운영자 계정으로 로그인해도 같은 일을 할 수 있습니다.</p>
            </div>
          )}

          {shown === "상태" && <StateJumps />}

          {shown === "데이터" && (
            <div>
              <div className="wb-testkit-row">
                {(["기본", "모집 중 0개", "모집 중 1개"] as SeedSet[]).map((s) => (
                  <button key={s} type="button" onClick={() => void R.exec("resetData", { set: s })} data-testid={`seed-${s}`}>{s} 세트로 채우기</button>
                ))}
              </div>
              <p className="wb-testkit-cap">모든 기록을 지우고 고른 예시 데이터로 다시 채웁니다.</p>
              <label className="wb-testkit-row">
                <input type="checkbox" checked={db.nextPaymentFails} onChange={(e) => void R.exec("setNextPaymentFails", { on: e.target.checked })} data-testid="fail-next-payment" />
                다음 모의 결제를 실패로 처리
              </label>
              <p className="wb-testkit-cap">결제 화면(H-09)의 결제 실패 상태를 만듭니다. 한 번 실패하면 꺼집니다.</p>
            </div>
          )}
          <p className="wb-testkit-cap">{TEST_VALUES_LABEL}</p>
        </div>
      )}
    </div>
  );
}

/** 상태 바로가기(src/testkit/jumps.ts). 누르면 예시 데이터를 다시 채우고, 그 상태의 계정으로 바꾸고, 화면을 연다. */
function StateJumps() {
  const router = useRouter();
  const go = (j: Jump) => {
    R.resetData(j.seed ?? "기본");
    if (j.prepare) R.mutate((db, now) => j.prepare!(db, now));
    if (j.fresh) {
      R.loginAs(R.mutate((db, now) => {
        const uid = createFresh(db, j.fresh!, now);
        if (j.noNotifications) db.notifications = db.notifications.filter((n) => n.userId !== uid);
        return uid;
      }));
    }
    else if (j.account) R.loginAs(TEST_ACCOUNTS[j.account].id);
    else R.logout();
    router.push(j.path(R.read()));
  };
  return (
    <div>
      <ul className="wb-testkit-list">
        {JUMPS.map((j) => (
          <li key={j.id}>
            <button type="button" onClick={() => go(j)} data-testid={`jump-${j.id}`}>
              {j.id} {DRAWN_STATES.find((d) => d.id === j.id)?.name ?? ""}
            </button>
          </li>
        ))}
      </ul>
      <p className="wb-testkit-cap">바로가기는 예시 데이터를 다시 채웁니다. 지금 {JUMPS.length}개 / 그림 상태 {DRAWN_STATES.length}개.</p>
    </div>
  );
}
