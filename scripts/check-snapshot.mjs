// model-snapshot이 기획 저장소 원본과 같은지 대조한다(개발 참고 2절).
// 기획 저장소가 없는 컴퓨터에서는 대조를 건너뛰고 경고만 낸다. 그때도 SOURCE.md에 원본 커밋이 있는지는 확인한다.
import { existsSync, readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const PLAN = process.env.WB_PLANNING_DIR || ROOT + "../워크브릿지";
const src = readFileSync(ROOT + "model-snapshot/SOURCE.md", "utf8");
if (!/원본 커밋: [0-9a-f]{40}/.test(src)) { console.error("SOURCE.md에 원본 커밋 해시가 없습니다."); process.exit(1); }
if (!existsSync(PLAN)) { console.warn(`대조 건너뜀: 기획 저장소가 없습니다(${PLAN}).`); process.exit(0); }

const pairs = [
  ["screens.yaml", "하이파이/model/screens.yaml"],
  ["screens2.yaml", "하이파이/model/screens2.yaml"],
  ["screens3.yaml", "하이파이/model/screens3.yaml"],
  ["landing.yaml", "랜딩페이지/model/landing.yaml"],
];
let bad = 0;
for (const [snap, orig] of pairs) {
  if (readFileSync(ROOT + "model-snapshot/" + snap, "utf8") !== readFileSync(PLAN + "/" + orig, "utf8")) { console.error(`다름: ${snap}`); bad++; }
}
const html = readFileSync(PLAN + "/하이파이/wireframe/hifi2.html", "utf8");
const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("");
if (readFileSync(ROOT + "model-snapshot/hifi2.style.css", "utf8") !== css) { console.error("다름: hifi2.style.css"); bad++; }
// 3차 갤러리 CSS: 2차 규칙에 운영자 화면 규칙을 더한 판이다(앱은 이 파일에서 CSS를 만든다)
const html3 = readFileSync(PLAN + "/하이파이/wireframe/hifi3.html", "utf8");
const css3 = [...html3.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("");
if (readFileSync(ROOT + "model-snapshot/hifi3.style.css", "utf8") !== css3) { console.error("다름: hifi3.style.css"); bad++; }
if (bad) process.exit(1);
console.log("모델 사본 6개가 원본과 같습니다.");
