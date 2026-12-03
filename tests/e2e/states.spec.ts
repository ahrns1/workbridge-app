// 그림 상태 재현(기획 5절 1차 1항): 상태 바로가기마다 필수 문구가 보이고 가로 넘침이 없는지 본다. 캡처는 하이파이 대조용으로 남긴다.
import { expect, test } from "@playwright/test";
import { JUMPS } from "../../src/testkit/jumps";
import { fixedBarClear, jump, noHorizontalOverflow } from "./helpers";

// 모바일 폭에서는 메뉴 안에 들어가 보이지 않는 글(landing L-01 mobile, 헤더 내 메뉴, 운영자 메뉴 4개는 PC 헤더에만 있고 모바일은 메뉴 버튼 안에 있다)
const MOBILE_HIDDEN = new Set(["LD-L-01-7", "TX-GH-04", "TX-OP-02", "TX-OP-03", "TX-OP-04", "TX-OP-05"]);

// 하이파이에 태블릿 768 프레임이 있는 상태(hifi.html data-frame "*-tb" 12개)
const TABLET = /^H-(01|11|12|13)-/;

for (const j of JUMPS) {
  test(`그림 상태 ${j.id}`, async ({ page }, info) => {
    test.skip(info.project.name === "tb" && !TABLET.test(j.id), "태블릿 프레임 없음");
    await jump(page, j.id);
    const mobile = info.project.name !== "pc";
    for (const id of j.expect) {
      if (mobile && MOBILE_HIDDEN.has(id)) continue;
      await expect(page.locator(`[data-copy="${id}"]:visible`).first(), `${j.id} 문구 ${id}`).toBeVisible();
    }
    await expect(page.getByTestId("test-banner")).toBeVisible();
    await noHorizontalOverflow(page);
    await page.screenshot({ path: `test-results/captures/${info.project.name}/${j.id}.png`, fullPage: true });
    // 모바일 고정 줄 측정은 캡처 뒤에 한다(스크롤이 캡처를 바꾸지 않게)
    if (info.project.name === "mo") await fixedBarClear(page);
  });
}
