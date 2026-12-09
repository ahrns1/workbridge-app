"use client";
// H-14 가입 방법 선택. 정본: screens.yaml(screens2) H-14(S2~S4, extra_copy, states), 하이파이 H-14-a~d.
// 주소 값: next(복귀 의도, O-07), email(칸 채우기, 상태 바로가기 H-14-b), link(소셜 계정 연결 질문 H-14-d), expired(만료 링크 H-14-c).
// 이메일 중복과 비밀번호 규칙은 입력하는 동안 바로 확인한다(01 단계 2행). 계정은 남은 가입 단계를 마칠 때 만든다.
import { Info } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES, afterLogin } from "@/app/routes";
import { FormColumn, PasswordNote, useGuestOnly } from "@/components/auth";
import { Btn, Confirm, Field, Header, Pending, Screen, Tx, t } from "@/components/ui";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import * as E from "@/domain/engine";
import { DomainError } from "@/domain/types";
import { ServerSignupNotice } from "@/components/server";

function Signup() {
  const params = useSearchParams();
  const next = params.get("next") ?? undefined;
  const link = params.get("link");
  const expired = params.get("expired");
  const { db, me, ready } = useDb();
  const leave = useGuestOnly(ready, me);
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [pw, setPw] = useState("");
  const [tried, setTried] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [gap, setGap] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!ready || !db || me) return <main className="wrap pg" />;

  const formatBad = tried && !E.emailOk(email);
  const dup = E.emailOk(email) && Boolean(E.accountByEmail(db, email));
  const pwBad = (pw.length > 0 || tried) && !E.passwordOk(pw);
  const expiredMail = expired ? E.mailOf(db, expired) : null;
  const linkAccount = link ? E.accountByEmail(db, link) : null;

  const submit = () => {
    setTried(true);
    setFailed(false);
    if (!E.emailOk(email) || dup || !E.passwordOk(pw)) return;
    R.exec("startEmailSignup", { email, next }).then(
      () => setSentTo(email.trim().toLowerCase()),
      (e) => { if (!(e instanceof DomainError && e.code === "DUPLICATE_EMAIL")) setFailed(true); },
    );
  };
  const resend = (to: string) => {
    setFailed(false);
    R.exec("resendMail", { to, kind: "인증 메일", next }).then(
      (r) => { setGap(r === "간격"); setSentTo(to); },
      () => setFailed(true),
    );
  };
  const connect = () => {
    if (!linkAccount) return;
    R.exec("linkSocial", { email: linkAccount.email })
      .then(() => { R.loginAs(linkAccount.id); leave(afterLogin(next, linkAccount)); })
      .catch(() => setFailed(true));
  };

  const emailErr = formatBad ? "TX-H29-06" : dup ? "TX-H14-09" : undefined;

  return (
    <FormColumn>
      <section className="sec" data-section="S2">
        <h2 className="t-h1" data-copy="TX-H14-01">{t("TX-H14-01")}</h2>
        <p data-copy="TX-H14-02">{t("TX-H14-02")}</p>
        <Btn kind="s" wide copy="TX-H14-03" href={ROUTES.signupSocial("signup", next)} testId="social-signup" />
        {linkAccount && (
          <div data-testid="link-question">
            <Confirm label="계정 연결 질문" title={<Tx id="TX-H14-15" />}>
              <Btn kind="p" wide copy="TX-H14-16" onClick={connect} testId="link-yes" />
              <Btn kind="s" wide copy="TX-H14-17" href={ROUTES.signupWith({ next })} testId="link-no" />
            </Confirm>
          </div>
        )}
      </section>

      <section className="sec" data-section="S3">
        {failed && <p className="ferr" role="alert" data-testid="signup-error"><Tx id="TX-CM-04" /></p>}
        <div className="card">
          {sentTo ? (
            // 인증 메일을 보낸 뒤(모델에 그림 없음, 이번 판 전용 글): 받은 메일함 안내와 다시 보내기(01 예외 2행)
            <>
              <div className="box b-info" role="status" data-testid="mail-sent">
                <Info className="ic" aria-hidden="true" />
                <div className="box-b">
                  <p className="strong">인증 메일을 보냈습니다.</p>
                  <p>메일의 링크를 누르면 남은 가입 단계를 이어서 합니다. 이번 판은 테스트 도구의 메일함에서 링크를 엽니다.</p>
                </div>
              </div>
              <Btn kind="p" wide copy="TX-H14-14" onClick={() => resend(sentTo)} testId="resend" />
              {gap && <p className="note" role="status" data-copy="TX-H29-10">{t("TX-H29-10")}</p>}
            </>
          ) : expiredMail ? (
            <>
              <div className="box b-info" data-testid="mail-expired">
                <Info className="ic" aria-hidden="true" />
                <div className="box-b"><p data-copy="TX-H14-13">{t("TX-H14-13")}</p></div>
              </div>
              <Btn kind="p" wide copy="TX-H14-14" onClick={() => resend(expiredMail.to)} testId="resend" />
            </>
          ) : (
            <form className="form" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
              <Field id="su-email" label={<Tx id="TX-H14-04" />} error={emailErr}>
                <input id="su-email" className={`in${emailErr ? " is-err" : ""}`} type="email" autoComplete="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(emailErr)} aria-describedby={emailErr ? "su-email-e" : undefined} />
              </Field>
              {dup && (
                <div className="frow" data-testid="dup-actions">
                  <Btn kind="s" copy="TX-H14-10" href={ROUTES.login(next, email.trim())} />
                  <Btn kind="g" copy="TX-H14-11" href={ROUTES.passwordForgot({ email: email.trim() })} />
                </div>
              )}
              <Field id="su-pw" label={<Tx id="TX-H14-05" />} error={pwBad ? "TX-H14-12" : undefined} help={<Tx id="TX-H14-06" />}>
                <input id="su-pw" className={`in${pwBad ? " is-err" : ""}`} type="password" autoComplete="new-password" value={pw}
                  onChange={(e) => setPw(e.target.value)} aria-invalid={pwBad} aria-describedby={pwBad ? "su-pw-e" : undefined} />
              </Field>
              <PasswordNote rule />
              <Btn kind="p" wide copy="TX-H14-07" type="submit" testId="signup-submit" />
            </form>
          )}
        </div>
      </section>

      <section className="sec" data-section="S4">
        <p className="note" data-copy="TX-H14-08">{t("TX-H14-08")}</p>
        <div className="badges"><Pending id="본인 확인" /><Pending id="법인" /></div>
      </section>
    </FormColumn>
  );
}

export default function SignupPage() {
  if (process.env.NEXT_PUBLIC_BACKEND === "supabase") return <Screen><Header /><ServerSignupNotice /></Screen>; // 서버판은 가입하지 않는다(D10 나)
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Signup /></Suspense>
    </Screen>
  );
}
