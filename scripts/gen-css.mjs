// 하이파이 갤러리 CSS(model-snapshot/hifi2.style.css)를 앱 CSS로 바꾼다.
// 출력: src/styles/hifi.gen.css (손으로 고치지 않는다)
// 규칙
//  - 갤러리 전용 규칙(.gal, .toc, .state, .pair, .vp, 틀 폭과 접힘 높이)은 버린다.
//  - .frame은 앱 최상위 틀 .app으로 바꾼다.
//  - .mo / .tb / .pc 가 붙은 선택자는 디자인가이드 3.1 중단점(모바일 0~767, 태블릿 768~1199, PC 1200 이상)의 미디어 쿼리로 옮긴다.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const css = readFileSync(ROOT + "model-snapshot/hifi2.style.css", "utf8");

const MEDIA = {
  mo: "@media (max-width: 767px)",
  tb: "@media (min-width: 768px) and (max-width: 1199px)",
  pc: "@media (min-width: 1200px)",
};
const DROP = /\.(gal|toc|state|pair|vp|f-pc|f-mo|f-tb)(?![\w-])/;
const DROP_DECL_FRAME = /^\s*\.frame\.(pc|mo|tb)\s*$|^\s*\.frame\.land\.(pc|mo|tb)\s*$/;

// 최상위 블록 나누기(@media 블록은 통째로 둔다)
const blocks = [];
let i = 0;
while (i < css.length) {
  const open = css.indexOf("{", i);
  if (open < 0) break;
  const sel = css.slice(i, open).trim();
  let depth = 1, j = open + 1;
  while (j < css.length && depth) { if (css[j] === "{") depth++; else if (css[j] === "}") depth--; j++; }
  blocks.push({ sel, body: css.slice(open + 1, j - 1) });
  i = j;
}

const out = { base: [], mo: [], tb: [], pc: [] };
let kept = 0, dropped = 0;
for (const { sel, body } of blocks) {
  if (sel.startsWith("@media")) {
    if (sel.includes("prefers-color-scheme")) { dropped++; continue; } // 다크 모드는 쓰지 않는다(디자인가이드 G-16)
    out.base.push(`${sel}{${body.replace(/\.frame/g, ".app")}}`);
    kept++;
    continue;
  }
  if (sel.startsWith(":root")) { out.base.push(`${sel}{${body}}`); kept++; continue; }
  if (/^body$/.test(sel)) { out.base.push(`body{${body.replace("var(--wb-bg-subtle)", "var(--wb-bg-default)")}}`); kept++; continue; }
  const parts = sel.split(",").map((s) => s.trim()).filter(Boolean);
  for (const p of parts) {
    // 틀 폭과 접힘 높이 규칙은 버린다. 단 토큰 값을 바꾸는 규칙(.frame.mo의 글자 크기 등)은 남긴다.
    if (DROP.test(p) || (DROP_DECL_FRAME.test(p) && !/(^|;)\s*--wb-/.test(body))) { dropped++; continue; }
    let s = p, bucket = "base";
    const mm = s.match(/(^|\s|\.frame)\.(mo|tb|pc)(?![\w-])/);
    if (mm) {
      bucket = mm[2];
      s = s.replace(/\.frame\.(mo|tb|pc)(?![\w-])/, ".frame").replace(/(^|\s)\.(mo|tb|pc)(?![\w-])\s*/, "$1").trim();
      if (s === "") s = ".app";
    }
    s = s.replace(/\.frame(?![\w-])/g, ".app");
    // .app 폭과 접힘 높이는 브라우저 폭을 따른다
    let b = body;
    if (/^\.app(\.land)?$/.test(s)) b = b.replace(/(^|;)\s*(width|min-height)\s*:[^;]*/g, "$1").replace(/^;+|;+$/g, "");
    if (!b.trim()) { dropped++; continue; }
    out[bucket].push(`${s}{${b}}`);
    kept++;
  }
}

const res =
  "/* 생성물: scripts/gen-css.mjs가 model-snapshot/hifi2.style.css에서 만든다. 손으로 고치지 않는다. */\n" +
  out.base.join("\n") + "\n" +
  ["tb", "pc", "mo"].map((k) => `${MEDIA[k]}{\n${out[k].join("\n")}\n}`).join("\n") + "\n";
mkdirSync(ROOT + "src/styles", { recursive: true });
writeFileSync(ROOT + "src/styles/hifi.gen.css", res);
console.log(`규칙 유지 ${kept}, 버림 ${dropped} (모바일 ${out.mo.length}, 태블릿 ${out.tb.length}, PC ${out.pc.length})`);
