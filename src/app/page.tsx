"use client";
// HOME(H-01)은 묶음 1에서 만든다. 묶음 0에서는 부품 확인 페이지로 가는 임시 첫 화면이다.
import Link from "next/link";
import { Header } from "@/components/ui";
import { useDb } from "@/data/useStore";

export default function Home() {
  const { db, me } = useDb();
  return (
    <>
      <Header kind={me ? (me.role === "partner" ? "partner" : me.role === "client" ? "client" : "operator") : "guest"} />
      <main className="wrap pg stack">
        <h1 className="t-h1">워크브릿지 테스트 데이터판</h1>
        <p>묶음 0(공통 틀) 화면입니다. HOME은 묶음 1에서 만듭니다.</p>
        <p>예시 데이터: 계정 {db?.accounts.length ?? 0}개, 프로젝트 {db?.projects.length ?? 0}개, 계약 {db?.contracts.length ?? 0}개</p>
        <Link className="btn s" href="/dev/components/">부품 확인 페이지</Link>
      </main>
    </>
  );
}
