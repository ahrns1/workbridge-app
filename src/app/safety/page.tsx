"use client";
// H-12 안전 거래. 정본: landing.yaml L-05(규칙 카드 3개), 하이파이 H-12-a, b.
// 조건부 구역 L-03(신뢰 지표), L-07(리뷰), L-08(수수료)은 값이 정해지기 전이라 그리지 않는다(O-04, O-05, O-09).
import { Footer, Header, Screen, t } from "@/components/ui";

const CARDS = ["LD-L-05-2", "LD-L-05-3", "LD-L-05-4"];

export default function SafetyPage() {
  return (
    <Screen land>
      <Header nav="landing" />
      <main className="home">
        <div className="wrap">
          <section className="sec home-sec" data-section="L-05">
            <h2 className="t-h1" data-copy="LD-L-05-1">{t("LD-L-05-1")}</h2>
            <div className="g3">
              {CARDS.map((id) => {
                // "등록 검수: 운영자가 ..." -> 제목과 본문(하이파이 카드 모양)
                const [title, ...rest] = t(id).split(": ");
                return <div key={id} className="card" data-copy={id}><h3 className="t-h3">{title}</h3><p>{rest.join(": ")}</p></div>;
              })}
            </div>
          </section>
        </div>
        <Footer />
      </main>
    </Screen>
  );
}
