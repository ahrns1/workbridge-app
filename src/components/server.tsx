"use client";
// 서버판 전용 부품(인계 2026-12-09 2절 3번). 브라우저판(local)에서는 아무것도 그리지 않는다.
// - SessionExpiredBand: 토큰 갱신이 실패해 손님으로 떨어졌을 때 다시 로그인 안내(검수 2026-12-08 5절 5)
// - ServerSignupNotice: 서버판은 가입 명령을 거부한다(D10 나). 가입 화면 자리에 시험 계정 안내를 보인다
// - PendingOrders: 운영자 검수 대기 화면 위. 승인됐지만 계약 반영에 실패한 주문과 다시 반영(payPending, payConfirm)
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ROUTES } from "@/app/routes";
import { Band, Btn, Empty, won } from "@/components/ui";
import { NoteBox } from "@/components/op";
import { SV } from "@/copy/server";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";

export const isServer = () => R.backendKind() === "supabase";

export function SessionExpiredBand() {
  const { me, ready } = useDb();
  const path = usePathname() ?? "/";
  const [show, setShow] = useState(false);
  // 로그인 상태가 바뀔 때만 만료 표시를 다시 정한다(렌더 중 파생 상태). 스스로 로그아웃하면 표시가 없다
  const key = `${ready}:${me?.id ?? ""}`;
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    setShow(ready && !me && isServer() && R.takeSessionExpired());
  }
  if (!show || me) return null;
  const next = path.startsWith("/login") ? undefined : path;
  return (
    <div className="wrap">
      <Band
        testId="session-expired"
        text={SV.expired}
        action={<Btn kind="s" small href={ROUTES.login(next)} testId="session-expired-login">{SV.login}</Btn>}
        onClose={() => setShow(false)}
      />
    </div>
  );
}

export function ServerSignupNotice() {
  return (
    <main className="wrap pg" data-testid="server-signup">
      <Empty title={SV.signupTitle} body={SV.signupBody} action={<Btn kind="p" href={ROUTES.login()} testId="server-signup-login">{SV.toLogin}</Btn>} />
    </main>
  );
}

interface PendingOrder { order_id: string; contract_id: string; amount: number; created_at: string }

export function PendingOrders() {
  const [orders, setOrders] = useState<PendingOrder[]>([]);
  const [state, setState] = useState<Record<string, "busy" | "done" | "fail">>({});
  const load = useCallback(() => {
    R.pay("payPending", {}).then((j) => setOrders((j.orders as PendingOrder[]) ?? []), () => setOrders([]));
  }, []);
  useEffect(() => { if (isServer()) load(); }, [load]);
  if (!isServer() || orders.length === 0) return null;
  const retry = (o: PendingOrder) => {
    setState((s) => ({ ...s, [o.order_id]: "busy" }));
    R.pay("payConfirm", { orderId: o.order_id }).then(
      () => { setState((s) => ({ ...s, [o.order_id]: "done" })); load(); },
      () => setState((s) => ({ ...s, [o.order_id]: "fail" })),
    );
  };
  return (
    <section className="sec" data-section="미반영 주문" data-testid="pending-orders">
      <NoteBox warn>
        <p className="strong">{SV.pendingTitle} {orders.length}건</p>
        <p>{SV.pendingBody}</p>
      </NoteBox>
      <ul className="list">
        {orders.map((o) => (
          <li key={o.order_id} className="card" data-testid={`pending-${o.order_id}`}>
            <dl className="kvs c1">
              <div className="kv"><dt>{SV.contract}</dt><dd>{o.contract_id}</dd></div>
              <div className="kv"><dt>{SV.amount}</dt><dd>{won(o.amount)}</dd></div>
              <div className="kv"><dt>{SV.at}</dt><dd>{new Date(o.created_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}</dd></div>
            </dl>
            <Btn kind="s" small busy={state[o.order_id] === "busy"} onClick={() => retry(o)} testId={`pending-retry-${o.order_id}`}>{SV.pendingRetry}</Btn>
            {state[o.order_id] === "fail" && <p className="ferr" role="alert">{SV.pendingFail}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
