"use client";
// H-26 알림 설정. 정본: screens2.yaml H-26(S2, S3, extra_copy, states, drawn a, b), 04_알림.md 단계 표 5행과 예외 5행, 하이파이 H-26-a, H-26-b.
// 필수 알림은 끌 수 없다(스위치 비활성). 일반 알림과 마케팅 알림은 바꾸면 바로 저장하고 TX-CM-02를 보인다. 야간 제한은 하이파이 미확정 표지다.
// 브라우저 푸시 권한은 이번 판이 읽지 않는다. 푸시 권한 거부 안내(H-26-b)는 주소 값 push=denied로 재현한다(확인 항목 B5-11).
import { TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Header, Pending, Screen, t } from "@/components/ui";
import { useRequireLogin, useRun } from "@/components/b4";
import { useDb } from "@/data/useStore";
import * as E from "@/domain/engine";

type Kind = "general" | "marketing";

function Switch({ id, on, disabled, onChange }: { id: string; on: boolean; disabled?: boolean; onChange?: (v: boolean) => void }) {
  return (
    <label className={`sw${on ? " is-on" : ""}${disabled ? " is-dis" : ""}`}>
      <input id={id} className="sr" type="checkbox" role="switch" checked={on} disabled={disabled} data-testid={id} onChange={(e) => onChange?.(e.target.checked)} />
      <span className="knob" />
    </label>
  );
}

function View() {
  const denied = useSearchParams().get("push") === "denied";
  const { db, me, ready } = useDb();
  const [saved, setSaved] = useState(false);
  const { run, error } = useRun();
  useRequireLogin(ready, !!me);
  if (!ready || !db || !me) return <main className="wrap pg" />;

  const prefs = E.prefsOf(me);
  const change = (kind: Kind, on: boolean) => {
    setSaved(false);
    // 바로 저장한다. 저장하지 못하면 서버 오류 상자가 뜨고 스위치는 바꾸기 전 값 그대로다.
    run((x) => E.setNotifPref(x, me.id, kind, on), () => setSaved(true));
  };

  return (
    <main className="wrap pg">
      <div className="stack">
        <div className="g12">
          <div className="s8 o2 stack">
            {error}
            <section className="sec" data-section="S2">
              <h2 className="t-h1" data-copy="TX-H26-01">{t("TX-H26-01")}</h2>
              <p className="note" data-copy="TX-H26-02">{t("TX-H26-02")}</p>
              {denied && (
                <div className="box b-warn" role="status" data-testid="push-denied">
                  <TriangleAlert className="ic" aria-hidden="true" />
                  <div className="box-b"><p data-copy="TX-H26-06">{t("TX-H26-06")}</p></div>
                </div>
              )}
            </section>
            <section className="sec" data-section="S3">
              <div className="card">
                <div className="swrow">
                  <label className="lab" htmlFor="n-required" data-copy="TX-H26-03">{t("TX-H26-03")}</label>
                  <Switch id="n-required" on disabled />
                </div>
                <div className="swrow">
                  <label className="lab" htmlFor="n-general" data-copy="TX-H26-04">{t("TX-H26-04")}</label>
                  <Switch id="n-general" on={prefs.general} onChange={(v) => change("general", v)} />
                </div>
                <div className="swrow">
                  <label className="lab" htmlFor="n-marketing" data-copy="TX-H26-05">{t("TX-H26-05")}</label>
                  <Switch id="n-marketing" on={prefs.marketing} onChange={(v) => change("marketing", v)} />
                </div>
              </div>
              {saved && <p className="note" role="status" data-copy="TX-CM-02" data-testid="saved">{t("TX-CM-02")}</p>}
              <div className="badges"><Pending id="야간" /></div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function NotificationSettingsPage() {
  return (
    <Screen>
      <Header />
      <Suspense fallback={<main className="wrap pg" />}><View /></Suspense>
    </Screen>
  );
}
