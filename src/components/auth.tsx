"use client";
// 묶음 2 계정 화면의 공용 도우미. 로그인 화면 계열(H-14, H-27~H-29)은 로그인하지 않은 사람이 여는 화면이다.
// 로그인한 사람이 열 때의 처리는 문서에 없다. 이번 판은 HOME(또는 복귀 의도의 화면)으로 보낸다(확인 항목 B2-4).
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import type { Account } from "@/domain/types";

/** 로그인한 사람이면 to로 보낸다. 이 화면에서 로그인시킨 직후에는 leave로 간 곳을 지킨다. */
export function useGuestOnly(ready: boolean, me: Account | null, to: (me: Account) => string = () => "/") {
  const router = useRouter();
  const leaving = useRef(false);
  useEffect(() => {
    if (ready && me && !leaving.current) router.replace(to(me));
  }, [ready, me, router, to]);
  return (href: string) => {
    leaving.current = true;
    router.push(href);
  };
}

/** 이번 판 전용 안내: 비밀번호를 저장하지 않는다(개발 참고 3절, 기획 5절 7항). */
export function PasswordNote({ rule }: { rule?: boolean }) {
  return (
    <p className="note" data-testid="password-note">
      {rule ? "시험용 규칙: 8자 이상, 영문과 숫자를 함께 씁니다. " : ""}실제 비밀번호를 넣지 마십시오. 이번 판은 비밀번호를 저장하지 않습니다.
    </p>
  );
}

/** 하이파이 form 화면 틀: 8칸 본문 단을 가운데에 둔다(.s8.o2). */
export function FormColumn({ children }: { children: ReactNode }) {
  return (
    <main className="wrap pg">
      <div className="stack"><div className="g12"><div className="s8 o2 stack">{children}</div></div></div>
    </main>
  );
}
