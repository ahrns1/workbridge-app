import type { NextConfig } from "next";

// 테스트 데이터판: 서버 없이 정적 파일만으로 동작한다(개발 참고 1절).
// 빌드 때 모르는 ID의 경로는 만들 수 없으므로 화면 주소는 ?id= 쿼리 문자열로 ID를 받는다.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
