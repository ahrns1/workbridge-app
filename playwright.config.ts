// 흐름 시험 설정(개발 참고 11절). 빌드한 정적 파일(out/)을 띄워 시험한다: npm run build 뒤 npm run test:e2e
// 브라우저: 이 컴퓨터의 Chrome(channel "chrome")을 별도 임시 프로필로 띄운다. 평소 Chrome 창과 프로필은 쓰지 않는다.
import { defineConfig } from "@playwright/test";

const PORT = 4173;

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results/e2e",
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  use: { baseURL: `http://127.0.0.1:${PORT}`, channel: "chrome", headless: true, locale: "ko-KR" },
  projects: [
    { name: "pc", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mo", use: { viewport: { width: 390, height: 844 } } },
    // 태블릿 768: 하이파이가 태블릿 프레임을 그린 상태(H-01, H-11~H-13)만 캡처한다(기획 5절 5항)
    { name: "tb", use: { viewport: { width: 768, height: 1024 } }, testMatch: /states\.spec\.ts/ },
  ],
  webServer: { command: `python3 -m http.server ${PORT} --bind 127.0.0.1 --directory out`, port: PORT, reuseExistingServer: true },
});
