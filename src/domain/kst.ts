// 날짜 계산은 한국 시각(UTC+9)으로 고정한다. 서버(Edge Function)는 UTC로 돌기 때문이다(설계 09, 인계 12-09 5절).
// 한국은 서머타임이 없어서 고정 9시간 차로 충분하다.
const KST_MS = 9 * 60 * 60 * 1000;

/** 시각 t의 한국 날짜 YYYY-MM-DD */
export function kstYmd(t: number): string {
  return new Date(t + KST_MS).toISOString().slice(0, 10);
}

/** 한국 날짜 ymd의 마지막 순간(23:59:59.999 KST) */
export function kstEndOfDay(ymd: string): number {
  return Date.parse(`${ymd}T23:59:59.999+09:00`);
}
