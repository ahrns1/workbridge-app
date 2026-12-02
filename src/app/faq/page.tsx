"use client";
// H-13 자주 묻는 질문. 정본: landing.yaml L-09(아코디언, 첫 항목만 열림), 하이파이 H-13-a, b.
// 겸직 질문(LD-L-09-5)은 O-06 확정 전이라 숨긴다.
// 답 글: 하이파이는 "[답변]" 자리표시다. 이번 판은 같은 내용을 정한 안전 거래 카드(L-05) 문장을 그대로 쓴다(묶음 1 보고의 확인 항목).
import { ChevronDown } from "lucide-react";
import { Footer, Header, Screen, t } from "@/components/ui";

const body = (id: string) => t(id).split(": ").slice(1).join(": ");
const QA: { q: string; a: string; aFrom: string }[] = [
  { q: "LD-L-09-2", a: body("LD-L-05-3"), aFrom: "LD-L-05-3" },
  { q: "LD-L-09-3", a: t("LD-L-05-3").split(". ").find((s) => s.includes("확인 기한")) ?? "", aFrom: "LD-L-05-3" },
  { q: "LD-L-09-4", a: body("LD-L-05-4"), aFrom: "LD-L-05-4" },
];

export default function FaqPage() {
  return (
    <Screen land>
      <Header nav="landing" />
      <main className="home">
        <div className="wrap">
          <section className="sec home-sec" data-section="L-09">
            <h2 className="t-h1" data-copy="LD-L-09-1">{t("LD-L-09-1")}</h2>
            <div className="accs">
              {QA.map((x, i) => (
                <details key={x.q} className="acc" open={i === 0}>
                  <summary data-copy={x.q}>{t(x.q)}<ChevronDown className="ic chev" aria-hidden="true" /></summary>
                  <p className="acc-a" data-answer-from={x.aFrom}>{x.a.endsWith(".") ? x.a : `${x.a}.`}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
        <Footer />
      </main>
    </Screen>
  );
}
