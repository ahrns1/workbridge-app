"use client";
// H-28 로그인 화면. 정본: screens.yaml(screens2) H-28(S2, S3, extra_copy), 하이파이 H-28-a.
// 로그인 대체(기획 Q4): 비밀번호는 저장하지 않는다. 이메일이 가입한 계정이고 비밀번호 칸이 비어 있지 않으면 로그인한다.
// 아래에 "테스트 계정으로 로그인" 버튼 3개(클라이언트, 파트너, 운영자)를 둔다(이번 판 전용).
// 로그인 뒤에는 복귀 의도(next)의 화면, 없으면 HOME으로 간다.
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useState } from "react";
import { ROUTES, afterLogin, parseNext } from "@/app/routes";
import { FormColumn, PasswordNote, useGuestOnly } from "@/components/auth";
import { Btn, Field, Header, Screen, Tx, t } from "@/components/ui";
import * as R from "@/data/repository";
import { TEST_ACCOUNTS } from "@/data/seed";
import { useDb } from "@/data/useStore";
import * as E from "@/domain/engine";
import { DomainError } from "@/domain/types";
import type { Account } from "@/domain/types";

const TEST_LOGINS = [
  { key: "client1", label: "클라이언트" },
  { key: "partner1", label: "파트너" },
  { key: "operator", label: "운영자" },
] as const;

function Login() {
  const params = useSearchParams();
  const raw = params.get("next");
  const next = parseNext(raw) ? raw! : undefined;
  const { db, me, ready } = useDb();
  const leave = useGuestOnly(ready, me, useCallback((m: Account) => afterLogin(next, m), [next]));
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [pw, setPw] = useState("");
  const [wrong, setWrong] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!ready || !db || me) return <main className="wrap pg" />;

  const enter = (a: Account) => { R.loginAs(a.id); leave(afterLogin(next, a)); };
  const submit = () => {
    setFailed(false);
    // 서버판: 손님에게는 메일이 가려져 있으므로 메일과 비밀번호를 그대로 서버(Supabase Auth)에 보낸다
    if (R.backendKind() === "supabase") {
      if (!email.trim() || !pw) return setWrong(true);
      R.signIn(email, pw).then(
        (id) => { const a = R.read().accounts.find((x) => x.id === id); if (a) leave(afterLogin(next, a)); },
        (e) => { if (e instanceof DomainError) setWrong(true); else setFailed(true); },
      );
      return;
    }
    const a = E.accountByEmail(db, email);
    if (!a || !pw) return setWrong(true);
    try { enter(a); } catch { setFailed(true); }
  };

  return (
    <FormColumn>
      <section className="sec" data-section="S2">
        <h2 className="t-h1" data-copy="TX-H28-01">{t("TX-H28-01")}</h2>
        <Btn kind="s" wide copy="TX-H28-02" href={ROUTES.signupSocial("login", next)} testId="social-login" />
      </section>
      <section className="sec" data-section="S3">
        {wrong && <p className="ferr" role="alert" data-testid="login-wrong"><Tx id="TX-H28-07" /></p>}
        {failed && <p className="ferr" role="alert"><Tx id="TX-CM-04" /></p>}
        <div className="card">
          <form className="form" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
            <Field id="li-email" label={<Tx id="TX-H28-03" />}>
              <input id="li-email" className={`in${wrong ? " is-err" : ""}`} type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setWrong(false); }} aria-invalid={wrong} />
            </Field>
            <Field id="li-pw" label={<Tx id="TX-H28-04" />}>
              <input id="li-pw" className={`in${wrong ? " is-err" : ""}`} type="password" autoComplete="current-password" value={pw} onChange={(e) => { setPw(e.target.value); setWrong(false); }} aria-invalid={wrong} />
            </Field>
            <PasswordNote />
            <Btn kind="p" wide copy="TX-H28-05" type="submit" testId="login-submit" />
            <div className="center"><Btn kind="g" copy="TX-H28-06" href={ROUTES.passwordForgot({ email: email.trim() || undefined })} /></div>
          </form>
        </div>
      </section>
      <section className="sec" data-section="테스트 계정" data-testid="test-logins">
        <h3 className="t-h3">테스트 계정으로 로그인</h3>
        <p className="note">발표와 시험용입니다. 누르면 그 역할의 예시 계정으로 바로 로그인합니다.</p>
        <div className="frow">
          {TEST_LOGINS.map(({ key, label }) => {
            const a = db.accounts.find((x) => x.id === TEST_ACCOUNTS[key].id);
            return a ? <Btn key={key} kind="s" onClick={() => enter(a)} testId={`test-login-${key}`}>{label}</Btn> : null;
          })}
        </div>
      </section>
    </FormColumn>
  );
}

export default function LoginPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Login /></Suspense>
    </Screen>
  );
}
