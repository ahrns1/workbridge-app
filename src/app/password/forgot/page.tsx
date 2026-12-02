"use client";
// H-29 비밀번호 찾기. 정본: screens.yaml(screens2) H-29(S2, extra_copy), 하이파이 H-29-a(기본), H-29-b(메일 보냄 안내).
// 계정 유무와 상관없이 같은 안내를 보인다(01 비밀번호 찾기 절 단계 2행). 주소의 sent는 보낸 이메일(새로 고쳐도 안내가 남는다), email은 칸 채우기.
import { Info } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES } from "@/app/routes";
import { FormColumn, useGuestOnly } from "@/components/auth";
import { Btn, Field, Header, Pending, Screen, Tx, t } from "@/components/ui";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import * as E from "@/domain/engine";

function Forgot() {
  const params = useSearchParams();
  const sent = params.get("sent");
  const router = useRouter();
  const { me, ready } = useDb();
  useGuestOnly(ready, me);
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [tried, setTried] = useState(false);
  const [gap, setGap] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!ready || me) return <main className="wrap pg" />;

  const bad = tried && !E.emailOk(email);
  const request = (to: string, resend: boolean) => {
    setFailed(false);
    try {
      const r = R.mutate((x, now) => E.requestPasswordReset(x, to, now));
      if (resend) setGap(r === "간격");
      else router.replace(ROUTES.passwordForgot({ sent: to.trim().toLowerCase() }));
    } catch { setFailed(true); }
  };
  const submit = () => { setTried(true); if (E.emailOk(email)) request(email, false); };

  return (
    <FormColumn>
      <section className="sec" data-section="S2">
        {failed && <p className="ferr" role="alert"><Tx id="TX-CM-04" /></p>}
        <div className="card">
          <h2 className="t-h1" data-copy="TX-H29-01">{t("TX-H29-01")}</h2>
          {sent ? (
            <>
              <div className="box b-info" role="status" data-testid="reset-sent">
                <Info className="ic" aria-hidden="true" />
                <div className="box-b">
                  <p className="strong" data-copy="TX-H29-07">{t("TX-H29-07")}</p>
                  <p data-copy="TX-H29-08">{t("TX-H29-08")}</p>
                </div>
              </div>
              <Btn kind="s" wide copy="TX-H29-09" onClick={() => request(sent, true)} testId="reset-resend" />
              {gap && <p className="note" role="status" data-copy="TX-H29-10">{t("TX-H29-10")}</p>}
              <div className="center"><Btn kind="g" copy="TX-H29-11" href={ROUTES.passwordForgot({ email: sent })} testId="reset-other" /></div>
              <div className="center"><Btn kind="g" copy="TX-H29-05" href={ROUTES.login()} /></div>
            </>
          ) : (
            <>
              <p data-copy="TX-H29-02">{t("TX-H29-02")}</p>
              <form className="form" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
                <Field id="fg-email" label={<Tx id="TX-H29-03" />} error={bad ? "TX-H29-06" : undefined}>
                  <input id="fg-email" className={`in${bad ? " is-err" : ""}`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={bad} aria-describedby={bad ? "fg-email-e" : undefined} />
                </Field>
                <Btn kind="p" wide copy="TX-H29-04" type="submit" testId="reset-submit" />
                <div className="center"><Btn kind="g" copy="TX-H29-05" href={ROUTES.login()} /></div>
              </form>
            </>
          )}
        </div>
        <div className="badges"><Pending id="재설정 링크 시간" /></div>
      </section>
    </FormColumn>
  );
}

export default function ForgotPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Forgot /></Suspense>
    </Screen>
  );
}
