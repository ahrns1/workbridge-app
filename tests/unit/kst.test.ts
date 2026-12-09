import { describe, expect, it } from "vitest";
import { kstEndOfDay, kstYmd } from "@/domain/kst";

// 서버(UTC)와 브라우저(KST)가 같은 날짜를 내는지 본다. 실행 환경의 시간대와 관계없이 통과해야 한다.
describe("한국 시각 날짜", () => {
  it("한국 자정 직전과 직후", () => {
    expect(kstYmd(Date.parse("2026-12-09T14:59:59.999Z"))).toBe("2026-12-09");
    expect(kstYmd(Date.parse("2026-12-09T15:00:00.000Z"))).toBe("2026-12-10");
  });
  it("하루의 마지막 순간", () => {
    expect(kstEndOfDay("2026-12-10")).toBe(Date.parse("2026-12-10T14:59:59.999Z"));
  });
});
