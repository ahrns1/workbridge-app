// 도메인 코드를 Edge Function용 ESM 한 파일로 묶는다(설계 09 문서 6절).
// 사용: node scripts/build-edge.mjs
import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const banned = /^(react|react-dom|next)(\/|$)/;

await build({
  entryPoints: [path.join(root, "src/server/edge.ts")],
  outfile: path.join(root, "supabase/functions/_shared/domain.js"),
  bundle: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  alias: { "@": path.join(root, "src") },
  banner: { js: "// 생성 파일. 직접 고치지 않는다. node scripts/build-edge.mjs로 다시 만든다." },
  plugins: [{
    name: "no-ui",
    setup(b) {
      b.onResolve({ filter: /.*/ }, (args) => {
        if (banned.test(args.path)) return { errors: [{ text: `서버 묶음에 화면 의존이 섞였다: ${args.path} (${args.importer})` }] };
        return undefined;
      });
    },
  }],
  logLevel: "warning",
});
console.log("묶음 완료: supabase/functions/_shared/domain.js");
