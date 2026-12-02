// 하이파이 대조 묶음 만들기(기획 5절 5항): node scripts/hifi-compare.mjs
// 1) 하이파이 갤러리(../워크브릿지/하이파이/wireframe/hifi*.html)의 프레임(data-frame)을 원래 폭으로 캡처한다.
// 2) 흐름 시험이 남긴 앱 캡처(test-results/captures/<폭>/<상태>.png)와 나란히 붙인 그림을 만든다.
// 앞서 npm run build, npm run test:e2e(-- --project=tb 포함)로 앱 캡처를 만들어 둔다.
// 출력: test-results/compare/hifi/<프레임>.png, test-results/compare/pairs/<폭>/<상태>.png, test-results/compare/index.json
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const APP = path.resolve(import.meta.dirname, "..");
const HIFI = path.resolve(APP, "../워크브릿지/하이파이/wireframe");
const OUT = path.join(APP, "test-results/compare");
const WIDTHS = { pc: 1440, tb: 768, mo: 390 };
const SHOW = { pc: 720, tb: 560, mo: 390 }; // 나란히 그림에서 한쪽 표시 폭

fs.mkdirSync(path.join(OUT, "hifi"), { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1800, height: 1000 } });
const frames = [];
for (const f of ["hifi.html", "hifi2.html", "hifi3.html"]) {
  await page.goto(pathToFileURL(path.join(HIFI, f)).href);
  await page.evaluate(() => document.fonts.ready);
  // 갤러리는 프레임을 좁은 칸과 폭 제한 안에 넣고 넘침을 자른다(2026-12-02 첫 판에서 22장이 잘리거나 다른 상태를 찍었다).
  // 그래서 프레임 HTML을 모두 꺼내 두고, 하나씩 빈 body에 단독으로 놓고 찍는다. 갤러리 CSS(head)는 그대로 쓴다.
  const all = await page.$$eval("[data-frame]", (els) => els.map((e) => [e.getAttribute("data-frame"), e.outerHTML]));
  for (const [id, html] of all) {
    await page.evaluate((h) => { document.body.style.cssText = "margin:0;padding:0;width:max-content;background:#fff"; document.body.innerHTML = h; const fr = document.body.firstElementChild; fr.style.zoom = "1"; fr.style.transform = "none"; }, html);
    const el = page.locator(`[data-frame="${id}"]`);
    // 모바일 고정 띠(.mbar, sticky bottom 0)는 창 아래에 붙는다. 창이 프레임보다 낮으면 띠가 본문 끝 구역을 덮어 찍힌다
    // (2026-12-02 H-10-b, e 모바일의 합의 취소 구역이 가려져 "하이파이에 없음"으로 판정됐다). 창 높이를 프레임 높이 이상으로 둔다.
    const h = await el.evaluate((e) => Math.ceil(e.getBoundingClientRect().height));
    await page.setViewportSize({ width: 1800, height: Math.max(1000, h) });
    const file = path.join(OUT, "hifi", `${id}.png`);
    await el.screenshot({ path: file });
    frames.push({ id, src: f, file });
  }
}

const index = [];
for (const { id, src } of frames) {
  const m = id.match(/^(H-\d+-[a-z0-9]+)-(pc|tb|mo)$/);
  if (!m) continue;
  const [, state, w] = m;
  const app = path.join(APP, "test-results/captures", w, `${state}.png`);
  const hifi = path.join(OUT, "hifi", `${id}.png`);
  const row = { state, width: w, src, hifi: path.relative(APP, hifi), app: fs.existsSync(app) ? path.relative(APP, app) : null, pair: null };
  if (row.app) {
    const dir = path.join(OUT, "pairs", w);
    fs.mkdirSync(dir, { recursive: true });
    const img = (p) => `data:image/png;base64,${fs.readFileSync(p).toString("base64")}`;
    const html = `<style>body{margin:0;font:16px sans-serif;background:#fff}.r{display:flex;gap:24px;padding:12px;align-items:flex-start}.c{width:${SHOW[w]}px}.c b{display:block;margin-bottom:6px}img{width:100%;border:1px solid #999}</style>
<div class="r"><div class="c"><b>하이파이 ${id}</b><img src="${img(hifi)}"></div><div class="c"><b>앱 ${w} ${WIDTHS[w]} ${state}</b><img src="${img(app)}"></div></div>`;
    await page.setViewportSize({ width: SHOW[w] * 2 + 60, height: 800 });
    await page.setContent(html);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    row.pair = path.relative(APP, path.join(dir, `${state}.png`));
    // 전체 페이지로 찍으면 창 높이보다 짧은 그림의 아래가 반복되어 찍혔다. 나란히 칸(.r)만 찍는다.
    await page.locator(".r").screenshot({ path: path.join(APP, row.pair) });
  }
  index.push(row);
}
fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify(index, null, 1));
await browser.close();
const miss = index.filter((r) => !r.app);
console.log(`하이파이 프레임 ${frames.length}, 대조 그림 ${index.length - miss.length}, 앱 캡처 없음 ${miss.length}`);
for (const r of miss) console.log(`  앱 캡처 없음: ${r.state} ${r.width}`);
