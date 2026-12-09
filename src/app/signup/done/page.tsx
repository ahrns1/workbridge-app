"use client";
// H-15 가입 완료 화면. 정본: screens.yaml(screens2) H-15(S2, S3, extra_copy), 하이파이 H-15-a(클라이언트), H-15-b(파트너).
// 역할에 맞는 주 버튼 하나만 보인다. 로그인하지 않은 사람이 열면 가입 방법 선택으로 보낸다(권한 없음: 남은 가입 단계를 연다. 01 흐름도 SAVE).
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ROUTES } from "@/app/routes";
import { FormColumn } from "@/components/auth";
import { Btn, Header, Pending, Screen, t } from "@/components/ui";
import { useDb } from "@/data/useStore";
import { ServerSignupNotice } from "@/components/server";

const ROLE_NAME = { client: "클라이언트", partner: "파트너", operator: "운영자" } as const;

function Done() {
  const { me, ready } = useDb();
  const router = useRouter();
  useEffect(() => { if (ready && !me) router.replace(ROUTES.signup); }, [ready, me, router]);
  if (!ready || !me) return <main className="wrap pg" />;
  const client = me.role === "client";
  const partner = me.role === "partner";
  return (
    <FormColumn>
      <section className="sec" data-section="S2">
        <h2 className="t-h1" data-copy="TX-H15-01">{t("TX-H15-01")}</h2>
        <div className="badges"><span className="chip" data-testid="role-chip">{ROLE_NAME[me.role]}</span></div>
        {client && <p data-copy="TX-H15-02">{t("TX-H15-02")}</p>}
        {partner && <p data-copy="TX-H15-05">{t("TX-H15-05")}</p>}
        <Pending id="겸직" />
      </section>
      <section className="sec" data-section="S3">
        <div className="acts">
          {client && <Btn kind="p" wide copy="TX-H15-03" href={ROUTES.newProject()} testId="done-primary" />}
          {partner && <Btn kind="p" wide copy="TX-H15-04" href={ROUTES.projects()} testId="done-primary" />}
          <Btn kind="s" copy="TX-CM-10" href={ROUTES.home} />
        </div>
      </section>
    </FormColumn>
  );
}

export default function SignupDonePage() {
  if (process.env.NEXT_PUBLIC_BACKEND === "supabase") return <Screen><Header /><ServerSignupNotice /></Screen>; // 서버판은 가입하지 않는다(D10 나)
  return <Screen><Header /><Done /></Screen>;
}
