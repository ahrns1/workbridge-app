// 하이파이 모델 사본(model-snapshot/*.yaml)에서 앱이 쓰는 표를 만든다.
// 출력: src/copy/model.gen.ts (손으로 고치지 않는다)
// 실행: npm run gen
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { parse } from "yaml";

const ROOT = new URL("..", import.meta.url).pathname;
const read = (f) => parse(readFileSync(ROOT + "model-snapshot/" + f, "utf8"));
const m1 = read("screens.yaml");
const m2 = read("screens2.yaml");
const m3 = read("screens3.yaml");

// 이번 판 범위: 묶음 1~6의 34화면(H-01~H-34). 묶음 6 이전에는 묶음 1~4의 24화면이었다. 개발 참고 5절.
const IN_SCOPE = new Set(Array.from({ length: 34 }, (_, i) => `H-${String(i + 1).padStart(2, "0")}`));

// 1. 문구: 모델 어디에 있든 {id: TX-..., s: ...} 형식을 모은다.
const copy = {};
const dup = [];
function walk(node) {
  if (Array.isArray(node)) return node.forEach(walk);
  if (node && typeof node === "object") {
    if (typeof node.id === "string" && /^TX-/.test(node.id) && typeof node.s === "string") {
      if (copy[node.id] !== undefined && copy[node.id] !== node.s) dup.push(node.id);
      copy[node.id] = node.s;
    }
    Object.values(node).forEach(walk);
  }
}
walk(m1);
walk(m2);
walk(m3);
if (dup.length) {
  console.error("같은 문구 ID에 다른 글:", dup.join(", "));
  process.exit(1);
}

// 2. 미확정 표지
const pending = {};
for (const p of [...(m1.pending || []), ...(m2.pending || []), ...(m3.pending || [])]) pending[p.id] = p.label;

// 3. 화면과 그림 상태
const screens = [];
const states = [];
for (const s of [...m1.screens, ...m2.screens, ...m3.screens]) {
  if (!IN_SCOPE.has(s.id)) continue;
  screens.push({ id: s.id, name: s.name, viewer: s.viewer ?? "" });
  for (const d of s.drawn || []) {
    if (typeof d !== "object") continue;
    states.push({ id: d.id, screen: s.id, name: d.name, viewer: d.viewer ?? "" });
  }
}

// 4. 버튼 이동: screens.yaml은 flow_actions(상태별), screens2.yaml은 화면별 actions
const actions = [];
const push = (from, a) => {
  if (!a || typeof a !== "object" || !IN_SCOPE.has(from.slice(0, 4))) return;
  const to = Array.isArray(a.to) ? a.to.map(String) : [String(a.to)];
  actions.push({ from, el: String(a.el), to, note: a.note ?? "" });
};
// 버튼이 없는 상태는 {none: "이유"}로 적혀 있다(예: H-12 안전 거래). 건너뛴다.
for (const [st, list] of Object.entries(m1.flow_actions || {})) if (Array.isArray(list)) list.forEach((a) => push(st, a));
for (const s of [...m2.screens, ...m3.screens]) {
  const A = s.actions || [];
  if (Array.isArray(A)) A.forEach((a) => push(s.id, a));
  else for (const [st, list] of Object.entries(A)) list.forEach((a) => push(st, a));
}

// 5. 랜딩 글(H-01, H-11~H-13): landing.yaml에는 문구 ID가 없다. 구역 ID와 wire 블록 순번(1부터)으로 ID를 만든다.
//    예: LD-L-06-1 = L-06 구역 첫 블록(제목). 안내 띠는 LD-K-01, 역할 버튼은 LD-B-01.
//    블록의 cond(조건부)는 LANDING_COND에 남긴다. 화면이 조건을 판정한다.
const land = read("landing.yaml");
const landing = {};
const landingCond = {};
let landingCard = null;
for (const sec of land.sections) {
  (sec.wire || []).forEach((b, i) => {
    const id = `LD-${sec.id}-${i + 1}`;
    landing[id] = String(b.label);
    if (b.cond) landingCond[id] = String(b.cond);
    if (b.type === "card" && b.fields && !landingCard) landingCard = b.fields;
  });
}
for (const n of land.notices || []) landing[`LD-${n.id}`] = String(n.text);
for (const c of land.ctas || []) landing[`LD-${c.id}`] = String(c.label);

const header = "// 생성물: scripts/gen-model.mjs가 model-snapshot에서 만든다. 손으로 고치지 않는다.\n";
const body =
  header +
  `export const COPY: Record<string, string> = ${JSON.stringify(copy, null, 1)};\n\n` +
  `export const PENDING: Record<string, string> = ${JSON.stringify(pending, null, 1)};\n\n` +
  `export const SCREENS = ${JSON.stringify(screens, null, 1)} as const;\n\n` +
  `export const DRAWN_STATES = ${JSON.stringify(states, null, 1)} as const;\n\n` +
  `export const ACTIONS: { from: string; el: string; to: string[]; note: string }[] = ${JSON.stringify(actions, null, 1)};\n\n` +
  `export const LANDING: Record<string, string> = ${JSON.stringify(landing, null, 1)};\n\n` +
  `export const LANDING_COND: Record<string, string> = ${JSON.stringify(landingCond, null, 1)};\n\n` +
  `/** L-06 모집 카드의 칸 글(자리표시 포함). 화면은 대괄호 자리에 값을 채운다. */\n` +
  `export const LANDING_CARD = ${JSON.stringify(landingCard, null, 1)} as const;\n`;
mkdirSync(ROOT + "src/copy", { recursive: true });
writeFileSync(ROOT + "src/copy/model.gen.ts", body);
console.log(`문구 ${Object.keys(copy).length}, 미확정 표지 ${Object.keys(pending).length}, 화면 ${screens.length}, 그림 상태 ${states.length}, 버튼 이동 ${actions.length}, 랜딩 글 ${Object.keys(landing).length}`);
