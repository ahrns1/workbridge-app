// 서버 모드 흐름 시험 설정(설계 09 문서 9절, 인계 2026-12-09 2절 2번). 기존 흐름 시험(playwright.config.ts, local 모드)과 따로 돌린다.
// 준비: 서버판 빌드를 out-server/에 둔다(README "서버판 흐름 시험" 절). 원격 Supabase(workbridge)의 데이터를 초기화하므로 한 번에 하나만 돈다.
// 출처는 http://localhost:3000 이어야 한다(api 함수 ORIGINS). 비밀번호와 공개 키는 환경변수 WB_TEST_PASSWORD, WB_ANON_KEY로 받고 출력하지 않는다.
import { defineConfig } from "@playwright/test";

const PORT = 3000;

export default defineConfig({
  testDir: "tests/server-e2e",
  outputDir: "test-results/server-e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 180_000,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, channel: "chrome", headless: true, locale: "ko-KR", viewport: { width: 1440, height: 900 } },
  webServer: { command: `python3 -m http.server ${PORT} --bind 127.0.0.1 --directory out-server`, url: `http://localhost:${PORT}/`, reuseExistingServer: false },
});
