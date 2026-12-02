"use client";
// H-01 HOME. 정본: landing.yaml L-01, L-06, L-11(HP-01~HP-05, O-15)과 하이파이 H-01-a~f.
// 안내 띠 K-01, K-02는 주소의 notice 값으로 연다(역할 버튼을 누른 사람의 역할이 맞지 않을 때, ctaHref).
import { Suspense, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ROUTES, ctaHref } from "@/app/routes";
import { Band, Btn, Empty, Footer, Header, LandingCard, Screen, Tx, t } from "@/components/ui";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { homeProjects } from "@/domain/display";
import { validApplications } from "@/domain/engine";

function Notice() {
  const notice = useSearchParams().get("notice");
  const router = useRouter();
  const { me } = useDb();
  if (notice !== "K-01" && notice !== "K-02") return null;
  // K-01: 등록을 누른 파트너에게 프로젝트 찾기를, K-02: 찾기를 누른 클라이언트에게 프로젝트 등록하기를 권한다(landing.yaml notices)
  const cta = notice === "K-01" ? "B-02" : "B-01";
  return (
    <Band section={notice} testId={`notice-${notice}`} text={<Tx id={`LD-${notice}`} />} action={<Btn kind="s" copy={`LD-${cta}`} href={ctaHref(cta, me)} />} onClose={() => router.replace(ROUTES.home)} />
  );
}

export default function Home() {
  const { db, me, ready } = useDb();
  const router = useRouter();
  // 운영자는 운영자 HOME(등록 검수 대기 목록)으로 간다(확인 항목 B6-2)
  // HOME를 열 때 이미 운영자였던 경우만 보낸다(테스트 도구로 운영자 계정에 바꾼 직후 다른 화면으로 가는 이동을 가로채지 않는다)
  const opChecked = useRef(false);
  useEffect(() => {
    if (!ready || opChecked.current) return;
    opChecked.current = true;
    if (me?.role === "operator") router.replace(ROUTES.opReview());
  }, [ready, me, router]);
  const list = db ? homeProjects(db.projects) : [];
  const today = R.today();
  return (
    <Screen land>
      <Header nav="landing" />
      <main className="home">
        <Suspense fallback={null}><Notice /></Suspense>
        <div className="wrap">
          <section className="sec home-sec" data-section="L-06">
            <div className="sh">
              <h2 className="t-h1" data-copy="LD-L-06-1">{t("LD-L-06-1")}</h2>
              <Btn kind="p" copy="LD-B-01" href={ctaHref("B-01", me)} testId="home-register" />
            </div>
            {/* 불러오는 동안 카드 자리는 비워 둔다(screens.yaml H-01 로딩) */}
            {ready && db && list.length > 0 && (
              <>
                <div className="llist">
                  {list.map((p) => (
                    <LandingCard key={p.id} p={p} applicants={validApplications(db, p.id).length} today={today} expanded={list.length <= 2} />
                  ))}
                </div>
                <div className="center"><Btn kind="s" copy="LD-B-03" href={ctaHref("B-03", me)} testId="home-more" /></div>
              </>
            )}
            {ready && list.length === 0 && <Empty title={<Tx id="LD-L-06-6" />} />}
          </section>
        </div>
        <Footer />
      </main>
    </Screen>
  );
}
