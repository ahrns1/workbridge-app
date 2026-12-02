"use client";
// H-11 이용 방법. 정본: landing.yaml L-04(탭 2개와 역할별 4단계), 하이파이 H-11-a, b.
import { useState } from "react";
import { Footer, Header, Screen, t } from "@/components/ui";

/** "클라이언트: 가 > 나 > 다" 형식의 단계 글을 나눈다 */
const steps = (id: string) => t(id).replace(/^[^:]+:\s*/, "").split(/\s*>\s*/);

export default function GuidePage() {
  const tabs = t("LD-L-04-2").split(/\s*\|\s*/); // ["클라이언트", "파트너"]
  const [on, setOn] = useState(0);
  const list = steps(on === 0 ? "LD-L-04-3" : "LD-L-04-4");
  return (
    <Screen land>
      <Header nav="landing" />
      <main className="home">
        <div className="wrap">
          <section className="sec home-sec" data-section="L-04">
            <h2 className="t-h1" data-copy="LD-L-04-1">{t("LD-L-04-1")}</h2>
            <div className="tabs" role="tablist" aria-label={t("LD-L-04-1")}>
              {tabs.map((name, i) => (
                <button key={name} type="button" role="tab" id={`guide-tab-${i}`} aria-controls="guide-panel" className={`tab${on === i ? " is-on" : ""}`} aria-selected={on === i}
                  tabIndex={on === i ? 0 : -1} onClick={() => setOn(i)}
                  onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const n = (i + 1) % tabs.length; setOn(n); document.getElementById(`guide-tab-${n}`)?.focus(); } }}>
                  {name}
                </button>
              ))}
            </div>
            <ol className="steps4" role="tabpanel" id="guide-panel" aria-labelledby={`guide-tab-${on}`} data-copy={on === 0 ? "LD-L-04-3" : "LD-L-04-4"}>
              {list.map((s, i) => <li key={s} className="st"><span className="st-n">{i + 1}</span><span>{s}</span></li>)}
            </ol>
          </section>
        </div>
        <Footer />
      </main>
    </Screen>
  );
}
