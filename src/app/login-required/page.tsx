"use client";
// H-27 로그인 유도 화면. 정본: screens.yaml(screens2) H-27, 하이파이 H-27-a.
// 주소의 next는 복귀 의도(O-07 허용 목록: B-01~B-03 또는 프로젝트 ID)다. 로그인과 가입하기에 그대로 넘긴다.
// 이미 로그인한 사람이 열면 복귀 의도의 화면으로 보낸다(B2-4).
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback } from "react";
import { ROUTES, afterLogin, parseNext } from "@/app/routes";
import { FormColumn, useGuestOnly } from "@/components/auth";
import { Btn, Header, Screen, t } from "@/components/ui";
import { useDb } from "@/data/useStore";
import type { Account } from "@/domain/types";

function LoginRequired() {
  const raw = useSearchParams().get("next");
  const next = parseNext(raw) ? raw! : undefined;
  const { me, ready } = useDb();
  useGuestOnly(ready, me, useCallback((m: Account) => afterLogin(next, m), [next]));
  if (!ready || me) return <main className="wrap pg" />;
  return (
    <FormColumn>
      <section className="sec" data-section="S2">
        <div className="card">
          <h2 className="t-h1" data-copy="TX-H27-01">{t("TX-H27-01")}</h2>
          <p data-copy="TX-H27-02">{t("TX-H27-02")}</p>
          <div className="acts">
            <Btn kind="p" wide copy="TX-H27-03" href={ROUTES.login(next)} testId="lr-login" />
            <Btn kind="s" wide copy="TX-H27-04" href={ROUTES.signupWith({ next })} testId="lr-signup" />
          </div>
        </div>
      </section>
    </FormColumn>
  );
}

export default function LoginRequiredPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><LoginRequired /></Suspense>
    </Screen>
  );
}
