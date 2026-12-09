// Edge Function이 쓰는 도메인 코드의 입구(설계 09 문서 6절).
// scripts/build-edge.mjs가 이 파일과 그 import 전부를 supabase/functions/_shared/domain.js 한 파일로 묶는다.
// React와 Next를 import하면 빌드가 실패한다.
export * as E from "@/domain/engine";
export { DomainError } from "@/domain/types";
export { buildSeed, TEST_ACCOUNTS } from "@/data/seed";
export { COMMANDS, isCommandName, runCommand, SERVER_INTERNAL, type CommandContext, type CommandName } from "@/domain/commands";
export { kstYmd } from "@/domain/kst";
export { redact } from "@/domain/redact";
