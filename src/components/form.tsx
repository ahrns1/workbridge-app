"use client";
// 묶음 3 입력 화면(H-04, H-05) 공용 부품: 칸 오류, 오류 요약 상자, 금액 칸, 프로젝트 미리보기.
import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Badge, Nobreak, t } from "@/components/ui";
import { budgetValue, fill, maskName, ymd, parseSkills, budgetOf, type ProjectForm } from "@/domain/display";

/** 칸 아래 오류 글. copy는 하이파이 문구 ID, text는 이번 판 전용 글 */
export function FieldError({ id, copy, text }: { id: string; copy?: string; text?: string }) {
  return (
    <p className="ferr" id={`${id}-e`} role="alert">
      <TriangleAlert className="ic" aria-hidden="true" />
      <span data-copy={copy}>{copy ? t(copy) : text}</span>
    </p>
  );
}

/** 입력 오류 요약 상자(TX-CM-11): 고칠 칸 수를 보인다 */
export function ErrorSummary({ count }: { count: number }) {
  return (
    <div className="box b-err" role="alert" data-testid="error-summary">
      <TriangleAlert className="ic" aria-hidden="true" />
      <div className="box-b"><p className="strong" data-copy="TX-CM-11">{fill(t("TX-CM-11"), count)}</p></div>
    </div>
  );
}

/**
 * 금액 칸(오른쪽에 "원"). 천 단위 쉼표를 붙여 보인다(CP-05 금액 변형, 하이파이 6.3 "1,200,000원").
 * 숫자 말고 글자를 넣어도 받고, 값(value, onChange)에는 쉼표 없는 숫자만 둔다.
 */
export function MoneyInput({ id, value, onChange, invalid, label }: { id: string; value: string; onChange: (v: string) => void; invalid?: boolean; label?: string }) {
  return (
    <div className="money">
      <input id={id} className={`in${invalid ? " is-err" : ""}`} type="text" inputMode="numeric" autoComplete="off" value={value ? Number(value).toLocaleString("ko-KR") : ""}
        onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ""))} aria-invalid={invalid || undefined} aria-label={label} aria-describedby={invalid ? `${id}-e` : undefined} />
      <span className="unit" aria-hidden="true">원</span>
    </div>
  );
}

/**
 * 등록 미리보기 본문(H-03 S2~S4와 같은 모양, screens.yaml H-04 S5 "H-03 S2~S4 구역 자리").
 * 지원자 수는 아직 없으므로 0이다. 등록일은 오늘이다.
 */
export function ProjectPreview({ form, clientName, today, children }: { form: ProjectForm; clientName: string; today: number; children?: ReactNode }) {
  const budget = budgetValue(budgetOf(form) ?? { kind: "none" });
  const skills = parseSkills(form.skillsText);
  return (
    <div className="preview" data-testid="preview">
      <section className="sec" data-section="P-S2">
        <div className="badges"><Badge status="모집 중" /></div>
        <h2 className="t-h2" data-testid="preview-title">{form.title}</h2>
        <span className="ph meta">{form.category}</span>
        <dl className="meta-row">
          <div><dt data-copy="TX-H03-02">{t("TX-H03-02")}</dt><dd>{ymd(today)}</dd></div>
          <div><dt data-copy="TX-H03-03">{t("TX-H03-03")}</dt><dd>{maskName(clientName)}</dd></div>
        </dl>
      </section>
      <section className="sec" data-section="P-S3">
        <div className="card">
          <dl className="kvs c2">
            <div className="kv"><dt data-copy="TX-H03-04">{t("TX-H03-04")}</dt><dd>{budget ? <Nobreak text={`${budget}원`} /> : "예산 협의"}</dd></div>
            <div className="kv"><dt data-copy="TX-H03-05">{t("TX-H03-05")}</dt><dd>{form.period}</dd></div>
            <div className="kv"><dt data-copy="TX-H03-06">{t("TX-H03-06")}</dt><dd>{form.workMode}</dd></div>
            <div className="kv"><dt data-copy="TX-H03-07">{t("TX-H03-07")}</dt><dd>{form.workType}</dd></div>
            <div className="kv"><dt data-copy="TX-H03-08">{t("TX-H03-08")}</dt><dd>{form.recruitDeadline}</dd></div>
            <div className="kv"><dt data-copy="TX-H03-09">{t("TX-H03-09")}</dt><dd>0</dd></div>
          </dl>
        </div>
      </section>
      <section className="sec" data-section="P-S4">
        <h3 className="t-h3" data-copy="TX-H03-10">{t("TX-H03-10")}</h3>
        <p>{form.description}</p>
        {skills.length > 0 && <><h3 className="t-h3" data-copy="TX-H03-11">{t("TX-H03-11")}</h3><div className="chips">{skills.map((s) => <span key={s} className="chip">{s}</span>)}</div></>}
        {form.fileNames.length > 0 && <><h3 className="t-h3" data-copy="TX-H03-12">{t("TX-H03-12")}</h3><p>{form.fileNames.join(", ")}</p></>}
      </section>
      {children}
    </div>
  );
}
