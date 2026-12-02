"use client";
// H-30 새 비밀번호 설정. 정본: screens.yaml(screens2) H-30(S2, extra_copy), 하이파이 H-30-a(기본), H-30-b(완료), H-30-c(링크 만료).
// 주소의 token은 재설정 메일의 링크다. 만료, 이미 쓴 링크, 없는 링크는 H-30-c(U-06). 바꾼 뒤에는 done=1로 완료 안내를 남긴다.
// 비밀번호는 저장하지 않는다. 규칙과 두 칸이 같은지만 확인하고 링크를 쓴 것으로 표시한다(01 비밀번호 찾기 절 단계 4행).
import { Info, TriangleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ROUTES } from "@/app/routes";
import { FormColumn, PasswordNote } from "@/components/auth";
import { Btn, Field, Header, Pending, Screen, Tx, t } from "@/components/ui";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import * as E from "@/domain/engine";

function Reset() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const done = params.get("done") === "1";
  const router = useRouter();
  const { db, ready } = useDb();
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!ready || !db) return <main className="wrap pg" />;

  const title = <h2 className="t-h1" data-copy="TX-H30-01">{t("TX-H30-01")}</h2>;
  if (done) {
    return (
      <FormColumn>
        <section className="sec" data-section="S2">
          <div className="card">
            {title}
            <div className="box b-info" role="status" data-testid="reset-done">
              <Info className="ic" aria-hidden="true" />
              <div className="box-b"><p className="strong" data-copy="TX-H30-07">{t("TX-H30-07")}</p></div>
            </div>
            <Btn kind="p" wide copy="TX-H30-08" href={ROUTES.login()} />
          </div>
        </section>
      </FormColumn>
    );
  }
  if (E.mailState(db, token, "비밀번호 재설정", R.now()) !== "유효") {
    return (
      <FormColumn>
        <section className="sec" data-section="S2">
          <div className="card">
            {title}
            <div className="box b-warn" role="status" data-testid="reset-expired">
              <TriangleAlert className="ic" aria-hidden="true" />
              <div className="box-b"><p data-copy="TX-H30-09">{t("TX-H30-09")}</p></div>
            </div>
            <Btn kind="p" wide copy="TX-H30-10" href={ROUTES.passwordForgot()} />
            <div className="badges"><Pending id="재설정 링크 시간" /></div>
          </div>
        </section>
      </FormColumn>
    );
  }

  const ruleBad = (p1.length > 0 || tried) && !E.passwordOk(p1);
  const diff = (p2.length > 0 || tried) && p1 !== p2;
  const submit = () => {
    setTried(true);
    setFailed(false);
    if (!E.passwordOk(p1) || p1 !== p2) return;
    try {
      R.mutate((x, now) => E.resetPassword(x, token, now));
      router.replace(ROUTES.passwordReset({ done: "1" }));
    } catch { setFailed(true); }
  };

  return (
    <FormColumn>
      <section className="sec" data-section="S2">
        {failed && <p className="ferr" role="alert"><Tx id="TX-CM-04" /></p>}
        <div className="card">
          {title}
          <p data-copy="TX-H30-02">{t("TX-H30-02")}</p>
          <form className="form" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
            <Field id="rs-p1" label={<Tx id="TX-H30-03" />} error={ruleBad ? "TX-H14-12" : undefined} help={<Tx id="TX-H14-06" />}>
              <input id="rs-p1" className={`in${ruleBad ? " is-err" : ""}`} type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)}
                aria-invalid={ruleBad} aria-describedby={ruleBad ? "rs-p1-e" : undefined} />
            </Field>
            <Field id="rs-p2" label={<Tx id="TX-H30-04" />} error={diff ? "TX-H30-06" : undefined}>
              <input id="rs-p2" className={`in${diff ? " is-err" : ""}`} type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)}
                aria-invalid={diff} aria-describedby={diff ? "rs-p2-e" : undefined} />
            </Field>
            <PasswordNote rule />
            <Btn kind="p" wide copy="TX-H30-05" type="submit" testId="reset-change" />
          </form>
        </div>
      </section>
    </FormColumn>
  );
}

export default function ResetPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><Reset /></Suspense>
    </Screen>
  );
}
