"use client";
// 소셜 인증(테스트). 개발 참고 12절 S4: 소셜 버튼을 누르면 이 화면에서 이메일만 입력한다. 실제 소셜 서비스에 연결하지 않는다(이번 판 전용 화면).
// 같은 이메일 계정이 있으면 가입 방법 선택의 계정 연결 질문(H-14-d)으로 간다. 이미 연결된 계정은 로그인 모드에서 바로 로그인한다.
// 계정이 없으면 남은 가입 단계로 간다(로그인 모드도 같다. 확인 항목 B2-5).
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES, afterLogin } from "@/app/routes";
import { FormColumn, useGuestOnly } from "@/components/auth";
import { Btn, Field, Header, Screen } from "@/components/ui";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import * as E from "@/domain/engine";
import { ServerSignupNotice } from "@/components/server";

function Social() {
  const params = useSearchParams();
  const mode = params.get("mode") === "login" ? "login" : "signup";
  const next = params.get("next") ?? undefined;
  const { db, me, ready } = useDb();
  const leave = useGuestOnly(ready, me);
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  if (!ready || !db || me) return <main className="wrap pg" />;

  const bad = tried && !E.emailOk(email);
  const go = () => {
    setTried(true);
    if (!E.emailOk(email)) return;
    const a = E.accountByEmail(db, email);
    if (!a) return leave(ROUTES.signupSteps({ social: email.trim().toLowerCase(), next }));
    if (mode === "login" && a.socialLinked) { R.loginAs(a.id); return leave(afterLogin(next, a)); } // 브라우저판만 여기에 온다(서버판 손님에게는 메일이 없다)
    leave(ROUTES.signupWith({ link: a.email, next }));
  };

  return (
    <FormColumn>
      <section className="sec">
        <div className="card">
          <h2 className="t-h1">소셜 인증(테스트)</h2>
          <p>이번 판은 실제 소셜 서비스에 연결하지 않습니다. 소셜 계정의 이메일을 입력하면 인증을 마친 것으로 봅니다.</p>
          <form className="form" onSubmit={(e) => { e.preventDefault(); go(); }} noValidate>
            <Field id="so-email" label="소셜 계정 이메일" error={bad ? "TX-H29-06" : undefined}>
              <input id="so-email" className={`in${bad ? " is-err" : ""}`} type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                aria-invalid={bad} aria-describedby={bad ? "so-email-e" : undefined} />
            </Field>
            <Btn kind="p" wide type="submit" testId="social-continue">인증 마치기</Btn>
          </form>
          <div className="center">
            <Btn kind="g" href={mode === "login" ? ROUTES.login(next) : ROUTES.signupWith({ next })}>돌아가기</Btn>
          </div>
        </div>
      </section>
    </FormColumn>
  );
}

export default function SocialPage() {
  if (process.env.NEXT_PUBLIC_BACKEND === "supabase") return <Screen><Header /><ServerSignupNotice /></Screen>; // 서버판은 가입하지 않는다(D10 나)
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Social /></Suspense>
    </Screen>
  );
}
