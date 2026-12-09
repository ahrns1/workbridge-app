"use client";
// 남은 가입 단계(01 단계 3~6행): 인증 링크 확인, 약관 동의, 역할 고르기, 기본 정보. 본인 확인(7행)은 범위 밖(D-07).
// 하이파이에 그림이 없다(screens.yaml H-14 S4: "00 6절 화면 이름에 없어 2차에서 그리지 않는다"). 이번 판 전용 최소 화면이다(확인 항목 B2-1).
// 주소 값: token(인증 메일 링크) 또는 social(소셜 인증(테스트)의 이메일), next(복귀 의도).
// 링크가 만료면 H-14-c, 이미 쓴 링크면 로그인 화면, 없는 링크면 없는 기록 안내. 같은 이메일 계정이 있으면 소셜은 H-14-d로 간다.
import { ChevronDown } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ROUTES, afterSignup, withBase } from "@/app/routes";
import { FormColumn, useGuestOnly } from "@/components/auth";
import { Blocked, Choices, Field, Header, Pending, Screen, Tx } from "@/components/ui";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { CATEGORIES } from "@/domain/display";
import * as E from "@/domain/engine";
import { ServerSignupNotice } from "@/components/server";

type Role = "client" | "partner";

function Steps() {
  const params = useSearchParams();
  const token = params.get("token");
  const social = params.get("social");
  const router = useRouter();
  const { db, me, ready } = useDb();
  const leave = useGuestOnly(ready, me);
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [role, setRole] = useState<Role>("client");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState(false);

  const now = R.now();
  const st = db && token ? E.mailState(db, token, "인증 메일", now) : null;
  const mail = db && token ? E.mailOf(db, token) : null;
  const email = mail?.to ?? social?.trim().toLowerCase() ?? "";
  const next = params.get("next") ?? mail?.next ?? undefined;
  const existing = db && social ? E.accountByEmail(db, social) : null;

  // 링크와 이메일 상태에 따라 다른 화면으로 보낸다
  useEffect(() => {
    if (!ready || me) return;
    if (st === "만료") router.replace(ROUTES.signupWith({ expired: token!, next }));
    else if (st === "사용함") router.replace(ROUTES.login(next, mail?.to));
    else if (existing) router.replace(ROUTES.signupWith({ link: existing.email, next }));
  }, [ready, me, st, existing, token, next, mail, router]);

  if (!ready || !db || me) return <main className="wrap pg" />;
  if ((!token && !social) || st === "없음" || (social && !E.emailOk(social))) return <Blocked />;
  if (st === "만료" || st === "사용함" || existing) return <main className="wrap pg" />;

  const nameBad = tried && !name.trim();
  const catBad = tried && role === "partner" && !category;
  const submit = () => {
    setTried(true);
    setFailed(false);
    if (!terms || !name.trim() || (role === "partner" && !category)) return;
    R.exec("completeSignup", { input: { token: token ?? undefined, socialEmail: social ?? undefined, name, role, category, terms, marketing } })
      .then((id) => { R.loginAs(id); leave(afterSignup(next, R.read().accounts.find((a) => a.id === id)!)); })
      .catch(() => setFailed(true));
  };

  return (
    <FormColumn>
      <section className="sec" data-section="가입 정보">
        <h2 className="t-h1">가입 정보 입력</h2>
        <p>약관에 동의하고 역할과 기본 정보를 입력하면 가입이 끝납니다.</p>
        <p className="note" data-testid="signup-email">가입 이메일: {email}</p>
        <p className="note">테스트 데이터판입니다. 실제 이름 대신 지어낸 이름을 쓰십시오.</p>
      </section>
      <section className="sec">
        {failed && <p className="ferr" role="alert" data-testid="steps-error"><Tx id="TX-CM-04" /></p>}
        <form className="card form" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
          <fieldset className="fld">
            <legend className="lab">약관 동의</legend>
            <label className="chk"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} data-testid="terms" /> [필수] 이용약관과 개인정보처리방침에 동의합니다.</label>
            <p className="help"><a href={withBase(ROUTES.terms)}>이용약관</a>, <a href={withBase(ROUTES.privacy)}>개인정보처리방침</a></p>
            <label className="chk"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} /> [선택] 마케팅 정보 수신에 동의합니다.</label>
            {!terms && <p className="help" id="terms-help" data-testid="terms-help">필수 약관에 동의해야 합니다.</p>}
          </fieldset>
          <fieldset className="fld">
            <legend className="lab">역할</legend>
            <Choices name="role" value={role} onChange={setRole} options={[
              { value: "client", label: "클라이언트: 프로젝트를 등록하고 파트너를 고릅니다" },
              { value: "partner", label: "파트너: 모집 중 프로젝트에 지원합니다" },
            ]} column />
            <div className="badges"><Pending id="겸직" /></div>
          </fieldset>
          <Field id="st-name" label="이름" error={undefined}>
            <input id="st-name" className={`in${nameBad ? " is-err" : ""}`} type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)}
              aria-invalid={nameBad} aria-describedby={nameBad ? "st-name-e" : undefined} />
            {nameBad && <p className="ferr" id="st-name-e">이름을 입력하십시오.</p>}
          </Field>
          {role === "partner" && (
            <Field id="st-cat" label="분야">
              <div className="selw">
                <select id="st-cat" className={`in sel${catBad ? " is-err" : ""}`} value={category} onChange={(e) => setCategory(e.target.value)} aria-invalid={catBad}>
                  <option value="">고르십시오</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <ChevronDown className="ic chev" aria-hidden="true" />
              </div>
              {catBad && <p className="ferr">분야를 고르십시오.</p>}
            </Field>
          )}
          <div className="badges"><Pending id="본인 확인" /></div>
          {/* 01 예외 6행: 필수 약관에 동의하지 않으면 버튼을 비활성으로 보인다 */}
          <button type="submit" className="btn p wide" disabled={!terms} aria-describedby={terms ? undefined : "terms-help"} data-testid="steps-submit">가입 마치기</button>
        </form>
      </section>
    </FormColumn>
  );
}

export default function SignupStepsPage() {
  if (process.env.NEXT_PUBLIC_BACKEND === "supabase") return <Screen><Header /><ServerSignupNotice /></Screen>; // 서버판은 가입하지 않는다(D10 나)
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Steps /></Suspense>
    </Screen>
  );
}
